import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { uploadsUrl } from '../lib/config';
import { openRazorpayCheckout } from '../lib/razorpay';

export default function ExpenseDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [expense, setExpense] = useState(null);
  const [loading, setLoading] = useState(true);
  const [payLoading, setPayLoading] = useState(false);
  const [payError, setPayError] = useState('');

  const fetchExpense = () => {
    return api.get(`/expenses/${id}`).then((r) => {
      setExpense(r.expense);
      return r.expense;
    });
  };

  useEffect(() => {
    fetchExpense().catch(() => setExpense(null)).finally(() => setLoading(false));
  }, [id]);

  const payWithRazorpay = async () => {
    setPayError('');
    setPayLoading(true);
    try {
      const orderRes = await api.post(`/expenses/${id}/create-order`);
      if (!orderRes.success || !orderRes.orderId || !orderRes.keyId) {
        throw new Error(orderRes.message || 'Could not create payment order');
      }
      const { orderId, amount, keyId, splitAmount } = orderRes;
      const description = expense?.description ? `Your share for ${expense.description}` : 'Your share';
      const payment = await openRazorpayCheckout(
        keyId,
        orderId,
        amount,
        user?.name || 'User',
        description
      );
      await api.post(`/expenses/${id}/verify-payment`, {
        razorpay_order_id: payment.razorpay_order_id,
        razorpay_payment_id: payment.razorpay_payment_id,
        razorpay_signature: payment.razorpay_signature,
      });
      await fetchExpense();
    } catch (e) {
      if (e.message !== 'Payment cancelled') {
        setPayError(e.message || 'Payment failed');
      }
    } finally {
      setPayLoading(false);
    }
  };

  const markPaidOffline = async () => {
    setPayError('');
    try {
      await api.post(`/expenses/${id}/mark-paid`);
      await fetchExpense();
    } catch (e) {
      setPayError(e.message || 'Failed to mark as paid');
    }
  };

  if (loading || !expense) {
    return (
      <div className="flex justify-center py-12">
        {!expense && !loading ? (
          <p className="text-gray-500">Expense not found.</p>
        ) : (
          <div className="animate-spin w-10 h-10 border-2 border-primary-500 border-t-transparent rounded-full" />
        )}
      </div>
    );
  }

  const splits = expense.ExpenseSplits || [];
  const paidCount = splits.filter((s) => s.paid).length;
  const totalCount = splits.length;
  const isCreator = expense.createdBy === user?.id;
  const mySplit = splits.find((s) => s.userId === user?.id);

  return (
    <div>
      <Link to="/app" className="inline-flex items-center text-primary-600 dark:text-primary-400 font-medium mb-6">
        ← Dashboard
      </Link>
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-card dark:shadow-card-dark overflow-hidden">
        <div className="p-6 border-b border-gray-100 dark:border-gray-700">
          <p className="text-sm text-primary-600 dark:text-primary-400 font-medium">{expense.Group?.name}</p>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
            {expense.description || 'Expense'}
          </h1>
          <p className="text-3xl font-bold text-primary-600 dark:text-primary-400 mt-2">
            ₹{Number(expense.totalAmount).toLocaleString('en-IN')}
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Split {expense.splitType} · by {expense.Creator?.name}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center px-3 py-1.5 rounded-full bg-gray-100 dark:bg-gray-700 text-sm font-medium text-gray-700 dark:text-gray-300">
              {paidCount}/{totalCount} paid
            </span>
            {mySplit?.paid && (
              <Link
                to={`/app/expenses/${id}/receipt`}
                className="inline-flex items-center px-3 py-1.5 rounded-full bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 text-sm font-medium hover:bg-primary-200 dark:hover:bg-primary-800/50"
              >
                View receipt
              </Link>
            )}
          </div>
        </div>
        <ul className="divide-y divide-gray-100 dark:divide-gray-700">
          {splits.map((s) => (
            <li key={s.id} className="flex items-center justify-between px-6 py-4">
              <div className="flex items-center gap-3">
                {s.User?.profilePhoto ? (
                  <img src={uploadsUrl(s.User.profilePhoto)} alt="" className="w-10 h-10 rounded-full object-cover" />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-primary-500 flex items-center justify-center text-white font-medium">
                    {s.User?.name?.charAt(0)}
                  </div>
                )}
                <div>
                  <p className="font-medium text-gray-900 dark:text-white">
                    {s.User?.name}
                    {s.userId === user?.id && <span className="text-primary-600 dark:text-primary-400 ml-1">(You)</span>}
                  </p>
                  <p className="text-sm text-gray-500">₹{Number(s.amount).toLocaleString('en-IN')}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {s.paid ? (
                  <>
                    <span className="text-green-600 dark:text-green-400 text-sm font-medium">Paid</span>
                    {s.userId === user?.id && (
                      <Link
                        to={`/app/expenses/${id}/receipt`}
                        className="text-sm text-primary-600 dark:text-primary-400 hover:underline"
                      >
                        Receipt
                      </Link>
                    )}
                  </>
                ) : s.userId === user?.id ? (
                  <span className="text-gray-400 text-sm">Pending</span>
                ) : (
                  <span className="text-gray-400 text-sm">Pending</span>
                )}
              </div>
            </li>
          ))}
        </ul>
        {mySplit && !mySplit.paid && (
          <div className="p-4 bg-primary-50 dark:bg-primary-900/20 border-t border-primary-100 dark:border-primary-800">
            <p className="text-sm text-gray-700 dark:text-gray-300 mb-2">Your share: ₹{Number(mySplit.amount).toLocaleString('en-IN')}</p>
            {payError && (
              <p className="text-sm text-red-600 dark:text-red-400 mb-2">{payError}</p>
            )}
            <div className="flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={payWithRazorpay}
                disabled={payLoading}
                className="flex-1 py-3 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold disabled:opacity-50"
              >
                {payLoading ? 'Opening…' : 'Pay with Razorpay'}
              </button>
              <button
                type="button"
                onClick={markPaidOffline}
                className="py-3 px-4 rounded-xl border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-medium hover:bg-gray-50 dark:hover:bg-gray-700"
              >
                I paid by other means
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
