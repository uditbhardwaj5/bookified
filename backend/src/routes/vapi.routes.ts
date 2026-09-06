import { Router } from 'express';
import { getVapiConfig, searchBookWebhook } from '../controllers/vapi.controller';
import { optionalAuth } from '../middlewares/auth.middleware';

const router = Router();

router.get('/config', optionalAuth, getVapiConfig);
router.post('/search-book', searchBookWebhook);

export default router;
