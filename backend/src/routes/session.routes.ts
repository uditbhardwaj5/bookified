import { Router } from 'express';
import {
  startVoiceSession,
  updateSessionMessages,
  endVoiceSession,
  getBookConversations,
} from '../controllers/session.controller';
import { requireAuth } from '../middlewares/auth.middleware';

const router = Router();

router.post('/start', requireAuth, startVoiceSession);
router.put('/:id/messages', requireAuth, updateSessionMessages);
router.post('/:id/end', requireAuth, endVoiceSession);
router.get('/book/:bookId', requireAuth, getBookConversations);

export default router;
