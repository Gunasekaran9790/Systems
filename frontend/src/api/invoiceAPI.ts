
import { apiRequest, apiBlobRequest } from './client';
import type { Invoice, InvoiceFormData, AcceptedQuotation } from '../types/invoiceTypes';
import type { DirectInvoiceFormData, DirectInvoiceResponse } from '../types/invoiceTypes';

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export const getInvoices = async (): Promise<Invoice[]> => {
  const response = await apiRequest<ApiResponse<Invoice[]>>(
    '/invoices',
  );

  return response.data;
};

export const getInvoiceById = async (
  id: number,
): Promise<Invoice> => {
  const response = await apiRequest<ApiResponse<Invoice>>(
    `/invoices/${id}`,
  );

  return response.data;
};

export const getAcceptedQuotations = async (): Promise<
  AcceptedQuotation[]
> => {
  const response = await apiRequest<
    ApiResponse<AcceptedQuotation[]>
  >('/invoices/accepted-quotations');

  return response.data;
};

export const addInvoice = async (
  data: InvoiceFormData,
): Promise<Invoice> => {
  const response = await apiRequest<ApiResponse<Invoice>>(
    '/invoices',
    {
      method: 'POST',
      body: JSON.stringify(data),
    },
  );

  return response.data;
};

export const deleteInvoice = async (
  id: number,
): Promise<void> => {
  await apiRequest<ApiResponse<unknown>>(
    `/invoices/${id}`,
    {
      method: 'DELETE',
    },
  );
};

export const issueInvoice = async (
  id: number,
): Promise<void> => {
  await apiRequest<ApiResponse<unknown>>(
    `/invoices/${id}/issue`,
    {
      method: 'PATCH',
    },
  );
};

export const downloadInvoicePDF = async (
  id: number,
): Promise<Blob> => {
  return apiBlobRequest(
    `/invoices/${id}/pdf?download=true`,
  );
};

export const previewInvoicePDF = async (
  id: number,
): Promise<Blob> => {
  return apiBlobRequest(`/invoices/${id}/pdf`);
};

// Direct Invoice APIs

export const addDirectInvoice = (
  data: DirectInvoiceFormData,
): Promise<DirectInvoiceResponse> => {
  return apiRequest<DirectInvoiceResponse>(
    '/invoices/direct',
    {
      method: 'POST',
      body: JSON.stringify(data),
    },
  );
};

// export const addDirectInvoice = (
//   data: DirectInvoiceFormData,
// ): Promise<DirectInvoiceResponse> =>
//   apiRequest<DirectInvoiceResponse>('/invoices/direct', {
//     method: 'POST',
//     body: JSON.stringify(data),
//   });