import { supabase } from '@/lib/supabase';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return 'Unsupported image format. Please choose a JPEG, PNG, or WebP image.';
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return 'Image exceeds the 5 MB size limit. Please choose a smaller file.';
  }
  return null;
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
 * Validates and uploads an image to Supabase Storage (`livsync-media` bucket)
 * for live accounts, or reads locally as a Data URL in Demo Mode.
 */
export async function uploadMediaImage(
  file: File,
  options: { userId: string; folder: 'avatars' | 'listings' | 'chat'; isDemo?: boolean }
): Promise<{ url: string | null; error: string | null }> {
  const validationError = validateImageFile(file);
  if (validationError) {
    return { url: null, error: validationError };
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
    const path = `${options.userId}/${options.folder}/${Date.now()}.${safeExt}`;

    const { error: uploadError } = await supabase.storage
      .from('livsync-media')
      .upload(path, file, {
        cacheControl: '3600',
        upsert: true,
        contentType: file.type,
      });

    if (uploadError) {
      return { url: null, error: `Upload failed: ${uploadError.message}` };
    }

    const { data } = supabase.storage.from('livsync-media').getPublicUrl(path);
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
