
import type { RowDataPacket } from 'mysql2/promise';
import db from '../config/db';

interface DateRow extends RowDataPacket {
  today: string;
}

interface FinancialYearRange {
  financialYear: string;
  startDate: string;
  endDate: string;
}

const getCurrentFinancialYear = (date: string): string => {
  const [yearPart, monthPart] = date.split('-');
  const year = Number(yearPart);
  const month = Number(monthPart);

  const startYear = month >= 4 ? year : year - 1;
  const endYear = startYear + 1;

  return `${startYear}-${String(endYear).slice(-2)}`;
};

const getFinancialYearRange = (
  financialYear: string,
): FinancialYearRange => {
  const match = /^(\d{4})-(\d{2})$/.exec(financialYear);

  if (!match) {
    throw new Error('Invalid financial year. Expected format: YYYY-YY');
  }

  const startYear = Number(match[1]);
  const endYear = Number(match[2]);

  if (endYear !== (startYear + 1) % 100) {
    throw new Error('Invalid financial year range');
  }

  return {
    financialYear,
    startDate: `${startYear}-04-01`,
    endDate: `${startYear + 1}-04-01`,
  };
};

export class DashboardModel {
  static async getDashboardData(requestedFinancialYear?: string) {
    // Use the database date to determine the current financial year.
    const [dateRows] = await db.execute<DateRow[]>(`
      SELECT DATE_FORMAT(CURDATE(), '%Y-%m-%d') AS today
    `);

    const today = String(dateRows[0]?.today || '');

    if (!today) {
      throw new Error('Unable to determine the current date');
    }

    const currentFinancialYear = getCurrentFinancialYear(today);

    const financialYear = requestedFinancialYear || currentFinancialYear;

    let startDate = '';
    let endDate = '';

    if (financialYear !== 'ALL') {
      const range = getFinancialYearRange(financialYear);
      startDate = range.startDate;
      endDate = range.endDate;
    }

    const dateFilter = financialYear === 'ALL'
      ? ''
      : ' WHERE quotation_date >= ? AND quotation_date < ?';

    const dateParams: (string | number)[] =
      financialYear === 'ALL' ? [] : [startDate, endDate];

    // ------------------------------------
    // CUSTOMER COUNT - ALL TIME
    // ------------------------------------
    const [customerRows] = await db.execute<RowDataPacket[]>(`
      SELECT COUNT(*) AS total
      FROM customers
    `);

    // ------------------------------------
    // PRODUCT COUNT - ALL TIME
    // ------------------------------------
    const [productRows] = await db.execute<RowDataPacket[]>(`
      SELECT COUNT(*) AS total
      FROM products
    `);

    // ------------------------------------
    // QUOTATION COUNT - SELECTED FY
    // ------------------------------------
    const [quotationRows] = await db.execute<RowDataPacket[]>(
      `
        SELECT COUNT(*) AS total
        FROM quotations
        ${dateFilter}
      `,
      dateParams,
    );

    // ------------------------------------
    // INVOICE SUMMARY - SELECTED FY
    // Excludes draft invoices
    // ------------------------------------
    const invoiceDateFilter = financialYear === 'ALL'
      ? ''
      : 'AND invoice_date >= ? AND invoice_date < ?';

    const invoiceParams: (string | number)[] =
      financialYear === 'ALL' ? [] : [startDate, endDate];

    const [invoiceSummaryRows] = await db.execute<RowDataPacket[]>(
      `
        SELECT
          COUNT(*) AS total_invoices,
          COALESCE(SUM(total_amount), 0) AS total_sales
        FROM invoices
        WHERE status <> 'DRAFT'
        ${invoiceDateFilter}
      `,
      invoiceParams,
    );

    // ------------------------------------
    // PAYMENT SUMMARY - SELECTED FY
    // ------------------------------------
    const paymentDateFilter = financialYear === 'ALL'
      ? ''
      : 'AND payment_date >= ? AND payment_date < ?';

    const paymentParams: (string | number)[] =
      financialYear === 'ALL' ? [] : [startDate, endDate];

    const [paymentSummaryRows] = await db.execute<RowDataPacket[]>(
      `
        SELECT
          COUNT(*) AS total_payments,
          COALESCE(SUM(amount), 0) AS total_received
        FROM customer_payments
        WHERE 1 = 1
        ${paymentDateFilter}
      `,
      paymentParams,
    );

    // ------------------------------------
    // OUTSTANDING AND OVERDUE - ALL YEARS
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
    // INVOICE STATUS - SELECTED FY
    // ------------------------------------
    const invoiceStatusWhere = financialYear === 'ALL'
      ? ''
      : 'WHERE invoice_date >= ? AND invoice_date < ?';

    const [invoiceStatusRows] = await db.execute<RowDataPacket[]>(
      `
        SELECT
          status,
          COUNT(*) AS total
        FROM invoices
        ${invoiceStatusWhere}
        GROUP BY status
        ORDER BY status
      `,
      dateParams,
    );

    // ------------------------------------
    // MONTHLY SALES - SELECTED FY
    // ------------------------------------
    const monthlySalesWhere = financialYear === 'ALL'
      ? ''
      : 'WHERE invoice_date >= ? AND invoice_date < ?';

    const [monthlySalesRows] = await db.execute<RowDataPacket[]>(
      `
        SELECT
          DATE_FORMAT(invoice_date, '%Y-%m') AS month_key,
          COALESCE(SUM(total_amount), 0) AS total_sales,
          COUNT(*) AS invoice_count
        FROM invoices
        ${monthlySalesWhere}
        ${financialYear === 'ALL' ? 'WHERE' : 'AND'} status <> 'DRAFT'
        GROUP BY DATE_FORMAT(invoice_date, '%Y-%m')
        ORDER BY month_key
      `,
      dateParams,
    );

    // ------------------------------------
    // RECENT INVOICES - SELECTED FY
    // ------------------------------------
    const recentInvoiceWhere = financialYear === 'ALL'
      ? ''
      : 'WHERE i.invoice_date >= ? AND i.invoice_date < ?';

    const [recentInvoiceRows] = await db.execute<RowDataPacket[]>(
      `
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
        ${recentInvoiceWhere}
        ORDER BY i.invoice_date DESC, i.id DESC
        LIMIT 5
      `,
      dateParams,
    );

    // ------------------------------------
    // RECENT PAYMENTS - SELECTED FY
    // ------------------------------------
    const recentPaymentWhere = financialYear === 'ALL'
      ? ''
      : 'WHERE p.payment_date >= ? AND p.payment_date < ?';

    const [recentPaymentRows] = await db.execute<RowDataPacket[]>(
      `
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
        ${recentPaymentWhere}
        ORDER BY p.payment_date DESC, p.id DESC
        LIMIT 5
      `,
      dateParams,
    );

    return {
      financial_year: financialYear,
      current_financial_year: currentFinancialYear,

      summary: {
        total_customers: Number(customerRows[0]?.total || 0),
        total_products: Number(productRows[0]?.total || 0),

        quotations_this_fy: Number(quotationRows[0]?.total || 0),

        invoices_this_fy: Number(
          invoiceSummaryRows[0]?.total_invoices || 0,
        ),

        sales_this_fy: Number(
          invoiceSummaryRows[0]?.total_sales || 0,
        ),

        payments_this_fy: Number(
          paymentSummaryRows[0]?.total_received || 0,
        ),

        outstanding_amount: Number(
          outstandingRows[0]?.outstanding_amount || 0,
        ),

        overdue_amount: Number(
          outstandingRows[0]?.overdue_amount || 0,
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
