
import type { Request, Response } from 'express';
import { PaymentModel } from '../models/paymentModel';

export class PaymentController {
  // =========================================
  // CREATE PAYMENT
  // POST /api/v1/payments
  // =========================================

  static async create(req: Request, res: Response) {
    try {
      // const userId = (req as any).user?.id;
      const userId = req.session.userId;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Please login to continue',
        });
      }

      const {
        customer_id,
        payment_date,
        amount,
        payment_method,
        reference_no,
        notes,
        allocations,
      } = req.body;

      const result = await PaymentModel.create({
        customer_id: Number(customer_id),
        payment_date,
        amount,
        payment_method,
        reference_no,
        notes,
        allocations: allocations || [],
        created_by: Number(userId),
      });

      return res.status(201).json({
        success: true,
        message: 'Payment created successfully',
        data: result,
      });
    } catch (error: any) {
      console.error('Create payment error:', error);

      return res.status(400).json({
        success: false,
        message: error.message || 'Failed to create payment',
      });
    }
  }

  // =========================================
  // GET ALL PAYMENTS
  // GET /api/v1/payments
  // =========================================

  static async getAll(req: Request, res: Response) {
    try {
      const page = Math.max(
        1,
        Number(req.query.page) || 1
      );

      const limit = Math.min(
        100,
        Math.max(1, Number(req.query.limit) || 10)
      );

      const filters = {
        page,
        limit,
        customer_id: req.query.customer_id
          ? Number(req.query.customer_id)
          : undefined,
        search: req.query.search
          ? String(req.query.search).trim()
          : undefined,
        from_date: req.query.from_date
          ? String(req.query.from_date)
          : undefined,
        to_date: req.query.to_date
          ? String(req.query.to_date)
          : undefined,
      };

      const result = await PaymentModel.getAll(filters);

      return res.status(200).json({
        success: true,
        message: 'Payments retrieved successfully',
        ...result,
      });
    } catch (error: any) {
      console.error('Get payments error:', error);

      return res.status(500).json({
        success: false,
        message: 'Failed to retrieve payments',
      });
    }
  }

  // =========================================
  // GET PENDING INVOICES
  // GET /api/v1/payments/pending-invoices
  // =========================================

  static async getPendingInvoices(req: Request, res: Response) {
    try {
      const customerId = Number(req.query.customer_id);

      if (!customerId || !Number.isInteger(customerId)) {
        return res.status(400).json({
          success: false,
          message: 'Valid customer_id is required',
        });
      }

      const page = Math.max(
        1,
        Number(req.query.page) || 1
      );

      const limit = Math.min(
        100,
        Math.max(1, Number(req.query.limit) || 10)
      );

      const search = req.query.search
        ? String(req.query.search).trim()
        : undefined;

      const result = await PaymentModel.getPendingInvoices(
        customerId,
        page,
        limit,
        search
      );

      return res.status(200).json({
        success: true,
        message: 'Pending invoices retrieved successfully',
        ...result,
      });
    } catch (error: any) {
      console.error('Get pending invoices error:', error);

      return res.status(500).json({
        success: false,
        message: 'Failed to retrieve pending invoices',
      });
    }
  }

  // =========================================
  // GET PAYMENT BY ID
  // GET /api/v1/payments/:id
  // =========================================

  static async getById(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);

      if (!id || !Number.isInteger(id)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid payment ID',
        });
      }

      const payment = await PaymentModel.getById(id);

      if (!payment) {
        return res.status(404).json({
          success: false,
          message: 'Payment not found',
        });
      }

      return res.status(200).json({
        success: true,
        message: 'Payment retrieved successfully',
        data: payment,
      });
    } catch (error: any) {
      console.error('Get payment details error:', error);

      return res.status(500).json({
        success: false,
        message: 'Failed to retrieve payment details',
      });
    }
  }

  /* Get customer based on the invoice pending amount */
  static async getCustomersWithPendingInvoices(
    req: Request,
    res: Response
  ) {
    try {
      const customers =
        await PaymentModel.getCustomersWithPendingInvoices();

      return res.json({
        success: true,
        data: customers,
      });
    } catch (error) {
      console.error('Get customers with pending invoices error:', error);

      return res.status(500).json({
        success: false,
        message: 'Failed to load customers with pending invoices',
      });
    }
  }

}
