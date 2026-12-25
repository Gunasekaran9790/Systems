
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { paymentApi } from '../../api/paymentApi';
import type { Payment } from '../../api/paymentApi';

export default function PaymentList() {
  const navigate = useNavigate();

  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const fetchPayments = async () => {
    try {
      setLoading(true);
      setError('');

      const response = await paymentApi.getAll({
        page,
        limit,
        search: search.trim() || undefined,
        from_date: fromDate || undefined,
        to_date: toDate || undefined,
      });

      if (!response.success) {
        throw new Error(response.message || 'Failed to load payments');
      }

      setPayments(response.data || []);
      setTotal(response.pagination?.total || 0);
      setTotalPages(response.pagination?.totalPages || 1);
    } catch (err: any) {
      setError(err.message || 'Failed to load payments');
      setPayments([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, [page]);

  const handleSearch = () => {
    if (page === 1) {
      fetchPayments();
    } else {
      setPage(1);
    }
  };

  const handleReset = () => {
    setSearch('');
    setFromDate('');
    setToDate('');
    setPage(1);

    // Fetch after clearing filters
    setTimeout(() => {
      fetchPayments();
    }, 0);
  };

  const formatCurrency = (amount: string | number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
    }).format(Number(amount || 0));
  };

  const formatDate = (date: string) => {
    if (!date) return '-';

    return new Date(date).toLocaleDateString('en-IN');
  };

  return (
    <div className="p-6- space-y-6">

      {/* Header */}
      <div className="text-left flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">Customer Payments</h2>
          <p className="text-sm text-gray-500 mt-1">
            Manage customer payments and receipts
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/payments/add')}
          className="px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700"
        >
          + Create Payment
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSearch();
            }}
            placeholder="Search pay no or customer"
            className="border border-gray-300 rounded-lg px-3 py-2"
          />

          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2"
          />

          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2"
          />

          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleSearch}
              className="flex-1 px-4 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-900"
            >
              Search
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Reset
            </button>
          </div>

        </div>
      </div>

      {/* Summary */}
      <div className="bg-white rounded-lg border-gray-200 shadow-sm border p-4">
        <p className="text-sm text-gray-700 font-semibold text-xl">Total payment records: {total}</p>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg">
          {error}
        </div>
      )}

      {/* Payment Table */}
      <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">

        <div className="overflow-x-auto text-left">
          <table className="w-full text-sm">

            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="text-left px-4 py-3">Payment No.</th>
                <th className="text-left px-4 py-3">Date</th>
                <th className="text-left px-4 py-3">Customer</th>
                <th className="text-left px-4 py-3">Method</th>
                <th className="text-left px-4 py-3">Reference No.</th>
                <th className="text-right px-4 py-3">Amount</th>
                <th className="text-center px-4 py-3">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-200">

              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-gray-500">
                    Loading payments...
                  </td>
                </tr>
              ) : payments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-gray-500">
                    No payments found
                  </td>
                </tr>
              ) : (
                payments.map((payment) => (
                  <tr
                    key={payment.id}
                    className="hover:bg-gray-50"
                  >
                    <td className="px-4 py-3 font-medium text-blue-600">
                      {payment.payment_no}
                    </td>

                    <td className="px-4 py-3">
                      {formatDate(payment.payment_date)}
                    </td>

                    <td className="px-4 py-3">
                      {payment.customer_name}
                    </td>

                    <td className="px-4 py-3">
                      {payment.payment_method}
                    </td>

                    <td className="px-4 py-3">
                      {payment.reference_no || '-'}
                    </td>

                    <td className="px-4 py-3 text-right font-medium">
                      {formatCurrency(payment.amount)}
                    </td>

                    <td className="px-4 py-3 text-center">
                      <button
                        type="button"
                        onClick={() => navigate(`/payments/view/${payment.id}`)}
                        className="text-blue-600 hover:text-blue-800 font-medium"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))
              )}

            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-4 border-t border-gray-300">

          <p className="text-sm text-gray-500">
            Total records: {total}
          </p>

          <div className="flex items-center gap-2">

            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((prev) => prev - 1)}
              className="px-3 py-2 border rounded-lg disabled:opacity-40"
            >
              Previous
            </button>

            <span className="text-sm text-gray-600">
              Page {page} of {totalPages}
            </span>

            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((prev) => prev + 1)}
              className="px-3 py-2 border rounded-lg disabled:opacity-40"
            >
              Next
            </button>

          </div>
        </div>

      </div>
    </div>
  );
}
