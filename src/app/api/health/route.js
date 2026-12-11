import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getServiceStatus } from '@/lib/env';

export async function GET() {
  let databaseReachable = false;
  try {
    await prisma.$queryRaw`SELECT 1`;
    databaseReachable = true;
  } catch {
    databaseReachable = false;
  }

  return NextResponse.json({
    status: databaseReachable ? 'ok' : 'degraded',
    databaseReachable,
    services: getServiceStatus(),
    timestamp: new Date().toISOString(),
  });
}
