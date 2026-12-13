
import { useCallback, useEffect, useState } from 'react';
import { getPaymentReport } from '../../api/reportAPI';
import type { PaymentReportRow, ReportPagination, } from '../../api/reportAPI';
import { exportAllPages } from '../../utils/exportCSV';
import type { CsvColumn } from '../../utils/exportCSV';

const formatCurrency = (value: number | string | null | undefined) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(Number(value || 0));

const formatDate = (value?: string | null) => {
  if (!value) return '-';
  return value.split('T')[0].split('-').reverse().join('/');
};

const paymentMethodLabel = (method: string) => {
  const labels: Record<string, string> = {
    CASH: 'Cash',
    BANK: 'Bank',
    UPI: 'UPI',
    CARD: 'Card',
    CHEQUE: 'Cheque',
    OTHER: 'Other',
  };

  return labels[method] || method;
};

const paymentCsvColumns: CsvColumn<PaymentReportRow>[] = [
  { header: 'Payment Number', key: 'payment_no' },
  {
    header: 'Payment Date',
    key: 'payment_date',
    format: (value) => value ? String(value).split('T')[0] : '',
  },
  { header: 'Customer Code', key: 'customer_code' },
  { header: 'Customer Name', key: 'customer_name' },
  { header: 'Payment Method', key: 'payment_method' },
  { header: 'Reference Number', key: 'reference_no' },
  { header: 'Payment Amount', key: 'amount' },
  { header: 'Allocated Amount', key: 'allocated_amount' },
  { header: 'Invoice Numbers', key: 'invoice_numbers' },
  { header: 'Notes', key: 'notes' },
];

export default function PaymentReport() {
  const [payments, setPayments] = useState<PaymentReportRow[]>([]);
  const [pagination, setPagination] = useState<ReportPagination | null>(null);

  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [search, setSearch] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [exporting, setExporting] = useState(false);

  const handleExportCSV = async () => {
    try {
      setExporting(true);

      await exportAllPages(
        (page, limit) =>
          getPaymentReport({
            from_date: fromDate || undefined,
            to_date: toDate || undefined,
            search: search.trim() || undefined,
            payment_method: paymentMethod || undefined,
            page,
            limit,
          }),
        paymentCsvColumns,
        'payment-report.csv',
      );
    } catch (error) {
      console.error('Payment CSV export error:', error);
      alert(error instanceof Error ? error.message : 'Failed to export payment report');
    } finally {
      setExporting(false);
    }
  };

  const loadReport = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const result = await getPaymentReport({
        from_date: fromDate || undefined,
        to_date: toDate || undefined,
        search: search.trim() || undefined,
        payment_method: paymentMethod || undefined,
        page: currentPage,
        limit: itemsPerPage,
      });

      setPayments(result.data);
      setPagination(result.pagination);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load payment report.',
      );
    } finally {
      setLoading(false);
    }
  }, [fromDate, toDate, search, paymentMethod, currentPage, itemsPerPage]);

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  const resetFilters = () => {
    setFromDate('');
    setToDate('');
    setSearch('');
    setPaymentMethod('');
    setCurrentPage(1);
  };

  const totalPages = Math.max(1, pagination?.totalPages || 1);
  const totalRecords = pagination?.total || 0;

  return (
    <div className="space-y-6 p-6-">
      <div className="text-left">
        <h2 className="text-xl font-semibold">
          Payment Reports
        </h2>
        <p className="mt-1 text-sm text-gray-500">
          View customer payments and their invoice allocations.
        </p>
      </div>

      {/* Filters */}
      <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              From Date
            </label>
            <input
              type="date"
              value={fromDate}
              max={toDate || undefined}
              onChange={(e) => {
                setFromDate(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              To Date
            </label>
            <input
              type="date"
              value={toDate}
              min={fromDate || undefined}
              onChange={(e) => {
                setToDate(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Payment Method
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => {
                setPaymentMethod(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            >
              <option value="">All Methods</option>
              <option value="CASH">Cash</option>
              <option value="BANK">Bank</option>
              <option value="UPI">UPI</option>
              <option value="CARD">Card</option>
              <option value="CHEQUE">Cheque</option>
              <option value="OTHER">Other</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Search
            </label>
            <input
              type="text"
              value={search}
              placeholder="Payment no. or customer"
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        {/* Filter Actions */}
        <div className="mt-4 flex flex-wrap justify-between gap-3">

          <button
            type="button"
            onClick={handleExportCSV}
            disabled={exporting || loading || !payments.length}
            className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {exporting ? 'Exporting...' : 'Export CSV'}
          </button>

            <button
            type="button"
            onClick={resetFilters}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Reset Filters
          </button>
        </div>
{/* 
        <div className="mt-4 flex justify-end">
          
        </div> */}
      </div>

      {/* Report Table */}
      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
          <h2 className="font-semibold text-gray-800">Payment List</h2>
          <span className="text-sm text-gray-500">
            Total Records: {totalRecords}
          </span>
        </div>

        {error && (
          <div className="m-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                {[
                  'Payment No.',
                  'Payment Date',
                  'Customer',
                  'Payment Method',
                  'Reference No.',
                  'Amount Received',
                  'Allocated Amount',
                  'Invoice No(s).',
                ].map((heading) => (
                  <th
                    key={heading}
                    className="whitespace-nowrap px-4 py-3 text-left text-xs font-semibold uppercase text-gray-600"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-200 bg-white">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-sm text-gray-500">
                    Loading payment report...
                  </td>
                </tr>
              ) : payments.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-sm text-gray-500">
                    No payment records found.
                  </td>
                </tr>
              ) : (
                payments.map((payment) => (
                  <tr key={payment.id} className="hover:bg-gray-50">
                    <td className="whitespace-nowrap px-4 py-3 text-sm font-medium text-blue-700">
                      {payment.payment_no}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600">
                      {formatDate(payment.payment_date)}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">
                      <div className="font-medium">{payment.customer_name}</div>
                      <div className="text-xs text-gray-500">
                        {payment.customer_code}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-700">
                      {paymentMethodLabel(payment.payment_method)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600">
                      {payment.reference_no || '-'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm font-semibold text-gray-800">
                      {formatCurrency(payment.amount)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm text-green-700">
                      {formatCurrency(payment.allocated_amount)}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {payment.invoice_numbers || '-'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-col gap-3 border-t border-gray-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <span>Rows per page:</span>
            <select
              value={itemsPerPage}
              onChange={(e) => {
                setItemsPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="rounded border border-gray-300 px-2 py-1"
            >
              {[5, 10, 25, 50, 100].map((size) => (
                <option key={size} value={size}>{size}</option>
              ))}
            </select>
            <span>of {totalRecords}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentPage <= 1 || loading}
              onClick={() => setCurrentPage((page) => page - 1)}
              className="rounded border border-gray-300 px-3 py-1.5 text-sm disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>
            <span className="text-sm text-gray-600">
              Page {currentPage} of {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages || loading}
              onClick={() => setCurrentPage((page) => page + 1)}
              className="rounded border border-gray-300 px-3 py-1.5 text-sm disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
