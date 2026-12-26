
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import type { FormEvent } from 'react';

import { addDirectInvoice } from '../../api/invoiceAPI';
import { getCustomers } from '../../api/customerAPI';
import { getProducts } from '../../api/productAPI';
import { companyAPI } from '../../api/companyAPI';

import type { Customer } from '../../types/customerTypes';
import type { Product } from '../../types/productTypes';

interface DirectInvoiceItem {
  rowId: number;
  product_id: number;
  quantity: string;
  discount_amount: string;
}

interface DirectInvoiceFormData {
  customer_id: number;
  invoice_date: string;
  due_date: string | null;
  notes: string;
  cgst_rate: number;
  sgst_rate: number;
  igst_rate: number;
  items: DirectInvoiceItem[];
}

const getLocalDate = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
};

const initialForm: DirectInvoiceFormData = {
  customer_id: 0,
  invoice_date: getLocalDate(),
  due_date: null,
  notes: '',
  cgst_rate: 0,
  sgst_rate: 0,
  igst_rate: 0,
  items: [
    {
      rowId: 1,
      product_id: 0,
      quantity: '1',
      discount_amount: '0.00',
    },
  ],
};

const formatAmount = (
  value: number | string | null | undefined,
) => Number(value || 0).toFixed(2);

const getItemGrossAmount = (
  item: DirectInvoiceItem,
  products: Product[],
) => {
  const product = products.find((p) => p.id === item.product_id);

  if (!product) return 0;

  return Number(item.quantity || 0) *
    Number(product.selling_price || 0);
};

