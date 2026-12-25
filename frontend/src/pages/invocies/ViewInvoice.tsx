
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  getInvoiceById,
  downloadInvoicePDF,
  previewInvoicePDF,
} from '../../api/invoiceAPI';
import type { Invoice } from '../../types/invoiceTypes';

export default function ViewInvoice() {
  const { id } = useParams<{ id: string }>();
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pdfLoading, setPdfLoading] = useState(false);

  useEffect(() => {
    if (!id || !/^\d+$/.test(id)) {
      setError('Invalid invoice ID');
      setLoading(false);
      return;
    }

    getInvoiceById(Number(id))
      .then(setInvoice)
      .catch(() => setError('Unable to load invoice'))
      .finally(() => setLoading(false));
  }, [id]);

  const amount = (value: number | string | null | undefined) =>
    Number(value || 0).toFixed(2);

  const openPDF = async (download: boolean) => {
    if (!invoice) return;

    try {
      setPdfLoading(true);

      const blob = download
        ? await downloadInvoicePDF(invoice.id)
        : await previewInvoicePDF(invoice.id);

      const url = URL.createObjectURL(blob);

      if (download) {
        const link = document.createElement('a');
        link.href = url;
        link.download = `${invoice.invoice_no}.pdf`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
      } else {
        window.open(url, '_blank', 'noopener,noreferrer');
        // Keep the URL alive while the PDF tab is open.
        window.setTimeout(() => URL.revokeObjectURL(url), 60000);
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Unable to generate PDF');
    } finally {
      setPdfLoading(false);
    }
  };

  if (loading) return <div className="p-6">Loading...</div>;

  if (error || !invoice) {
    return (
      <div className="p-6 text-red-600">
        {error || 'Invoice not found'}
      </div>
    );
  }

  return (
    <div className="p-6-">
      <div className="text-left mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-semibold">{invoice.invoice_no}</h2>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => openPDF(false)}
            disabled={pdfLoading}
            className="rounded border border-gray-300 px-4 py-2 disabled:opacity-50"
          >
            Preview PDF
          </button>

          <button
            type="button"
            onClick={() => openPDF(true)}
            disabled={pdfLoading}
            className="rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
          >
            Download PDF
          </button>

          <Link to="/invoices" className="rounded border border-gray-300 px-4 py-2">
            Back
          </Link>
        </div>
      </div>

      <div className="text-left rounded border border-gray-200 shadow-sm bg-white p-5">
        <div className="grid gap-4 md:grid-cols-3 font-semibold">
          <div>
            <p className="text-lg text-gray-800">Customer</p>
            <p className="font-medium text-sm">{invoice.customer_name}</p>
            {invoice.customer_code && (
              <p className="text-sm text-gray-700">{invoice.customer_code}</p>
            )}
          </div>

          <div>
            <p className="text-lg text-gray-800">Invoice Date</p>
            <p className='text-sm'>{String(invoice.invoice_date).slice(0, 10)}</p>
          </div>

          <div>
            <p className="text-lg text-gray-800">Due Date</p>
            <p className='text-sm'>
              {invoice.due_date
                ? String(invoice.due_date).slice(0, 10)
                : '-'}
            </p>
          </div>

          <div>
            <p className="text-lg text-gray-800">Status</p>
            <p className="text-sm font-medium">{invoice.status}</p>
          </div>

          <div>
            <p className="text-lg text-gray-800">Quotation</p>
            <p className='text-sm'>{invoice.quotation_no || '-'}</p>
          </div>

          {invoice.customer_gstin && (
            <div>
              <p className="text-lg text-gray-800">GSTIN</p>
              <p className='text-sm'>{invoice.customer_gstin}</p>
            </div>
          )}
        </div>

        {/* <h2 className="mb-3 mt-8 font-semibold">Invoice Items</h2> */}

        <div className="overflow-x-auto pt-4">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-700">
              <tr>
                <th className="p-2 text-left">Description</th>
                <th className="p-2 text-right">Quantity</th>
                <th className="p-2 text-left">Unit</th>
                <th className="p-2 text-right">Price</th>
                <th className="p-2 text-right">Discount</th>
                <th className="p-2 text-right">Total</th>
              </tr>
            </thead>

            <tbody>
              {invoice.items?.map((item) => (
                <tr key={item.id} className="border-t">
                  <td className="p-2">{item.description}</td>
                  <td className="p-2 text-right">{item.quantity}</td>
                  <td className="p-2">{item.unit || '-'}</td>
                  <td className="p-2 text-right">
                    {amount(item.unit_price)}
                  </td>
                  <td className="p-2 text-right">
                    {amount(item.discount_amount)}
                  </td>
                  <td className="p-2 text-right">
                    {amount(item.total_amount)}
                  </td>
                </tr>
              ))}

              {!invoice.items?.length && (
                <tr>
                  <td colSpan={6} className="p-4 text-center text-gray-500">
                    No invoice items found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="ml-auto mt-6 max-w-sm space-y-2 text-sm">
          <div className="flex justify-between">
            <span>Subtotal after item discounts</span>
            <span>{amount(invoice.subtotal)}</span>
          </div>

          {Number(invoice.cgst_rate) > 0 && (
            <div className="flex justify-between">
              <span>CGST ({invoice.cgst_rate}%)</span>
              <span>{amount(invoice.cgst_amount)}</span>
            </div>
          )}

          {Number(invoice.sgst_rate) > 0 && (
            <div className="flex justify-between">
              <span>SGST ({invoice.sgst_rate}%)</span>
              <span>{amount(invoice.sgst_amount)}</span>
            </div>
          )}

          {Number(invoice.igst_rate) > 0 && (
            <div className="flex justify-between">
              <span>IGST ({invoice.igst_rate}%)</span>
              <span>{amount(invoice.igst_amount)}</span>
            </div>
          )}

          <div className="flex justify-between">
            <span>Total Tax</span>
            <span>{amount(invoice.tax_amount)}</span>
          </div>

          <div className="flex justify-between border-t pt-3 text-lg font-semibold">
            <span>Grand Total</span>
            <span>{amount(invoice.total_amount)}</span>
          </div>
        </div>

        {invoice.notes && (
          <div className="mt-8">
            <h2 className="font-semibold">Notes</h2>
            <p className="mt-2 whitespace-pre-wrap">{invoice.notes}</p>
          </div>
        )}
      </div>
    </div>
  );
}
