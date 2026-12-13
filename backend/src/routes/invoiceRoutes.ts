import { Router } from 'express';

import { InvoiceController } from '../controllers/invoiceController';
import { requireAuth } from '../middleware/requireAuth';
import {
  validate,
  validateParams,
} from '../middleware/validateMiddleware';

import {
  createInvoiceSchema,
  invoiceIdParamsSchema,
  createDirectInvoiceSchema,
} from '../validators/invoiceValidator';

const router = Router();

router.use(requireAuth);

router.get('/', InvoiceController.getAll);

router.get(
  '/accepted-quotations',
  InvoiceController.getAcceptedQuotations,
);

router.post(
  '/',
  validate(createInvoiceSchema),
  InvoiceController.create,
);

router.post(
  '/direct',
  validate(createDirectInvoiceSchema),
  InvoiceController.createDirect,
);

router.get(
  '/:id/pdf',
  validateParams(invoiceIdParamsSchema),
  InvoiceController.generatePDF,
);

router.get(
  '/:id',
  validateParams(invoiceIdParamsSchema),
  InvoiceController.getById,
);

router.delete(
  '/:id',
  validateParams(invoiceIdParamsSchema),
  InvoiceController.delete,
);

router.patch(
  '/:id/issue',
  validateParams(invoiceIdParamsSchema),
  InvoiceController.issue,
);

export default router;