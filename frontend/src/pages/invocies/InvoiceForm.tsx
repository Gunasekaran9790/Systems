
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  addInvoice,
  getAcceptedQuotations,
} from '../../api/invoiceAPI';
import { getQuotationById } from '../../api/quotationAPI';
import type { AcceptedQuotation } from '../../types/invoiceTypes';
import type { Quotation } from '../../types/quotationTypes';

interface InvoiceFormData {
  quotation_id: number;
  invoice_date: string;
  due_date: string | null;
  notes: string;
}

const initialForm: InvoiceFormData = {
  quotation_id: 0,
  invoice_date: new Date().toISOString().slice(0, 10),
  due_date: null,
  notes: '',
};

const formatAmount = (value: number | string | null | undefined) =>
  Number(value || 0).toFixed(2);

export default function InvoiceForm() {
  const navigate = useNavigate();

  const [form, setForm] = useState<InvoiceFormData>(initialForm);
  const [quotations, setQuotations] = useState<AcceptedQuotation[]>([]);
  const [quotationSearch, setQuotationSearch] = useState('');
  const [selectedQuotation, setSelectedQuotation] =
    useState<Quotation | null>(null);

  const [loading, setLoading] = useState(false);
  const [quotationLoading, setQuotationLoading] = useState(false);
  const [listLoading, setListLoading] = useState(true);

  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    let cancelled = false;

    const loadAcceptedQuotations = async () => {
      try {
        setListLoading(true);
        const result = await getAcceptedQuotations();

        if (!cancelled) {
          setQuotations(result);
        }
      } catch (error) {
        if (!cancelled) {
          setMessage(
            error instanceof Error
              ? error.message
              : 'Unable to load accepted quotations.',
          );
        }
      } finally {
        if (!cancelled) setListLoading(false);
      }
    };

    loadAcceptedQuotations();

    return () => {
      cancelled = true;
    };
  }, []);

  const filteredQuotations = useMemo(() => {
    const search = quotationSearch.trim().toLowerCase();

    if (!search) return quotations;

    return quotations.filter((quotation) =>
      `${quotation.quotation_no} ${quotation.customer_name} ${quotation.customer_code}`
        .toLowerCase()
        .includes(search),
    );
  }, [quotations, quotationSearch]);

  const selectQuotation = async (quotation: AcceptedQuotation) => {
    try {
      setMessage('');
      setErrors({});
      setQuotationLoading(true);
      setSelectedQuotation(null);

      // Load the complete quotation, including its items and GST rates.
      const details = await getQuotationById(quotation.id);

      if (details.status !== 'ACCEPTED') {
        setMessage('Only accepted quotations can be invoiced.');
        return;
      }

      setSelectedQuotation(details);
      setForm((prev) => ({
        ...prev,
        quotation_id: details.id,
      }));

      setQuotationSearch(
        `${details.quotation_no} - ${details.customer_name}`,
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Unable to load quotation details.',
      );
    } finally {
      setQuotationLoading(false);
    }
  };

  const subtotal = useMemo(() => {
    if (!selectedQuotation) return 0;

    return Number(selectedQuotation.subtotal || 0);
  }, [selectedQuotation]);

  const discountTotal = useMemo(() => {
    if (!selectedQuotation) return 0;

    return Number(selectedQuotation.discount_amount || 0);
  }, [selectedQuotation]);

  const cgstRate = Number(selectedQuotation?.cgst_rate || 0);
  const sgstRate = Number(selectedQuotation?.sgst_rate || 0);
  const igstRate = Number(selectedQuotation?.igst_rate || 0);

  const cgstAmount = Number(
    selectedQuotation?.cgst_amount ??
      (subtotal * cgstRate) / 100,
  );

  const sgstAmount = Number(
    selectedQuotation?.sgst_amount ??
      (subtotal * sgstRate) / 100,
  );

  const igstAmount = Number(
    selectedQuotation?.igst_amount ??
      (subtotal * igstRate) / 100,
  );

  const taxTotal = cgstAmount + sgstAmount + igstAmount;
  const grandTotal = subtotal + taxTotal;

  const saveInvoice = async (event: React.FormEvent) => {
    event.preventDefault();
    setMessage('');

    const validationErrors: Record<string, string> = {};

    if (!form.quotation_id || !selectedQuotation) {
      validationErrors.quotation_id = 'Please select an accepted quotation.';
    }

    if (!form.invoice_date) {
      validationErrors.invoice_date = 'Invoice date is required.';
    }

    if (
      form.due_date &&
      form.invoice_date &&
      form.due_date < form.invoice_date
    ) {
      validationErrors.due_date =
        'Due date cannot be earlier than invoice date.';
    }

    setErrors(validationErrors);

    if (Object.values(validationErrors).some(Boolean)) {
      setMessage('Please correct the highlighted errors.');
      return;
    }

    try {
      setLoading(true);

      // Only send editable invoice fields.
      // The backend copies and recalculates quotation items and GST.
      await addInvoice({
        quotation_id: form.quotation_id,
        invoice_date: form.invoice_date,
        due_date: form.due_date,
        notes: form.notes,
      });

      navigate('/invoices');
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Unable to create invoice.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6-">
      <div className="text-left mb-6 flex items-center justify-between">
        <h2 className="text-2xl font-semibold">Create Invoice</h2>

        <button
          type="button"
          onClick={() => navigate('/invoices')}
          className="rounded border px-4 py-2"
        >
          Back
        </button>
      </div>

      {message && (
        <div className="mb-4 rounded bg-red-50 p-3 text-red-700">
          {message}
        </div>
      )}

      <form onSubmit={saveInvoice} className="space-y-6">
        {/* Invoice details */}
        <section className="rounded border border-gray-200 shadow-sm bg-white p-5">
          <h2 className="mb-4 pb-4 font-semibold">Invoice Details</h2>

          <div className="grid gap-4 md:grid-cols-3 text-left">
            <div className="relative">
              <label className="mb-1 block text-sm font-medium">
                Accepted Quotation *
              </label>

              <input
                value={quotationSearch}
                onChange={(e) => {
                  setQuotationSearch(e.target.value);
                  setSelectedQuotation(null);
                  setForm((prev) => ({
                    ...prev,
                    quotation_id: 0,
                  }));
                }}
                placeholder="Search quotation number or customer"
                className="w-full rounded border border-gray-300 p-2"
                disabled={listLoading || quotationLoading}
              />

              {errors.quotation_id && (
                <p className="mt-1 text-sm text-red-600">
                  {errors.quotation_id}
                </p>
              )}

              {quotationSearch && !selectedQuotation &&
                filteredQuotations.length > 0 && (
                  <div className="absolute z-10 mt-1 max-h-56 w-full overflow-auto rounded border bg-white shadow">
                    {filteredQuotations.map((quotation) => (
                      <button
                        type="button"
                        key={quotation.id}
                        onClick={() => selectQuotation(quotation)}
                        className="block w-full border-b p-3 text-left hover:bg-gray-50"
                      >
                        <span className="font-medium">
                          {quotation.quotation_no}
                        </span>

                        <span className="block text-sm text-gray-600">
                          {quotation.customer_name}
                        </span>

                        <span className="block text-xs text-gray-500">
                          Total: {formatAmount(quotation.total_amount)}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

              {quotationSearch && !selectedQuotation &&
                !listLoading && filteredQuotations.length === 0 && (
                  <p className="mt-1 text-sm text-gray-500">
                    No matching accepted quotations found.
                  </p>
                )}

              {listLoading && (
                <p className="mt-1 text-sm text-gray-500">
                  Loading accepted quotations...
                </p>
              )}

              {quotationLoading && (
                <p className="mt-1 text-sm text-blue-600">
                  Loading quotation details...
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Invoice Date *
              </label>

              <input
                type="date"
                value={form.invoice_date}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    invoice_date: e.target.value,
                  }))
                }
                className="w-full rounded border border-gray-300 p-2"
              />

              {errors.invoice_date && (
                <p className="mt-1 text-sm text-red-600">
                  {errors.invoice_date}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Due Date
              </label>

              <input
                type="date"
                value={form.due_date || ''}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    due_date: e.target.value || null,
                  }))
                }
                className="w-full rounded border border-gray-300 p-2"
              />

              {errors.due_date && (
                <p className="mt-1 text-sm text-red-600">
                  {errors.due_date}
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Selected quotation/customer details */}
        {selectedQuotation && (
          <>
            <section className="rounded border bg-white p-5">
              <h2 className="mb-4 font-semibold">
                Customer and Quotation Information
              </h2>

              <div className="grid gap-4 text-sm md:grid-cols-3">
                <div>
                  <p className="text-gray-500">Quotation Number</p>
                  <p className="font-medium">
                    {selectedQuotation.quotation_no}
                  </p>
                </div>

                <div>
                  <p className="text-gray-500">Customer</p>
                  <p className="font-medium">
                    {selectedQuotation.customer_name}
                  </p>
                </div>

                <div>
                  <p className="text-gray-500">Customer Code</p>
                  <p className="font-medium">
                    {selectedQuotation.customer_code}
                  </p>
                </div>

                <div>
                  <p className="text-gray-500">Customer State</p>
                  <p className="font-medium">
                    {selectedQuotation.customer_state || 'Not set'}
                  </p>
                </div>

                <div>
                  <p className="text-gray-500">State Code</p>
                  <p className="font-medium">
                    {selectedQuotation.customer_state_code || 'Not set'}
                  </p>
                </div>

                <div>
                  <p className="text-gray-500">Quotation Date</p>
                  <p className="font-medium">
                    {String(selectedQuotation.quotation_date).slice(0, 10)}
                  </p>
                </div>
              </div>
            </section>

            {/* Copied quotation items */}
            <section className="rounded border bg-white p-5">
              <h2 className="mb-4 font-semibold">
                Invoice Items
              </h2>

              <p className="mb-3 text-sm text-gray-500">
                Items and prices are copied from the accepted quotation and
                cannot be changed here.
              </p>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] border-collapse text-sm">
                  <thead>
                    <tr className="bg-gray-50 text-left">
                      <th className="border p-2">Description</th>
                      <th className="border p-2">Qty</th>
                      <th className="border p-2">Unit</th>
                      <th className="border p-2">Unit Price</th>
                      <th className="border p-2">Discount</th>
                      <th className="border p-2 text-right">Amount</th>
                    </tr>
                  </thead>

                  <tbody>
                    {selectedQuotation.items.map((item, index) => {
                      const amount = Math.max(
                        0,
                        Number(item.quantity) * Number(item.unit_price) -
                          Number(item.discount_amount),
                      );

                      return (
                        <tr key={item.id ?? index}>
                          <td className="border p-2">
                            {item.description}
                          </td>
                          <td className="border p-2">
                            {Number(item.quantity)}
                          </td>
                          <td className="border p-2">
                            {item.unit || '-'}
                          </td>
                          <td className="border p-2">
                            {formatAmount(item.unit_price)}
                          </td>
                          <td className="border p-2">
                            {formatAmount(item.discount_amount)}
                          </td>
                          <td className="border p-2 text-right">
                            {formatAmount(amount)}
                          </td>
                        </tr>
                      );
                    })}

                    {!selectedQuotation.items.length && (
                      <tr>
                        <td
                          colSpan={6}
                          className="border p-4 text-center text-gray-500"
                        >
                          No quotation items found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            {/* GST and totals */}
            <section className="rounded border bg-white p-5">
              <h2 className="mb-4 font-semibold">GST and Invoice Summary</h2>

              <div className="ml-auto max-w-sm space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Discount</span>
                  <span>{formatAmount(discountTotal)}</span>
                </div>

                <div className="flex justify-between">
                  <span>Subtotal after item discounts</span>
                  <span>{formatAmount(subtotal)}</span>
                </div>

                {cgstRate > 0 || sgstRate > 0 ? (
                  <>
                    <div className="flex justify-between">
                      <span>CGST ({cgstRate}%)</span>
                      <span>{formatAmount(cgstAmount)}</span>
                    </div>

                    <div className="flex justify-between">
                      <span>SGST ({sgstRate}%)</span>
                      <span>{formatAmount(sgstAmount)}</span>
                    </div>
                  </>
                ) : null}

                {igstRate > 0 && (
                  <div className="flex justify-between">
                    <span>IGST ({igstRate}%)</span>
                    <span>{formatAmount(igstAmount)}</span>
                  </div>
                )}

                <div className="flex justify-between border-t pt-3 text-lg font-semibold">
                  <span>Grand Total</span>
                  <span>{formatAmount(grandTotal)}</span>
                </div>
              </div>
            </section>
          </>
        )}

        {/* Notes */}
        <section className="rounded border border-gray-200 shadow-sm bg-white p-5">
          <h2 className="mb-4 pb-4 font-semibold">Invoice Notes</h2>

          <textarea
            rows={3}
            value={form.notes}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                notes: e.target.value,
              }))
            }
            placeholder="Invoice notes"
            maxLength={5000}
            className="w-full rounded border border-gray-300 p-2"
          />
        </section>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate('/invoices')}
            className="rounded border border-gray-300 px-5 py-2"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={
              loading ||
              quotationLoading ||
              !selectedQuotation
            }
            className="rounded bg-blue-600 px-5 py-2 text-white disabled:opacity-50"
          >
            {loading ? 'Creating...' : 'Create Invoice'}
          </button>
        </div>
      </form>
    </div>
  );
}
