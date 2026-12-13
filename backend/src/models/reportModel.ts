
import type { RowDataPacket } from 'mysql2/promise';
import db from '../config/db';

export interface ReportFilters {
  from_date?: string | undefined;
  to_date?: string | undefined;
  customer_id?: number | undefined;
  search?: string | undefined;
  status?: string | undefined;
  payment_method?: string | undefined;
  page?: number | undefined;
  limit?: number | undefined;
}

interface ReportResult {
  data: RowDataPacket[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

const getPagination = (filters: ReportFilters) => {
  const page = Math.max(1, Number(filters.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(filters.limit) || 10));
  const offset = (page - 1) * limit;

  return { page, limit, offset };
};

const buildDateFilter = (
  column: string,
  filters: ReportFilters,
  conditions: string[],
  params: unknown[],
) => {
  if (filters.from_date) {
    conditions.push(`${column} >= ?`);
    params.push(filters.from_date);
  }

  if (filters.to_date) {
    conditions.push(`${column} <= ?`);
    params.push(filters.to_date);
  }
};

export class ReportModel {
  // ------------------------------------
  // QUOTATION REPORT
  // ------------------------------------
  static async getQuotationReport(
    filters: ReportFilters,
  ): Promise<ReportResult> {
    const conditions: string[] = [];
    // const params: unknown[] = [];
    const params: (string | number)[] = [];

    buildDateFilter(
      'q.quotation_date',
      filters,
      conditions,
      params,
    );

    if (filters.customer_id) {
      conditions.push('q.customer_id = ?');
      params.push(filters.customer_id);
    }

    if (filters.status) {
      conditions.push('q.status = ?');
      params.push(filters.status);
    }

    if (filters.search) {
    conditions.push(`(
      q.quotation_no LIKE ?
      OR c.name LIKE ?
      OR c.customer_code LIKE ?
    )`);

    const search = `%${filters.search}%`;
    params.push(search, search, search);
  }

    const where = conditions.length
      ? `WHERE ${conditions.join(' AND ')}`
      : '';

    const { page, limit, offset } = getPagination(filters);

    const [countRows] = await db.execute<RowDataPacket[]>(
      `
        SELECT COUNT(*) AS total
        FROM quotations q
        INNER JOIN customers c ON c.id = q.customer_id
        ${where}
      `,
      params,
    );

    const total = Number(countRows[0]?.total || 0);

    const [rows] = await db.execute<RowDataPacket[]>(
      `
        SELECT
          q.id,
          q.quotation_no,
          q.quotation_date,
          q.valid_until,
          q.customer_id,
          c.customer_code,
          c.name AS customer_name,
          q.subtotal,
          q.discount_amount,
          q.tax_amount,
          q.total_amount,
          q.status,
          i.invoice_no,
          i.invoice_date
        FROM quotations q
        INNER JOIN customers c ON c.id = q.customer_id
        LEFT JOIN invoices i ON i.quotation_id = q.id
        ${where}
        ORDER BY q.quotation_date DESC, q.id DESC
        LIMIT ? OFFSET ?
      `,
      [...params, limit, offset],
    );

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

  // ------------------------------------
  // INVOICE REPORT
  // ------------------------------------
  static async getInvoiceReport(
    filters: ReportFilters,
  ): Promise<ReportResult> {
    const conditions: string[] = [];
    // const params: unknown[] = [];
    const params: (string | number)[] = [];

    buildDateFilter(
      'i.invoice_date',
      filters,
      conditions,
      params,
    );

    if (filters.customer_id) {
      conditions.push('i.customer_id = ?');
      params.push(filters.customer_id);
    }

    if (filters.status) {
      conditions.push('i.status = ?');
      params.push(filters.status);
    }

    if (filters.search) {
      conditions.push(`(
        i.invoice_no LIKE ?
        OR q.quotation_no LIKE ?
        OR c.name LIKE ?
        OR c.customer_code LIKE ?
      )`);

      const search = `%${filters.search}%`;
      params.push(search, search, search, search);
    }

    const where = conditions.length
      ? `WHERE ${conditions.join(' AND ')}`
      : '';

    const { page, limit, offset } = getPagination(filters);

    const [countRows] = await db.execute<RowDataPacket[]>(
      `
        SELECT COUNT(*) AS total
        FROM invoices i
        INNER JOIN customers c ON c.id = i.customer_id
        LEFT JOIN quotations q ON q.id = i.quotation_id
        ${where}
      `,
      params,
    );

    const total = Number(countRows[0]?.total || 0);

    const [rows] = await db.execute<RowDataPacket[]>(
      `
        SELECT
          i.id,
          i.invoice_no,
          i.invoice_date,
          i.due_date,
          i.customer_id,
          c.customer_code,
          c.name AS customer_name,
          i.quotation_id,
          q.quotation_no,
          CASE
            WHEN i.quotation_id IS NULL THEN 'DIRECT'
            ELSE 'QUOTATION'
          END AS invoice_type,
          i.subtotal,
          i.discount_amount,
          i.tax_amount,
          i.total_amount,
          i.status,
          COALESCE(p.paid_amount, 0) AS paid_amount,
          GREATEST(
            i.total_amount - COALESCE(p.paid_amount, 0),
            0
          ) AS outstanding_amount
        FROM invoices i
        INNER JOIN customers c ON c.id = i.customer_id
        LEFT JOIN quotations q ON q.id = i.quotation_id
        LEFT JOIN (
          SELECT
            invoice_id,
            SUM(amount) AS paid_amount
          FROM customer_payment_allocations
          GROUP BY invoice_id
        ) p ON p.invoice_id = i.id
        ${where}
        ORDER BY i.invoice_date DESC, i.id DESC
        LIMIT ? OFFSET ?
      `,
      [...params, limit, offset],
    );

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

  // ------------------------------------
  // PAYMENT REPORT
  // ------------------------------------
  static async getPaymentReport(
    filters: ReportFilters,
  ): Promise<ReportResult> {
    const conditions: string[] = [];
    // const params: unknown[] = [];
    const params: (string | number)[] = [];

    buildDateFilter(
      'p.payment_date',
      filters,
      conditions,
      params,
    );

    if (filters.customer_id) {
      conditions.push('p.customer_id = ?');
      params.push(filters.customer_id);
    }

    if (filters.search) {
      conditions.push(`(
        p.payment_no LIKE ?
        OR p.reference_no LIKE ?
        OR c.name LIKE ?
        OR c.customer_code LIKE ?
      )`);

      const search = `%${filters.search}%`;
      params.push(search, search, search, search);
    }

    // if (filters.status) {
    //   conditions.push('p.payment_method = ?');
    //   params.push(filters.status);
    // }

    if (filters.payment_method) {
        conditions.push('p.payment_method = ?');
        params.push(filters.payment_method);
    }

    const where = conditions.length
      ? `WHERE ${conditions.join(' AND ')}`
      : '';

    const { page, limit, offset } = getPagination(filters);

    const [countRows] = await db.execute<RowDataPacket[]>(
      `
        SELECT COUNT(*) AS total
        FROM customer_payments p
        INNER JOIN customers c ON c.id = p.customer_id
        ${where}
      `,
      params,
    );

    const total = Number(countRows[0]?.total || 0);

    const [rows] = await db.execute<RowDataPacket[]>(
      `
        SELECT
          p.id,
          p.payment_no,
          p.payment_date,
          p.customer_id,
          c.customer_code,
          c.name AS customer_name,
          p.amount,
          p.payment_method,
          p.reference_no,
          p.notes,
          COALESCE(a.allocated_amount, 0) AS allocated_amount,
          GROUP_CONCAT(
            DISTINCT i.invoice_no
            ORDER BY i.invoice_no
            SEPARATOR ', '
          ) AS invoice_numbers
        FROM customer_payments p
        INNER JOIN customers c ON c.id = p.customer_id
        LEFT JOIN (
          SELECT
            payment_id,
            SUM(amount) AS allocated_amount
          FROM customer_payment_allocations
          GROUP BY payment_id
        ) a ON a.payment_id = p.id
        LEFT JOIN customer_payment_allocations cpa
          ON cpa.payment_id = p.id
        LEFT JOIN invoices i
          ON i.id = cpa.invoice_id
        ${where}
        GROUP BY p.id
        ORDER BY p.payment_date DESC, p.id DESC
        LIMIT ? OFFSET ?
      `,
      [...params, limit, offset],
    );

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
}
