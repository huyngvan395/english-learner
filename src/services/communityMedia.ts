import { isSupabaseConfigured, supabase } from '../lib/supabase';

const MAX_DIMENSION = 1200;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5MB

async function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

export async function compressImageToWebp(file: File, maxDim = MAX_DIMENSION, quality = 0.82): Promise<Blob> {
  try {
    const img = await loadImageFromFile(file);
    let { width, height } = img;
    if (width > maxDim || height > maxDim) {
      if (width >= height) {
        height = Math.round((height * maxDim) / width);
        width = maxDim;
      } else {
        width = Math.round((width * maxDim) / height);
        height = maxDim;
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, width);
    canvas.height = Math.max(1, height);
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const webpBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((blob) => resolve(blob), 'image/webp', quality)
    );

    if (webpBlob && webpBlob.size > 0) {
      return webpBlob;
    }
    return file;
  } catch {
    return file;
  }
}

export async function uploadCommunityImage(
  file: File,
  userId?: string | null
): Promise<{ url?: string; error?: string }> {
  if (!file.type.startsWith('image/')) {
    return { error: 'Vui lòng chọn tệp hình ảnh hợp lệ (PNG, JPG, WebP, GIF).' };
  }

  if (!userId) {
    return { error: 'Bạn cần đăng nhập để tải ảnh lên cộng đồng.' };
  }

  if (!isSupabaseConfigured || !supabase) {
    return {
      error:
        'Chưa kết nối Supabase Storage. Bạn vẫn có thể chèn ảnh bằng đường dẫn URL hoặc chạy supabase/schema.sql sau khi cấu hình.',
    };
  }

  const compressed = await compressImageToWebp(file);
  if (compressed.size > MAX_UPLOAD_BYTES) {
    return { error: 'Ảnh sau khi nén vẫn vượt quá giới hạn 5MB. Vui lòng chọn ảnh nhỏ hơn.' };
  }

  const ext = compressed.type === 'image/webp' ? 'webp' : file.name.split('.').pop() || 'png';
  const rand = Math.random().toString(36).slice(2, 8);
  const path = `${userId}/${Date.now()}-${rand}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('community-media')
    .upload(path, compressed, {
      contentType: compressed.type || 'image/webp',
      cacheControl: '31536000',
      upsert: false,
    });

  if (uploadError) {
    const msg = uploadError.message.toLowerCase();
    if (msg.includes('bucket') || msg.includes('not found') || msg.includes('row-level security')) {
      return {
        error:
          'Bucket lưu ảnh "community-media" chưa được khởi tạo trên Supabase. Hãy chạy file supabase/schema.sql trong Supabase SQL Editor rồi thử lại.',
      };
    }
    return { error: `Không thể tải ảnh lên: ${uploadError.message}` };
  }

  const { data } = supabase.storage.from('community-media').getPublicUrl(path);
  if (!data?.publicUrl) {
    return { error: 'Không lấy được đường dẫn ảnh sau khi tải lên.' };
  }
  return { url: data.publicUrl };
}
