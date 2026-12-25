
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { paymentApi } from '../../api/paymentApi';
import type { PaymentDetails } from '../../api/paymentApi';

const formatCurrency = (value: number | string) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(Number(value || 0));

const formatDate = (value: string) => {
  if (!value) return '-';

  // Avoid timezone shifts when the API returns a SQL DATE string.
  const datePart = value.slice(0, 10);
  const [year, month, day] = datePart.split('-');

  if (!year || !month || !day) return value;

  return `${day}/${month}/${year}`;
};

export default function ViewPayment() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [payment, setPayment] = useState<PaymentDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadPayment = async () => {
      if (!id) {
        setError('Invalid payment ID');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError('');

        const response = await paymentApi.getById(Number(id));

        if (!response.success || !response.data) {
          throw new Error(
            response.message || 'Payment not found'
          );
        }

        setPayment(response.data);
      } catch (err: any) {
        setError(err.message || 'Failed to load payment');
      } finally {
        setLoading(false);
      }
    };

    loadPayment();
  }, [id]);

  const allocatedAmount = useMemo(() => {
    if (!payment) return 0;

    return payment.allocations.reduce(
      (sum, allocation) =>
        sum + Number(allocation.amount || 0),
      0
    );
  }, [payment]);

  const unallocatedAmount = payment
    ? Math.max(0, Number(payment.amount) - allocatedAmount)
    : 0;

  if (loading) {
    return (
      <div className="p-6 text-gray-500">
        Loading payment details...
      </div>
    );
  }

  if (error || !payment) {
    return (
      <div className="p-6 space-y-4">
        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg">
          {error || 'Payment not found'}
        </div>

        <button
          onClick={() => navigate('/payments')}
          className="px-4 py-2 border rounded-lg"
        >
          Back to Payments
        </button>
      </div>
    );
  }

  return (
    <div className="p-6- space-y-6">

      {/* HEADER */}

      <div className="text-left flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 print:hidden">
        <div>
          <h2 className="text-xl font-semibold">Payment Details</h2>

          {/* <p className="text-sm text-gray-500 mt-1">
            Payment No: {payment.payment_no}
          </p> */}
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => navigate('/payments')}
            className="px-4 py-2 border rounded-lg hover:bg-gray-50 border-gray-300"
          >
            Back
          </button>

          {/* <button
            onClick={() => window.print()}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Print Receipt
          </button> */}
        </div>
      </div>

      {/* RECEIPT */}

      <div className="bg-white border border-gray-200 shadow-sm divide-gray-200 rounded-lg p-6 space-y-6 print:border-0 print:shadow-none">

        <div className="text-center border-b pb-5">
          <h2 className="text-2xl font-bold text-gray-800">
            Payment Receipt
          </h2>

          <p className="text-gray-500 mt-1">
            Receipt No: {payment.payment_no}
          </p>
        </div>

        {/* CUSTOMER AND PAYMENT INFORMATION */}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left">

          <div>
            <h3 className="text-lg font-semibold text-gray-700 mb-3">
              Received From
            </h3>

            <p className="text-lg font-semibold text-gray-800">
              {payment.customer_name}
            </p>

            {/* <p className="text-sm text-gray-500 mt-2">
              Customer ID: {payment.customer_id}
            </p> */}
          </div>

          <div>
            <h3 className="text-lg font-semibold text-gray-700 mb-3">
              Payment Information
            </h3>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-gray-500">Payment Date</span>
                <span className="font-medium">
                  {formatDate(payment.payment_date)}
                </span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-gray-500">Payment Method</span>
                <span className="font-medium">
                  {payment.payment_method}
                </span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-gray-500">Reference No.</span>
                <span className="font-medium">
                  {payment.reference_no || '-'}
                </span>
              </div>
            </div>
          </div>

        </div>

        {/* ALLOCATIONS */}

        <div>
          <h3 className="font-semibold text-gray-800 mb-3">
            Invoice Allocations
          </h3>

          {payment.allocations.length === 0 ? (
            <div className="border rounded-lg p-5 text-center text-gray-500">
              No invoice allocations. This payment is currently held as a customer advance.
            </div>
          ) : (
            <div className="overflow-x-auto text-left">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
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
                      Allocated Amount
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y">
                  {payment.allocations.map((allocation) => (
                    <tr key={allocation.id}>
                      <td className="px-3 py-3">
                        <button
                          type="button"
                          onClick={() =>
                            navigate(`/invoices/view/${allocation.invoice_id}`)
                          }
                          className="text-blue-600 hover:underline print:text-black"
                        >
                          {allocation.invoice_no}
                        </button>
                      </td>

                      <td className="px-3 py-3">
                        {formatDate(allocation.invoice_date)}
                      </td>

                      <td className="px-3 py-3 text-right">
                        {formatCurrency(allocation.total_amount)}
                      </td>

                      <td className="px-3 py-3 text-right font-medium">
                        {formatCurrency(allocation.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>

                <tfoot className="bg-gray-50 font-semibold">
                  <tr>
                    <td colSpan={3} className="px-3 py-3 text-right">
                      Total Allocated
                    </td>

                    <td className="px-3 py-3 text-right">
                      {formatCurrency(allocatedAmount)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>

        {/* PAYMENT SUMMARY */}

        <div className="flex justify-end">
          <div className="w-full md:w-80 space-y-3 border-t pt-4">

            <div className="flex justify-between text-sm">
              <span className="text-gray-500">
                Payment Amount
              </span>

              <span className="font-medium">
                {formatCurrency(payment.amount)}
              </span>
            </div>

            <div className="flex justify-between text-sm">
              <span className="text-gray-500">
                Allocated Amount
              </span>

              <span className="font-medium">
                {formatCurrency(allocatedAmount)}
              </span>
            </div>

            <div className="flex justify-between border-t pt-3">
              <span className="font-semibold">
                Unallocated Advance
              </span>

              <span className="text-lg font-bold text-green-700">
                {formatCurrency(unallocatedAmount)}
              </span>
            </div>

          </div>
        </div>

        {/* NOTES */}

        {payment.notes && (
          <div className="border-t pt-4">
            <h3 className="font-semibold text-gray-800 mb-2">
              Notes
            </h3>

            <p className="text-sm text-gray-600 whitespace-pre-wrap">
              {payment.notes}
            </p>
          </div>
        )}

        {/* FOOTER */}

        <div className="border-t pt-5 text-center text-sm text-gray-500">
          Thank you for your payment.
        </div>

      </div>
    </div>
  );
}
