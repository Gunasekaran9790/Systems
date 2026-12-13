
import { ResultSetHeader, RowDataPacket, PoolConnection, } from 'mysql2/promise';
import Decimal from 'decimal.js';
import { randomUUID } from 'crypto';
import pool from '../config/db';
import { getNextDocumentNumber } from '../utils/documentSequence';

type PaymentAllocationInput = {
  invoice_id: number;
  amount: number;
};

type CreatePaymentInput = {
  customer_id: number;
  payment_date: string;
  amount: number;
  payment_method: string;
  reference_no?: string | null;
  notes?: string | null;
  allocations: PaymentAllocationInput[];
  created_by: number;
};

const money = (value: string | number) =>
  new Decimal(value || 0).toDecimalPlaces(2);

export class PaymentModel {
  // =========================================
  // CREATE PAYMENT
  // =========================================

  static async create(data: CreatePaymentInput) {
    const connection = await pool.getConnection();

    try {
      await connection.beginTransaction();

      // Validate payment amount
      const paymentAmount = money(data.amount);

      if (!paymentAmount.isFinite() || paymentAmount.lte(0)) {
        throw new Error('Payment amount must be greater than zero');
      }

      if (!data.allocations || !Array.isArray(data.allocations)) {
        throw new Error('Invalid payment allocations');
      }

      // Validate duplicate invoice allocations
      const invoiceIds = data.allocations.map(
        (item) => Number(item.invoice_id)
      );

      if (new Set(invoiceIds).size !== invoiceIds.length) {
        throw new Error('Duplicate invoice allocations are not allowed');
      }

      // Lock customer
      const [customerRows] = await connection.query<RowDataPacket[]>(
        `SELECT id
         FROM customers
         WHERE id = ?
         FOR UPDATE`,
        [data.customer_id]
      );

      if (!customerRows.length) {
        throw new Error('Customer not found');
      }

      // Calculate allocated amount
      const allocatedTotal = data.allocations.reduce(
        (sum, item) => sum.plus(money(item.amount)),
        new Decimal(0)
      );

      if (allocatedTotal.gt(paymentAmount)) {
        throw new Error('Allocations exceed payment amount');
      }

      // Validate allocations
      for (const allocation of data.allocations) {
        const allocationAmount = money(allocation.amount);

        if (!allocationAmount.isFinite() || allocationAmount.lte(0)) {
          throw new Error('Allocation amount must be greater than zero');
        }
      }

      // Lock invoices in ascending order to reduce deadlocks
      const sortedInvoiceIds = [...invoiceIds].sort((a, b) => a - b);

      const invoiceMap = new Map<number, RowDataPacket>();

      for (const invoiceId of sortedInvoiceIds) {
        const [invoiceRows] = await connection.query<RowDataPacket[]>(
          `SELECT id, customer_id, total_amount, status
           FROM invoices
           WHERE id = ?
           FOR UPDATE`,
          [invoiceId]
        );

        if (!invoiceRows.length) {
          throw new Error(`Invoice ${invoiceId} not found`);
        }

        invoiceMap.set(invoiceId, invoiceRows[0]);
      }

      // Create temporary unique payment number
      const temporaryPaymentNo = `TMP-${randomUUID()}`;

      const [paymentResult] =
        await connection.execute<ResultSetHeader>(
          `INSERT INTO customer_payments
            (
              payment_no,
              customer_id,
              payment_date,
              amount,
              payment_method,
              reference_no,
              notes,
              created_by
            )
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            temporaryPaymentNo,
            data.customer_id,
            data.payment_date,
            paymentAmount.toFixed(2),
            data.payment_method,
            data.reference_no || null,
            data.notes || null,
            data.created_by,
          ]
        );

      const paymentId = paymentResult.insertId;

      // Generate payment number using AUTO_INCREMENT ID
      // const paymentNo = `PAY-${String(paymentId).padStart(6, '0')}`;
      const paymentNo = await getNextDocumentNumber( connection, 'PAY', data.payment_date, );

      await connection.execute(
        `UPDATE customer_payments
         SET payment_no = ?
         WHERE id = ?`,
        [paymentNo, paymentId]
      );

      // Process allocations
      for (const allocation of data.allocations) {
        const invoice = invoiceMap.get(allocation.invoice_id);

        if (!invoice) {
          throw new Error('Invoice not found');
        }

        if (Number(invoice.customer_id) !== data.customer_id) {
          throw new Error(
            `Invoice ${allocation.invoice_id} does not belong to selected customer`
          );
        }

        if (
          invoice.status === 'DRAFT' ||
          invoice.status === 'CANCELLED'
        ) {
          throw new Error(
            'Draft or cancelled invoices cannot receive payments'
          );
        }

        const allocationAmount = money(allocation.amount);

        // Calculate already paid amount
        const [paidRows] = await connection.query<RowDataPacket[]>(
          `SELECT COALESCE(SUM(pa.amount), 0) AS paid_amount
           FROM customer_payment_allocations pa
           INNER JOIN customer_payments cp
             ON cp.id = pa.payment_id
           WHERE pa.invoice_id = ?`,
          [allocation.invoice_id]
        );

        const paidAmount = money(paidRows[0].paid_amount);
        const invoiceTotal = money(invoice.total_amount);

        const pendingAmount = invoiceTotal.minus(paidAmount);

        if (pendingAmount.lte(0)) {
          throw new Error(
            `Invoice ${allocation.invoice_id} is already fully paid`
          );
        }

        if (allocationAmount.gt(pendingAmount)) {
          throw new Error(
            `Allocation exceeds pending amount for invoice ${allocation.invoice_id}. Pending: ${pendingAmount.toFixed(2)}`
          );
        }

        // Insert allocation
        await connection.execute(
          `INSERT INTO customer_payment_allocations
            (payment_id, invoice_id, amount)
           VALUES (?, ?, ?)`,
          [
            paymentId,
            allocation.invoice_id,
            allocationAmount.toFixed(2),
          ]
        );

        // Update invoice status
        const newPaidAmount = paidAmount.plus(allocationAmount);

        const newStatus = this.getInvoiceStatus(
          newPaidAmount,
          invoiceTotal
        );

        await connection.execute(
          `UPDATE invoices
           SET status = ?
           WHERE id = ?`,
          [newStatus, allocation.invoice_id]
        );
      }

      await connection.commit();

      return {
        id: paymentId,
        payment_no: paymentNo,
      };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  // =========================================
  // INVOICE STATUS
  // =========================================

  private static getInvoiceStatus(
    paid: Decimal,
    total: Decimal
  ): string {
    if (paid.lte(0)) return 'UNPAID';

    if (paid.lt(total)) return 'PARTIALLY_PAID';

    return 'PAID';
  }

  // =========================================
  // GET PENDING INVOICES
  // =========================================

  static async getPendingInvoices(
    customerId: number,
    page: number,
    limit: number,
    search?: string
  ) {
    const offset = (page - 1) * limit;

    const params: any[] = [customerId];
    let searchSql = '';

    if (search) {
      searchSql = ' AND i.invoice_no LIKE ?';
      params.push(`%${search}%`);
    }

    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT
          i.id,
          i.invoice_no,
          i.invoice_date,
          i.due_date,
          i.total_amount,
          COALESCE(p.paid_amount, 0) AS paid_amount,
          i.total_amount - COALESCE(p.paid_amount, 0) AS pending_amount
       FROM invoices i
       LEFT JOIN (
          SELECT
            pa.invoice_id,
            SUM(pa.amount) AS paid_amount
          FROM customer_payment_allocations pa
          INNER JOIN customer_payments cp
            ON cp.id = pa.payment_id
          GROUP BY pa.invoice_id
       ) p ON p.invoice_id = i.id
       WHERE i.customer_id = ?
         AND i.status NOT IN ('DRAFT', 'CANCELLED')
         AND i.total_amount - COALESCE(p.paid_amount, 0) > 0
         ${searchSql}
       ORDER BY i.invoice_date DESC, i.id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const [countRows] = await pool.query<RowDataPacket[]>(
      `SELECT COUNT(*) AS total
       FROM invoices i
       LEFT JOIN (
          SELECT
            pa.invoice_id,
            SUM(pa.amount) AS paid_amount
          FROM customer_payment_allocations pa
          INNER JOIN customer_payments cp
            ON cp.id = pa.payment_id
          GROUP BY pa.invoice_id
       ) p ON p.invoice_id = i.id
       WHERE i.customer_id = ?
         AND i.status NOT IN ('DRAFT', 'CANCELLED')
         AND i.total_amount - COALESCE(p.paid_amount, 0) > 0
         ${searchSql}`,
      params
    );

    const total = Number(countRows[0].total);

    return {
      data: rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // =========================================
  // GET ALL PAYMENTS
  // =========================================

  static async getAll(filters: any) {
    const {
      page,
      limit,
      customer_id,
      search,
      from_date,
      to_date,
    } = filters;

    const offset = (page - 1) * limit;

    const conditions: string[] = [];
    const params: any[] = [];

    if (customer_id) {
      conditions.push('cp.customer_id = ?');
      params.push(customer_id);
    }

    if (search) {
      conditions.push(
        '(cp.payment_no LIKE ? OR c.name LIKE ?)'
      );
      params.push(`%${search}%`, `%${search}%`);
    }

    if (from_date) {
      conditions.push('cp.payment_date >= ?');
      params.push(from_date);
    }

    if (to_date) {
      conditions.push('cp.payment_date <= ?');
      params.push(to_date);
    }

    const where = conditions.length
      ? `WHERE ${conditions.join(' AND ')}`
      : '';

    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT
          cp.*,
          c.name AS customer_name
       FROM customer_payments cp
       INNER JOIN customers c
         ON c.id = cp.customer_id
       ${where}
       ORDER BY cp.payment_date DESC, cp.id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const [countRows] = await pool.query<RowDataPacket[]>(
      `SELECT COUNT(*) AS total
       FROM customer_payments cp
       INNER JOIN customers c
         ON c.id = cp.customer_id
       ${where}`,
      params
    );

    const total = Number(countRows[0].total);

    return {
      data: rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // =========================================
  // GET PAYMENT BY ID
  // =========================================

  static async getById(id: number) {
    const [payments] = await pool.query<RowDataPacket[]>(
      `SELECT
          cp.*,
          c.name AS customer_name
       FROM customer_payments cp
       INNER JOIN customers c
         ON c.id = cp.customer_id
       WHERE cp.id = ?`,
      [id]
    );

    if (!payments.length) {
      return null;
    }

    const [allocations] = await pool.query<RowDataPacket[]>(
      `SELECT
          pa.id,
          pa.invoice_id,
          pa.amount,
          i.invoice_no,
          i.invoice_date,
          i.total_amount
       FROM customer_payment_allocations pa
       INNER JOIN invoices i
         ON i.id = pa.invoice_id
       WHERE pa.payment_id = ?
       ORDER BY pa.id ASC`,
      [id]
    );

    const allocatedTotal = allocations.reduce(
      (sum: Decimal, item: any) =>
        sum.plus(money(item.amount)),
      new Decimal(0)
    );

    const paymentAmount = money(payments[0].amount);

    return {
      ...payments[0],
      allocations,
      allocated_amount: allocatedTotal.toFixed(2),
      unallocated_amount: paymentAmount
        .minus(allocatedTotal)
        .toFixed(2),
    };
  }


  /* Get customer pending invoice list based */
  static async getCustomersWithPendingInvoices() {
    const [rows] = await pool.execute<RowDataPacket[]>(`
      SELECT
        c.id,
        c.customer_code,
        c.name
      FROM customers c
      WHERE EXISTS (
        SELECT 1
        FROM invoices i
        LEFT JOIN customer_payment_allocations pa
          ON pa.invoice_id = i.id
        WHERE i.customer_id = c.id
          AND i.status IN ('UNPAID', 'PARTIALLY_PAID')
        GROUP BY i.id, i.total_amount
        HAVING i.total_amount - COALESCE(SUM(pa.amount), 0) > 0
      )
      ORDER BY c.name ASC
    `);

    return rows;
  }

}
