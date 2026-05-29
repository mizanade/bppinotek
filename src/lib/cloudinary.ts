import { v2 as cloudinary, type UploadApiResponse } from "cloudinary";
import { randomUUID } from "crypto";

export const MAX_IMAGE_FILE_SIZE = 5 * 1024 * 1024;

export const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export function ensureCloudinaryConfig() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Cloudinary environment variables belum lengkap");
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });
}

export function validateImageFile(file: File) {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return {
      valid: false,
      message: "Format file tidak didukung. Gunakan JPG, PNG, atau WEBP.",
    };
  }

  if (file.size > MAX_IMAGE_FILE_SIZE) {
    return {
      valid: false,
      message: "Ukuran file terlalu besar. Maksimal 5MB.",
    };
  }

  return {
    valid: true,
    message: "OK",
  };
}

export function uploadBufferToCloudinary(buffer: Buffer, fileName: string) {
  ensureCloudinaryConfig();

  return new Promise<UploadApiResponse>((resolve, reject) => {
    const publicId = `${Date.now()}-${randomUUID()}-${fileName}`
      .toLowerCase()
      .replace(/[^a-z0-9.-]+/g, "-")
      .replace(/^-+|-+$/g, "");

    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "inotekbpp/products",
        public_id: publicId,
        resource_type: "image",
        overwrite: false,
      },
      (error, result) => {
        if (error) {
          reject(error);
          return;
        }

        if (!result) {
          reject(new Error("Cloudinary tidak mengembalikan result"));
          return;
        }

        resolve(result);
      }
    );

    stream.end(buffer);
  });
}
