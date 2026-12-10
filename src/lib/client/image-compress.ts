export interface CompressedImage {
  dataUrl: string;
  mimeType: "image/jpeg" | "image/webp";
  width: number;
  height: number;
  originalBytes: number;
  compressedBytes: number;
}

export async function compressImageFile(
  file: File,
  maxDimension: number = 1024,
  quality: number = 0.78
): Promise<CompressedImage> {
  const originalBytes = file.size;

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not decode uploaded image"));
      el.src = bitmapUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas context unavailable");
    }
    ctx.drawImage(img, 0, 0, width, height);

    const dataUrl = canvas.toDataURL("image/jpeg", quality);
    const compressedBytes = Math.round((dataUrl.length * 3) / 4);

    return {
      dataUrl,
      mimeType: "image/jpeg",
      width,
      height,
      originalBytes,
      compressedBytes,
    };
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}
