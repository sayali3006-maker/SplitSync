import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { uploadsUrl } from '../lib/config';

export default function GroupDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [group, setGroup] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    Promise.all([
      api.get(`/groups/${id}`).then((r) => r.group),
      api.get(`/expenses/group/${id}`).then((r) => r.expenses || []),
    ])
      .then(([g, ex]) => {
        setGroup(g);
        setExpenses(ex);
      })
      .catch(() => setGroup(null))
      .finally(() => setLoading(false));
  }, [id]);

  const handleLeave = async () => {
    if (!confirm('Leave this group? You won’t see its expenses anymore.')) return;
    setLeaving(true);
    try {
      await api.post(`/groups/${id}/leave`);
      navigate('/app/groups');
    } catch (e) {
      alert(e.message);
    } finally {
      setLeaving(false);
    }
  };

  if (loading || !group) {
    return (
      <div className="flex justify-center py-12">
        {!group && !loading ? (
          <p className="text-gray-500">Group not found.</p>
        ) : (
          <div className="animate-spin w-10 h-10 border-2 border-primary-500 border-t-transparent rounded-full" />
        )}
      </div>
    );
  }

  const isCreator = group.createdBy === user?.id;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">{group.name}</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">{group.members?.length || 0} members</p>
        </div>
        {!isCreator && (
          <button
            type="button"
            onClick={handleLeave}
            disabled={leaving}
            className="py-2 px-4 rounded-lg text-sm font-medium text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 hover:bg-red-50 dark:hover:bg-red-900/20 disabled:opacity-50"
          >
            {leaving ? 'Leaving…' : 'Leave group'}
          </button>
        )}
      </div>
      <div className="mb-6 flex gap-2 flex-wrap">
        {group.members?.map((m) => (
          <div
            key={m.id}
            className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-gray-100 dark:bg-gray-700 text-sm"
          >
            {m.profilePhoto ? (
              <img src={uploadsUrl(m.profilePhoto)} alt="" className="w-6 h-6 rounded-full object-cover" />
            ) : (
              <span className="w-6 h-6 rounded-full bg-primary-500 flex items-center justify-center text-white text-xs">
                {m.name?.charAt(0)}
              </span>
            )}
            <span className="text-gray-700 dark:text-gray-300">{m.name}</span>
          </div>
        ))}
      </div>
      <Link
        to={`/app/groups/${id}/expense/new`}
        className="block w-full py-3 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold text-center mb-6"
      >
        + Add expense
      </Link>
      <h2 className="font-semibold text-gray-900 dark:text-white mb-3">Expenses</h2>
      {expenses.length === 0 ? (
        <p className="text-gray-500 dark:text-gray-400 text-sm">No expenses in this group yet.</p>
      ) : (
        <ul className="space-y-2">
          {expenses.map((e) => (
            <li key={e.id}>
              <Link
                to={`/app/expenses/${e.id}`}
                className="block bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 p-3 hover:border-primary-200 dark:hover:border-primary-800"
              >
                <p className="font-medium text-gray-900 dark:text-white">{e.description || 'Expense'}</p>
                <p className="text-sm text-gray-500">
                  ₹{Number(e.totalAmount).toLocaleString()} · {e.splitType} · {e.ExpenseSplits?.length || 0} splits
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
