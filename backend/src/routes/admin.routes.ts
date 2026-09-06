import { Router } from 'express';
import { requireAuth, requireAdmin } from '../middlewares/auth.middleware';
import {
  getAllUsers,
  createAdminUser,
  updateUserRole,
  deleteUser,
} from '../controllers/admin.controller';

const router = Router();

// All routes require valid auth and admin role
router.use(requireAuth);
router.use(requireAdmin);

router.get('/users', getAllUsers);
router.post('/users', createAdminUser);
router.patch('/users/:id/role', updateUserRole);
router.delete('/users/:id', deleteUser);

export default router;
