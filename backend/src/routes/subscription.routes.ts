import { Router } from 'express';
import {
  getPlans,
  getCurrentSubscription,
  createRazorpayOrder,
  verifyRazorpayPayment,
  getPaymentHistory,
  updatePlan,
  cancelSubscription,
} from '../controllers/subscription.controller';
import { requireAuth, optionalAuth } from '../middlewares/auth.middleware';

const router = Router();

// Public / Optional Auth
router.get('/plans', optionalAuth, getPlans);

// Protected Auth Routes
router.get('/current', requireAuth, getCurrentSubscription);
router.post('/create-order', requireAuth, createRazorpayOrder);
router.post('/verify-payment', requireAuth, verifyRazorpayPayment);
router.get('/payments', requireAuth, getPaymentHistory);
router.post('/update-plan', requireAuth, updatePlan);
router.post('/cancel', requireAuth, cancelSubscription);

export default router;
