'use client';

export async function resizeImage(file: File, profile = false): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
    throw new Error('Choose a JPEG, PNG or WebP image.');
  if (file.size > 10 * 1024 * 1024) throw new Error('Choose an image smaller than 10 MB.');
  const bitmap = await createImageBitmap(file);
  try {
    if (bitmap.width * bitmap.height > 16_000_000)
      throw new Error('Choose an image under 16 megapixels.');
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    canvas.width = profile ? 512 : Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = profile ? 512 : Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Your browser could not process this image.');
    if (profile) {
      const side = Math.min(bitmap.width, bitmap.height);
      context.drawImage(
        bitmap,
        (bitmap.width - side) / 2,
        (bitmap.height - side) / 2,
        side,
        side,
        0,
        0,
        512,
        512,
      );
    } else context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.86, 0.75, 0.65, 0.55]) {
      const data = canvas.toDataURL('image/jpeg', quality);
      if ((data.length - data.indexOf(',') - 1) * 0.75 <= 700_000) return data;
    }
    throw new Error('This image is too large after compression. Choose a smaller image.');
  } finally {
    bitmap.close();
  }
}
