const SUPPORTED_TYPES = ["image/png", "image/jpeg", "image/jpg", "image/gif", "image/webp"];
const MAX_SIZE = 5 * 1024 * 1024; // 5MB
const MAX_IMAGES = 5;

export function isSupportedImageType(type: string): boolean {
  return SUPPORTED_TYPES.includes(type);
}

export function validateImages(files: File[]): { valid: File[]; error?: string } {
  if (files.length > MAX_IMAGES) {
    return { valid: [], error: \`You can only upload up to \${MAX_IMAGES} images at a time.\` };
  }

  const unsupported = files.find((f) => !isSupportedImageType(f.type));
  if (unsupported) {
    return {
      valid: [],
      error: "That file type doesn't work here. Try a PNG, JPG, or WebP image.",
    };
  }

  return { valid: files };
}

export async function compressImage(file: File): Promise<File> {
  if (file.size <= MAX_SIZE) return file;

  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(url);

      const canvas = document.createElement("canvas");
      let { width, height } = img;

      // Scale down to reduce file size
      const scale = Math.sqrt(MAX_SIZE / file.size);
      width = Math.round(width * scale);
      height = Math.round(height * scale);

      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(file);
            return;
          }
          resolve(new File([blob], file.name, { type: "image/jpeg" }));
        },
        "image/jpeg",
        0.8
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };

    img.src = url;
  });
}

export async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      // Remove data URL prefix to get raw base64
      const base64 = result.split(",")[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export async function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export async function processImages(
  files: File[]
): Promise<{ blocks: { type: "image"; source: { type: "base64"; media_type: string; data: string } }[]; dataUrls: string[] }> {
  const blocks: { type: "image"; source: { type: "base64"; media_type: string; data: string } }[] = [];
  const dataUrls: string[] = [];

  for (const file of files) {
    const processed = file.size > MAX_SIZE ? await compressImage(file) : file;
    const base64 = await fileToBase64(processed);
    const dataUrl = await fileToDataUrl(processed);

    blocks.push({
      type: "image",
      source: {
        type: "base64",
        media_type: processed.type,
        data: base64,
      },
    });
    dataUrls.push(dataUrl);
  }

  return { blocks, dataUrls };
}
