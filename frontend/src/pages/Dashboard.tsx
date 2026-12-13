
import { useCallback, useEffect, useState } from 'react';
import type { ElementType } from 'react';
import {
  Users,
  Package,
  FileText,
  Receipt,
  Wallet,
  AlertTriangle,
  TrendingUp,
  IndianRupee,
  RefreshCw,
} from 'lucide-react';

import {
  getDashboard,
  type DashboardData,
} from '../api/dashboardAPI';

const formatCurrency = (value: number | string) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const formatDate = (value: string) => {
  if (!value) return '-';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const formatMonth = (value: string) => {
  const date = new Date(`${value}-01T12:00:00`);

  return date.toLocaleDateString('en-IN', {
    month: 'short',
    year: '2-digit',
  });
};

const statusStyle = (status: string) => {
  switch (status) {
    case 'PAID':
      return 'bg-green-100 text-green-700';
    case 'PARTIALLY_PAID':
      return 'bg-yellow-100 text-yellow-700';
    case 'UNPAID':
      return 'bg-red-100 text-red-700';
    case 'DRAFT':
      return 'bg-slate-100 text-slate-600';
    default:
      return 'bg-blue-100 text-blue-700';
  }
};

interface StatCardProps {
  title: string;
  value: string;
  description: string;
  icon: ElementType;
  iconStyle: string;
}

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  iconStyle,
}: StatCardProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">
          {title}
        </p>

        <div className={`rounded-lg p-2 ${iconStyle}`}>
          <Icon size={21} />
        </div>
      </div>

      <h3 className="mt-4 text-2xl font-bold text-slate-900">
        {value}
      </h3>

      <p className="mt-2 text-xs text-slate-500">
        {description}
      </p>
    </div>
  );
}

