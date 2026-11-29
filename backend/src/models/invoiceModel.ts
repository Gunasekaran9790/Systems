
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import Decimal from 'decimal.js';
import db from '../config/db';

type InvoiceInput = {
  quotation_id: number;
  invoice_date: string;
  due_date?: string | null;
  notes?: string | null;
};

const money = (value: Decimal.Value) =>
  new Decimal(value).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

export class InvoiceModel {
  static async getAll() {
    const [rows] = await db.execute<RowDataPacket[]>(`
      SELECT
        i.*,
        c.customer_code,
        c.name AS customer_name,
        q.quotation_no
      FROM invoices i
      INNER JOIN customers c ON c.id = i.customer_id
      LEFT JOIN quotations q ON q.id = i.quotation_id
      ORDER BY i.id DESC
    `);

    return rows;
  }

  static async getAcceptedQuotations() {
    const [rows] = await db.execute<RowDataPacket[]>(`
      SELECT
        q.id,
        q.quotation_no,
        q.quotation_date,
        q.valid_until,
        q.customer_id,
        q.subtotal,
        q.discount_amount,
        q.cgst_rate,
        q.sgst_rate,
        q.igst_rate,
        q.cgst_amount,
        q.sgst_amount,
        q.igst_amount,
        q.tax_amount,
        q.total_amount,
        c.customer_code,
        c.name AS customer_name,
        c.company_name
      FROM quotations q
      INNER JOIN customers c ON c.id = q.customer_id
      LEFT JOIN invoices i ON i.quotation_id = q.id
      WHERE q.status = 'ACCEPTED'
        AND i.id IS NULL
      ORDER BY q.id DESC
    `);

    return rows;
  }

  static async getById(id: number) {
    const [rows] = await db.execute<RowDataPacket[]>(
      `SELECT
        i.*,
        c.customer_code,
        c.name AS customer_name,
        c.company_name,
        c.email AS customer_email,
        c.phone_1 AS customer_phone,
        c.address_line_1,
        c.address_line_2,
        c.city AS customer_city,
        c.state AS customer_state,
        c.state_code AS customer_state_code,
        c.zipcode AS customer_zipcode,
        c.country AS customer_country,
        q.quotation_no
      FROM invoices i
      INNER JOIN customers c ON c.id = i.customer_id
      LEFT JOIN quotations q ON q.id = i.quotation_id
      WHERE i.id = ?`,
      [id],
    );

    if (!rows.length) return null;

    const [items] = await db.execute<RowDataPacket[]>(
      `SELECT
        ii.*,
        p.sku,
        p.name AS product_name
      FROM invoice_items ii
      LEFT JOIN products p ON p.id = ii.product_id
      WHERE ii.invoice_id = ?
      ORDER BY ii.id`,
      [id],
    );

    return { ...rows[0], items };
  }

