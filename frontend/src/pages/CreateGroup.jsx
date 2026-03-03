import { useState, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '../lib/api';
import { uploadsUrl } from '../lib/config';

const DEBOUNCE_MS = 300;

export default function CreateGroup() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [search, setSearch] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [selected, setSelected] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const searchUsers = useCallback(async (q) => {
    if (!q || q.length < 2) {
      setSearchResults([]);
      return;
    }
    try {
      const res = await api.get(`/groups/search/users?q=${encodeURIComponent(q)}`);
      const list = res.users || [];
      setSearchResults(list.filter((u) => !selected.find((s) => s.id === u.id)));
    } catch {
      setSearchResults([]);
    }
  }, [selected]);

  useEffect(() => {
    const t = setTimeout(() => searchUsers(search.trim()), DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [search, searchUsers]);

  const addMember = (user) => {
    if (!selected.find((s) => s.id === user.id)) setSelected((prev) => [...prev, user]);
    setSearch('');
    setSearchResults([]);
  };

  const removeMember = (id) => setSelected((prev) => prev.filter((s) => s.id !== id));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) {
      setError('Group name is required');
      return;
    }
    if (selected.length === 0) {
      setError('Add at least one member');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post('/groups', { name: name.trim(), memberIds: selected.map((s) => s.id) });
      navigate(`/app/groups/${res.group.id}`);
    } catch (err) {
      setError(err.message || 'Failed to create group');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <Link to="/app/groups" className="inline-flex items-center text-primary-600 dark:text-primary-400 font-medium mb-6">
        ← Back to groups
      </Link>
      <h1 className="text-xl font-bold text-gray-900 dark:text-white mb-2">New group</h1>
      <p className="text-gray-500 dark:text-gray-400 text-sm mb-6">Add members to split expenses with</p>
      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm">
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit}>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Group name</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Roommates, Trip to Goa"
          className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white mb-4 focus:ring-2 focus:ring-primary-500 outline-none"
        />
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Add members (search by name or phone)</label>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name or phone..."
          className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white mb-2 focus:ring-2 focus:ring-primary-500 outline-none"
        />
        {searchResults.length > 0 && (
          <ul className="mb-4 border border-gray-200 dark:border-gray-600 rounded-xl overflow-hidden bg-white dark:bg-gray-800">
            {searchResults.slice(0, 8).map((u) => (
              <li key={u.id}>
                <button
                  type="button"
                  onClick={() => addMember(u)}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700 text-left"
                >
                  {u.profilePhoto ? (
                    <img src={uploadsUrl(u.profilePhoto)} alt="" className="w-10 h-10 rounded-full object-cover" />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-primary-500 flex items-center justify-center text-white font-medium">
                      {u.name?.charAt(0)}
                    </div>
                  )}
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">{u.name}</p>
                    <p className="text-sm text-gray-500">{u.email}{u.phone ? ` · ${u.phone}` : ''}</p>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
        {selected.length > 0 && (
          <div className="mb-6">
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Members ({selected.length})</p>
            <div className="flex flex-wrap gap-2">
              {selected.map((u) => (
                <span
                  key={u.id}
                  className="inline-flex items-center gap-2 pl-2 pr-1 py-1 rounded-full bg-primary-50 dark:bg-primary-900/20 text-primary-800 dark:text-primary-200"
                >
                  {u.name}
                  <button type="button" onClick={() => removeMember(u.id)} className="rounded-full p-0.5 hover:bg-primary-200 dark:hover:bg-primary-800">
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>
        )}
        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold disabled:opacity-50"
        >
          {loading ? 'Creating…' : 'Create group'}
        </button>
      </form>
    </div>
  );
}
