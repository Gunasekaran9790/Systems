
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import {
  deleteInvoice,
  getInvoices,
  downloadInvoicePDF,
  previewInvoicePDF,
  issueInvoice,
} from '../../api/invoiceAPI';

import type {
  Invoice,
  InvoiceStatus,
} from '../../types/invoiceTypes';

import{ FileDown, ExternalLink , Eye, Trash2, BadgeDollarSign, FilePlus2 } from 'lucide-react';

const formatAmount = (value: number | string | null | undefined) =>
  Number(value || 0).toFixed(2);

const statusClass = (status: InvoiceStatus) => {
  switch (status) {
    case 'DRAFT':
      return 'bg-gray-100 text-gray-700';
    case 'UNPAID':
      return 'bg-yellow-100 text-yellow-800';
    case 'PARTIALLY_PAID':
      return 'bg-blue-100 text-blue-800';
    case 'PAID':
      return 'bg-green-100 text-green-800';
    default:
      return 'bg-gray-100 text-gray-700';
  }
};

export default function InvoiceList() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [search, setSearch] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  const [previewingId, setPreviewingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const [issuingId, setIssuingId] = useState<number | null>(null);

  const loadInvoices = async () => {
    try {
      setLoading(true);
      setError('');

      const result = await getInvoices();
      setInvoices(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load invoices.',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInvoices();
  }, []);

  const filtered = useMemo(() => {
    const searchText = search.trim().toLowerCase();

    if (!searchText) return invoices;

    return invoices.filter((invoice) =>
      [
        invoice.invoice_no,
        invoice.customer_name,
        invoice.customer_code,
        invoice.quotation_no || '',
      ]
        .join(' ')
        .toLowerCase()
        .includes(searchText),
    );
  }, [invoices, search]);

  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;

  const paginatedInvoices = filtered.slice(startIndex, endIndex);

  const pageNumbers = Array.from(
    { length: totalPages },
    (_, index) => index + 1,
  );

  useEffect(() => {
    if (totalPages === 0 && currentPage !== 1) {
      setCurrentPage(1);
    } else if (totalPages > 0 && currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  const handleIssueInvoice = async (invoice: Invoice) => {
    if (invoice.status !== 'DRAFT') {
      setError('Only draft invoices can be issued.');
      return;
    }

    if (!window.confirm(`Issue invoice ${invoice.invoice_no}?`)) {
      return;
    }

    try {
      setIssuingId(invoice.id);
      setError('');

      await issueInvoice(invoice.id);
      await loadInvoices();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to issue invoice.',
      );
    } finally {
      setIssuingId(null);
    }
  };

  const remove = async (invoice: Invoice) => {
    if (invoice.status !== 'DRAFT') {
      setError('Only draft invoices can be deleted.');
      return;
    }

    if (
      !window.confirm(
        `Delete draft invoice ${invoice.invoice_no}? This action cannot be undone.`,
      )
    ) {
      return;
    }

    try {
      setDeletingId(invoice.id);
      setError('');

      await deleteInvoice(invoice.id);
      await loadInvoices();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to delete invoice.',
      );
    } finally {
      setDeletingId(null);
    }
  };

  const generatePDF = async (
    id: number,
    invoiceNo: string,
  ) => {
    try {
      setDownloadingId(id);
      setError('');

      const pdfBlob = await downloadInvoicePDF(id);
      const url = window.URL.createObjectURL(pdfBlob);

      const link = document.createElement('a');
      link.href = url;
      link.download = `${invoiceNo}.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => {
        window.URL.revokeObjectURL(url);
      }, 1000);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to generate invoice PDF.',
      );
    } finally {
      setDownloadingId(null);
    }
  };

  const handlePreviewPDF = async (id: number) => {
    const previewWindow = window.open('', '_blank');

    if (!previewWindow) {
      alert('Please allow popups to preview the invoice.');
      return;
    }

    try {
      setPreviewingId(id);
      setError('');

      const blob = await previewInvoicePDF(id);
      const pdfUrl = URL.createObjectURL(blob);

      previewWindow.location.href = pdfUrl;

      previewWindow.addEventListener(
        'pagehide',
        () => URL.revokeObjectURL(pdfUrl),
        { once: true },
      );
    } catch (err) {
      previewWindow.close();

      setError(
        err instanceof Error
          ? err.message
          : 'Unable to preview invoice.',
      );
    } finally {
      setPreviewingId(null);
    }
  };

  if (loading) {
    return <div className="p-6">Loading invoices...</div>;
  }

  return (
    <div className="p-6-">
      {/* Header */}
      <div className="text-left mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">All Invoices</h2>

          <p className="mt-1 text-sm text-gray-500">
            Manage your invoices and download invoice PDFs.
          </p>
        </div>

        <Link
          to="/invoices/add"
          className="rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
        >
          + Create Invoice
        </Link>
      </div>

      {/* Error */}
      {error && (
        <div className="mb-4 rounded bg-red-50 p-3 text-red-700">
          {error}
        </div>
      )}

      {/* Search and count */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setCurrentPage(1);
          }}
          placeholder="Search invoice number or customer"
          className="w-full rounded border border-gray-300 p-2 md:max-w-sm"
        />

        <span className="text-sm text-gray-500">
          Total invoices: {invoices.length}
        </span>
      </div>

      {/* Invoice table */}
      <div className="overflow-x-auto rounded-lg rounded border border-gray-200 shadow-sm bg-white">
        <table className="w-full min-w-[950px] text-sm">
          <thead className="border-gray-200 bg-gray-50 text-gray-700">
            <tr>
              <th className="p-3 text-left">Invoice No</th>
              <th className="p-3 text-left">Quotation No</th>
              <th className="p-3 text-left">Customer</th>
              <th className="p-3 text-left">Invoice Date</th>
              {/* <th className="p-3 text-left">Due Date</th> */}
              <th className="p-3 text-right">Total</th>
              <th className="p-3 text-left">Status</th>
              <th className="p-3 text-left">Actions</th>
            </tr>
          </thead>

          <tbody className='divide-gray-200'>
            {paginatedInvoices.map((invoice) => (
              <tr key={invoice.id} className="border-t border-gray-200">
                <td className="p-3 font-medium">
                  {invoice.invoice_no}
                </td>

                <td className="p-3">
                  {invoice.quotation_no || '-'}
                </td>

                <td className="p-3">
                  <div>{invoice.customer_name}</div>
                  {invoice.customer_code && (
                    <span className="text-xs text-gray-500">
                      {invoice.customer_code}
                    </span>
                  )}
                </td>

                <td className="p-3">
                  {String(invoice.invoice_date).slice(0, 10)}
                </td>

                {/* <td className="p-3">
                  {invoice.due_date
                    ? String(invoice.due_date).slice(0, 10)
                    : '-'}
                </td> */}

                <td className="p-3 text-right font-medium">
                  {formatAmount(invoice.total_amount)}
                </td>

                <td className="p-3">
                  <span
                    className={`inline-block rounded px-2 py-1 text-xs font-medium ${statusClass(invoice.status)}`}
                  >
                    {invoice.status.replace('_', ' ')}
                  </span>
                </td>

                <td className="p-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <Link
                      to={`/invoices/view/${invoice.id}`}
                      className="text-blue-600 hover:underline"
                    >
                      {/* View */}
                      <div className="rounded-lg p-2 bg-blue-100 text-blue-600">
                          <Eye size={21} aria-hidden="true" />
                      </div>
                    </Link>

                    {invoice.status === 'DRAFT' && (
                      <button
                        type="button"
                        onClick={() => remove(invoice)}
                        disabled={deletingId === invoice.id}
                        className="inline-flex items-center justify-center rounded-lg bg-red-100 p-2 text-red-600 transition-colors hover:bg-red-200 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Trash2 size={21} aria-hidden="true" />
                        {/* {deletingId === invoice.id
                          ? 'Deleting...'
                          : 'Delete'} */}
                          
                      </button>
                    )}

                    {invoice.status === 'DRAFT' && (
                      <button
                        type="button"
                        onClick={() => handleIssueInvoice(invoice)}
                        disabled={issuingId === invoice.id}
                        className="inline-flex items-center justify-center rounded-lg bg-indigo-100 p-2 text-indigo-600 transition-colors hover:bg-indigo-200 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <FilePlus2 size={21} aria-hidden="true" />
                        {/* {issuingId === invoice.id ? 'Issuing...' : 'Issue Invoice'} */}
                      </button>
                    )}

                    {(invoice.status === 'UNPAID' ||
                      invoice.status === 'PARTIALLY_PAID') && (
                      <Link
                        to="/payments/add"
                        className="inline-flex items-center justify-center rounded-lg bg-emerald-100 p-2 text-emerald-700 transition-colors hover:bg-emerald-200 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <BadgeDollarSign size={21} aria-hidden="true" />
                      </Link>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        generatePDF(invoice.id, invoice.invoice_no)
                      }
                      disabled={downloadingId === invoice.id}
                      className="inline-flex items-center justify-center rounded-lg bg-slate-100 p-2 text-slate-600 transition-colors hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <FileDown size={21} aria-hidden="true" />
                      {/* {downloadingId === invoice.id
                        ? 'Generating...'
                        : 'Download PDF'} */}
                    </button>

                    <button
                      type="button"
                      onClick={() => handlePreviewPDF(invoice.id)}
                      disabled={previewingId === invoice.id}
                      className="inline-flex items-center justify-center rounded-lg bg-blue-100 p-2 text-blue-600 transition-colors hover:bg-blue-200 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <ExternalLink size={21} aria-hidden="true" />
                      {/* {previewingId === invoice.id
                        ? 'Loading...'
                        : 'Preview PDF'} */}
                    </button>
                  </div>
                </td>
              </tr>
            ))}

            {!filtered.length && (
              <tr>
                <td
                  colSpan={8}
                  className="p-5 text-center text-gray-500"
                >
                  No invoices found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <div className="text-sm text-gray-500">
          Showing {filtered.length === 0 ? 0 : startIndex + 1}
          {' '}to{' '}
          {Math.min(endIndex, filtered.length)}
          {' '}of {filtered.length} invoices
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-500">
              Rows per page:
            </span>

            <select
              value={itemsPerPage}
              onChange={(e) => {
                setItemsPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="rounded-md border border-gray-300 px-2 py-1 text-sm"
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </div>

          <button
            type="button"
            disabled={currentPage === 1 || totalPages === 0}
            onClick={() => setCurrentPage((prev) => prev - 1)}
            className="rounded-md border border-gray-300 px-3 py-1 text-sm disabled:opacity-40"
          >
            Previous
          </button>

          {pageNumbers.map((page) => (
            <button
              key={page}
              type="button"
              onClick={() => setCurrentPage(page)}
              className={`rounded-md border px-3 py-1 text-sm border-gray-300 ${
                currentPage === page
                  ? 'border-blue-600 bg-blue-600 text-white'
                  : 'hover:bg-gray-100'
              }`}
            >
              {page}
            </button>
          ))}

          <button
            type="button"
            disabled={currentPage === totalPages || totalPages === 0}
            onClick={() => setCurrentPage((prev) => prev + 1)}
            className="rounded-md border border-gray-300 px-3 py-1 text-sm disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
