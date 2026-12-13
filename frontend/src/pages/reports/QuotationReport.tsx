
import { useCallback, useEffect, useState } from 'react';
import { getQuotationReport } from '../../api/reportAPI';
import { exportAllPages } from '../../utils/exportCSV';
import type { CsvColumn } from '../../utils/exportCSV';
import type {
  QuotationReportRow,
  ReportPagination,
} from '../../api/reportAPI';

const formatCurrency = (
  value: number | string | null | undefined
) =>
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
    SENT: 'bg-blue-100 text-blue-700',
    ACCEPTED: 'bg-green-100 text-green-700',
    REJECTED: 'bg-red-100 text-red-700',
    EXPIRED: 'bg-orange-100 text-orange-700',
    CANCELLED: 'bg-gray-100 text-gray-600',
  };

  return styles[status] || 'bg-gray-100 text-gray-700';
};

const quotationCsvColumns: CsvColumn<QuotationReportRow>[] = [
  { header: 'Quotation Number', key: 'quotation_no' },
  {
    header: 'Quotation Date',
    key: 'quotation_date',
    format: (value) => String(value || '').split('T')[0],
  },
  {
    header: 'Valid Until',
    key: 'valid_until',
    format: (value) => value ? String(value).split('T')[0] : '',
  },
  { header: 'Customer Code', key: 'customer_code' },
  { header: 'Customer Name', key: 'customer_name' },
  { header: 'Subtotal', key: 'subtotal' },
  { header: 'Discount', key: 'discount_amount' },
  { header: 'Tax', key: 'tax_amount' },
  { header: 'Total Amount', key: 'total_amount' },
  { header: 'Status', key: 'status' },
  { header: 'Invoice Number', key: 'invoice_no' },
  {
    header: 'Invoice Date',
    key: 'invoice_date',
    format: (value) => value ? String(value).split('T')[0] : '',
  },
];

export default function QuotationReport() {
  const [quotations, setQuotations] = useState<QuotationReportRow[]>([]);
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

  // Export all records matching the currently selected filters.
  const handleExportCSV = async () => {
    try {
      setExporting(true);

      await exportAllPages(
        (page, limit) =>
          getQuotationReport({
            from_date: fromDate || undefined,
            to_date: toDate || undefined,
            search: search.trim() || undefined,
            status: status || undefined,
            page,
            limit,
          }),
        quotationCsvColumns,
        'quotation-report.csv'
      );
    } catch (error) {
      console.error('Quotation CSV export error:', error);

      alert(
        error instanceof Error
          ? error.message
          : 'Failed to export quotation report'
      );
    } finally {
      setExporting(false);
    }
  };

  const loadReport = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const result = await getQuotationReport({
        from_date: fromDate || undefined,
        to_date: toDate || undefined,
        search: search.trim() || undefined,
        status: status || undefined,
        page: currentPage,
        limit: itemsPerPage,
      });

      setQuotations(result.data);
      setPagination(result.pagination);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load quotation report.'
      );
    } finally {
      setLoading(false);
    }
  }, [
    fromDate,
    toDate,
    search,
    status,
    currentPage,
    itemsPerPage,
  ]);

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

      {/* Page Header */}
      <div className="text-left">
        <h2 className="text-xl font-semibold">
          Quotation Reports
        </h2>

        <p className="mt-1 text-sm text-gray-500">
          View and filter your quotation records.
        </p>
      </div>

      {/* Filters */}
      <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">

          {/* From Date */}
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

          {/* To Date */}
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

          {/* Status */}
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Quotation Status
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
              <option value="SENT">Sent</option>
              <option value="ACCEPTED">Accepted</option>
              <option value="REJECTED">Rejected</option>
              <option value="EXPIRED">Expired</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>

          {/* Search */}
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Search
            </label>

            <input
              type="text"
              value={search}
              placeholder="Quotation no. or customer"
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
            disabled={exporting || loading || totalRecords === 0}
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
          <h2 className="font-semibold text-gray-800">
            Quotation List
          </h2>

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
                  'Quotation No.',
                  'Customer',
                  'Quotation Date',
                  'Valid Until',
                  'Subtotal',
                  'Tax',
                  'Total',
                  'Status',
                  'Invoice No.',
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
                  <td
                    colSpan={9}
                    className="px-4 py-10 text-center text-sm text-gray-500"
                  >
                    Loading quotation report...
                  </td>
                </tr>
              ) : quotations.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="px-4 py-10 text-center text-sm text-gray-500"
                  >
                    No quotation records found.
                  </td>
                </tr>
              ) : (
                quotations.map((quotation) => (
                  <tr
                    key={quotation.id}
                    className="hover:bg-gray-50"
                  >
                    <td className="whitespace-nowrap px-4 py-3 text-sm font-medium text-blue-700">
                      {quotation.quotation_no}
                    </td>

                    <td className="px-4 py-3 text-sm text-gray-700">
                      <div className="font-medium">
                        {quotation.customer_name}
                      </div>

                      <div className="text-xs text-gray-500">
                        {quotation.customer_code}
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600">
                      {formatDate(quotation.quotation_date)}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600">
                      {formatDate(quotation.valid_until)}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-700">
                      {formatCurrency(quotation.subtotal)}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-700">
                      {formatCurrency(quotation.tax_amount)}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 text-sm font-semibold text-gray-800">
                      {formatCurrency(quotation.total_amount)}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusStyle(quotation.status)}`}
                      >
                        {quotation.status.replace('_', ' ')}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600">
                      {quotation.invoice_no || '-'}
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
                <option key={size} value={size}>
                  {size}
                </option>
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
