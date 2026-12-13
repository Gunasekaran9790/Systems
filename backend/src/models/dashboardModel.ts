
import type { RowDataPacket } from 'mysql2/promise';
import db from '../config/db';

export class DashboardModel {
  static async getDashboardData() {
    // ------------------------------------
    // CUSTOMER COUNT
    // ------------------------------------
    const [customerRows] = await db.execute<RowDataPacket[]>(`
      SELECT COUNT(*) AS total
      FROM customers
    `);

    // ------------------------------------
    // PRODUCT COUNT
    // ------------------------------------
    const [productRows] = await db.execute<RowDataPacket[]>(`
      SELECT COUNT(*) AS total
      FROM products
    `);

    // ------------------------------------
    // QUOTATION COUNT
    // ------------------------------------
    const [quotationRows] = await db.execute<RowDataPacket[]>(`
      SELECT COUNT(*) AS total
      FROM quotations
      WHERE YEAR(quotation_date) = YEAR(CURDATE())
        AND MONTH(quotation_date) = MONTH(CURDATE())
    `);

    // ------------------------------------
    // MONTHLY INVOICE SUMMARY
    // Excludes draft invoices
    // ------------------------------------
    const [invoiceSummaryRows] = await db.execute<RowDataPacket[]>(`
      SELECT
        COUNT(*) AS total_invoices,
        COALESCE(SUM(total_amount), 0) AS total_sales
      FROM invoices
      WHERE invoice_date >= DATE_FORMAT(CURDATE(), '%Y-%m-01')
        AND invoice_date < DATE_ADD(
          LAST_DAY(CURDATE()), INTERVAL 1 DAY
        )
        AND status <> 'DRAFT'
    `);

    // ------------------------------------
    // MONTHLY PAYMENTS RECEIVED
    // ------------------------------------
    const [paymentSummaryRows] = await db.execute<RowDataPacket[]>(`
      SELECT
        COUNT(*) AS total_payments,
        COALESCE(SUM(amount), 0) AS total_received
      FROM customer_payments
      WHERE payment_date >= DATE_FORMAT(CURDATE(), '%Y-%m-01')
        AND payment_date < DATE_ADD(
          LAST_DAY(CURDATE()), INTERVAL 1 DAY
        )
    `);

    // ------------------------------------
    // OUTSTANDING AND OVERDUE AMOUNTS
    // ------------------------------------
    const [outstandingRows] = await db.execute<RowDataPacket[]>(`
      SELECT
        COALESCE(SUM(
          GREATEST(
            i.total_amount - COALESCE(p.paid_amount, 0),
            0
          )
        ), 0) AS outstanding_amount,

        COALESCE(SUM(
          CASE
            WHEN i.due_date < CURDATE()
            THEN GREATEST(
              i.total_amount - COALESCE(p.paid_amount, 0),
              0
            )
            ELSE 0
          END
        ), 0) AS overdue_amount

      FROM invoices i

      LEFT JOIN (
        SELECT
          invoice_id,
          SUM(amount) AS paid_amount
        FROM customer_payment_allocations
        GROUP BY invoice_id
      ) p ON p.invoice_id = i.id

      WHERE i.status IN ('UNPAID', 'PARTIALLY_PAID')
    `);

    // ------------------------------------
    // INVOICE STATUS SUMMARY
    // ------------------------------------
    const [invoiceStatusRows] = await db.execute<RowDataPacket[]>(`
      SELECT
        status,
        COUNT(*) AS total
      FROM invoices
      GROUP BY status
      ORDER BY status
    `);

    // ------------------------------------
    // MONTHLY SALES - LAST SIX MONTHS
    // ------------------------------------
    const [monthlySalesRows] = await db.execute<RowDataPacket[]>(`
      SELECT
        DATE_FORMAT(invoice_date, '%Y-%m') AS month_key,
        COALESCE(SUM(total_amount), 0) AS total_sales,
        COUNT(*) AS invoice_count
      FROM invoices
      WHERE invoice_date >= DATE_SUB(
        DATE_FORMAT(CURDATE(), '%Y-%m-01'),
        INTERVAL 5 MONTH
      )
      AND invoice_date < DATE_ADD(
        LAST_DAY(CURDATE()), INTERVAL 1 DAY
      )
      AND status <> 'DRAFT'
      GROUP BY DATE_FORMAT(invoice_date, '%Y-%m')
      ORDER BY month_key
    `);

    // ------------------------------------
    // RECENT INVOICES
    // ------------------------------------
    const [recentInvoiceRows] = await db.execute<RowDataPacket[]>(`
      SELECT
        i.id,
        i.invoice_no,
        i.invoice_date,
        i.total_amount,
        i.status,
        c.name AS customer_name,
        c.customer_code
      FROM invoices i
      INNER JOIN customers c ON c.id = i.customer_id
      ORDER BY i.invoice_date DESC, i.id DESC
      LIMIT 5
    `);

    // ------------------------------------
    // RECENT PAYMENTS
    // ------------------------------------
    const [recentPaymentRows] = await db.execute<RowDataPacket[]>(`
      SELECT
        p.id,
        p.payment_no,
        p.payment_date,
        p.amount,
        p.payment_method,
        c.name AS customer_name,
        c.customer_code
      FROM customer_payments p
      INNER JOIN customers c ON c.id = p.customer_id
      ORDER BY p.payment_date DESC, p.id DESC
      LIMIT 5
    `);

    return {
      summary: {
        total_customers: Number(customerRows[0]?.total || 0),
        total_products: Number(productRows[0]?.total || 0),
        quotations_this_month: Number(quotationRows[0]?.total || 0),
        invoices_this_month: Number(
          invoiceSummaryRows[0]?.total_invoices || 0
        ),
        sales_this_month: Number(
          invoiceSummaryRows[0]?.total_sales || 0
        ),
        payments_this_month: Number(
          paymentSummaryRows[0]?.total_received || 0
        ),
        outstanding_amount: Number(
          outstandingRows[0]?.outstanding_amount || 0
        ),
        overdue_amount: Number(
          outstandingRows[0]?.overdue_amount || 0
        ),
      },

      invoice_status: invoiceStatusRows.map((row) => ({
        status: String(row.status),
        total: Number(row.total),
      })),

      monthly_sales: monthlySalesRows.map((row) => ({
        month: String(row.month_key),
        total_sales: Number(row.total_sales),
        invoice_count: Number(row.invoice_count),
      })),

      recent_invoices: recentInvoiceRows,
      recent_payments: recentPaymentRows,
    };
  }
}
