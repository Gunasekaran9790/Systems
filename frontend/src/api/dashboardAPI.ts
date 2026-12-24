
import { apiRequest } from './client';

export interface DashboardSummary {
  total_customers: number;
  total_products: number;
  quotations_this_fy: number;
  invoices_this_fy: number;
  sales_this_fy: number;
  payments_this_fy: number;
  outstanding_amount: number;
  overdue_amount: number;
}

export interface DashboardInvoiceStatus {
  status: string;
  total: number;
}

export interface DashboardMonthlySales {
  month: string;
  total_sales: number;
  invoice_count: number;
}

export interface DashboardRecentInvoice {
  id: number;
  invoice_no: string;
  invoice_date: string;
  total_amount: number | string;
  status: string;
  customer_name: string;
  customer_code: string;
}

export interface DashboardRecentPayment {
  id: number;
  payment_no: string;
  payment_date: string;
  amount: number | string;
  payment_method: string;
  customer_name: string;
  customer_code: string;
}

export interface DashboardData {
  financial_year: string;
  current_financial_year: string;
  summary: DashboardSummary;
  invoice_status: DashboardInvoiceStatus[];
  monthly_sales: DashboardMonthlySales[];
  recent_invoices: DashboardRecentInvoice[];
  recent_payments: DashboardRecentPayment[];
}

export interface DashboardResponse {
  success: boolean;
  message: string;
  data: DashboardData;
}

export const getDashboard = (
  financialYear?: string,
): Promise<DashboardResponse> => {
  const query = financialYear
    ? `?financial_year=${encodeURIComponent(financialYear)}`
    : '';

  return apiRequest<DashboardResponse>(`/dashboard${query}`);
};
