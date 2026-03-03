// Base URL for backend (uploads, etc.). With Vite proxy, API calls use relative /api.
export const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5000';
export const uploadsUrl = (path) => (path ? `${API_BASE}${path}` : '');
