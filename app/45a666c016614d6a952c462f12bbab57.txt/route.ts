import { NextResponse } from 'next/server'

export async function GET() {
  return new NextResponse('45a666c016614d6a952c462f12bbab57', {
    status: 200,
    headers: {
      'Content-Type': 'text/plain',
    },
  })
}
