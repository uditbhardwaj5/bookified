import { Router } from 'express';
import { handleFileUpload, multerUpload } from '../controllers/upload.controller';
import { requireAuth } from '../middlewares/auth.middleware';

const router = Router();

router.post('/', requireAuth, multerUpload.single('file'), handleFileUpload);

export default router;
