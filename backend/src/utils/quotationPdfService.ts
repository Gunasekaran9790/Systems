
import puppeteer from 'puppeteer';
import type { RowDataPacket } from 'mysql2';
import db from '../config/db';

import fs from 'node:fs/promises';
import path from 'node:path';

interface CompanyRow extends RowDataPacket {
  company_name: string | null;
  trade_name: string | null;
  gstin: string | null;
  pan: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  address_line1: string | null;
  address_line2: string | null;
  city: string | null;
  state: string | null;
  state_code: string | null;
  pincode: string | null;
  country: string | null;
  logo_path: string | null;
  bank_name: string | null;
  bank_account_name: string | null;
  bank_account_number: string | null;
  bank_ifsc: string | null;
  authorised_signatory: string | null;
  invoice_footer: string | null;
}

export class QuotationPDFService {

  // Escape HTML to prevent HTML injection.
  private static escapeHTML(value: unknown): string {
    return String(value ?? '').replace(/[&<>"']/g, (char) => {
      const entities: Record<string, string> = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;',
      };

      return entities[char];
    });
  }

  // Format money.
  private static money(value: unknown): string {
    return Number(value ?? 0).toFixed(2);
  }

  // Format date.
  private static formatDate(value: unknown): string {
    if (!value) return '-';

    const date = new Date(String(value));

    if (Number.isNaN(date.getTime())) {
      return String(value).slice(0, 10);
    }

    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    });
  }

  // Load company logo using company.logo_path.
  private static async getLogoHTML(
    logoPath: string | null,
  ): Promise<string> {

    if (!logoPath) {
      console.warn('Company logo path is empty');
      return '';
    }

    const normalizedPath = logoPath.trim().replace(/\\/g, '/');

    // Database example:
    // /uploads/company/company-logo-1793798351361.png

    const relativePath = normalizedPath
      .replace(/^\/?uploads\//i, '');

    if (
      !relativePath ||
      relativePath.startsWith('/') ||
      relativePath.split('/').some(part => part === '..')
    ) {
      console.warn('Invalid company logo path:', logoPath);
      return '';
    }

    // Support running from the project root or backend directory.
    const uploadDirectories = [
      path.resolve(process.cwd(), 'public', 'uploads'),
      path.resolve(process.cwd(), 'backend', 'public', 'uploads'),
    ];

    let absoluteLogoPath: string | undefined;

    for (const uploadDirectory of uploadDirectories) {
      const candidate = path.resolve(uploadDirectory, relativePath);

      if (!candidate.startsWith(uploadDirectory + path.sep)) {
        continue;
      }

      try {
        const stats = await fs.stat(candidate);

        if (stats.isFile()) {
          absoluteLogoPath = candidate;
          break;
        }
      } catch {
        // Try the next possible upload directory.
      }
    }

    if (!absoluteLogoPath) {
      console.warn(
        'Company logo file not found:',
        logoPath,
        'Working directory:',
        process.cwd(),
      );

      return '';
    }

    const extension = path.extname(absoluteLogoPath).toLowerCase();

    const mimeTypes: Record<string, string> = {
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.webp': 'image/webp',
      '.gif': 'image/gif',
      '.svg': 'image/svg+xml',
    };

    const mimeType = mimeTypes[extension];

    if (!mimeType) {
      console.warn('Unsupported company logo format:', extension);
      return '';
    }

    try {
      const logoBuffer = await fs.readFile(absoluteLogoPath);
      const base64 = logoBuffer.toString('base64');

      return `
        <img
          src="data:${mimeType};base64,${base64}"
          alt="Company Logo"
        />
      `;
    } catch (error) {
      console.error('Unable to load company logo:', error);
      return '';
    }
  }

  static async generate(quotation: object): Promise<Buffer> {

    const q = quotation as Record<string, any>;

    // 1. Get company details.
    const [companyRows] = await db.execute<CompanyRow[]>(
      `SELECT *
       FROM company
       ORDER BY id ASC
       LIMIT 1`,
    );

    const company = companyRows[0];

    if (!company) {
      throw new Error('Company details not found');
    }

    // 2. Load company logo.
    const logoHTML = await this.getLogoHTML(company.logo_path);

    // 3. Company address.
    const companyAddress = [
      company.address_line1,
      company.address_line2,
      company.city,
      company.state,
      company.pincode,
      company.country,
    ]
      .filter(Boolean)
      .map(value => this.escapeHTML(value))
      .join(', ');

    // 4. Customer address.
    const customerAddress = [
      q.customer_address_line1,
      q.customer_address_line2,
      q.customer_city,
      q.customer_state,
      q.customer_pincode,
    ]
      .filter(Boolean)
      .map((value: unknown) => this.escapeHTML(value))
      .join(', ');

    // 5. Quotation items.
    const items = Array.isArray(q.items) ? q.items : [];

    const itemRows = items
      .map((item: Record<string, any>, index: number) => {

        const quantity = Number(item.quantity || 0);
        const price = Number(item.unit_price || 0);
        const discount = Number(item.discount_amount || 0);

        const amount =
          item.line_total !== undefined
            ? Number(item.line_total)
            : item.total_amount !== undefined
              ? Number(item.total_amount)
              : quantity * price - discount;

        return `
          <tr>
            <td class="center">${index + 1}</td>
            <td>${this.escapeHTML(item.description || '-')}</td>
            <td class="right">${this.escapeHTML(quantity)}</td>
            <td>${this.escapeHTML(item.unit || '-')}</td>
            <td class="right">${this.money(price)}</td>
            <td class="right">${this.money(discount)}</td>
            <td class="right">${this.money(amount)}</td>
          </tr>
        `;
      })
      .join('');

    // 6. GST rows.
    const gstRows = `
      ${Number(q.cgst_rate || 0) > 0 ? `
        <tr>
          <td>CGST (${this.money(q.cgst_rate)}%)</td>
          <td class="right">${this.money(q.cgst_amount)}</td>
        </tr>
      ` : ''}

      ${Number(q.sgst_rate || 0) > 0 ? `
        <tr>
          <td>SGST (${this.money(q.sgst_rate)}%)</td>
          <td class="right">${this.money(q.sgst_amount)}</td>
        </tr>
      ` : ''}

      ${Number(q.igst_rate || 0) > 0 ? `
        <tr>
          <td>IGST (${this.money(q.igst_rate)}%)</td>
          <td class="right">${this.money(q.igst_amount)}</td>
        </tr>
      ` : ''}
    `;

    // 7. Notes / Terms & Conditions.
    // Uses notes first, then terms_and_conditions if supplied.
    const notes = q.notes || q.terms_and_conditions || '';

    const notesHTML = notes
      ? `
        <div class="notes">
          <div class="section-title">
            NOTES / TERMS &amp; CONDITIONS
          </div>

          <div class="notes-content">
            ${this.escapeHTML(notes)}
          </div>
        </div>
      `
      : '';

    // 8. Bank details.
    const bankDetails = [
      company.bank_name &&
        `Bank: ${company.bank_name}`,

      company.bank_account_name &&
        `Account Name: ${company.bank_account_name}`,

      company.bank_account_number &&
        `Account Number: ${company.bank_account_number}`,

      company.bank_ifsc &&
        `IFSC: ${company.bank_ifsc}`,
    ]
      .filter(Boolean)
      .map(value => this.escapeHTML(value))
      .join('<br>');

    // 9. Generate HTML.
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">

        <title>
          Quotation ${this.escapeHTML(q.quotation_no)}
        </title>

        <style>

          @page {
            size: A4;
            margin: 18mm;
          }

          * {
            box-sizing: border-box;
          }

          body {
            font-family: Arial, sans-serif;
            color: #333;
            font-size: 12px;
            line-height: 1.5;
            margin: 0;
            background: #fff;
          }

          /* COMPANY HEADER */

          .header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            border-bottom: 3px solid #17365d;
            padding-bottom: 16px;
          }

          .company-info {
            display: flex;
            align-items: flex-start;
            gap: 14px;
            max-width: 75%;
          }

          .company-logo {
            width: 100px;
            height: 80px;
            flex-shrink: 0;
            display: flex;
            align-items: center;
            justify-content: center;
          }

          .company-logo img {
            max-width: 100px;
            max-height: 80px;
            width: auto;
            height: auto;
            object-fit: contain;
          }

          .company-name {
            font-size: 22px;
            font-weight: bold;
            color: #17365d;
          }

          .company-details {
            margin-top: 6px;
            color: #555;
            font-size: 11px;
            line-height: 1.6;
          }

          .document-title {
            text-align: right;
            font-size: 27px;
            font-weight: bold;
            color: #17365d;
          }

          /* QUOTATION DETAILS */

          .meta {
            margin-top: 20px;
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
          }

          .meta div {
            margin-bottom: 5px;
          }

          .meta strong {
            color: #333;
          }

          /* CUSTOMER DETAILS */

          .customer-box {
            background: #eef3f8;
            border-left: 4px solid #17365d;
            padding: 12px;
            margin-top: 22px;
            line-height: 1.7;
            page-break-inside: avoid;
          }

          .section-title {
            color: #17365d;
            font-weight: bold;
            font-size: 12px;
            margin-bottom: 6px;
          }

          /* ITEMS TABLE */

          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 20px;
          }

          thead {
            display: table-header-group;
          }

          th {
            background: #17365d;
            color: #fff;
            padding: 9px 7px;
            text-align: left;
            font-size: 11px;
            font-weight: bold;
            border: none;
          }

          td {
            padding: 9px 7px;
            border-bottom: 1px solid #ddd;
            font-size: 11px;
            vertical-align: middle;
          }

          tbody tr:nth-child(even) {
            background: #f6f8fa;
          }

          tbody tr {
            page-break-inside: avoid;
          }

          .right {
            text-align: right;
          }

          .center {
            text-align: center;
          }

          /* TOTALS - INVOICE STYLE */

          .totals {
            width: 48%;
            margin-left: auto;
            margin-top: 24px;
            border-collapse: collapse;
          }

          .totals tbody tr {
            background: transparent !important;
            page-break-inside: avoid;
          }

          .totals td {
            padding: 8px 0;
            border: none;
            background: transparent;
            color: #333;
            font-size: 12px;
          }

          .totals td:first-child {
            text-align: left;
          }

          .totals td:last-child {
            text-align: right;
            font-weight: bold;
          }

          .totals .grand-total td {
            border-top: 3px solid #17365d;
            padding-top: 10px;
            padding-bottom: 4px;
            font-size: 16px;
            font-weight: bold;
            color: #222;
            background: transparent;
          }

          .totals .grand-total td:first-child {
            text-align: left;
          }

          .totals .grand-total td:last-child {
            text-align: right;
          }

          /* NOTES / TERMS & CONDITIONS */

          .notes {
            margin-top: 28px;
            padding-top: 12px;
            border-top: 1px solid #ddd;
          }

          .notes .section-title {
            font-size: 12px;
            font-weight: bold;
            color: #17365d;
            margin-bottom: 8px;
          }

          .notes-content {
            font-size: 11px;
            line-height: 1.7;
            color: #444;
            white-space: pre-wrap;
            overflow-wrap: anywhere;
          }

          /* BANK DETAILS */

          .bank {
            margin-top: 22px;
            padding-top: 12px;
            border-top: 1px solid #ddd;
            font-size: 11px;
            line-height: 1.7;
          }

          .bank .section-title {
            margin-bottom: 8px;
          }

          /* SIGNATURE */

          .signature {
            margin-top: 45px;
            text-align: right;
            font-size: 11px;
            line-height: 1.6;
            page-break-inside: avoid;
          }

          /* FOOTER */

          .footer {
            margin-top: 35px;
            padding-top: 10px;
            border-top: 1px solid #ddd;
            text-align: center;
            color: #777;
            font-size: 10px;
            line-height: 1.5;
          }

          /* PRINT SETTINGS */

          @media print {
            body {
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }

            thead {
              display: table-header-group;
            }

            tr {
              page-break-inside: avoid;
            }

            .customer-box,
            .signature {
              page-break-inside: avoid;
            }
          }

        </style>
      </head>

      <body>

        <!-- COMPANY HEADER -->

        <div class="header">

          <div class="company-info">

            ${logoHTML ? `
              <div class="company-logo">
                ${logoHTML}
              </div>
            ` : ''}

            <div>

              <div class="company-name">
                ${this.escapeHTML(
                  company.trade_name ||
                  company.company_name ||
                  'Company'
                )}
              </div>

              <div class="company-details">

                ${companyAddress}<br>

                ${company.phone
                  ? `Phone: ${this.escapeHTML(company.phone)}<br>`
                  : ''}

                ${company.email
                  ? `Email: ${this.escapeHTML(company.email)}<br>`
                  : ''}

                ${company.gstin
                  ? `GSTIN: ${this.escapeHTML(company.gstin)}<br>`
                  : ''}

                ${company.pan
                  ? `PAN: ${this.escapeHTML(company.pan)}`
                  : ''}

              </div>

            </div>

          </div>

          <div class="document-title">
            QUOTATION
          </div>

        </div>

        <!-- QUOTATION DETAILS -->

        <div class="meta">

          <div>

            <div>
              <strong>Quotation No:</strong>
              ${this.escapeHTML(q.quotation_no || '-')}
            </div>

            <div>
              <strong>Quotation Date:</strong>
              ${this.formatDate(q.quotation_date)}
            </div>

            <div>
              <strong>Valid Until:</strong>
              ${this.formatDate(q.valid_until)}
            </div>

          </div>

        </div>

        <!-- CUSTOMER DETAILS -->

        <div class="customer-box">

          <div class="section-title">
            BILL TO
          </div>

          <strong>
            ${this.escapeHTML(q.customer_name || '-')}
          </strong>
          <br>

          ${q.customer_code
            ? `Customer Code: ${this.escapeHTML(q.customer_code)}<br>`
            : ''}

          ${customerAddress
            ? `${customerAddress}<br>`
            : ''}

          ${q.customer_email
            ? `Email: ${this.escapeHTML(q.customer_email)}<br>`
            : ''}

          ${q.customer_phone
            ? `Phone: ${this.escapeHTML(q.customer_phone)}<br>`
            : ''}

          ${q.customer_gstin
            ? `GSTIN: ${this.escapeHTML(q.customer_gstin)}<br>`
            : ''}

          ${q.customer_state_code
            ? `State Code: ${this.escapeHTML(q.customer_state_code)}`
            : ''}

        </div>

        <!-- ITEMS TABLE -->

        <table>

          <thead>
            <tr>
              <th>#</th>
              <th>Description</th>
              <th class="right">Qty</th>
              <th>Unit</th>
              <th class="right">Price</th>
              <th class="right">Discount</th>
              <th class="right">Amount</th>
            </tr>
          </thead>

          <tbody>

            ${itemRows || `
              <tr>
                <td colspan="7" class="center">
                  No items
                </td>
              </tr>
            `}

          </tbody>

        </table>

        <!-- TOTALS -->

        <table class="totals">

          <tbody>

            <tr>
              <td>Subtotal</td>
              <td class="right">
                ${this.money(q.subtotal)}
              </td>
            </tr>

            <tr>
              <td>Discount</td>
              <td class="right">
                ${this.money(q.discount_amount)}
              </td>
            </tr>

            ${gstRows}

            <tr class="grand-total">
              <td>GRAND TOTAL</td>
              <td class="right">
                ${this.money(q.total_amount)}
              </td>
            </tr>

          </tbody>

        </table>

        <!-- NOTES / TERMS & CONDITIONS -->

        ${notesHTML}

        <!-- BANK DETAILS -->

        <div class="bank">

          <div class="section-title">
            BANK DETAILS
          </div>

          ${bankDetails || '-'}

        </div>

        <!-- AUTHORISED SIGNATORY -->

        <div class="signature">

          For ${this.escapeHTML(
            company.trade_name ||
            company.company_name ||
            'Company'
          )}

          <br><br><br>

          <strong>
            ${this.escapeHTML(company.authorised_signatory || '')}
          </strong>

          <br>

          Authorised Signatory

        </div>

        <!-- FOOTER -->

        <div class="footer">
          ${this.escapeHTML(
            company.invoice_footer ||
            'Thank you for your business.'
          )}
        </div>

      </body>
      </html>
    `;

    // 10. Generate PDF using Puppeteer.
    const browser = await puppeteer.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
      ],
    });

    try {

      const page = await browser.newPage();

      await page.setContent(html, {
        waitUntil: 'load',
      });

      await page.emulateMediaType('print');

      const pdf = await page.pdf({
        format: 'A4',
        printBackground: true,
        preferCSSPageSize: true,
      });

      return Buffer.from(pdf);

    } finally {
      await browser.close();
    }
  }
}
