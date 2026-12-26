
import puppeteer from 'puppeteer';
import type { RowDataPacket } from 'mysql2';
import db from '../config/db';
import fs from 'fs';
import path from 'path';

type InvoiceData = RowDataPacket & {
  invoice_no: string;
  invoice_date: string;
  due_date: string | null;
  customer_name: string;
  customer_code: string;
  customer_email?: string;
  customer_phone?: string;
  customer_address_line1?: string;
  customer_address_line2?: string;
  customer_city?: string;
  customer_state?: string;
  customer_state_code?: string;
  customer_pincode?: string;
  customer_gstin?: string;
  subtotal: number | string;
  discount_amount: number | string;
  cgst_rate: number | string;
  sgst_rate: number | string;
  igst_rate: number | string;
  cgst_amount: number | string;
  sgst_amount: number | string;
  igst_amount: number | string;
  tax_amount: number | string;
  total_amount: number | string;
  notes?: string;
  items: Array<{
    description: string;
    quantity: number | string;
    unit?: string;
    unit_price: number | string;
    discount_amount: number | string;
    total_amount: number | string;
  }>;
};

export class InvoicePDFService {
  private static getCompanyLogo(logoPath: unknown): string {
    if (typeof logoPath !== 'string' || !logoPath.trim()) {
      console.warn('Company logo path is empty in company table');
      return '';
    }

    // Database path: /uploads/company/company-logo-xxx.png
    // Remove the leading /uploads/ portion.
    const relativePath = logoPath
      .trim()
      .replace(/\\/g, '/')
      .replace(/^\/?uploads\//i, '');

    // Prevent paths from escaping the uploads directory.
    if (
      !relativePath ||
      relativePath.startsWith('/') ||
      relativePath.split('/').some(part => part === '..')
    ) {
      console.warn('Invalid company logo path:', logoPath);
      return '';
    }

    // Check both possible backend working directories.
    const uploadDirectories = [
      path.resolve(process.cwd(), 'public', 'uploads'),
      path.resolve(process.cwd(), 'backend', 'public', 'uploads'),
    ];

    let logoFilePath: string | undefined;

    for (const uploadDirectory of uploadDirectories) {
      const candidate = path.resolve(uploadDirectory, relativePath);

      if (
        candidate.startsWith(uploadDirectory + path.sep) &&
        fs.existsSync(candidate) &&
        fs.statSync(candidate).isFile()
      ) {
        logoFilePath = candidate;
        break;
      }
    }

    if (!logoFilePath) {
      console.error(
        'Company logo file not found. Database path:',
        logoPath,
        'Working directory:',
        process.cwd()
      );
      return '';
    }

    const extension = path.extname(logoFilePath).toLowerCase();

    const mimeTypes: Record<string, string> = {
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.gif': 'image/gif',
      '.webp': 'image/webp',
      '.svg': 'image/svg+xml',
    };

    const mimeType = mimeTypes[extension];

    if (!mimeType) {
      console.warn('Unsupported company logo format:', extension);
      return '';
    }

    try {
      const imageBuffer = fs.readFileSync(logoFilePath);
      return `data:${mimeType};base64,${imageBuffer.toString('base64')}`;
    } catch (error) {
      console.error('Unable to read company logo:', error);
      return '';
    }
  }

  private static escape(value: unknown): string {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  private static money(value: unknown): string {
    return Number(value ?? 0).toFixed(2);
  }

  private static date(value: unknown): string {
    if (!value) return '-';

    const date = new Date(String(value));

    if (Number.isNaN(date.getTime())) {
      return String(value);
    }

    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    });
  }

