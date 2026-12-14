import crypto from 'node:crypto';

/**
 * Generates a short-lived server-signed Cloudinary upload payload so the
 * browser can upload directly to Cloudinary without ever seeing CLOUDINARY_API_SECRET.
 */
export function createCloudinaryUploadSignature() {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  const folder = process.env.CLOUDINARY_UPLOAD_FOLDER?.trim() || 'BlogSlot-Editorial';

  if (!cloudName || !apiKey || !apiSecret) {
    return {
      configured: false,
      error:
        'Cloudinary is not configured. Add NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in .env.local, or paste an image HTTPS URL directly.',
    };
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const paramsToSign = `folder=${folder}&timestamp=${timestamp}`;
  const signature = crypto
    .createHash('sha1')
    .update(`${paramsToSign}${apiSecret}`)
    .digest('hex');

  return {
    configured: true,
    cloudName,
    apiKey,
    folder,
    timestamp,
    signature,
    uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
  };
}
