import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';

export default function Dashboard() {
  const [splits, setSplits] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/expenses/dashboard/splits')
      .then((res) => setSplits(res.splits || []))
      .catch(() => setSplits([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin w-10 h-10 border-2 border-primary-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Splits for you</h1>
      <p className="text-gray-500 dark:text-gray-400 text-sm mb-6">Expenses you’re part of and payment status</p>
      {splits.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-8 text-center">
          <p className="text-gray-500 dark:text-gray-400 mb-4">No splits yet.</p>
          <Link to="/app/groups" className="text-primary-600 dark:text-primary-400 font-medium">
            Create a group and add an expense →
          </Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {splits.map((exp) => {
            const paid = exp.paidCount ?? 0;
            const total = exp.totalSplits ?? 0;
            const mySplit = exp.mySplit;
            const amt = mySplit?.amount != null ? Number(mySplit.amount) : null;
            return (
              <li key={exp.id}>
                <Link
                  to={`/app/expenses/${exp.id}`}
                  className="block bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 p-4 shadow-card dark:shadow-card-dark hover:border-primary-200 dark:hover:border-primary-800 transition"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {exp.description || 'Expense'} · {exp.Group?.name}
                      </p>
                      <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                        ₹{Number(exp.totalAmount).toLocaleString()} · by {exp.Creator?.name}
                      </p>
                      <p className="text-sm text-primary-600 dark:text-primary-400 mt-1">
                        Your share: ₹{amt != null ? Number(amt).toLocaleString() : '—'}
                      </p>
                    </div>
                    <div className="text-right flex flex-col items-end gap-1">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300">
                        {paid}/{total} paid
                      </span>
                      {mySplit?.paid ? (
                        <Link
                          to={`/app/expenses/${exp.id}/receipt`}
                          onClick={(e) => e.stopPropagation()}
                          className="text-sm text-primary-600 dark:text-primary-400 hover:underline"
                        >
                          View receipt
                        </Link>
                      ) : mySplit ? (
                        <Link
                          to={`/app/expenses/${exp.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="text-sm py-1.5 px-3 rounded-lg bg-primary-500 text-white font-medium hover:bg-primary-600"
                        >
                          Pay
                        </Link>
                      ) : null}
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      <div className="mt-8 flex gap-3">
        <Link
          to="/app/groups/new"
          className="flex-1 py-3 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold text-center transition"
        >
          New group
        </Link>
        <Link
          to="/app/groups"
          className="flex-1 py-3 rounded-xl border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-semibold text-center hover:bg-gray-50 dark:hover:bg-gray-800 transition"
        >
          My groups
        </Link>
      </div>
    </div>
  );
}