  static async create(input: InvoiceInput, userId: number) {
    const connection = await db.getConnection();
    let namedLockAcquired = false;

    try {
      // Serialize invoice number allocation across concurrent requests.
      const [lockRows] = await connection.execute<RowDataPacket[]>(
        `SELECT GET_LOCK('invoice_number_allocator', 15) AS acquired`,
      );

      if (Number(lockRows[0]?.acquired) !== 1) {
        throw new Error('Unable to allocate invoice number. Please try again.');
      }

      namedLockAcquired = true;
      await connection.beginTransaction();

      // Lock the quotation to prevent concurrent invoice creation.
      const [quotationRows] = await connection.execute<RowDataPacket[]>(
        `SELECT *
         FROM quotations
         WHERE id = ?
         FOR UPDATE`,
        [input.quotation_id],
      );

      if (!quotationRows.length) {
        throw new Error('Quotation not found');
      }

      const quotation = quotationRows[0];

      if (quotation.status !== 'ACCEPTED') {
        throw new Error('Only accepted quotations can be invoiced');
      }

      const [existingRows] = await connection.execute<RowDataPacket[]>(
        `SELECT id
         FROM invoices
         WHERE quotation_id = ?
         LIMIT 1`,
        [input.quotation_id],
      );

      if (existingRows.length) {
        throw new Error('An invoice already exists for this quotation');
      }

      // Read the quotation customer and company GST state codes.
      const [customerRows] = await connection.execute<RowDataPacket[]>(
        `SELECT id, state_code
         FROM customers
         WHERE id = ?
         FOR UPDATE`,
        [quotation.customer_id],
      );

      if (!customerRows.length) {
        throw new Error('Quotation customer not found');
      }

      const [companyRows] = await connection.execute<RowDataPacket[]>(
        `SELECT state_code
         FROM company
         ORDER BY id ASC
         LIMIT 1`,
      );

      if (!companyRows.length || !companyRows[0].state_code) {
        throw new Error('Please configure the company state code first');
      }

      const companyCode = String(companyRows[0].state_code).trim();
      const customerCode = String(
        customerRows[0].state_code ?? '',
      ).trim();

      if (!customerCode) {
        throw new Error('Please configure the customer state code');
      }

      const isSameState = companyCode === customerCode;

      // Always read item values from the saved quotation.
      const [items] = await connection.execute<RowDataPacket[]>(
        `SELECT
          product_id,
          description,
          quantity,
          unit,
          unit_price,
          discount_amount
         FROM quotation_items
         WHERE quotation_id = ?
         ORDER BY id`,
        [input.quotation_id],
      );

      if (!items.length) {
        throw new Error('Quotation has no items');
      }

      let subtotal = new Decimal(0);
      let discountTotal = new Decimal(0);

      const calculatedItems: Array<{
        product_id: number | null;
        description: string;
        quantity: Decimal;
        unit: string | null;
        unit_price: Decimal;
        discount_amount: Decimal;
        total_amount: Decimal;
      }> = [];

      for (const item of items) {
        const quantity = new Decimal(item.quantity);
        const unitPrice = money(item.unit_price);
        const discount = money(item.discount_amount);
        const gross = money(quantity.mul(unitPrice));

        if (quantity.lte(0)) {
          throw new Error(`Invalid quantity for ${item.description}`);
        }

        if (unitPrice.lt(0) || discount.lt(0)) {
          throw new Error(`Invalid price or discount for ${item.description}`);
        }

        if (discount.gt(gross)) {
          throw new Error(`Discount exceeds item amount for ${item.description}`);
        }

        const amount = money(gross.minus(discount));

        subtotal = subtotal.plus(amount);
        discountTotal = discountTotal.plus(discount);

        calculatedItems.push({
          product_id: item.product_id,
          description: String(item.description).trim(),
          quantity,
          unit: item.unit ? String(item.unit) : null,
          unit_price: unitPrice,
          discount_amount: discount,
          total_amount: amount,
        });
      }

      subtotal = money(subtotal);
      discountTotal = money(discountTotal);

      // Reuse the saved quotation GST rates, but validate the tax type.
      const sourceCgstRate = new Decimal(quotation.cgst_rate || 0);
      const sourceSgstRate = new Decimal(quotation.sgst_rate || 0);
      const sourceIgstRate = new Decimal(quotation.igst_rate || 0);

      const cgstRate = isSameState ? sourceCgstRate : new Decimal(0);
      const sgstRate = isSameState ? sourceSgstRate : new Decimal(0);
      const igstRate = isSameState ? new Decimal(0) : sourceIgstRate;

      if (
        [cgstRate, sgstRate, igstRate].some(
          rate => rate.isNegative() || rate.gt(100),
        )
      ) {
        throw new Error('Invalid GST rate on quotation');
      }

      if (isSameState && !sourceIgstRate.isZero()) {
        throw new Error('Quotation GST configuration is invalid for same-state supply');
      }

      if (!isSameState && (!sourceCgstRate.isZero() || !sourceSgstRate.isZero())) {
        throw new Error('Quotation GST configuration is invalid for different-state supply');
      }

      const cgstAmount = money(subtotal.mul(cgstRate).div(100));
      const sgstAmount = money(subtotal.mul(sgstRate).div(100));
      const igstAmount = money(subtotal.mul(igstRate).div(100));

      const taxAmount = money(
        cgstAmount.plus(sgstAmount).plus(igstAmount),
      );

      const totalAmount = money(subtotal.plus(taxAmount));

      // Find the lowest available invoice number: INV-00001, INV-00002...
      const [numberRows] = await connection.execute<RowDataPacket[]>(
        `SELECT invoice_no
         FROM invoices
         WHERE invoice_no REGEXP '^INV-[0-9]+$'`,
      );

      const usedNumbers = new Set<number>();

      for (const row of numberRows) {
        const match = String(row.invoice_no).match(/^INV-(\d+)$/);
        if (match) usedNumbers.add(Number(match[1]));
      }

      let nextNumber = 1;
      while (usedNumbers.has(nextNumber)) nextNumber++;

      const invoiceNo = `INV-${String(nextNumber).padStart(5, '0')}`;

      const [insertResult] = await connection.execute<ResultSetHeader>(
        `INSERT INTO invoices (
          invoice_no,
          customer_id,
          quotation_id,
          invoice_date,
          due_date,
          subtotal,
          discount_amount,
          cgst_rate,
          sgst_rate,
          igst_rate,
          cgst_amount,
          sgst_amount,
          igst_amount,
          tax_amount,
          total_amount,
          status,
          notes,
          created_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'DRAFT', ?, ?)`,
        [
          invoiceNo,
          quotation.customer_id,
          input.quotation_id,
          input.invoice_date,
          input.due_date || null,
          subtotal.toFixed(2),
          discountTotal.toFixed(2),
          cgstRate.toFixed(2),
          sgstRate.toFixed(2),
          igstRate.toFixed(2),
          cgstAmount.toFixed(2),
          sgstAmount.toFixed(2),
          igstAmount.toFixed(2),
          taxAmount.toFixed(2),
          totalAmount.toFixed(2),
          input.notes ?? quotation.notes ?? null,
          userId,
        ],
      );

      const invoiceId = insertResult.insertId;

      for (const item of calculatedItems) {
        await connection.execute(
          `INSERT INTO invoice_items (
            invoice_id,
            product_id,
            description,
            quantity,
            unit,
            unit_price,
            discount_amount,
            tax_rate,
            tax_amount,
            total_amount
          ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, 0, ?)`,
          [
            invoiceId,
            item.product_id,
            item.description,
            item.quantity.toFixed(3),
            item.unit,
            item.unit_price.toFixed(2),
            item.discount_amount.toFixed(2),
            item.total_amount.toFixed(2),
          ],
        );
      }

      await connection.commit();

      return {
        id: invoiceId,
        invoice_no: invoiceNo,
        quotation_id: input.quotation_id,
        subtotal: subtotal.toFixed(2),
        discount_amount: discountTotal.toFixed(2),
        cgst_rate: cgstRate.toFixed(2),
        sgst_rate: sgstRate.toFixed(2),
        igst_rate: igstRate.toFixed(2),
        cgst_amount: cgstAmount.toFixed(2),
        sgst_amount: sgstAmount.toFixed(2),
        igst_amount: igstAmount.toFixed(2),
        tax_amount: taxAmount.toFixed(2),
        total_amount: totalAmount.toFixed(2),
      };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      if (namedLockAcquired) {
        await connection.execute(
          `SELECT RELEASE_LOCK('invoice_number_allocator')`,
        );
      }
      connection.release();
    }
  }

  static async delete(id: number) {
    const connection = await db.getConnection();

    try {
      await connection.beginTransaction();

      const [rows] = await connection.execute<RowDataPacket[]>(
        `SELECT id, status
         FROM invoices
         WHERE id = ?
         FOR UPDATE`,
        [id],
      );

      if (!rows.length) {
        throw new Error('Invoice not found');
      }

      if (rows[0].status !== 'DRAFT') {
        throw new Error('Only draft invoices can be deleted');
      }

      await connection.execute(
        `DELETE FROM invoices WHERE id = ?`,
        [id],
      );

      await connection.commit();
      return true;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }
}
