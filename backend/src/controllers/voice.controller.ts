import { Request, Response } from 'express';
import { voiceOptions } from '../config/constants';
import path from 'path';
import fs from 'fs';

export const getVoicePreview = (req: Request, res: Response): void => {
  const voiceKey = req.query.voice as string;

  if (!voiceKey || !(voiceKey in voiceOptions)) {
    res.status(400).json({ success: false, error: 'Invalid or missing voice parameter' });
    return;
  }

  const voicesDir = path.join(__dirname, '../../public/voices');
  const filePath = path.join(voicesDir, `${voiceKey}.mp3`);

  if (fs.existsSync(filePath)) {
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    fs.createReadStream(filePath).pipe(res);
  } else {
    res.status(404).json({
      success: false,
      error: `Voice audio file for '${voiceKey}' not found`,
    });
  }
};
