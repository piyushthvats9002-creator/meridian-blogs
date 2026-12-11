import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { createCloudinaryUploadSignature } from '@/lib/cloudinary';

export async function POST() {
  try {
    await requireAdmin();
    const signed = createCloudinaryUploadSignature();
    if (!signed.configured) {
      return NextResponse.json(signed, { status: 503 });
    }
    return NextResponse.json(signed);
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Unauthorized' }, { status: err.status || 500 });
  }
}
