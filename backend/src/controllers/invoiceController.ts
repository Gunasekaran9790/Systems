import type { Request, Response } from 'express';
import { InvoiceModel } from '../models/invoiceModel';
import { InvoicePDFService } from '../utils/invoicePdfService';

export class InvoiceController {
  static async getAll(req: Request, res: Response) {
    try {
      const invoices = await InvoiceModel.getAll();

      return res.json({
        success: true,
        data: invoices,
      });
    } catch (error) {
      console.error('Get invoices error:', error);

      return res.status(500).json({
        success: false,
        message: 'Unable to fetch invoices',
      });
    }
  }

  static async getAcceptedQuotations(
    req: Request,
    res: Response,
  ) {
    try {
      const quotations = await InvoiceModel.getAcceptedQuotations();

      return res.json({
        success: true,
        data: quotations,
      });
    } catch (error) {
      console.error('Get accepted quotations error:', error);

      return res.status(500).json({
        success: false,
        message: 'Unable to fetch accepted quotations',
      });
    }
  }

  static async getById(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const invoice = await InvoiceModel.getById(id);

      if (!invoice) {
        return res.status(404).json({
          success: false,
          message: 'Invoice not found',
        });
      }

      return res.json({
        success: true,
        data: invoice,
      });
    } catch (error) {
      console.error('Get invoice error:', error);

      return res.status(500).json({
        success: false,
        message: 'Unable to fetch invoice',
      });
    }
  }

  static async create(req: Request, res: Response) {
    try {
      const userId = req.session.userId;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Please log in to continue',
        });
      }

      const invoice = await InvoiceModel.create(
        req.body,
        Number(userId),
      );

      return res.status(201).json({
        success: true,
        message: 'Invoice created successfully',
        data: invoice,
      });
    } catch (error) {
      console.error('Create invoice error:', error);

      const message =
        error instanceof Error
          ? error.message
          : 'Unable to create invoice';

      const statusCode =
        message.includes('not found') ||
        message.includes('already exists') ||
        message.includes('only be created') ||
        message.includes('no items') ||
        message.includes('invalid') ||
        message.includes('configure')
          ? 400
          : 500;

      return res.status(statusCode).json({
        success: false,
        message,
      });
    }
  }

  static async delete(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);

      const deleted = await InvoiceModel.delete(id);

      return res.json({
        success: true,
        message: `Invoice ${deleted.invoice_no} deleted successfully`,
        data: deleted,
      });
    } catch (error) {
      console.error('Delete invoice error:', error);

      const message =
        error instanceof Error
          ? error.message
          : 'Unable to delete invoice';

      const statusCode =
        message === 'Invoice not found' ||
        message === 'Only draft invoices can be deleted'
          ? 400
          : 500;

      return res.status(statusCode).json({
        success: false,
        message,
      });
    }
  }

  static async issue(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);

      const invoice = await InvoiceModel.issue(id);

      return res.json({
        success: true,
        message: `Invoice ${invoice.invoice_no} issued successfully`,
        data: invoice,
      });
    } catch (error) {
      console.error('Issue invoice error:', error);

      const message =
        error instanceof Error
          ? error.message
          : 'Unable to issue invoice';

      const statusCode =
        message === 'Invoice not found' ||
        message === 'Only draft invoices can be issued'
          ? 400
          : 500;

      return res.status(statusCode).json({
        success: false,
        message,
      });
    }
  }

  static async generatePDF(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const invoice = await InvoiceModel.getById(id);

      if (!invoice) {
        return res.status(404).json({
          success: false,
          message: 'Invoice not found',
        });
      }

      const pdf = await InvoicePDFService.generate(invoice);

      const download = req.query.download === 'true';
      const filename = `invoice-${invoice.invoice_no}.pdf`;

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `${download ? 'attachment' : 'inline'}; filename="${filename}"`,
      );

      return res.send(pdf);
    } catch (error) {
      console.error('Generate invoice PDF error:', error);

      return res.status(500).json({
        success: false,
        message: 'Unable to generate invoice PDF',
      });
    }
  }

  //Direct Invoice Creation
  // Direct Invoice Creation
  static async createDirect(
    req: Request,
    res: Response,
  ) {
    try {
      const userId = req.session.userId;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Please login to continue.',
        });
      }

      const invoice = await InvoiceModel.createDirect(
        req.body,
        Number(userId),
      );

      return res.status(201).json({
        success: true,
        message: 'Direct invoice created successfully.',
        data: invoice,
      });
    } catch (error) {
      console.error('Create direct invoice error:', error);

      const message =
        error instanceof Error
          ? error.message
          : 'Failed to create direct invoice.';

      const statusCode =
        message.includes('not found') ||
        message.includes('invalid') ||
        message.includes('configure') ||
        message.includes('cannot') ||
        message.includes('must') ||
        message.includes('already exists')
          ? 400
          : 500;

      return res.status(statusCode).json({
        success: false,
        message,
      });
    }
  }


}