export default function DirectInvoiceForm() {
  const navigate = useNavigate();

  const [form, setForm] = useState<DirectInvoiceFormData>(initialForm);

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);

  const [companyStateCode, setCompanyStateCode] = useState('');
  const [companySettingsLoaded, setCompanySettingsLoaded] = useState(false);

  const [loading, setLoading] = useState(false);
  const [listLoading, setListLoading] = useState(true);

  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [nextRowId, setNextRowId] = useState(2);

  // Load active customers and products.
  useEffect(() => {
    let cancelled = false;

    const loadData = async () => {
      try {
        setListLoading(true);

        const [customerResult, productResult] = await Promise.all([
          getCustomers(),
          getProducts(),
        ]);

        if (!cancelled) {
          setCustomers(
            customerResult.customers.filter(
              (customer) => customer.status === 'ACTIVE',
            ),
          );

          setProducts(
            productResult.products.filter(
              (product) => product.status === 'ACTIVE',
            ),
          );
        }
      } catch (error) {
        if (!cancelled) {
          setMessage(
            error instanceof Error
              ? error.message
              : 'Unable to load customers and products.',
          );
        }
      } finally {
        if (!cancelled) {
          setListLoading(false);
        }
      }
    };

    loadData();

    return () => {
      cancelled = true;
    };
  }, []);

  // Load company state code.
  useEffect(() => {
    let cancelled = false;

    const loadCompanySettings = async () => {
      try {
        const { company } = await companyAPI.getCompany();

        if (!cancelled) {
          setCompanyStateCode(
            company?.state_code?.trim() ?? '',
          );
        }
      } catch (error) {
        if (!cancelled) {
          setMessage(
            error instanceof Error
              ? error.message
              : 'Unable to load company settings.',
          );
        }
      } finally {
        if (!cancelled) {
          setCompanySettingsLoaded(true);
        }
      }
    };

    loadCompanySettings();

    return () => {
      cancelled = true;
    };
  }, []);

  const selectedCustomer = useMemo(
    () => customers.find(
      (customer) => customer.id === form.customer_id,
    ),
    [customers, form.customer_id],
  );

  const selectedProductIds = useMemo(
    () =>
      form.items
        .filter((item) => item.product_id > 0)
        .map((item) => item.product_id),
    [form.items],
  );

  // Determine whether company and customer belong to the same state.
  const isSameState = Boolean(
    companyStateCode &&
    selectedCustomer?.state_code &&
    companyStateCode === selectedCustomer.state_code.trim(),
  );

  const gstReady = Boolean(
    companySettingsLoaded &&
    companyStateCode &&
    selectedCustomer?.state_code?.trim(),
  );

  // Calculate subtotal and item discounts only.
  // Product tax_rate is intentionally not used here.
  const totals = useMemo(() => {
    let subtotal = 0;
    let discountTotal = 0;

    form.items.forEach((item) => {
      const product = products.find(
        (p) => p.id === item.product_id,
      );

      if (!product) return;

      const quantity = Number(item.quantity || 0);
      const unitPrice = Number(product.selling_price || 0);
      const discount = Number(item.discount_amount || 0);

      const gross = quantity * unitPrice;
      const taxableAmount = Math.max(0, gross - discount);

      subtotal += taxableAmount;
      discountTotal += discount;
    });

    return {
      subtotal,
      discountTotal,
    };
  }, [form.items, products]);

  // Calculate GST using invoice-level rates, just like QuotationForm.
  const cgstAmount = isSameState
    ? (totals.subtotal * form.cgst_rate) / 100
    : 0;

  const sgstAmount = isSameState
    ? (totals.subtotal * form.sgst_rate) / 100
    : 0;

  const igstAmount = selectedCustomer && !isSameState && gstReady
    ? (totals.subtotal * form.igst_rate) / 100
    : 0;

  const taxTotal = cgstAmount + sgstAmount + igstAmount;
  const grandTotal = totals.subtotal + taxTotal;

  const updateItem = (
    rowId: number,
    field: 'product_id' | 'quantity' | 'discount_amount',
    value: number | string,
  ) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.rowId === rowId
          ? {
              ...item,
              [field]: value,
              ...(field === 'product_id'
                ? { discount_amount: '0.00' }
                : {}),
            }
          : item,
      ),
    }));

    setErrors((prev) => ({
      ...prev,
      items: '',
    }));
  };

  const addItem = () => {
    setForm((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          rowId: nextRowId,
          product_id: 0,
          quantity: '1',
          discount_amount: '0.00',
        },
      ],
    }));

    setNextRowId((prev) => prev + 1);
  };

  const removeItem = (rowId: number) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.filter(
        (item) => item.rowId !== rowId,
      ),
    }));
  };

  const handleCustomerChange = (customerId: number) => {
    setForm((prev) => ({
      ...prev,
      customer_id: customerId,
      cgst_rate: 0,
      sgst_rate: 0,
      igst_rate: 0,
    }));

    setErrors((prev) => ({
      ...prev,
      customer_id: '',
      gst: '',
    }));
  };

  const updateGstRate = (
    field: 'cgst_rate' | 'sgst_rate' | 'igst_rate',
    value: string,
  ) => {
    setForm((prev) => ({
      ...prev,
      [field]: value === '' ? 0 : Number(value),
    }));

    setErrors((prev) => ({
      ...prev,
      gst: '',
    }));
  };

  const saveInvoice = async (
    // event: React.FormEvent<HTMLFormElement>,
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    setMessage('');

    const validationErrors: Record<string, string> = {};

    if (!form.customer_id || !selectedCustomer) {
      validationErrors.customer_id = 'Please select a customer.';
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

    if (!form.items.length) {
      validationErrors.items = 'Add at least one product.';
    }

    const productIds = form.items.map(
      (item) => item.product_id,
    );

    if (productIds.some((id) => !id)) {
      validationErrors.items =
        'Please select a product for every row.';
    }

    if (new Set(productIds).size !== productIds.length) {
      validationErrors.items =
        'Duplicate products are not allowed.';
    }

    if (!companySettingsLoaded) {
      validationErrors.gst =
        'Please wait while company settings are loading.';
    } else if (!companyStateCode) {
      validationErrors.gst =
        'Please configure the company state code in company settings.';
    } else if (!selectedCustomer?.state_code?.trim()) {
      validationErrors.gst =
        'Please configure the selected customer state code.';
    }

    const gstRates = [
      form.cgst_rate,
      form.sgst_rate,
      form.igst_rate,
    ];

    if (
      gstRates.some(
        (rate) =>
          !Number.isFinite(rate) ||
          rate < 0 ||
          rate > 100,
      )
    ) {
      validationErrors.gst =
        'GST rates must be between 0 and 100.';
    }

    if (gstReady && isSameState && form.igst_rate !== 0) {
      validationErrors.gst =
        'IGST cannot be applied for a same-state invoice.';
    }

    if (gstReady && !isSameState &&
      (form.cgst_rate !== 0 || form.sgst_rate !== 0)
    ) {
      validationErrors.gst =
        'CGST and SGST cannot be applied for an interstate invoice.';
    }

    for (const item of form.items) {
      const quantity = Number(item.quantity);
      const discount = Number(item.discount_amount);
      const gross = getItemGrossAmount(item, products);

      if (
        !/^\d{1,10}(\.\d{1,3})?$/.test(item.quantity) ||
        !Number.isFinite(quantity) ||
        quantity <= 0
      ) {
        validationErrors.items =
          'Enter a valid quantity (maximum 3 decimal places).';
        break;
      }

      if (
        !/^\d{1,13}(\.\d{1,2})?$/.test(item.discount_amount) ||
        !Number.isFinite(discount) ||
        discount < 0
      ) {
        validationErrors.items =
          'Enter a valid discount amount.';
        break;
      }

      if (discount > gross) {
        validationErrors.items =
          'Discount cannot exceed the product amount.';
        break;
      }
    }

    setErrors(validationErrors);

    if (Object.values(validationErrors).some(Boolean)) {
      setMessage('Please correct the highlighted errors.');
      return;
    }

    try {
      setLoading(true);

      await addDirectInvoice({
        customer_id: form.customer_id,
        invoice_date: form.invoice_date,
        due_date: form.due_date,
        notes: form.notes,

        // Send only the applicable GST rates.
        cgst_rate: isSameState ? form.cgst_rate : 0,
        sgst_rate: isSameState ? form.sgst_rate : 0,
        igst_rate: isSameState ? 0 : form.igst_rate,

        items: form.items.map((item) => ({
          product_id: item.product_id,
          quantity: item.quantity,
          discount_amount: Number(
            item.discount_amount,
          ).toFixed(2),
        })),
      });

      navigate('/invoices');
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Unable to create direct invoice.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6-">
      <div className="text-left mb-6 flex items-center justify-between">
        <h2 className="text-2xl font-semibold">
          Create Direct Invoice
        </h2>

        <button
          type="button"
          onClick={() => navigate('/invoices')}
          className="rounded border border-gray-300 px-4 py-2"
        >
          Back
        </button>
      </div>

      {message && (
        <div className="mb-4 rounded bg-red-50 p-3 text-red-700">
          {message}
        </div>
      )}

      {listLoading && (
        <p className="mb-4 text-sm text-gray-500">
          Loading customers and products...
        </p>
      )}

      <form onSubmit={saveInvoice} className="space-y-6">

        {/* Invoice details */}
        <section className="rounded border border-gray-200 shadow-sm bg-white p-5">
          <h2 className="mb-4 pb-4 font-semibold">
            Invoice Details
          </h2>

          <div className="grid gap-4 md:grid-cols-3 text-left">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Customer *
              </label>

              <select
                value={form.customer_id || ''}
                onChange={(e) =>
                  handleCustomerChange(Number(e.target.value))
                }
                disabled={listLoading}
                className="w-full rounded border border-gray-300 p-2"
              >
                <option value="">Select Customer</option>

                {customers.map((customer) => (
                  <option
                    key={customer.id}
                    value={customer.id}
                  >
                    {customer.customer_code} - {customer.name}
                  </option>
                ))}
              </select>

              {errors.customer_id && (
                <p className="mt-1 text-sm text-red-600">
                  {errors.customer_id}
                </p>
              )}

              {!listLoading && customers.length === 0 && (
                <p className="mt-1 text-sm text-gray-500">
                  No active customers found.
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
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
              <label className="mb-1 block text-sm font-medium text-gray-700">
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

        {/* Customer information */}
        {selectedCustomer && (
          <section className="rounded border border-gray-200 shadow-sm bg-white p-5">
            <h2 className="mb-4 pb-4 font-semibold">
              Customer Information
            </h2>

            <div className="grid gap-4 text-left text-sm md:grid-cols-3">
              <div>
                <p className="text-gray-700 font-semibold">Customer Name</p>
                <p className="font-medium">
                  {selectedCustomer.name}
                </p>
              </div>

              <div>
                <p className="text-gray-700 font-semibold">Customer Code</p>
                <p className="font-medium">
                  {selectedCustomer.customer_code}
                </p>
              </div>

              <div>
                <p className="text-gray-700 font-semibold">Company</p>
                <p className="font-medium">
                  {selectedCustomer.company_name || '-'}
                </p>
              </div>

              <div>
                <p className="text-gray-700 font-semibold">Phone</p>
                <p className="font-medium">
                  {selectedCustomer.phone_1 || '-'}
                </p>
              </div>

              <div>
                <p className="text-gray-700 font-semibold">Email</p>
                <p className="font-medium">
                  {selectedCustomer.email || '-'}
                </p>
              </div>

              <div>
                <p className="text-gray-700 font-semibold">State</p>
                <p className="font-medium">
                  {selectedCustomer.state || 'Not set'}
                </p>
              </div>

              <div>
                <p className="text-gray-700 font-semibold">State Code</p>
                <p className="font-medium">
                  {selectedCustomer.state_code || 'Not set'}
                </p>
              </div>

              <div>
                <p className="text-gray-700 font-semibold">
                  GSTIN / Tax Number
                </p>
                <p className="font-medium">
                  {selectedCustomer.tax_number || '-'}
                </p>
              </div>
            </div>
          </section>
        )}

        {/* Invoice items */}
        <section className="rounded border border-gray-200 shadow-sm bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">Invoice Items</h2>

            <button
              type="button"
              onClick={addItem}
              disabled={listLoading || products.length === 0}
              className="rounded bg-blue-600 px-4 py-2 text-sm text-white disabled:opacity-50"
            >
              + Add Product
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px] border-collapse text-sm">
              <thead className='border-gray-300'>
                <tr className="bg-gray-50 text-left">
                  <th className="border border-gray-300 p-2">Product</th>
                  <th className="border border-gray-300 p-2">Unit</th>
                  <th className="border border-gray-300 p-2">Qty</th>
                  <th className="border border-gray-300 p-2">Unit Price</th>
                  <th className="border border-gray-300 p-2">Discount</th>
                  <th className="border border-gray-300 p-2 text-right">
                    Amount
                  </th>
                  <th className="border border-gray-300 p-2 text-center">
                    Action
                  </th>
                </tr>
              </thead>

              <tbody>
                {form.items.map((item) => {
                  const product = products.find(
                    (p) => p.id === item.product_id,
                  );

                  const gross = product
                    ? Number(item.quantity || 0) *
                      Number(product.selling_price || 0)
                    : 0;

                  const discount = Number(
                    item.discount_amount || 0,
                  );

                  const amount = Math.max(0, gross - discount);

                  return (
                    <tr key={item.rowId}>
                      <td className="border border-gray-300 p-2">
                        <select
                          value={item.product_id || ''}
                          onChange={(e) =>
                            updateItem(
                              item.rowId,
                              'product_id',
                              Number(e.target.value),
                            )
                          }
                          className="w-full min-w-[180px] rounded border border-gray-300 p-2"
                          disabled={listLoading}
                        >
                          <option value="">Select Product</option>

                          {products
                            .filter(
                              (p) =>
                                p.id === item.product_id ||
                                !selectedProductIds.includes(p.id),
                            )
                            .map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.sku} - {p.name}
                              </option>
                            ))}
                        </select>
                      </td>

                      <td className="border border-gray-300 p-2">
                        {product?.unit || '-'}
                      </td>

                      <td className="border border-gray-300 p-2">
                        <input
                          type="number"
                          min="0.001"
                          step="0.001"
                          value={item.quantity}
                          onChange={(e) =>
                            updateItem(
                              item.rowId,
                              'quantity',
                              e.target.value,
                            )
                          }
                          className="w-24 rounded border border-gray-300 p-2"
                        />
                      </td>

                      <td className="border border-gray-300 p-2">
                        {product
                          ? formatAmount(product.selling_price)
                          : '-'}
                      </td>

                      <td className="border  border-gray-300 p-2">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.discount_amount}
                          onChange={(e) =>
                            updateItem(
                              item.rowId,
                              'discount_amount',
                              e.target.value,
                            )
                          }
                          className="w-28 rounded border border-gray-300 p-2"
                        />
                      </td>

                      <td className="border border-gray-300 p-2 text-right font-medium">
                        {product ? formatAmount(amount) : '-'}
                      </td>

                      <td className="border border-gray-300 p-2 text-center">
                        <button
                          type="button"
                          onClick={() => removeItem(item.rowId)}
                          disabled={form.items.length === 1}
                          className="text-red-600 disabled:cursor-not-allowed disabled:opacity-30"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  );
                })}

                {!products.length && !listLoading && (
                  <tr>
                    <td
                      colSpan={7}
                      className="border p-4 text-center text-gray-500"
                    >
                      No active products found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {errors.items && (
            <p className="mt-2 text-sm text-red-600">
              {errors.items}
            </p>
          )}
        </section>

        {/* GST Details */}
        <section className="rounded border border-gray-200 shadow-sm bg-white p-5">
          <h2 className="mb-4 pb-4 font-semibold">
            GST Details
          </h2>

          {!selectedCustomer ? (
            <p className="text-sm text-gray-500">
              Select a customer to determine the GST type.
            </p>
          ) : !companySettingsLoaded ? (
            <p className="text-sm text-gray-500">
              Loading company GST settings...
            </p>
          ) : !companyStateCode ? (
            <p className="text-sm text-red-600">
              Company state code is missing. Please configure it
              in company settings.
            </p>
          ) : !selectedCustomer.state_code?.trim() ? (
            <p className="text-sm text-red-600">
              Customer state code is missing. Please update the
              customer details.
            </p>
          ) : (
            <>
              <div className="mb-4 rounded bg-gray-50 p-3 text-sm">
                <p>
                  Company State Code:{' '}
                  <strong>{companyStateCode}</strong>
                </p>
                {/* <p>
                  Customer State Code:{' '}
                  <strong>{selectedCustomer.state_code}</strong>
                </p> */}
                <p className="mt-2 font-semibold">
                  {isSameState
                    ? 'Same State Supply - CGST + SGST'
                    : 'Interstate Supply - IGST'}
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {isSameState ? (
                  <>
                    <div>
                      <label className="mb-1 block text-sm font-medium">
                        CGST Rate (%)
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.01"
                        value={form.cgst_rate}
                        onChange={(e) =>
                          updateGstRate(
                            'cgst_rate',
                            e.target.value,
                          )
                        }
                        className="w-full rounded border text-gray-300 p-2"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-medium">
                        SGST Rate (%)
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.01"
                        value={form.sgst_rate}
                        onChange={(e) =>
                          updateGstRate(
                            'sgst_rate',
                            e.target.value,
                          )
                        }
                        className="w-full rounded border border-gray-300 p-2"
                      />
                    </div>
                  </>
                ) : (
                  <div>
                    <label className="mb-1 block text-sm font-medium">
                      IGST Rate (%)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      value={form.igst_rate}
                      onChange={(e) =>
                        updateGstRate(
                          'igst_rate',
                          e.target.value,
                        )
                      }
                      className="w-full rounded border border-gray-300 p-2"
                    />
                  </div>
                )}
              </div>
            </>
          )}

          {errors.gst && (
            <p className="mt-2 text-sm text-red-600">
              {errors.gst}
            </p>
          )}
        </section>

        {/* Invoice summary */}
        <section className="rounded border border-gray-200 shadow-sm bg-white p-5">
          <h2 className="mb-4 pb-4 font-semibold">
            Invoice Summary
          </h2>

          <p className="mb-3 text-xs text-gray-500">
            GST amounts are estimates for preview. Final tax
            calculations are performed by the backend.
          </p>

          <div className="ml-auto max-w-sm space-y-2 text-sm">
            <div className="flex justify-between">
              <span>Discount</span>
              <span>{formatAmount(totals.discountTotal)}</span>
            </div>

            <div className="flex justify-between">
              <span>Subtotal after item discounts</span>
              <span>{formatAmount(totals.subtotal)}</span>
            </div>

            {selectedCustomer && gstReady && (
              <>
                {isSameState ? (
                  <>
                    <div className="flex justify-between">
                      <span>
                        CGST ({form.cgst_rate}%)
                      </span>
                      <span>{formatAmount(cgstAmount)}</span>
                    </div>

                    <div className="flex justify-between">
                      <span>
                        SGST ({form.sgst_rate}%)
                      </span>
                      <span>{formatAmount(sgstAmount)}</span>
                    </div>
                  </>
                ) : (
                  <div className="flex justify-between">
                    <span>
                      IGST ({form.igst_rate}%)
                    </span>
                    <span>{formatAmount(igstAmount)}</span>
                  </div>
                )}
              </>
            )}

            <div className="flex justify-between">
              <span>Total GST</span>
              <span>{formatAmount(taxTotal)}</span>
            </div>

            <div className="flex justify-between border-t pt-3 text-lg text-gray-700 font-semibold">
              <span>Grand Total</span>
              <span>{formatAmount(grandTotal)}</span>
            </div>
          </div>
        </section>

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

        {/* Actions */}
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
              listLoading ||
              !customers.length ||
              !products.length ||
              !companySettingsLoaded
            }
            className="rounded bg-blue-600 px-5 py-2 text-white disabled:opacity-50"
          >
            {loading ? 'Creating...' : 'Create Direct Invoice'}
          </button>
        </div>
      </form>
    </div>
  );
}
