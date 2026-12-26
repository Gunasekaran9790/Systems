
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { paymentApi } from '../../api/paymentApi';
import type {
  PaymentMethod,
  PendingInvoice,
  PaymentAllocationInput,
  PaymentCustomer,
} from '../../api/paymentApi';

import { getCustomers } from '../../api/customerAPI';
import type { Customer } from '../../types/customerTypes';

const paymentMethods: PaymentMethod[] = [
  'CASH',
  'BANK',
  'UPI',
  'CARD',
  'CHEQUE',
  'OTHER',
];

const formatCurrency = (value: number | string) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(Number(value || 0));

export default function PaymentForm() {
  const navigate = useNavigate();

  // =========================================
  // STATE
  // =========================================

 // const [customers, setCustomers] = useState<Customer[]>([]);
  const [invoices, setInvoices] = useState<PendingInvoice[]>([]);

  const [customerId, setCustomerId] = useState('');
  const [paymentDate, setPaymentDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>('CASH');
  const [referenceNo, setReferenceNo] = useState('');
  const [notes, setNotes] = useState('');

  const [allocations, setAllocations] = useState<
    Record<number, string>
  >({});

  const [loadingCustomers, setLoadingCustomers] = useState(false);
  const [loadingInvoices, setLoadingInvoices] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [customers, setCustomers] = useState<PaymentCustomer[]>([]);

  // =========================================
  // LOAD CUSTOMERS
  // =========================================

  
// useEffect(() => {
//   const loadCustomers = async () => {
//     try {
//       setLoadingCustomers(true);
//       setError('');

//       const response = await getCustomers();

//       console.log('Customer API response:', response);

//       setCustomers(response.customers || []);

//     } catch (err: unknown) {
//       console.error('Customer loading error:', err);

//       setError(
//         err instanceof Error
//           ? err.message
//           : 'Failed to load customers'
//       );
//     } finally {
//       setLoadingCustomers(false);
//     }
//   };

//   loadCustomers();
// }, []);

useEffect(() => {
  const loadCustomers = async () => {
    try {
      setLoadingCustomers(true);
      setError('');

      const response =
        await paymentApi.getCustomersWithPendingInvoices();

      if (!response.success) {
        throw new Error('Failed to load eligible customers');
      }

      setCustomers(response.data || []);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to load customers'
      );
    } finally {
      setLoadingCustomers(false);
    }
  };

  loadCustomers();
}, []);


  // =========================================
  // LOAD CUSTOMER PENDING INVOICES
  // =========================================

  useEffect(() => {
  if (!customerId) {
    setInvoices([]);
    setAllocations({});
    return;
  }

  let active = true;

  const loadInvoices = async () => {
    try {
      setLoadingInvoices(true);
      setError('');
      setInvoices([]);
      setAllocations({});

      console.log('Selected customer ID:', customerId);

      const response = await paymentApi.getPendingInvoices({
        customer_id: Number(customerId),
        page: 1,
        limit: 100,
      });

      console.log('Pending invoices API response:', response);

      if (!response.success) {
        throw new Error(
          response.message || 'Failed to load outstanding invoices'
        );
      }

      if (active) {
        setInvoices(response.data || []);
      }
    } catch (err: unknown) {
      console.error('Pending invoices error:', err);

      if (active) {
        setError(
          err instanceof Error
            ? err.message
            : 'Failed to load outstanding invoices'
        );
      }
    } finally {
      if (active) {
        setLoadingInvoices(false);
      }
    }
  };

  loadInvoices();

  return () => {
    active = false;
  };
}, [customerId]);

  // =========================================
  // CALCULATE TOTALS
  // =========================================

  const allocatedAmount = useMemo(() => {
    return Object.values(allocations).reduce(
      (sum, value) => sum + (Number(value) || 0),
      0
    );
  }, [allocations]);

  const paymentAmount = Number(amount) || 0;

  const unallocatedAmount = Math.max(
    0,
    paymentAmount - allocatedAmount
  );

  const remainingPayment = paymentAmount - allocatedAmount;

  // =========================================
  // ALLOCATION CHANGE
  // =========================================

  const handleAllocationChange = (
    invoiceId: number,
    value: string
  ) => {
    if (value !== '' && !/^\d*\.?\d{0,2}$/.test(value)) {
      return;
    }

    setAllocations((prev) => ({
      ...prev,
      [invoiceId]: value,
    }));
  };

  // =========================================
  // AUTO ALLOCATE
  // =========================================

  const handleAutoAllocate = () => {
    let remaining = paymentAmount;

    const newAllocations: Record<number, string> = {};

    for (const invoice of invoices) {
      if (remaining <= 0) break;

      const pending = Number(invoice.pending_amount);

      if (pending <= 0) continue;

      const allocation = Math.min(remaining, pending);

      newAllocations[invoice.id] = allocation.toFixed(2);

      remaining = Number(
        (remaining - allocation).toFixed(2)
      );
    }

    setAllocations(newAllocations);
  };

  // =========================================
  // VALIDATE AND SAVE PAYMENT
  // =========================================

  const handleSubmit = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    try {
      setError('');

      if (!customerId) {
        throw new Error('Please select a customer');
      }

      if (!paymentDate) {
        throw new Error('Please select payment date');
      }

      if (!amount || paymentAmount <= 0) {
        throw new Error('Enter a valid payment amount');
      }

      if (allocatedAmount > paymentAmount + 0.001) {
        throw new Error(
          'Allocated amount cannot exceed payment amount'
        );
      }

      const paymentAllocations: PaymentAllocationInput[] =
        Object.entries(allocations)
          .filter(([, value]) => Number(value) > 0)
          .map(([invoiceId, value]) => ({
            invoice_id: Number(invoiceId),
            amount: value,
          }));

      // Validate allocations against current invoice balances.
      for (const allocation of paymentAllocations) {
        const invoice = invoices.find(
          (item) => item.id === allocation.invoice_id
        );

        if (
          !invoice ||
          Number(allocation.amount) >
            Number(invoice.pending_amount) + 0.001
        ) {
          throw new Error(
            `Invalid allocation for invoice ${
              invoice?.invoice_no || allocation.invoice_id
            }`
          );
        }
      }

      setSaving(true);

      const response = await paymentApi.create({
        customer_id: Number(customerId),
        payment_date: paymentDate,
        amount,
        payment_method: paymentMethod,
        reference_no: referenceNo || null,
        notes: notes || null,
        allocations: paymentAllocations,
      });

      if (!response.success) {
        throw new Error(
          response.message || 'Failed to create payment'
        );
      }

      navigate(`/payments/${response.data.id}`, {
        state: {
          message: 'Payment created successfully',
        },
      });
    } catch (err: unknown) {
      console.error('Payment creation error:', err);

      setError(
        err instanceof Error
          ? err.message
          : 'Failed to create payment'
      );
    } finally {
      setSaving(false);
    }
  };

  // =========================================
  // UI
  // =========================================

  return (
    <div className="p-6- space-y-6">

      {/* HEADER */}

      <div className="text-left flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold"> Create Customer Payment </h2>
          <p className="text-sm text-gray-500 mt-1">
            Record a customer payment and allocate it to invoices
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/payments')}
          className="px-4 py-2 border rounded-lg hover:bg-gray-50 border-gray-300"
        >
          Back
        </button>
      </div>

      {/* ERROR */}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">

        {/* PAYMENT DETAILS */}

        <div className="bg-white border border-gray-200 shadow-sm rounded-lg p-5 space-y-4">

          <h2 className="pb-4 font-semibold text-gray-800">
            Payment Details
          </h2>

          <div className="text-left grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">

            {/* CUSTOMER */}

            <div>
              <label className="block text-sm font-medium mb-1">
                Customer *
              </label>

              <select
                required
                value={customerId}
                disabled={loadingCustomers}
                onChange={(e) => setCustomerId(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
              >
                <option value="">
                  {loadingCustomers
                    ? 'Loading customers...'
                    : customers.length === 0
                      ? 'No customers available'
                      : 'Select customer'}
                </option>

                {customers.map((customer) => (
                  <option
                    key={customer.id}
                    value={customer.id}
                  >
                    {customer.name}
                  </option>
                ))}
              </select>
            </div>

            {/* PAYMENT DATE */}

            <div>
              <label className="block text-sm font-medium mb-1">
                Payment Date *
              </label>

              <input
                type="date"
                required
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
              />
            </div>

            {/* PAYMENT AMOUNT */}

            <div>
              <label className="block text-sm font-medium mb-1">
                Payment Amount *
              </label>

              <input
                type="number"
                required
                min="0.01"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Enter payment amount"
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
              />
            </div>

            {/* PAYMENT METHOD */}

            <div>
              <label className="block text-sm font-medium mb-1">
                Payment Method *
              </label>

              <select
                value={paymentMethod}
                onChange={(e) =>
                  setPaymentMethod(e.target.value as PaymentMethod)
                }
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
              >
                {paymentMethods.map((method) => (
                  <option key={method} value={method}>
                    {method}
                  </option>
                ))}
              </select>
            </div>

            {/* REFERENCE NUMBER */}

            <div>
              <label className="block text-sm font-medium mb-1">
                Reference Number
              </label>

              <input
                type="text"
                maxLength={100}
                value={referenceNo}
                onChange={(e) => setReferenceNo(e.target.value)}
                placeholder="Transaction / cheque number"
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
              />
            </div>

            {/* NOTES */}

            <div>
              <label className="block text-sm font-medium mb-1">
                Notes
              </label>

              <input
                type="text"
                maxLength={2000}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional notes"
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
              />
            </div>

          </div>
        </div>

        {/* INVOICE ALLOCATION */}

        <div className="bg-white border border-gray-200 shadow-sm rounded-xl p-5 space-y-4 text-left">

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">

            <div>
              <h2 className="font-semibold text-gray-800">
                Invoice Allocation
              </h2>

              <p className="text-sm text-gray-500 mt-1">
                Select outstanding invoices and enter allocation amounts
              </p>
            </div>

            <button
              type="button"
              disabled={
                !customerId ||
                !paymentAmount ||
                invoices.length === 0
              }
              onClick={handleAutoAllocate}
              className="px-3 py-2 text-sm border rounded-lg hover:bg-gray-50 disabled:opacity-50"
            >
              Auto Allocate
            </button>

          </div>

          {!customerId ? (
            <div className="text-center py-8 text-gray-500">
              Please select a customer to view outstanding invoices.
            </div>
          ) : loadingInvoices ? (
            <div className="text-center py-8 text-gray-500">
              Loading outstanding invoices...
            </div>
          ) : invoices.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No outstanding invoices found for this customer.
            </div>
          ) : (

            <div className="overflow-x-auto">
              <table className="w-full text-sm">

                <thead className="bg-gray-50 text-gray-600">
                  <tr>
                    <th className="text-left px-3 py-3">
                      Invoice No.
                    </th>

                    <th className="text-left px-3 py-3">
                      Invoice Date
                    </th>

                    <th className="text-right px-3 py-3">
                      Invoice Total
                    </th>

                    <th className="text-right px-3 py-3">
                      Paid
                    </th>

                    <th className="text-right px-3 py-3">
                      Pending
                    </th>

                    <th className="text-right px-3 py-3">
                      Allocate Amount
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-300">

                  {invoices.map((invoice) => (
                    <tr key={invoice.id}>

                      <td className="px-3 py-3 font-medium">
                        {invoice.invoice_no}
                      </td>

                      <td className="px-3 py-3">
                        {invoice.invoice_date?.slice(0, 10) || '-'}
                      </td>

                      <td className="px-3 py-3 text-right">
                        {formatCurrency(invoice.total_amount)}
                      </td>

                      <td className="px-3 py-3 text-right">
                        {formatCurrency(invoice.paid_amount)}
                      </td>

                      <td className="px-3 py-3 text-right font-medium">
                        {formatCurrency(invoice.pending_amount)}
                      </td>

                      <td className="px-3 py-3 text-right">
                        <input
                          type="number"
                          min="0"
                          max={invoice.pending_amount}
                          step="0.01"
                          value={allocations[invoice.id] || ''}
                          onChange={(e) =>
                            handleAllocationChange(
                              invoice.id,
                              e.target.value
                            )
                          }
                          className="w-32 border border-gray-300 rounded-lg px-2 py-2 text-right"
                          placeholder="0.00"
                        />
                      </td>

                    </tr>
                  ))}

                </tbody>
              </table>
            </div>
          )}

        </div>

        {/* PAYMENT SUMMARY */}

        <div className="bg-white border border-gray-200 shadow-sm rounded-xl p-5">

          <h2 className="font-semibold pb-4 text-gray-800 mb-4">
            Payment Summary
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-sm text-gray-500">
                Payment Amount
              </p>

              <p className="text-xl font-semibold mt-1">
                {formatCurrency(paymentAmount)}
              </p>
            </div>

            <div className="bg-blue-50 rounded-lg p-4">
              <p className="text-sm text-gray-500">
                Allocated Amount
              </p>

              <p className="text-xl font-semibold text-blue-700 mt-1">
                {formatCurrency(allocatedAmount)}
              </p>
            </div>

            <div className="bg-green-50 rounded-lg p-4">
              <p className="text-sm text-gray-500">
                Unallocated Advance
              </p>

              <p className="text-xl font-semibold text-green-700 mt-1">
                {formatCurrency(unallocatedAmount)}
              </p>
            </div>

          </div>

          {remainingPayment < -0.001 && (
            <p className="text-red-600 text-sm mt-3">
              Allocated amount exceeds payment amount.
            </p>
          )}

        </div>

        {/* ACTIONS */}

        <div className="flex justify-end gap-3">

          <button
            type="button"
            onClick={() => navigate('/payments')}
            className="px-5 py-2 border rounded-lg hover:bg-gray-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={
              saving ||
              loadingInvoices ||
              loadingCustomers ||
              !customerId ||
              !amount ||
              paymentAmount <= 0 ||
              remainingPayment < -0.001
            }
            className="px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Payment'}
          </button>

        </div>

      </form>
    </div>
  );
}
