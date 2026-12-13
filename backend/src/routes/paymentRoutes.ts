
import { Router } from 'express';

import { PaymentController } from '../controllers/paymentController';
import { requireAuth } from '../middleware/requireAuth';
import {
  validate,
  validateParams,
} from '../middleware/validateMiddleware';

import {
  createPaymentSchema,
  paymentIdParamsSchema,
} from '../validators/paymentValidator';

const router = Router();

// All payment routes require authentication
router.use(requireAuth);

// Get customers with pending invoices
router.get(
  '/customers-with-pending-invoices',
  PaymentController.getCustomersWithPendingInvoices
);

// Get all payments
router.get(
  '/',
  PaymentController.getAll
);

// Get pending invoices for a customer
router.get(
  '/pending-invoices',
  PaymentController.getPendingInvoices
);

// Create payment
router.post(
  '/',
  validate(createPaymentSchema),
  PaymentController.create
);

// Get payment details
router.get(
  '/:id',
  validateParams(paymentIdParamsSchema),
  PaymentController.getById
);

export default router;
