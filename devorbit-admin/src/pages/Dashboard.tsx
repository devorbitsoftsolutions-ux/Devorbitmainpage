import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { DashboardStats } from '../types';

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api.get<DashboardStats>('/stats/dashboard')
      .then(setStats)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <span className="material-symbols-outlined animate-spin text-blue-600 text-4xl">progress_activity</span>
      </div>
    );
  }

  if (!stats) return <p className="text-slate-500">Failed to load dashboard stats.</p>;

  const cards = [
    { label: 'Portfolio', count: stats.counts.portfolio, icon: 'work', color: 'blue', path: '/portfolio' },
    { label: 'Services', count: stats.counts.services, icon: 'settings', color: 'blue', path: '/services' },
    { label: 'Jobs', count: stats.counts.jobs, icon: 'work_outline', color: 'blue', path: '/jobs' },
    { label: 'Initiatives', count: stats.counts.initiatives, icon: 'eco', color: 'blue', path: '/initiatives' },
    { label: 'Consulting', count: stats.counts.consulting, icon: 'lightbulb', color: 'blue', path: '/consulting' },
    { label: 'Contacts', count: stats.counts.contacts, icon: 'mail', color: 'blue', path: '/contacts', badge: stats.unread.contacts },
  ];

  return (
    <div className="animate-fade-in">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900 font-display">Dashboard</h1>
        <p className="text-slate-500 mt-1">Overview of your DevOrbit admin panel</p>
      </div>

      {/* External Links */}
      <div className="flex gap-3 mb-6">
        <a href="http://localhost:4580/admin" target="_blank" className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-800 text-white text-sm font-medium rounded-xl hover:bg-slate-700 transition-colors no-underline">
          <span>📋</span> Applicant Portal
        </a>
        <a href="http://localhost:5174/admin" target="_blank" className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-800 text-white text-sm font-medium rounded-xl hover:bg-slate-700 transition-colors no-underline">
          <span>💼</span> Employee Portal
        </a>
        <a href="http://localhost:6002/team" target="_blank" className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-800 text-white text-sm font-medium rounded-xl hover:bg-slate-700 transition-colors no-underline">
          <span>👥</span> Manage Teams
        </a>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {cards.map((c) => (
          <button
            key={c.label}
            onClick={() => navigate(c.path)}
            className="card p-5 text-left hover:border-blue-300 transition-all group"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-slate-500">{c.label}</p>
                <p className="text-3xl font-bold text-slate-900 mt-1">{c.count}</p>
              </div>
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center bg-${c.color}-50 text-${c.color}-600 group-hover:scale-110 transition-transform`}>
                <span className="material-symbols-outlined text-2xl">{c.icon}</span>
              </div>
            </div>
            {c.badge !== undefined && c.badge > 0 && (
              <div className="mt-2">
                <span className="badge badge-navy">{c.badge} unread</span>
              </div>
            )}
          </button>
        ))}
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Contacts */}
        <div className="card">
          <div className="p-5 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">Recent Messages</h2>
            <button onClick={() => navigate('/contacts')} className="text-sm text-blue-600 hover:text-blue-700 font-medium">View All</button>
          </div>
          <div className="divide-y divide-slate-100">
            {stats.recent.contacts.length === 0 ? (
              <p className="p-5 text-sm text-slate-400 text-center">No messages yet</p>
            ) : (
              stats.recent.contacts.map((c) => (
                <div key={c.id} className="p-4 hover:bg-slate-50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-900">{c.name}</p>
                      <p className="text-xs text-slate-500">{c.email}</p>
                    </div>
                    <span className={`badge ${c.read ? 'badge-gray' : 'badge-navy'}`}>
                      {c.read ? 'Read' : 'New'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">{new Date(c.createdAt).toLocaleString()}</p>
                </div>
              ))
            )}
          </div>
        </div>

      </div>
    </div>
  );
}