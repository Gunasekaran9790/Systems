
import type { Request, Response } from 'express';
import { ReportModel } from '../models/reportModel';

export class ReportController {
  static async getQuotationReport(req: Request, res: Response) {
    try {
      const result = await ReportModel.getQuotationReport({
        from_date: req.query.from_date as string,
        to_date: req.query.to_date as string,
        customer_id: req.query.customer_id
          ? Number(req.query.customer_id)
          : undefined,
        search: req.query.search as string,
        status: req.query.status as string,
        page: Number(req.query.page) || 1,
        limit: Number(req.query.limit) || 10,
      });

      return res.status(200).json({
        success: true,
        message: 'Quotation report retrieved successfully',
        ...result,
      });
    // } catch (error) {
    //   console.error('Quotation report error:', error);
    //   return res.status(500).json({
    //     success: false,
    //     message: 'Failed to retrieve quotation report',
    //   });
    // }
    } catch (error) {
        console.error('QUOTATION REPORT ERROR:', error);

        return res.status(500).json({
            success: false,
            message: error instanceof Error
            ? error.message
            : String(error),
        });
    }
  }

  static async getInvoiceReport(req: Request, res: Response) {
    try {
      const result = await ReportModel.getInvoiceReport({
        from_date: req.query.from_date as string,
        to_date: req.query.to_date as string,
        customer_id: req.query.customer_id
          ? Number(req.query.customer_id)
          : undefined,
        search: req.query.search as string,
        status: req.query.status as string,
        page: Number(req.query.page) || 1,
        limit: Number(req.query.limit) || 10,
      });

      return res.status(200).json({
        success: true,
        message: 'Invoice report retrieved successfully',
        ...result,
      });
    } catch (error) {
      console.error('Invoice report error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to retrieve invoice report',
      });
    }
  }

  static async getPaymentReport(req: Request, res: Response) {
    try {
      const result = await ReportModel.getPaymentReport({
        from_date: req.query.from_date as string,
        to_date: req.query.to_date as string,
        customer_id: req.query.customer_id
          ? Number(req.query.customer_id)
          : undefined,
        search: req.query.search as string,
        payment_method: req.query.payment_method as string,
        page: Number(req.query.page) || 1,
        limit: Number(req.query.limit) || 10,
      });

      return res.status(200).json({
        success: true,
        message: 'Payment report retrieved successfully',
        ...result,
      });
    } catch (error) {
      console.error('Payment report error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to retrieve payment report',
      });
    }
  }
}
