import React, { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { RefreshCw, Clock3, CheckCircle2, XCircle } from "lucide-react";
import toast from "react-hot-toast";
import { useTransactions, reconcileTransactionPayment } from "../../features/payments";
import { useAuth } from "../../features/auth";

const statusBadgeStyles = {
  TXN_SUCCESS: "border-emerald-400/25 bg-emerald-500/10 text-emerald-200",
  TXN_FAILURE: "border-red-300/25 bg-red-500/10 text-red-200",
  PENDING: "border-amber-300/25 bg-amber-500/10 text-amber-100",
};

const statusIcon = {
  TXN_SUCCESS: CheckCircle2,
  TXN_FAILURE: XCircle,
  PENDING: Clock3,
};

const Transactions = () => {
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [status, setStatus] = useState("");
  const [reconciling, setReconciling] = useState("");

  const { data, isLoading, isError, refetch } = useTransactions({
    page,
    limit,
    status: status || undefined,
  });

  const transactions = data?.transactions || [];
  const meta = data?.meta || {
    page,
    hasNextPage: false,
    hasPrevPage: page > 1,
  };

  const hasAdminAccess = user?.role === "admin";

  const successCount = transactions.filter((item) => item.paymentStatus === "TXN_SUCCESS").length;
  const pendingCount = transactions.filter((item) => item.paymentStatus === "PENDING").length;

  const onReconcile = async (orderId) => {
    if (!orderId) {
      toast.error("No payment order id available");
      return;
    }

    try {
      setReconciling(orderId);
      await reconcileTransactionPayment(orderId);
      await refetch();
      toast.success("Payment reconciled");
    } catch (error) {
      toast.error(error.message || "Reconciliation failed");
    } finally {
      setReconciling("");
    }
  };

  return (
    <div className="min-h-screen px-4 py-24 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-5">
        <motion.div
          className="rounded-3xl border border-white/[0.08] bg-brand-bg-panel/50 p-6 shadow-glass backdrop-blur-sm"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-semibold text-white">Transaction History</h1>
              <p className="mt-1 text-sm text-brand-ink-secondary">
                Track payment state, order progression, and run reconciliation for stalled records.
              </p>
            </div>
            <button
              type="button"
              onClick={() => refetch()}
              className="inline-flex items-center gap-2 rounded-xl border border-white/[0.12] bg-brand-bg-base/40 px-4 py-2 text-sm text-white transition hover:border-brand-cyan/45"
            >
              <RefreshCw className="h-4 w-4" aria-hidden />
              Refresh
            </button>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2 text-sm text-brand-ink-secondary">
            <Link to="/dashboard" className="font-medium text-brand-cyan hover:text-brand-cyan/85">
              Dashboard
            </Link>
            <span>/</span>
            <span className="font-medium text-white">Transactions</span>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <label className="text-sm text-brand-ink-secondary" htmlFor="statusFilter">
              Status
            </label>
            <select
              id="statusFilter"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-white/[0.12] bg-brand-bg-base/50 px-3 py-2 text-sm text-white focus:border-brand-cyan focus:outline-none"
            >
              <option value="">All</option>
              <option value="TXN_SUCCESS">Success</option>
              <option value="TXN_FAILURE">Failure</option>
              <option value="PENDING">Pending</option>
            </select>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-white/[0.08] bg-brand-bg-base/45 px-3 py-2">
              <p className="text-xs uppercase tracking-wide text-brand-ink-muted">Loaded</p>
              <p className="mt-1 text-lg font-semibold text-white">{transactions.length}</p>
            </div>
            <div className="rounded-xl border border-emerald-400/20 bg-emerald-500/10 px-3 py-2">
              <p className="text-xs uppercase tracking-wide text-emerald-200/80">Success</p>
              <p className="mt-1 text-lg font-semibold text-emerald-100">{successCount}</p>
            </div>
            <div className="rounded-xl border border-amber-300/20 bg-amber-500/10 px-3 py-2">
              <p className="text-xs uppercase tracking-wide text-amber-100/80">Pending</p>
              <p className="mt-1 text-lg font-semibold text-amber-100">{pendingCount}</p>
            </div>
          </div>
        </motion.div>

        <div className="overflow-hidden rounded-3xl border border-white/[0.08] bg-brand-bg-panel/50 shadow-glass backdrop-blur-sm">
          {isLoading ? (
            <div className="px-6 py-12 text-center text-brand-ink-secondary">Loading transactions...</div>
          ) : isError ? (
            <div className="px-6 py-12 text-center text-red-200">Unable to load transactions right now.</div>
          ) : transactions.length === 0 ? (
            <div className="px-6 py-12 text-center text-brand-ink-secondary">No transactions found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-white/[0.08]">
                <thead className="bg-brand-bg-base/60">
                  <tr>
                    {["Order", "Amount", "Payment", "Order Status", "Created", "Actions"].map((label) => (
                      <th
                        key={label}
                        className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-brand-ink-muted"
                      >
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {transactions.map((transaction) => {
                    const paymentStatus = transaction.paymentStatus || "PENDING";
                    const StatusIcon = statusIcon[paymentStatus] || Clock3;
                    return (
                      <tr key={`${transaction.orderId}-${transaction.paymentTxnId}`}>
                        <td className="whitespace-nowrap px-4 py-3 text-sm text-white">{transaction.orderId}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-sm text-white">${transaction.amount}</td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium ${
                              statusBadgeStyles[paymentStatus] || statusBadgeStyles.PENDING
                            }`}
                          >
                            <StatusIcon className="h-3.5 w-3.5" aria-hidden />
                            {paymentStatus}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-sm text-brand-ink-secondary">
                          {transaction.orderStatus}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-sm text-brand-ink-secondary">
                          {new Date(transaction.createdAt).toLocaleDateString()}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-sm">
                          {hasAdminAccess ? (
                            <button
                              type="button"
                              onClick={() => onReconcile(transaction.paymentOrderId)}
                              disabled={reconciling === transaction.paymentOrderId}
                              className="rounded-lg border border-white/[0.15] bg-brand-bg-base/40 px-3 py-1.5 text-white transition hover:border-brand-cyan/45 disabled:opacity-50"
                            >
                              {reconciling === transaction.paymentOrderId ? "Reconciling..." : "Reconcile"}
                            </button>
                          ) : (
                            <span className="text-brand-ink-muted">-</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between">
          <button
            type="button"
            disabled={!meta.hasPrevPage}
            onClick={() => setPage((current) => Math.max(current - 1, 1))}
            className="rounded-lg border border-white/[0.12] bg-brand-bg-base/40 px-4 py-2 text-sm text-white disabled:opacity-40"
          >
            Previous
          </button>
          <p className="text-sm text-brand-ink-secondary">Page {meta.page || page}</p>
          <button
            type="button"
            disabled={!meta.hasNextPage}
            onClick={() => setPage((current) => current + 1)}
            className="rounded-lg border border-white/[0.12] bg-brand-bg-base/40 px-4 py-2 text-sm text-white disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
};

export default Transactions;
