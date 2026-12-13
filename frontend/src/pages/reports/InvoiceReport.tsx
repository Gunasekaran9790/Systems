
import { useCallback, useEffect, useState } from 'react';
import { getInvoiceReport } from '../../api/reportAPI';
import type { InvoiceReportRow, ReportPagination, } from '../../api/reportAPI';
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

const statusStyle = (status: string) => {
  const styles: Record<string, string> = {
    DRAFT: 'bg-gray-100 text-gray-700',
    UNPAID: 'bg-red-100 text-red-700',
    PARTIALLY_PAID: 'bg-orange-100 text-orange-700',
    PAID: 'bg-green-100 text-green-700',
  };

  return styles[status] || 'bg-gray-100 text-gray-700';
};

const invoiceCsvColumns: CsvColumn<InvoiceReportRow>[] = [
  { header: 'Invoice Number', key: 'invoice_no' },
  {
    header: 'Invoice Date',
    key: 'invoice_date',
    format: (value) => value ? String(value).split('T')[0] : '',
  },
  {
    header: 'Due Date',
    key: 'due_date',
    format: (value) => value ? String(value).split('T')[0] : '',
  },
  { header: 'Customer Code', key: 'customer_code' },
  { header: 'Customer Name', key: 'customer_name' },
  { header: 'Invoice Type', key: 'invoice_type' },
  { header: 'Quotation Number', key: 'quotation_no' },
  { header: 'Subtotal', key: 'subtotal' },
  { header: 'Discount', key: 'discount_amount' },
  { header: 'Tax', key: 'tax_amount' },
  { header: 'Total Amount', key: 'total_amount' },
  { header: 'Paid Amount', key: 'paid_amount' },
  { header: 'Outstanding Amount', key: 'outstanding_amount' },
  { header: 'Status', key: 'status' },
];

export default function InvoiceReport() {
  const [invoices, setInvoices] = useState<InvoiceReportRow[]>([]);
  const [pagination, setPagination] = useState<ReportPagination | null>(null);

  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');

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
          getInvoiceReport({
            from_date: fromDate || undefined,
            to_date: toDate || undefined,
            search: search.trim() || undefined,
            status: status || undefined,
            page,
            limit,
          }),
        invoiceCsvColumns,
        'invoice-report.csv',
      );
    } catch (error) {
      console.error('Invoice CSV export error:', error);
      alert(error instanceof Error ? error.message : 'Failed to export invoice report');
    } finally {
      setExporting(false);
    }
  };

  const loadReport = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const result = await getInvoiceReport({
        from_date: fromDate || undefined,
        to_date: toDate || undefined,
        search: search.trim() || undefined,
        status: status || undefined,
        page: currentPage,
        limit: itemsPerPage,
      });

      setInvoices(result.data);
      setPagination(result.pagination);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load invoice report.',
      );
    } finally {
      setLoading(false);
    }
  }, [fromDate, toDate, search, status, currentPage, itemsPerPage]);

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  const resetFilters = () => {
    setFromDate('');
    setToDate('');
    setSearch('');
    setStatus('');
    setCurrentPage(1);
  };

  const totalPages = Math.max(1, pagination?.totalPages || 1);
  const totalRecords = pagination?.total || 0;

  return (
    <div className="space-y-6 p-6-">
      <div className="text-left">
        <h2 className="text-xl font-semibold">
          Invoice Reports
        </h2>
        <p className="mt-1 text-sm text-gray-500">
          View invoice totals, payments received and outstanding balances.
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
              Invoice Status
            </label>
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            >
              <option value="">All Statuses</option>
              <option value="DRAFT">Draft</option>
              <option value="UNPAID">Unpaid</option>
              <option value="PARTIALLY_PAID">Partially Paid</option>
              <option value="PAID">Paid</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Search
            </label>
            <input
              type="text"
              value={search}
              placeholder="Invoice no. or customer"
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
          disabled={exporting || loading || !invoices.length}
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
        
      </div>

      {/* Report Table */}
      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
          <h2 className="font-semibold text-gray-800">Invoice List</h2>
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
                  'Invoice No.',
                  'Customer',
                  'Invoice Date',
                  'Due Date',
                  'Type',
                  'Quotation No.',
                  'Total',
                  'Paid',
                  'Outstanding',
                  'Status',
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
                  <td colSpan={10} className="px-4 py-10 text-center text-sm text-gray-500">
                    Loading invoice report...
                  </td>
                </tr>
              ) : invoices.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-10 text-center text-sm text-gray-500">
                    No invoice records found.
                  </td>
                </tr>
              ) : (
                invoices.map((invoice) => (
                  <tr key={invoice.id} className="hover:bg-gray-50">
                    <td className="whitespace-nowrap px-4 py-3 text-sm font-medium text-blue-700">
                      {invoice.invoice_no}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">
                      <div className="font-medium">{invoice.customer_name}</div>
                      <div className="text-xs text-gray-500">
                        {invoice.customer_code}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600">
                      {formatDate(invoice.invoice_date)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600">
                      {formatDate(invoice.due_date)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600">
                      {invoice.invoice_type === 'DIRECT' ? 'Direct' : 'Quotation'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600">
                      {invoice.quotation_no || '-'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm font-semibold text-gray-800">
                      {formatCurrency(invoice.total_amount)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm text-green-700">
                      {formatCurrency(invoice.paid_amount)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm font-semibold text-red-700">
                      {formatCurrency(invoice.outstanding_amount)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusStyle(invoice.status)}`}>
                        {invoice.status.replace('_', ' ')}
                      </span>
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
