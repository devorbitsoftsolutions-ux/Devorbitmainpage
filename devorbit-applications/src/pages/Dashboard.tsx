import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { AdminHeader } from './Applications'

export default function Dashboard() {
  const [stats, setStats] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get<{ total: number }>('/applications?limit=1').then(r => r.total).catch(() => 0),
      api.get<{ total: number }>('/applications?status=PENDING&limit=1').then(r => r.total).catch(() => 0),
      api.get<{ total: number }>('/applications?status=REVIEWING&limit=1').then(r => r.total).catch(() => 0),
      api.get<unknown[]>('/applications/sections').then(r => r.length).catch(() => 0),
    ]).then(([total, pending, reviewing, sections]) => {
      setStats({ total, pending, reviewing, sections })
    }).finally(() => setLoading(false))
  }, [])

  const cards = [
    { label: 'Total Applications', value: stats.total || 0, color: 'bg-primary-500' },
    { label: 'Pending Review', value: stats.pending || 0, color: 'bg-[#3F72AF]' },
    { label: 'In Review', value: stats.reviewing || 0, color: 'bg-primary-500' },
    { label: 'Form Sections', value: stats.sections || 0, color: 'bg-primary-600' },
  ]

  return (
    <div className="min-h-screen bg-slate-50">
      <AdminHeader title="Dashboard" />

      <div className="max-w-6xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold font-display text-slate-900 mb-6">Dashboard</h1>

        {loading ? (
          <div className="text-center text-slate-400 py-12">Loading...</div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              {cards.map(card => (
                <div key={card.label} className="card">
                  <div className="flex items-center gap-3">
                    <div className={`w-3 h-3 rounded-full ${card.color}`} />
                    <span className="text-sm text-slate-500">{card.label}</span>
                  </div>
                  <p className="text-3xl font-bold font-display text-slate-900 mt-2">{card.value}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Link to="/admin/applications" className="card hover:shadow-md transition-shadow group">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-slate-900 group-hover:text-primary-600 transition-colors">Review Applications</h3>
                    <p className="text-sm text-slate-500 mt-1">View and manage all incoming applications</p>
                  </div>
                  <svg className="w-5 h-5 text-slate-400 group-hover:text-primary-500 transition-colors" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                  </svg>
                </div>
              </Link>
              <Link to="/admin/form-builder" className="card hover:shadow-md transition-shadow group">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-slate-900 group-hover:text-primary-600 transition-colors">Form Builder</h3>
                    <p className="text-sm text-slate-500 mt-1">Configure sections, questions, and validation rules</p>
                  </div>
                  <svg className="w-5 h-5 text-slate-400 group-hover:text-primary-500 transition-colors" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                  </svg>
                </div>
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
