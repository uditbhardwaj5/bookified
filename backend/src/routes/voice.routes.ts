import { Router } from 'express';
import { getVoicePreview } from '../controllers/voice.controller';

const router = Router();

router.get('/preview', getVoicePreview);

export default router;
