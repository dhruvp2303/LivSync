import { supabase } from '@/lib/supabase';
import { decryptAttachmentBytes, encryptAttachmentBytes } from '@/utils/e2eeCrypto';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_AUDIO_BYTES = 15 * 1024 * 1024; // 15 MB
const MAX_VIDEO_BYTES = 25 * 1024 * 1024; // 25 MB
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const ALLOWED_AUDIO_TYPES = ['audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/ogg', 'audio/webm', 'audio/wav'];
const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];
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

async function optimizeImageToWebP(file: File): Promise<File> {
  if (
    typeof document === 'undefined' ||
    typeof createImageBitmap !== 'function' ||
    file.type === 'image/webp'
  ) {
    return file;
  }

  try {
    const bitmap = await createImageBitmap(file);
    const maxDim = 1600;
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bitmap.close();
      return file;
    }
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/webp', 0.84)
    );
    if (!blob || blob.size >= file.size) return file;

    const baseName = file.name.replace(/\.[^.]+$/, '') || 'upload';
    return new File([blob], `${baseName}.webp`, { type: 'image/webp' });
  } catch {
    return file;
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
    const optimizedFile = await optimizeImageToWebP(file);
    const ext = optimizedFile.name.split('.').pop()?.toLowerCase() || 'jpg';
    const safeExt = ['jpg', 'jpeg', 'png', 'webp'].includes(ext) ? ext : 'jpg';
    const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const path = `${options.userId}/${options.folder}/${uniqueSuffix}.${safeExt}`;
    const isPrivate = PRIVATE_FOLDERS.has(options.folder);
    const bucket = isPrivate ? 'livsync-private' : 'livsync-media';

    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(path, optimizedFile, {
        cacheControl: '31536000',
        upsert: false,
        contentType: optimizedFile.type,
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

export interface ChatAttachmentUploadResult {
  url: string | null;
  attachmentType?: 'image' | 'audio' | 'video';
  attachmentMime?: string;
  attachmentSize?: number;
  encryptedAttachmentMeta?: {
    keyB64: string;
    ivB64: string;
    mime: string;
    size: number;
  };
  error: string | null;
}

export function classifyChatAttachment(file: File): {
  type: 'image' | 'audio' | 'video' | null;
  error: string | null;
} {
  if (file.size <= 0) {
    return { type: null, error: 'Selected file is empty.' };
  }
  if (ALLOWED_IMAGE_TYPES.includes(file.type)) {
    if (file.size > MAX_IMAGE_BYTES) {
      return { type: null, error: 'Image exceeds the 5 MB limit.' };
    }
    return { type: 'image', error: null };
  }
  if (ALLOWED_AUDIO_TYPES.includes(file.type)) {
    if (file.size > MAX_AUDIO_BYTES) {
      return { type: null, error: 'Audio exceeds the 15 MB limit.' };
    }
    return { type: 'audio', error: null };
  }
  if (ALLOWED_VIDEO_TYPES.includes(file.type)) {
    if (file.size > MAX_VIDEO_BYTES) {
      return { type: null, error: 'Video exceeds the 25 MB limit.' };
    }
    return { type: 'video', error: null };
  }
  return {
    type: null,
    error: 'Unsupported attachment format. Allowed: JPEG/PNG/WebP images, MP3/OGG/WAV/M4A audio, MP4/WebM video.',
  };
}

export async function uploadChatAttachment(
  file: File,
  options: {
    userId: string;
    isDemo?: boolean;
    encrypt?: boolean;
  }
): Promise<ChatAttachmentUploadResult> {
  const { type, error: classifyError } = classifyChatAttachment(file);
  if (classifyError || !type) {
    return { url: null, error: classifyError || 'Invalid attachment.' };
  }

  if (type === 'image' && !(await hasValidImageMagicBytes(file))) {
    return { url: null, error: 'Invalid image file signature.' };
  }

  if (options.isDemo) {
    try {
      const dataUrl = await readFileAsDataUrl(file);
      return {
        url: dataUrl,
        attachmentType: type,
        attachmentMime: file.type,
        attachmentSize: file.size,
        error: null,
      };
    } catch (err) {
      return {
        url: null,
        error: err instanceof Error ? err.message : 'Unable to read attachment.',
      };
    }
  }

  try {
    const preparedFile = type === 'image' ? await optimizeImageToWebP(file) : file;
    const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    if (options.encrypt) {
      const plainBytes = await preparedFile.arrayBuffer();
      const { encryptedBlob, keyB64, ivB64 } = await encryptAttachmentBytes(plainBytes);
      const path = `${options.userId}/chat/${uniqueSuffix}.enc`;
      const { error: uploadError } = await supabase.storage
        .from('livsync-private')
        .upload(path, encryptedBlob, {
          cacheControl: '31536000',
          upsert: false,
          contentType: 'application/octet-stream',
        });

      if (uploadError) {
        return { url: null, error: `Encrypted upload failed: ${uploadError.message}` };
      }

      const { data: signed, error: signErr } = await supabase.storage
        .from('livsync-private')
        .createSignedUrl(path, SIGNED_URL_TTL_SECONDS);

      if (signErr || !signed?.signedUrl) {
        return { url: null, error: signErr?.message || 'Unable to generate signed URL.' };
      }

      return {
        url: signed.signedUrl,
        attachmentType: type,
        attachmentMime: preparedFile.type,
        attachmentSize: preparedFile.size,
        encryptedAttachmentMeta: {
          keyB64,
          ivB64,
          mime: preparedFile.type,
          size: preparedFile.size,
        },
        error: null,
      };
    }

    const ext = preparedFile.name.split('.').pop()?.toLowerCase() || 'bin';
    const safeExt = ext.replace(/[^a-z0-9]/g, '').slice(0, 8) || 'bin';
    const path = `${options.userId}/chat/${uniqueSuffix}.${safeExt}`;

    const { error: uploadError } = await supabase.storage
      .from('livsync-private')
      .upload(path, preparedFile, {
        cacheControl: '31536000',
        upsert: false,
        contentType: preparedFile.type,
      });

    if (uploadError) {
      return { url: null, error: `Upload failed: ${uploadError.message}` };
    }

    const { data: signed, error: signErr } = await supabase.storage
      .from('livsync-private')
      .createSignedUrl(path, SIGNED_URL_TTL_SECONDS);
    if (signErr || !signed?.signedUrl) {
      return { url: null, error: signErr?.message || 'Unable to generate signed URL.' };
    }

    return {
      url: signed.signedUrl,
      attachmentType: type,
      attachmentMime: preparedFile.type,
      attachmentSize: preparedFile.size,
      error: null,
    };
  } catch (err) {
    return {
      url: null,
      error: err instanceof Error ? err.message : 'Unable to upload attachment.',
    };
  }
}

export async function decryptChatAttachmentToObjectUrl(
  url: string,
  meta: { keyB64: string; ivB64: string; mime: string }
): Promise<string | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const encryptedBytes = await res.arrayBuffer();
    const decryptedBlob = await decryptAttachmentBytes(
      encryptedBytes,
      meta.keyB64,
      meta.ivB64,
      meta.mime
    );
    return URL.createObjectURL(decryptedBlob);
  } catch {
    return null;
  }
}
