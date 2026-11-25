import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    service: 'discussly-app',
    instance: process.env.INSTANCE_NAME || 'standalone',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  }, {
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'X-App-Instance': process.env.INSTANCE_NAME || 'standalone',
    }
  });
}