export default function Dashboard() {
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const response = await getDashboard();

      if (!response.success) {
        throw new Error(response.message || 'Unable to load dashboard');
      }

      setDashboard(response.data);
    } catch (err) {
      console.error('Dashboard error:', err);

      setError(
        err instanceof Error
          ? err.message
          : 'Failed to load dashboard',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  if (loading && !dashboard) {
    return (
      <section className="flex min-h-[300px] items-center justify-center">
        <div className="text-center">
          <RefreshCw className="mx-auto animate-spin text-blue-600" size={30} />
          <p className="mt-3 text-sm text-slate-500">
            Loading dashboard...
          </p>
        </div>
      </section>
    );
  }

  if (error && !dashboard) {
    return (
      <section className="rounded-xl border border-red-200 bg-white p-8 text-center">
        <AlertTriangle className="mx-auto text-red-500" size={32} />
        <p className="mt-3 text-red-600">{error}</p>

        <button
          type="button"
          onClick={() => void loadDashboard()}
          className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
        >
          Try Again
        </button>
      </section>
    );
  }

  if (!dashboard) return null;

  const { summary } = dashboard;

  const maxSales = Math.max(
    1,
    ...dashboard.monthly_sales.map((item) => item.total_sales),
  );

  const totalInvoiceStatuses = dashboard.invoice_status.reduce(
    (sum, item) => sum + item.total,
    0,
  );

  return (
    <section className="space-y-6">

      {/* HEADER */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 text-left">
            Dashboard
          </h2>

          <p className="mt-2 text-slate-500">
            Welcome back! Here is your business overview.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadDashboard()}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? 'animate-spin' : ''}
          />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* SUMMARY CARDS */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <StatCard
          title="Total Customers"
          value={summary.total_customers.toLocaleString('en-IN')}
          description="Registered customers"
          icon={Users}
          iconStyle="bg-blue-100 text-blue-600"
        />

        <StatCard
          title="Total Products"
          value={summary.total_products.toLocaleString('en-IN')}
          description="Products in your system"
          icon={Package}
          iconStyle="bg-purple-100 text-purple-600"
        />

        <StatCard
          title="Quotations This Month"
          value={String(summary.quotations_this_month)}
          description="Created this month"
          icon={FileText}
          iconStyle="bg-indigo-100 text-indigo-600"
        />

        <StatCard
          title="Invoices This Month"
          value={String(summary.invoices_this_month)}
          description="Non-draft invoices"
          icon={Receipt}
          iconStyle="bg-teal-100 text-teal-600"
        />

        <StatCard
          title="Sales This Month"
          value={formatCurrency(summary.sales_this_month)}
          description="Non-draft invoice value"
          icon={TrendingUp}
          iconStyle="bg-green-100 text-green-600"
        />

        <StatCard
          title="Payments Received"
          value={formatCurrency(summary.payments_this_month)}
          description="Payments recorded this month"
          icon={IndianRupee}
          iconStyle="bg-emerald-100 text-emerald-600"
        />

        <StatCard
          title="Outstanding Amount"
          value={formatCurrency(summary.outstanding_amount)}
          description="Unpaid invoice balance"
          icon={Wallet}
          iconStyle="bg-orange-100 text-orange-600"
        />

        <StatCard
          title="Overdue Amount"
          value={formatCurrency(summary.overdue_amount)}
          description="Past-due invoice balance"
          icon={AlertTriangle}
          iconStyle="bg-red-100 text-red-600"
        />

      </div>

      {/* CHARTS */}
      <div className="grid gap-6 xl:grid-cols-2">

        {/* MONTHLY SALES */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="font-semibold text-slate-900">
            Monthly Sales
          </h3>

          <p className="mt-1 text-xs text-slate-500">
            Last six months
          </p>

          {dashboard.monthly_sales.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-400">
              No sales data available.
            </p>
          ) : (
            <div className="mt-6 space-y-5">
              {dashboard.monthly_sales.map((item) => (
                <div key={item.month}>
                  <div className="mb-2 flex justify-between text-sm">
                    <span className="text-slate-600">
                      {formatMonth(item.month)}
                    </span>

                    <span className="font-semibold text-slate-800">
                      {formatCurrency(item.total_sales)}
                    </span>
                  </div>

                  <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-blue-600 transition-all"
                      style={{
                        width: `${Math.max(
                          0,
                          (item.total_sales / maxSales) * 100,
                        )}%`,
                      }}
                    />
                  </div>

                  <p className="mt-1 text-xs text-slate-400">
                    {item.invoice_count} invoices
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* INVOICE STATUS */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="font-semibold text-slate-900">
            Invoice Status
          </h3>

          <p className="mt-1 text-xs text-slate-500">
            Overall invoice breakdown
          </p>

          {totalInvoiceStatuses === 0 ? (
            <p className="py-12 text-center text-sm text-slate-400">
              No invoice records available.
            </p>
          ) : (
            <div className="mt-6 space-y-5">
              {dashboard.invoice_status.map((item) => {
                const percentage =
                  (item.total / totalInvoiceStatuses) * 100;

                return (
                  <div key={item.status}>
                    <div className="mb-2 flex justify-between text-sm">
                      <span className="text-slate-600">
                        {item.status.replace(/_/g, ' ')}
                      </span>

                      <span className="font-semibold text-slate-800">
                        {item.total}
                      </span>
                    </div>

                    <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${
                          item.status === 'PAID'
                            ? 'bg-green-500'
                            : item.status === 'UNPAID'
                              ? 'bg-red-500'
                              : item.status === 'PARTIALLY_PAID'
                                ? 'bg-yellow-500'
                                : 'bg-slate-500'
                        }`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>

      {/* RECENT INVOICES */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 p-5">
          <h3 className="font-semibold text-slate-900">
            Recent Invoices
          </h3>

          <p className="mt-1 text-xs text-slate-500">
            Latest five invoices
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="p-4 text-left font-medium">Invoice No.</th>
                <th className="p-4 text-left font-medium">Date</th>
                <th className="p-4 text-left font-medium">Customer</th>
                <th className="p-4 text-right font-medium">Amount</th>
                <th className="p-4 text-center font-medium">Status</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {dashboard.recent_invoices.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-slate-400">
                    No invoices found.
                  </td>
                </tr>
              ) : (
                dashboard.recent_invoices.map((invoice) => (
                  <tr key={invoice.id} className="hover:bg-slate-50">
                    <td className="p-4 font-medium text-blue-600">
                      {invoice.invoice_no}
                    </td>

                    <td className="p-4 text-slate-600">
                      {formatDate(invoice.invoice_date)}
                    </td>

                    <td className="p-4">
                      <p className="font-medium text-slate-800">
                        {invoice.customer_name}
                      </p>
                      <p className="text-xs text-slate-400">
                        {invoice.customer_code}
                      </p>
                    </td>

                    <td className="p-4 text-right font-medium text-slate-800">
                      {formatCurrency(invoice.total_amount)}
                    </td>

                    <td className="p-4 text-center">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusStyle(invoice.status)}`}>
                        {invoice.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* RECENT PAYMENTS */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 p-5">
          <h3 className="font-semibold text-slate-900">
            Recent Payments
          </h3>

          <p className="mt-1 text-xs text-slate-500">
            Latest five customer payments
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="p-4 text-left font-medium">Payment No.</th>
                <th className="p-4 text-left font-medium">Date</th>
                <th className="p-4 text-left font-medium">Customer</th>
                <th className="p-4 text-left font-medium">Method</th>
                <th className="p-4 text-right font-medium">Amount</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {dashboard.recent_payments.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-slate-400">
                    No payments found.
                  </td>
                </tr>
              ) : (
                dashboard.recent_payments.map((payment) => (
                  <tr key={payment.id} className="hover:bg-slate-50">
                    <td className="p-4 font-medium text-blue-600">
                      {payment.payment_no}
                    </td>

                    <td className="p-4 text-slate-600">
                      {formatDate(payment.payment_date)}
                    </td>

                    <td className="p-4">
                      <p className="font-medium text-slate-800">
                        {payment.customer_name}
                      </p>
                      <p className="text-xs text-slate-400">
                        {payment.customer_code}
                      </p>
                    </td>

                    <td className="p-4 text-slate-600">
                      {payment.payment_method}
                    </td>

                    <td className="p-4 text-right font-semibold text-green-700">
                      {formatCurrency(payment.amount)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

    </section>
  );
}
