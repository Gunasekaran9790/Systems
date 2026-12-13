
import { Router } from 'express';
import { ReportController } from '../controllers/reportController';
import { requireAuth } from '../middleware/requireAuth';

const router = Router();

router.use(requireAuth);

// Quotation report
router.get('/quotations', ReportController.getQuotationReport);

// Invoice report
router.get('/invoices', ReportController.getInvoiceReport);

// Payment report
router.get('/payments', ReportController.getPaymentReport);

export default router;
