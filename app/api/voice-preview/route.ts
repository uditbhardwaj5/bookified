import { NextRequest, NextResponse } from 'next/server';
import { voiceOptions } from '@/lib/constants';
import fs from 'fs';
import path from 'path';

export async function GET(req: NextRequest) {
    const { searchParams } = new URL(req.url);
    const voiceKey = searchParams.get('voice');

    if (!voiceKey || !(voiceKey in voiceOptions)) {
        return NextResponse.json({ error: 'Invalid voice key' }, { status: 400 });
    }

    const publicVoicesDir = path.join(process.cwd(), 'public', 'voices');
    const cachedFilePath = path.join(publicVoicesDir, `${voiceKey}.mp3`);

    if (fs.existsSync(cachedFilePath)) {
        try {
            const fileBuffer = fs.readFileSync(cachedFilePath);
            return new NextResponse(fileBuffer, {
                headers: {
                    'Content-Type': 'audio/mpeg',
                    'Content-Length': fileBuffer.length.toString(),
                    'Cache-Control': 'public, max-age=31536000, immutable',
                },
            });
        } catch (err) {
            console.error('Error reading voice audio file:', err);
        }
    }

    // Fallback redirect to public asset
    return NextResponse.redirect(new URL(`/voices/${voiceKey}.mp3`, req.url));
}
