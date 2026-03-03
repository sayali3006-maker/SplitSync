import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';

const SPLIT_TYPES = [
  { id: 'equal', label: 'Split equally', desc: 'Divide equally among all' },
  { id: 'amount', label: 'Split by amount', desc: 'Enter custom amount per person' },
  { id: 'percentage', label: 'Split by %', desc: 'Split by percentage share' },
  { id: 'shares', label: 'Split by shares', desc: 'e.g. 1:2:1 ratio' },
];

export default function CreateExpense() {
  const { groupId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [group, setGroup] = useState(null);
  const [description, setDescription] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [splitType, setSplitType] = useState('equal');
  const [participantIds, setParticipantIds] = useState([]);
  const [splitMeta, setSplitMeta] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/groups/${groupId}`)
      .then((r) => {
        setGroup(r.group);
        const ids = (r.group.members || []).map((m) => m.id);
        setParticipantIds(ids);
        const n = ids.length || 1;
        const meta = {};
        ids.forEach((id) => {
          meta[id] = splitType === 'percentage' ? 100 / n : splitType === 'shares' ? 1 : splitType === 'amount' ? 0 : null;
        });
        setSplitMeta(meta);
      })
      .catch(() => setGroup(null))
      .finally(() => setLoading(false));
  }, [groupId]);

  useEffect(() => {
    if (participantIds.length === 0) return;
    setSplitMeta((prev) => {
      const next = { ...prev };
      participantIds.forEach((id) => {
        if (next[id] === undefined) next[id] = splitType === 'percentage' ? 100 / participantIds.length : 1;
      });
      return next;
    });
  }, [participantIds, splitType]);

  const toggleParticipant = (id) => {
    setParticipantIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const setMetaForUser = (userId, value) => {
    const num = parseFloat(value) || 0;
    setSplitMeta((prev) => ({ ...prev, [userId]: num }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const amount = parseFloat(totalAmount);
    if (!amount || amount <= 0) {
      setError('Enter a valid total amount');
      return;
    }
    if (participantIds.length === 0) {
      setError('Select at least one participant');
      return;
    }
    if (splitType === 'amount') {
      const sum = participantIds.reduce((s, id) => s + (parseFloat(splitMeta[id]) || 0), 0);
      if (Math.abs(sum - amount) > 0.02) {
        setError(`Amounts must add up to ₹${amount.toFixed(2)} (current: ₹${sum.toFixed(2)})`);
        return;
      }
    }
    if (splitType === 'percentage') {
      const sum = participantIds.reduce((s, id) => s + (parseFloat(splitMeta[id]) || 0), 0);
      if (Math.abs(sum - 100) > 0.02) {
        setError(`Percentages must add up to 100% (current: ${sum.toFixed(1)}%)`);
        return;
      }
    }
    setSubmitting(true);
    try {
      const res = await api.post('/expenses', {
        groupId: Number(groupId),
        totalAmount: amount,
        description: description.trim() || null,
        splitType,
        participantIds,
        splitMeta: splitType === 'equal' ? null : splitMeta,
      });
      navigate(`/app/expenses/${res.expense.id}`);
    } catch (err) {
      setError(err.message || 'Failed to create expense');
    } finally {
      setSubmitting(false);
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

  const members = group.members || [];

  return (
    <div>
      <Link to={`/app/groups/${groupId}`} className="inline-flex items-center text-primary-600 dark:text-primary-400 font-medium mb-6">
        ← Back to {group.name}
      </Link>
      <h1 className="text-xl font-bold text-gray-900 dark:text-white mb-2">New expense</h1>
      <p className="text-gray-500 dark:text-gray-400 text-sm mb-6">Split like Google Pay: equal, by amount, %, or shares</p>
      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm">
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Description (optional)</label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Dinner, Rent"
            className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Total amount (₹)</label>
          <input
            type="number"
            step="0.01"
            min="0"
            value={totalAmount}
            onChange={(e) => setTotalAmount(e.target.value)}
            placeholder="0.00"
            className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none text-lg"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Who’s in this expense?</label>
          <div className="flex flex-wrap gap-2">
            {members.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => toggleParticipant(m.id)}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium transition ${
                  participantIds.includes(m.id)
                    ? 'bg-primary-500 text-white'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600'
                }`}
              >
                {m.name}
              </button>
            ))}
          </div>
          <p className="text-xs text-gray-500 mt-1">{participantIds.length} selected</p>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Split type</label>
          <div className="grid grid-cols-2 gap-2">
            {SPLIT_TYPES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSplitType(t.id)}
                className={`p-3 rounded-xl border text-left transition ${
                  splitType === t.id
                    ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300'
                    : 'border-gray-200 dark:border-gray-600 hover:border-primary-300 dark:hover:border-primary-700'
                }`}
              >
                <span className="font-medium block">{t.label}</span>
                <span className="text-xs opacity-80">{t.desc}</span>
              </button>
            ))}
          </div>
        </div>
        {participantIds.length > 0 && splitType !== 'equal' && (
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-600 p-4">
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
              {splitType === 'amount' && 'Amount (₹) per person'}
              {splitType === 'percentage' && 'Percentage (%) per person'}
              {splitType === 'shares' && 'Shares (e.g. 1, 2, 1)'}
            </p>
            <ul className="space-y-3">
              {members.filter((m) => participantIds.includes(m.id)).map((m) => (
                <li key={m.id} className="flex items-center justify-between gap-4">
                  <span className="text-gray-900 dark:text-white font-medium">{m.name}</span>
                  <input
                    type="number"
                    step={splitType === 'percentage' ? 0.1 : 0.01}
                    min="0"
                    value={splitMeta[m.id] ?? ''}
                    onChange={(e) => setMetaForUser(m.id, e.target.value)}
                    className="w-28 px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white text-right"
                  />
                </li>
              ))}
            </ul>
          </div>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold disabled:opacity-50"
        >
          {submitting ? 'Creating…' : 'Create expense'}
        </button>
      </form>
    </div>
  );
}
