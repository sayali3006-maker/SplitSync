import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../lib/api';

function formatDate(d) {
  if (!d) return '—';
  const date = new Date(d);
  return date.toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export default function PaymentReceipt() {
  const { id } = useParams();
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/expenses/${id}/receipt`)
      .then((r) => setReceipt(r.receipt))
      .catch((e) => setError(e.message || 'Failed to load receipt'))
      .finally(() => setLoading(false));
  }, [id]);

  const handlePrint = () => window.print();

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin w-10 h-10 border-2 border-primary-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (error || !receipt) {
    return (
      <div>
        <Link to="/app" className="inline-flex items-center text-primary-600 dark:text-primary-400 font-medium mb-6">
          ← Dashboard
        </Link>
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6">
          <p className="text-red-600 dark:text-red-400">{error || 'Receipt not found.'}</p>
          <Link to={`/app/expenses/${id}`} className="mt-4 inline-block text-primary-600 dark:text-primary-400">
            Back to expense
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="receipt-page">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6 no-print">
        <Link to={`/app/expenses/${id}`} className="inline-flex items-center text-primary-600 dark:text-primary-400 font-medium">
          ← Back to expense
        </Link>
        <button
          type="button"
          onClick={handlePrint}
          className="py-2 px-4 rounded-xl bg-primary-500 text-white font-medium hover:bg-primary-600"
        >
          Print receipt
        </button>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-card dark:shadow-card-dark overflow-hidden print:shadow-none print:border">
        <div className="p-6 sm:p-8 border-b border-gray-100 dark:border-gray-700">
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">Payment Receipt</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Split Expense</p>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Expense</p>
            <p className="text-lg font-semibold text-gray-900 dark:text-white mt-1">{receipt.description}</p>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Group: {receipt.groupName || '—'}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Total amount</p>
              <p className="text-lg font-semibold text-gray-900 dark:text-white mt-1">
                ₹{Number(receipt.totalAmount).toLocaleString('en-IN')} {receipt.currency || ''}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Your share (paid)</p>
              <p className="text-lg font-semibold text-primary-600 dark:text-primary-400 mt-1">
                ₹{Number(receipt.myAmount).toLocaleString('en-IN')}
              </p>
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Paid by</p>
            <p className="text-gray-900 dark:text-white mt-1">{receipt.paidBy || '—'}</p>
            {receipt.paidByEmail && (
              <p className="text-sm text-gray-500 dark:text-gray-400">{receipt.paidByEmail}</p>
            )}
          </div>

          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Date & time</p>
            <p className="text-gray-900 dark:text-white mt-1">{formatDate(receipt.paidAt)}</p>
          </div>

          {receipt.razorpayPaymentId && (
            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Payment ID</p>
              <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 font-mono break-all">{receipt.razorpayPaymentId}</p>
            </div>
          )}

          {receipt.razorpayOrderId && (
            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Order ID</p>
              <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 font-mono break-all">{receipt.razorpayOrderId}</p>
            </div>
          )}

          <div className="pt-4 border-t border-gray-100 dark:border-gray-700">
            <p className="text-xs text-gray-400 dark:text-gray-500">
              Split type: {receipt.splitType || '—'} · Created by {receipt.createdBy || '—'}
            </p>
          </div>
        </div>
      </div>

      <style>{`
        @media print {
          .no-print { display: none !important; }
          .receipt-page { padding: 0; }
          body { background: white; }
        }
      `}</style>
    </div>
  );
}
