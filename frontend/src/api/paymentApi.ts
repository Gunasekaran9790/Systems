
import { apiRequest } from './client';

// =========================================
// TYPES
// =========================================

export type PaymentMethod =
  | 'CASH'
  | 'BANK'
  | 'UPI'
  | 'CARD'
  | 'CHEQUE'
  | 'OTHER';

export interface PaymentAllocationInput {
  invoice_id: number;
  amount: string;
}

export interface CreatePaymentInput {
  customer_id: number;
  payment_date: string;
  amount: string;
  payment_method: PaymentMethod;
  reference_no?: string | null;
  notes?: string | null;
  allocations: PaymentAllocationInput[];
}

export interface PaymentFilters {
  page?: number;
  limit?: number;
  customer_id?: number;
  search?: string;
  from_date?: string;
  to_date?: string;
}

export interface PendingInvoiceFilters {
  customer_id: number;
  page?: number;
  limit?: number;
  search?: string;
}

export interface Payment {
  id: number;
  payment_no: string;
  customer_id: number;
  customer_name: string;
  payment_date: string;
  amount: string;
  payment_method: PaymentMethod;
  reference_no?: string | null;
  notes?: string | null;
  created_by: number;
  created_at: string;
}

export interface PaymentAllocation {
  id: number;
  invoice_id: number;
  amount: string;
  invoice_no: string;
  invoice_date: string;
  total_amount: string;
}

export interface PaymentDetails extends Payment {
  allocations: PaymentAllocation[];
  allocated_amount: string;
  unallocated_amount: string;
}

export interface PendingInvoice {
  id: number;
  invoice_no: string;
  invoice_date: string;
  due_date: string;
  total_amount: string;
  paid_amount: string;
  pending_amount: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  success: boolean;
  message: string;
  data: T[];
  pagination: Pagination;
}

export interface CreatePaymentResponse {
  success: boolean;
  message: string;
  data: {
    id: number;
    payment_no: string;
  };
}

export interface PaymentDetailsResponse {
  success: boolean;
  message: string;
  data: PaymentDetails;
}

export interface PaymentCustomer {
  id: number;
  customer_code: string;
  name: string;
}

// =========================================
// PAYMENT API
// =========================================

export const paymentApi = {
  // Create payment
  create: (data: CreatePaymentInput) =>
    apiRequest<CreatePaymentResponse>(
      '/payments',
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    ),

  // Get all payments
  getAll: (filters: PaymentFilters = {}) => {
    const params = new URLSearchParams();

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params.append(key, String(value));
      }
    });

    return apiRequest<PaginatedResponse<Payment>>(
      `/payments?${params.toString()}`
    );
  },

  // Get pending invoices for a customer
  getPendingInvoices: (
    filters: PendingInvoiceFilters
  ) => {
    const params = new URLSearchParams();

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params.append(key, String(value));
      }
    });

    return apiRequest<PaginatedResponse<PendingInvoice>>(
      `/payments/pending-invoices?${params.toString()}`
    );
  },

  // Get payment details
  getById: (id: number) =>
    apiRequest<PaymentDetailsResponse>(
      `/payments/${id}`
    ),

  // Get customers with pending invoices
  getCustomersWithPendingInvoices: () =>
  apiRequest<{
    success: boolean;
    data: PaymentCustomer[];
  }>('/payments/customers-with-pending-invoices'),
  
};
