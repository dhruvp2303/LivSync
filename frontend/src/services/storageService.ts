import { supabase } from '@/lib/supabase';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const PRIVATE_FOLDERS = new Set(['chat', 'verification', 'receipts']);
const SIGNED_URL_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

function validateImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return 'Unsupported image format. Please choose a JPEG, PNG, or WebP image.';
  }
  if (file.size <= 0) {
    return 'Selected image file is empty. Please choose a valid image.';
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return 'Image exceeds the 5 MB size limit. Please choose a smaller file.';
  }
  return null;
}

async function hasValidImageMagicBytes(file: File): Promise<boolean> {
  try {
    const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    if (header.length < 4) return false;
    // JPEG: FF D8 FF
    if (header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff) return true;
    // PNG: 89 50 4E 47
    if (
      header[0] === 0x89 &&
      header[1] === 0x50 &&
      header[2] === 0x4e &&
      header[3] === 0x47
    ) {
      return true;
    }
    // WebP: RIFF....WEBP
    if (
      header.length >= 12 &&
      header[0] === 0x52 &&
      header[1] === 0x49 &&
      header[2] === 0x46 &&
      header[3] === 0x46 &&
      header[8] === 0x57 &&
      header[9] === 0x45 &&
      header[10] === 0x42 &&
      header[11] === 0x50
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Failed to read image file.'));
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Validates (MIME + magic bytes + size) and uploads an image to Supabase Storage
 * (`livsync-private` with signed URLs for sensitive folders, `livsync-media` for public assets),
 * or reads locally as a Data URL in Demo Mode.
 */
export async function uploadMediaImage(
  file: File,
  options: {
    userId: string;
    folder: 'avatars' | 'listings' | 'chat' | 'verification' | 'receipts';
    isDemo?: boolean;
  }
): Promise<{ url: string | null; error: string | null }> {
  const validationError = validateImageFile(file);
  if (validationError) {
    return { url: null, error: validationError };
  }

  const validBytes = await hasValidImageMagicBytes(file);
  if (!validBytes) {
    return {
      url: null,
      error: 'Invalid image file signature. Please upload a real JPEG, PNG, or WebP file.',
    };
  }

  if (options.isDemo) {
    try {
      const dataUrl = await readFileAsDataUrl(file);
      return { url: dataUrl, error: null };
    } catch (err) {
      return {
        url: null,
        error: err instanceof Error ? err.message : 'Unable to process image.',
      };
    }
  }

  try {
    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const safeExt = ['jpg', 'jpeg', 'png', 'webp'].includes(ext) ? ext : 'jpg';
    const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const path = `${options.userId}/${options.folder}/${uniqueSuffix}.${safeExt}`;
    const isPrivate = PRIVATE_FOLDERS.has(options.folder);
    const bucket = isPrivate ? 'livsync-private' : 'livsync-media';

    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(path, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: file.type,
      });

    if (uploadError) {
      return { url: null, error: `Upload failed: ${uploadError.message}` };
    }

    if (isPrivate) {
      const { data: signed, error: signErr } = await supabase.storage
        .from(bucket)
        .createSignedUrl(path, SIGNED_URL_TTL_SECONDS);
      if (signErr || !signed?.signedUrl) {
        return { url: null, error: signErr?.message || 'Unable to generate signed media URL.' };
      }
      return { url: signed.signedUrl, error: null };
    }

    const { data } = supabase.storage.from(bucket).getPublicUrl(path);
    return { url: data.publicUrl, error: null };
  } catch (err) {
    return {
      url: null,
      error:
        err instanceof Error
          ? `Image upload failed: ${err.message}`
          : 'Unable to upload image to storage.',
    };
  }
}
