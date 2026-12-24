
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { deleteQuotation, getQuotations, updateQuotationStatus, downloadQuotationPDF, previewQuotationPDF,
} from '../../api/quotationAPI';
import { Eye, SquarePen, Trash2, FileDown, ExternalLink } from 'lucide-react';
import type { Quotation, QuotationStatus, } from '../../types/quotationTypes';

export default function QuotationList() {
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const loadQuotations = async () => {
    try {
      setLoading(true);
      setError('');
      setQuotations(await getQuotations());
    } catch {
      setError('Unable to load quotations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuotations();
  }, []);

  const filtered = quotations.filter((quotation) =>
    `${quotation.quotation_no} ${quotation.customer_name}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedQuotations = filtered.slice( startIndex, endIndex );
  const pageNumbers = Array.from(
    { length: totalPages },
    (_, index) => index + 1
  );

  useEffect(() => {
    if (totalPages === 0 && currentPage !== 1) {
      setCurrentPage(1);
    } else if (totalPages > 0 && currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  const changeStatus = async (
    id: number,
    status: QuotationStatus,
  ) => {
    try {
      await updateQuotationStatus(id, status);
      await loadQuotations();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Status update failed',
      );
    }
  };

  const remove = async (id: number) => {
    if (!window.confirm('Delete this draft quotation?')) return;

    try {
      await deleteQuotation(id);
      await loadQuotations();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const generatePDF = async (id: number, quotationNo: string) => {
    try {
      setDownloadingId(id);
      setError('');

      const pdfBlob = await downloadQuotationPDF(id);
      const url = window.URL.createObjectURL(pdfBlob);
      const link = document.createElement('a');

      link.href = url;
      link.download = `${quotationNo}.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

    //   window.URL.revokeObjectURL(url);
    setTimeout(() => {
    window.URL.revokeObjectURL(url);
    }, 1000);

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to generate quotation PDF',
      );
    } finally {
      setDownloadingId(null);
    }
  };

  // PDF TESTER
//   const handlePreviewPDF = async (id: number) => {
//   // Open a blank tab immediately to avoid popup blocking
//   const previewWindow = window.open('', '_blank');

//   if (!previewWindow) {
//     alert('Please allow popups to preview the quotation.');
//     return;
//   }

//   try {
//     const blob = await previewQuotationPDF(id);
//     const pdfUrl = URL.createObjectURL(blob);

//     previewWindow.location.href = pdfUrl;

//     // Keep the URL available while the PDF loads and is viewed.
//     // It is released after the preview tab is closed.
//     const releaseUrl = () => URL.revokeObjectURL(pdfUrl);
//     previewWindow.addEventListener('pagehide', releaseUrl, { once: true });

//   } catch (error) {
//     previewWindow.close();

//     alert(
//       error instanceof Error
//         ? error.message
//         : 'Unable to preview quotation',
//     );
//   }
// };

