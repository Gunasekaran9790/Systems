
import { apiRequest } from './client';

// Report filters
export interface ReportFilters {
  from_date?: string;
  to_date?: string;
  customer_id?: number;
  search?: string;
  status?: string;
  payment_method?: string;
  page?: number;
  limit?: number;
}

// Pagination response
export interface ReportPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// Generic report response
export interface ReportResponse<T> {
  success: boolean;
  message: string;
  data: T[];
  pagination: ReportPagination;
}

// Quotation report row
export interface QuotationReportRow {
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
  status: string;
  invoice_no: string | null;
  invoice_date: string | null;
}

// Invoice report row
export interface InvoiceReportRow {
  id: number;
  invoice_no: string;
  invoice_date: string;
  due_date: string | null;
  customer_id: number;
  customer_code: string;
  customer_name: string;
  quotation_id: number | null;
  quotation_no: string | null;
  invoice_type: 'DIRECT' | 'QUOTATION';
  subtotal: number | string;
  discount_amount: number | string;
  tax_amount: number | string;
  total_amount: number | string;
  status: string;
  paid_amount: number | string;
  outstanding_amount: number | string;
}

// Payment report row
export interface PaymentReportRow {
  id: number;
  payment_no: string;
  payment_date: string;
  customer_id: number;
  customer_code: string;
  customer_name: string;
  amount: number | string;
  payment_method: string;
  reference_no: string | null;
  notes: string | null;
  allocated_amount: number | string;
  invoice_numbers: string | null;
}

// Build query string from filters
const buildQuery = (filters: ReportFilters = {}): string => {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      params.append(key, String(value));
    }
  });

  const query = params.toString();

  return query ? `?${query}` : '';
};

// Quotation report API
export const getQuotationReport = (
  filters: ReportFilters = {},
): Promise<ReportResponse<QuotationReportRow>> => {
  return apiRequest<ReportResponse<QuotationReportRow>>(
    `/reports/quotations${buildQuery(filters)}`,
  );
};

// Invoice report API
export const getInvoiceReport = (
  filters: ReportFilters = {},
): Promise<ReportResponse<InvoiceReportRow>> => {
  return apiRequest<ReportResponse<InvoiceReportRow>>(
    `/reports/invoices${buildQuery(filters)}`,
  );
};

// Payment report API
export const getPaymentReport = (
  filters: ReportFilters = {},
): Promise<ReportResponse<PaymentReportRow>> => {
  return apiRequest<ReportResponse<PaymentReportRow>>(
    `/reports/payments${buildQuery(filters)}`,
  );
};
