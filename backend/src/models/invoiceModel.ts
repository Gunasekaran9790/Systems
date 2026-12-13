
import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import Decimal from 'decimal.js';
import db from '../config/db';
import { getNextDocumentNumber } from '../utils/documentSequence';

type InvoiceInput = {
  quotation_id: number;
  invoice_date: string;
  due_date?: string | null;
  notes?: string | null;
};

type DirectInvoiceInput = {
  customer_id: number;
  invoice_date: string;
  due_date?: string | null;
  notes?: string | null;

  cgst_rate: number;
  sgst_rate: number;
  igst_rate: number;

  items: Array<{
    product_id: number;
    quantity: string;
    discount_amount: string;
  }>;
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

      //const invoiceNo = `INV-${String(nextNumber).padStart(5, '0')}`;

      const invoiceNo = await getNextDocumentNumber( connection,'INV', input.invoice_date, );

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

  // Create a direct invoice without a quotation.
  
  // Create a direct invoice without a quotation.
  static async createDirect(
    input: DirectInvoiceInput,
    userId: number,
  ) {
    const connection = await db.getConnection();
    let transactionStarted = false;
    let namedLockAcquired = false;

    try {
      // Serialize invoice number allocation.
      const [lockRows] = await connection.execute<RowDataPacket[]>(
        `SELECT GET_LOCK('invoice_number_allocator', 15) AS acquired`,
      );

      if (Number(lockRows[0]?.acquired) !== 1) {
        throw new Error(
          'Unable to allocate invoice number. Please try again.',
        );
      }

      namedLockAcquired = true;

      await connection.beginTransaction();
      transactionStarted = true;

      // Lock and validate customer.
      const [customerRows] = await connection.execute<RowDataPacket[]>(
        `SELECT id, state_code, status
         FROM customers
         WHERE id = ?
         FOR UPDATE`,
        [input.customer_id],
      );

      if (!customerRows.length) {
        throw new Error('Customer not found');
      }

      const customer = customerRows[0];

      if (customer.status !== 'ACTIVE') {
        throw new Error(
          'Cannot create an invoice for an inactive customer',
        );
      }

      const customerCode = String(
        customer.state_code ?? '',
      ).trim();

      if (!customerCode) {
        throw new Error(
          'Please configure the customer state code',
        );
      }

      // Get company state code.
      const [companyRows] = await connection.execute<RowDataPacket[]>(
        `SELECT state_code
         FROM company
         ORDER BY id ASC
         LIMIT 1`,
      );

      const companyCode = String(
        companyRows[0]?.state_code ?? '',
      ).trim();

      if (!companyCode) {
        throw new Error(
          'Please configure the company state code first',
        );
      }

      const isSameState = companyCode === customerCode;

      // Read GST rates supplied by DirectInvoiceForm.
      const sourceCgstRate = new Decimal(input.cgst_rate);
      const sourceSgstRate = new Decimal(input.sgst_rate);
      const sourceIgstRate = new Decimal(input.igst_rate);

      const gstRates = [
        sourceCgstRate,
        sourceSgstRate,
        sourceIgstRate,
      ];

      if (
        gstRates.some(
          (rate) =>
            !rate.isFinite() ||
            rate.isNegative() ||
            rate.gt(100),
        )
      ) {
        throw new Error(
          'GST rates must be between 0 and 100',
        );
      }

      // Validate GST type against actual database state codes.
      if (isSameState && !sourceIgstRate.isZero()) {
        throw new Error(
          'IGST cannot be applied for a same-state invoice',
        );
      }

      if (
        !isSameState &&
        (!sourceCgstRate.isZero() || !sourceSgstRate.isZero())
      ) {
        throw new Error(
          'CGST and SGST cannot be applied for an interstate invoice',
        );
      }

      const cgstRate = isSameState
        ? sourceCgstRate
        : new Decimal(0);

      const sgstRate = isSameState
        ? sourceSgstRate
        : new Decimal(0);

      const igstRate = isSameState
        ? new Decimal(0)
        : sourceIgstRate;

      // Validate and lock selected products.
      const productIds = input.items.map(
        (item) => item.product_id,
      );

      const placeholders = productIds.map(() => '?').join(', ');

      const [productRows] = await connection.execute<RowDataPacket[]>(
        `SELECT
          id,
          sku,
          name,
          description,
          unit,
          selling_price,
          status
         FROM products
         WHERE id IN (${placeholders})
         ORDER BY id
         FOR UPDATE`,
        productIds,
      );

      const productMap = new Map<number, RowDataPacket>(
        productRows.map((product) => [
          Number(product.id),
          product,
        ]),
      );

      if (productRows.length !== productIds.length) {
        throw new Error(
          'One or more selected products were not found',
        );
      }

      let subtotal = new Decimal(0);
      let discountTotal = new Decimal(0);

      const calculatedItems: Array<{
        product_id: number;
        description: string;
        quantity: Decimal;
        unit: string | null;
        unit_price: Decimal;
        discount_amount: Decimal;
        tax_rate: Decimal;
        tax_amount: Decimal;
        total_amount: Decimal;
      }> = [];

      // Calculate product amounts without using product.tax_rate.
      for (const item of input.items) {
        const product = productMap.get(item.product_id);

        if (!product) {
          throw new Error(
            `Product ${item.product_id} not found`,
          );
        }

        if (product.status !== 'ACTIVE') {
          throw new Error(
            `Product ${product.name} is inactive`,
          );
        }

        const quantity = new Decimal(item.quantity);
        const unitPrice = money(product.selling_price);
        const discount = money(item.discount_amount);

        if (!quantity.isFinite() || quantity.lte(0)) {
          throw new Error(
            `Invalid quantity for ${product.name}`,
          );
        }

        if (!unitPrice.isFinite() || unitPrice.lt(0)) {
          throw new Error(
            `Invalid selling price for ${product.name}`,
          );
        }

        if (!discount.isFinite() || discount.lt(0)) {
          throw new Error(
            `Invalid discount for ${product.name}`,
          );
        }

        const grossAmount = money(
          quantity.mul(unitPrice),
        );

        if (discount.gt(grossAmount)) {
          throw new Error(
            `Discount exceeds item amount for ${product.name}`,
          );
        }

        const itemAmount = money(
          grossAmount.minus(discount),
        );

        subtotal = subtotal.plus(itemAmount);
        discountTotal = discountTotal.plus(discount);

        // Store the applicable invoice GST rate on the item.
        const itemTaxRate = isSameState
          ? cgstRate.plus(sgstRate)
          : igstRate;

        // Informational line-level tax amount.
        const itemTaxAmount = money(
          itemAmount.mul(itemTaxRate).div(100),
        );

        calculatedItems.push({
          product_id: Number(product.id),
          description: String(
            product.description || product.name,
          ).trim(),
          quantity,
          unit: product.unit
            ? String(product.unit)
            : null,
          unit_price: unitPrice,
          discount_amount: discount,
          tax_rate: itemTaxRate,
          tax_amount: itemTaxAmount,
          total_amount: itemAmount,
        });
      }

      subtotal = money(subtotal);
      discountTotal = money(discountTotal);

      // Calculate invoice-level GST on the complete subtotal.
      // This matches the quotation invoice calculation.
      const cgstAmount = money(
        subtotal.mul(cgstRate).div(100),
      );

      const sgstAmount = money(
        subtotal.mul(sgstRate).div(100),
      );

      const igstAmount = money(
        subtotal.mul(igstRate).div(100),
      );

      const taxAmount = money(
        cgstAmount.plus(sgstAmount).plus(igstAmount),
      );

      const totalAmount = money(
        subtotal.plus(taxAmount),
      );

      // Allocate next available IN number.
      const [numberRows] = await connection.execute<RowDataPacket[]>(
        `SELECT invoice_no
         FROM invoices
         WHERE invoice_no REGEXP '^IN-[0-9]+$'`,
      );

      const usedNumbers = new Set<number>();

      for (const row of numberRows) {
        const match = String(row.invoice_no).match(/^IN-(\d+)$/);

        if (match) {
          usedNumbers.add(Number(match[1]));
        }
      }

      let nextNumber = 1;

      while (usedNumbers.has(nextNumber)) {
        nextNumber++;
      }

      //const invoiceNo = `IN-${String(nextNumber).padStart(5, '0')}`;

      const invoiceNo = await getNextDocumentNumber( connection, 'IN', input.invoice_date, );

      // Insert direct invoice. quotation_id is NULL.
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
        ) VALUES (
          ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
          'DRAFT', ?, ?
        )`,
        [
          invoiceNo,
          input.customer_id,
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
          input.notes ?? null,
          userId,
        ],
      );

      const invoiceId = insertResult.insertId;

      // Insert invoice items.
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
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            invoiceId,
            item.product_id,
            item.description,
            item.quantity.toFixed(3),
            item.unit,
            item.unit_price.toFixed(2),
            item.discount_amount.toFixed(2),
            item.tax_rate.toFixed(2),
            item.tax_amount.toFixed(2),
            item.total_amount.toFixed(2),
          ],
        );
      }

      await connection.commit();
      transactionStarted = false;

      return {
        id: invoiceId,
        invoice_no: invoiceNo,
        customer_id: input.customer_id,
        quotation_id: null,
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
        status: 'DRAFT',
      };
    } catch (error) {
      if (transactionStarted) {
        await connection.rollback();
      }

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

  static async issue(id: number) {
    const connection = await db.getConnection();

    try {
      await connection.beginTransaction();

      const [rows] = await connection.execute<RowDataPacket[]>(
        `SELECT id, invoice_no, status
        FROM invoices
        WHERE id = ?
        FOR UPDATE`,
        [id],
      );

      if (!rows.length) {
        throw new Error('Invoice not found');
      }

      if (rows[0].status !== 'DRAFT') {
        throw new Error('Only draft invoices can be issued');
      }

      await connection.execute(
        `UPDATE invoices
        SET status = 'UNPAID'
        WHERE id = ?`,
        [id],
      );

      await connection.commit();

      return {
        id: Number(rows[0].id),
        invoice_no: rows[0].invoice_no,
        status: 'UNPAID',
      };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

}