  static async generate(invoice: InvoiceData): Promise<Buffer> {
    const [companyRows] = await db.execute<RowDataPacket[]>(
      `SELECT *
       FROM company
       ORDER BY id ASC
       LIMIT 1`
    );

    const company = companyRows[0];

    if (!company) {
      throw new Error('Company details are not configured');
    }

    // Read the logo path directly from the company table.
    const companyLogo = this.getCompanyLogo(company.logo_path);

    const itemRows = invoice.items.map((item, index) => `
      <tr>
        <td class="center">${index + 1}</td>
        <td>${this.escape(item.description)}</td>
        <td class="right">${this.escape(item.quantity)}</td>
        <td>${this.escape(item.unit || '-')}</td>
        <td class="right">${this.money(item.unit_price)}</td>
        <td class="right">${this.money(item.discount_amount)}</td>
        <td class="right">${this.money(item.total_amount)}</td>
      </tr>
    `).join('');

    const companyAddress = [
      company.address_line1,
      company.address_line2,
      company.city,
      company.state,
      company.pincode,
      company.country,
    ]
      .filter(Boolean)
      .map((value: unknown) => this.escape(value))
      .join(', ');

    const companyAddress1 = [
      company.address_line1,
      company.address_line2,
      company.city,
    ]
      .filter(Boolean)
      .map((value: unknown) => this.escape(value))
      .join(', ');  

    const companyAddres2 = [
      company.state,
      company.pincode,
      company.country,
    ]
      .filter(Boolean)
      .map((value: unknown) => this.escape(value))
      .join(', ');      

    const customerAddress = [
      invoice.customer_address_line1,
      invoice.customer_address_line2,
      invoice.customer_city,
      invoice.customer_state,
      invoice.customer_pincode,
    ]
      .filter(Boolean)
      .map(value => this.escape(value))
      .join(', ');

    const gstRows = `
      ${Number(invoice.cgst_rate) > 0 ? `
        <tr>
          <td>CGST (${this.money(invoice.cgst_rate)}%)</td>
          <td class="right">${this.money(invoice.cgst_amount)}</td>
        </tr>` : ''}

      ${Number(invoice.sgst_rate) > 0 ? `
        <tr>
          <td>SGST (${this.money(invoice.sgst_rate)}%)</td>
          <td class="right">${this.money(invoice.sgst_amount)}</td>
        </tr>` : ''}

      ${Number(invoice.igst_rate) > 0 ? `
        <tr>
          <td>IGST (${this.money(invoice.igst_rate)}%)</td>
          <td class="right">${this.money(invoice.igst_amount)}</td>
        </tr>` : ''}
    `;

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Invoice ${this.escape(invoice.invoice_no)}</title>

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
          }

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
            gap: 10px;
            max-width: 100%;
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
            font-size: 18px;
            font-weight: bold;
            color: #17365d;
          }

          .company-details {
            margin-top: 6px;
            color: #555;
          }

          .document-title {
            text-align: right;
            font-size: 18px;
            font-weight: bold;
            color: #17365d;
          }

          .meta {
            margin-top: 20px;
            display: flex;
            justify-content: space-between;
          }

          .meta div {
            margin-bottom: 5px;
          }

          .customer-box {
            background: #eef3f8;
            border-left: 4px solid #17365d;
            padding: 12px;
            margin-top: 22px;
          }

          .section-title {
            color: #17365d;
            font-weight: bold;
            margin-bottom: 6px;
          }

          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 20px;
          }

          th {
            background: #17365d;
            color: white;
            padding: 9px 7px;
            text-align: left;
          }

          td {
            padding: 9px 7px;
          }

          tbody tr:nth-child(even) {
            background: #f6f8fa;
          }

          .right {
            text-align: right;
          }

          .center {
            text-align: center;
          }

          .totals {
            width: 48%;
            margin-left: auto;
            margin-top: 18px;
          }

          .totals td {
            padding: 6px;
          }

          .grand-total {
            color: #oooooo
            font-size: 15px;
            font-weight: bold;
          }

          .notes {
            margin-top: 28px;
            white-space: pre-wrap;
          }

          .bank {
            margin-top: 22px;
            padding-top: 12px;
            border-top: 1px solid #ddd;
          }

          .signature {
            margin-top: 45px;
            text-align: right;
          }

          .footer {
            margin-top: 35px;
            padding-top: 10px;
            border-top: 1px solid #ddd;
            text-align: center;
            color: #777;
            font-size: 10px;
          }
        </style>
      </head>

      <body>
        <div class="header">

          <div class="company-info">

            ${companyLogo ? `
              <div class="company-logo">
                <img src="${companyLogo}" alt="Company Logo">
              </div>
            ` : ''}

            <div>
              <div class="company-name">
                ${this.escape(company.trade_name || company.company_name)}
              </div>

              <div class="company-details">
                ${companyAddress1}<br>
                ${companyAddres2}<br>
                ${company.phone ? `<b>Phone:</b> ${this.escape(company.phone)}` : ''}
                ${company.email ? `<b>Email:</b> ${this.escape(company.email)}<br>` : ''}
                ${company.gstin ? `<b>GSTIN:</b> ${this.escape(company.gstin)}` : ''}
                ${company.pan ? `<b>PAN:</b> ${this.escape(company.pan)}` : ''}
              </div>
            </div>

          </div>

          <div class="document-title">INVOICE</div>
        </div>

        <div class="meta">
          <div>
            <div><strong>Invoice No:</strong> ${this.escape(invoice.invoice_no)}</div>
            <div><strong>Invoice Date:</strong> ${this.date(invoice.invoice_date)}</div>
          </div>

          ${invoice.quotation_no ? `
            <div>
                <div>
                <strong>Quotation No:</strong>
                ${this.escape(invoice.quotation_no)}
                </div>
            </div>
            ` : ''}

        </div>

        <div class="customer-box">
          <div class="section-title">BILL TO</div>
          <strong>${this.escape(invoice.customer_name)}</strong><br>
          ${customerAddress ? `${customerAddress}<br>` : ''}
          ${invoice.customer_phone ? `<b>Phone:</b> ${this.escape(invoice.customer_phone)}` : ''}
          ${invoice.customer_email ? `<b>Email:</b> ${this.escape(invoice.customer_email)}<br>` : ''}
          ${invoice.customer_gstin ? `<b>GSTIN:</b> ${this.escape(invoice.customer_gstin)}` : ''}
        </div>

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
            ${itemRows}
          </tbody>
        </table>

        <table class="totals">
          <tbody>
            <tr>
              <td>Subtotal</td>
              <td class="right">${this.money(invoice.subtotal)}</td>
            </tr>

            <tr>
              <td>Discount</td>
              <td class="right">${this.money(invoice.discount_amount)}</td>
            </tr>

            ${gstRows}

            <tr>
              <td>Tax Amount</td>
              <td class="right">${this.money(invoice.tax_amount)}</td>
            </tr>

            <tr class="grand-total">
              <td>GRAND TOTAL</td>
              <td class="right">${this.money(invoice.total_amount)}</td>
            </tr>
          </tbody>
        </table>

        ${invoice.notes ? `
          <div class="notes">
            <div class="section-title">NOTES / TERMS</div>
            ${this.escape(invoice.notes)}
          </div>
        ` : ''}

        <div class="bank">
          <div class="section-title">BANK DETAILS</div>
          ${company.bank_name ? `Bank: ${this.escape(company.bank_name)}<br>` : ''}
          ${company.bank_account_name ? `Account Name: ${this.escape(company.bank_account_name)}<br>` : ''}
          ${company.bank_account_number ? `Account Number: ${this.escape(company.bank_account_number)}<br>` : ''}
          ${company.bank_ifsc ? `IFSC: ${this.escape(company.bank_ifsc)}` : ''}
        </div>

        <div class="signature">
          For ${this.escape(company.trade_name || company.company_name)}<br><br><br>
          <strong>${this.escape(company.authorised_signatory || '')}</strong><br>
          Authorised Signatory
        </div>

        <div class="footer">
          ${this.escape(company.invoice_footer || 'Thank you for your business.')}
        </div>
      </body>
      </html>
    `;

    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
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