const handlePreviewPDF = async (id: number) => {
const previewWindow = window.open('', '_blank');

  if (!previewWindow) {
    alert('Please allow popups to preview the quotation.');
    return;
  }

  try {
    const blob = await previewQuotationPDF(id);
    const pdfUrl = URL.createObjectURL(blob);

    previewWindow.location.href = pdfUrl;

    previewWindow.addEventListener(
      'pagehide',
      () => URL.revokeObjectURL(pdfUrl),
      { once: true },
    );
  } catch (error) {
    previewWindow.close();

    alert(
      error instanceof Error
        ? error.message
        : 'Unable to preview quotation',
    );
  }
};


  if (loading) {
    return <div className="p-6">Loading quotations...</div>;
  }

  return (
    <div className="p-6-">
      <div className="text-left mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">All Quotations</h2>

          <p className="mt-1 text-sm text-gray-500">
              Manage your quotations information.
          </p>
        </div>

        <Link
          to="/quotations/add"
          className="rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
        >
         + Add Quotation
        </Link>
      </div>

      {error && (
        <p className="mb-3 rounded bg-red-50 p-3 text-red-700">
          {error}
        </p>
      )}
    {/* Search and count */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <input
          value={search}
          // onChange={(e) => setSearch(e.target.value)}
          onChange={(e) => {
            setSearch(e.target.value);
            setCurrentPage(1);
          }}
          placeholder="Search quotation number"
          className="w-full rounded-md border px-3 py-2 md:w-80 border-gray-300"
        />
        {/* Search quotation number or customer */}
        <span className="text-sm text-gray-500">
          Total quotations: {quotations.length}
        </span>
      </div>
      <div className="overflow-x-auto rounded-lg border border-gray-200 shadow-sm bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-100 text-gray-700">
            <tr>
              <th className="p-3 text-left">Quotation No</th>
              <th className="p-3 text-left">Customer</th>
              <th className="p-3 text-left">Date</th>
              <th className="p-3 text-right">Total</th>
              <th className="p-3 text-left">Status</th>
              <th className="p-3 text-left">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-200">
            {/* {filtered.map((quotation) => ( */}
            {paginatedQuotations.map((quotation) => (
              <tr key={quotation.id} className="border-t border-gray-200">
                <td className="p-3 font-medium">
                  {quotation.quotation_no}
                </td>

                <td className="p-3">
                  {quotation.customer_name}
                </td>

                <td className="p-3">
                  {String(quotation.quotation_date).slice(0, 10)}
                </td>

                <td className="p-3 text-right">
                  {Number(quotation.total_amount).toFixed(2)}
                </td>

                <td className="p-3">
                  <select
                    value={quotation.status}
                    onChange={(e) =>
                      changeStatus(
                        quotation.id,
                        e.target.value as QuotationStatus,
                      )
                    }
                    className="rounded-md border px-2 py-1 border-gray-300"
                  >
                    <option value={quotation.status}>
                      {quotation.status}
                    </option>

                    {quotation.status === 'DRAFT' && (
                      <>
                        <option value="SENT">SENT</option>
                        <option value="CANCELLED">CANCELLED</option>
                      </>
                    )}

                    {quotation.status === 'SENT' && (
                      <>
                        <option value="ACCEPTED">ACCEPTED</option>
                        <option value="REJECTED">REJECTED</option>
                        <option value="EXPIRED">EXPIRED</option>
                        <option value="CANCELLED">CANCELLED</option>
                      </>
                    )}

                    <option value="SENT">SENT</option>
                  </select>
                </td>

                <td className="p-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <Link
                      to={`/quotations/view/${quotation.id}`}
                      className="text-blue-600 hover:underline"
                    >
                      <div className="rounded-lg p-2 bg-blue-100 text-blue-600">
                          <Eye size={21} aria-hidden="true" />
                        </div>
                    </Link>

                    {(quotation.status === 'DRAFT' || quotation.status === 'SENT') && (
                      <>
                        <Link
                          to={`/quotations/edit/${quotation.id}`}
                          className="text-green-600 hover:underline"
                        >
                          <div className="rounded-lg p-2 bg-amber-100 text-amber-600">
                            <SquarePen size={21} aria-hidden="true" />
                          </div>
                        </Link>

                        <button
                          type="button"
                          onClick={() => remove(quotation.id)}
                          className="inline-flex items-center justify-center rounded-lg bg-red-100 p-2 text-red-600 transition-colors hover:bg-red-200 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Trash2 size={21} aria-hidden="true" />
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => generatePDF(quotation.id, quotation.quotation_no)}
                      disabled={downloadingId === quotation.id}
                      className="inline-flex items-center justify-center rounded-lg bg-slate-100 p-2 text-slate-600 transition-colors hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <FileDown size={21} aria-hidden="true" />
                      {/* {downloadingId === quotation.id
                        ? 'Generating...'
                        : 'Download PDF'} */}
                    </button>

                    <button
                        onClick={() => handlePreviewPDF(quotation.id)}
                        className="inline-flex items-center justify-center rounded-lg bg-blue-100 p-2 text-blue-600 transition-colors hover:bg-blue-200 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <ExternalLink size={21} aria-hidden="true" />
                    </button>

                  </div>
                </td>
              </tr>
            ))}

            {!filtered.length && (
              <tr>
                <td
                  colSpan={6}
                  className="p-5 text-center text-gray-500"
                >
                  No quotations found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Footer */}
      {/* <div className="mt-4 text-sm text-gray-500">
        Showing {filtered.length} of {quotations.length} quotations
      </div> */}

      {/* Pagination Footer */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">

        {/* Showing count */}
        <div className="text-sm text-gray-500">
          Showing {filtered.length === 0 ? 0 : startIndex + 1}
          {' '}to{' '}
          {Math.min(endIndex, filtered.length)}
          {' '}of {filtered.length} quotations
        </div>

        <div className="flex flex-wrap items-center gap-3">

          {/* Rows per page */}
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
              className="rounded-md border px-2 py-1 border-gray-300"
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </div>

          {/* Previous */}
          <button
            type="button"
            disabled={currentPage === 1 || totalPages === 0}
            onClick={() => setCurrentPage(prev => prev - 1)}
            className="border-gray-300 rounded-md border px-3 py-1 text-sm disabled:opacity-40"
          >
            Previous
          </button>

          {/* Page numbers */}
          {pageNumbers.map(page => (
            <button
              key={page}
              type="button"
              onClick={() => setCurrentPage(page)}
              className={`rounded-md border px-3 py-1 text-sm ${
                currentPage === page
                  ? 'border-blue-600 bg-blue-600 text-white'
                  : 'hover:bg-gray-100 border-gray-300'
              }`}
            >
              {page}
            </button>
          ))}

          {/* Next */}
          <button type="button" disabled={currentPage === totalPages || totalPages === 0}
            onClick={() => setCurrentPage(prev => prev + 1)}
            className="border-gray-300 rounded-md border px-3 py-1 text-sm disabled:opacity-40" >
            Next
          </button>

        </div>
      </div>


    </div>
  );
}
