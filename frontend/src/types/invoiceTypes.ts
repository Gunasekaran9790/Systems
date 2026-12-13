export type InvoiceStatus =
  | 'DRAFT'
  | 'UNPAID'
  | 'PARTIALLY_PAID'
  | 'PAID';

export interface InvoiceItem {
  id: number;
  invoice_id: number;
  product_id: number | null;
  description: string;
  quantity: number | string;
  unit: string | null;
  unit_price: number | string;
  discount_amount: number | string;
  tax_rate: number | string;
  tax_amount: number | string;
  total_amount: number | string;
  sku?: string | null;
  product_name?: string | null;
}

export interface Invoice {
  id: number;
  invoice_no: string;
  customer_id: number;
  quotation_id: number | null;
  quotation_no?: string | null;

  invoice_date: string;
  due_date: string | null;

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

  status: InvoiceStatus;
  notes: string | null;

  customer_code: string;
  customer_name: string;
  customer_email?: string | null;
  customer_phone?: string | null;
  customer_state?: string | null;
  customer_state_code?: string | null;
  customer_gstin?: string | null;

  customer_address_line1?: string | null;
  customer_address_line2?: string | null;
  customer_city?: string | null;
  customer_pincode?: string | null;

  items: InvoiceItem[];

  created_at?: string;
  updated_at?: string;
}

export interface AcceptedQuotation {
  id: number;
  quotation_no: string;
  quotation_date: string;
  valid_until: string | null;
  customer_id: number;

  customer_code: string;
  customer_name: string;

  subtotal: number | string;
  discount_amount: number | string;
  tax_amount: number | string;
  total_amount: number | string;
}

export interface InvoiceFormData {
  quotation_id: number;
  invoice_date: string;
  due_date: string | null;
  notes: string;
}

// Direct Invoice Types

export interface DirectInvoiceItemInput {
  product_id: number;
  quantity: string;
  discount_amount: string;
}

export interface DirectInvoiceFormData {
  customer_id: number;
  invoice_date: string;
  due_date: string | null;
  notes: string;
  cgst_rate: number;
  sgst_rate: number;
  igst_rate: number;
  items: DirectInvoiceItemInput[];
}

export interface DirectInvoiceResponse {
  success: boolean;
  message: string;
  data: {
    id: number;
    invoice_no: string;
    total_amount: number | string;
  };
}