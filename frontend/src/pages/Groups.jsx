import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export default function Groups() {
  const { user } = useAuth();
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [leavingId, setLeavingId] = useState(null);

  useEffect(() => {
    api.get('/groups')
      .then((res) => setGroups(res.groups || []))
      .catch(() => setGroups([]))
      .finally(() => setLoading(false));
  }, []);

  const handleLeave = async (e, groupId) => {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm('Leave this group? It will be removed from your list.')) return;
    setLeavingId(groupId);
    try {
      await api.post(`/groups/${groupId}/leave`);
      setGroups((prev) => prev.filter((g) => g.id !== groupId));
    } catch (err) {
      alert(err.message || 'Failed to leave group');
    } finally {
      setLeavingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin w-10 h-10 border-2 border-primary-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-xl font-bold text-gray-900 dark:text-white mb-2">My groups</h1>
      <p className="text-gray-500 dark:text-gray-400 text-sm mb-6">Groups you’re part of</p>
      {groups.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-8 text-center">
          <p className="text-gray-500 dark:text-gray-400 mb-4">No groups yet.</p>
          <Link to="/app/groups/new" className="text-primary-600 dark:text-primary-400 font-medium">
            Create your first group →
          </Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {groups.map((g) => {
            const isCreator = g.createdBy === user?.id;
            return (
              <li key={g.id}>
                <div className="relative bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 p-4 shadow-card dark:shadow-card-dark hover:border-primary-200 dark:hover:border-primary-800 transition">
                  <Link to={`/app/groups/${g.id}`} className="block pr-20">
                    <p className="font-medium text-gray-900 dark:text-white">{g.name}</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                      {g.members?.length || 0} members
                      {(g.Creator || g.creator) ? ` · Created by ${(g.Creator || g.creator)?.name}` : ''}
                    </p>
                  </Link>
                  {!isCreator && (
                    <button
                      type="button"
                      onClick={(e) => handleLeave(e, g.id)}
                      disabled={leavingId === g.id}
                      className="absolute right-4 top-1/2 -translate-y-1/2 py-1.5 px-3 rounded-lg text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 disabled:opacity-50"
                    >
                      {leavingId === g.id ? 'Leaving…' : 'Leave'}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <Link
        to="/app/groups/new"
        className="mt-6 inline-block py-3 px-6 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold"
      >
        + New group
      </Link>
    </div>
  );
}
