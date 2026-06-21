import { useState, useEffect } from 'react';
import { api } from '../lib/api';

interface Template {
  id: string;
  name: string;
  subject: string;
  bodyHtml: string;
  variables: string[];
  createdAt: string;
}

interface Campaign {
  id: string;
  subject: string;
  status: string;
  totalRecipients: number;
  sentCount: number;
  failedCount: number;
  template?: Template | null;
  segment?: any;
  scheduledAt?: string | null;
  sentAt?: string | null;
  completedAt?: string | null;
  createdAt: string;
  _count?: { logs: number };
}

interface RecipientsInfo {
  users: Array<{ id: string; email: string; name: string }>;
  applicants: Array<{ id: string; email: string; name: string }>;
  subscribers: Array<{ email: string; name: string }>;
}

type Step = 'compose' | 'preview' | 'sending' | 'done';

export default function EmailsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [recipients, setRecipients] = useState<RecipientsInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [showComposer, setShowComposer] = useState(false);

  const [step, setStep] = useState<Step>('compose');
  const [subject, setSubject] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState('');
  const [segment, setSegment] = useState('users');
  const [previewHtml, setPreviewHtml] = useState('');
  const [sending, setSending] = useState(false);
  const [progress, setProgress] = useState({ sent: 0, failed: 0, total: 0 });
  const [result, setResult] = useState<{ message: string; campaignId?: string } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api.get<Campaign[]>('/email/campaigns'),
      api.get<Template[]>('/email/templates'),
      api.get<RecipientsInfo>('/email/recipients'),
    ]).then(([c, t, r]) => {
      setCampaigns(c);
      setTemplates(t);
      setRecipients(r);
    }).catch(console.error)
    .finally(() => setLoading(false));
  }, []);

  const statusColor = (status: string) => {
    switch (status) {
      case 'COMPLETED': return 'text-green-600 bg-green-50';
      case 'SENDING': return 'text-blue-600 bg-blue-50';
      case 'FAILED': return 'text-red-500 bg-red-50';
      case 'SCHEDULED': return 'text-purple-600 bg-purple-50';
      default: return 'text-slate-600 bg-slate-50';
    }
  };

  const handleSelectTemplate = (id: string) => {
    setSelectedTemplate(id);
    const tpl = templates.find(t => t.id === id);
    if (tpl) {
      setSubject(tpl.subject);
      setPreviewHtml(tpl.bodyHtml);
    }
  };

  const handleSend = async () => {
    setError('');
    setStep('preview');
    setSending(true);

    try {
      const campaignId = await api.post<{ id: string }>('/email/campaigns', {
        subject,
        templateId: selectedTemplate || undefined,
        segment: { source: segment },
      }).then(r => r.id);

      await api.post(`/email/campaigns/${campaignId}/send`);
      setStep('sending');

      const poll = setInterval(async () => {
        const c = await api.get<Campaign>(`/email/campaigns/${campaignId}`);
        if (c.status === 'COMPLETED' || c.status === 'FAILED') {
          clearInterval(poll);
          setSending(false);
          setStep('done');
          setProgress({ sent: c.sentCount, failed: c.failedCount, total: c.totalRecipients });
          setResult({ message: 'Campaign completed', campaignId });
          setCampaigns(prev => prev.map(p => p.id === campaignId ? c : p));
        } else {
          setProgress({ sent: c.sentCount, failed: c.failedCount, total: c.totalRecipients });
        }
      }, 2000);
    } catch (e: any) {
      setError(e.message);
      setSending(false);
      setStep('compose');
    }
  };

  if (loading) {
    return <div className="flex justify-center py-12"><span className="material-symbols-outlined animate-spin text-blue-600 text-3xl">progress_activity</span></div>;
  }

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-display">Mass Email</h1>
          <p className="text-slate-500 mt-1">Send personalized emails to users, applicants, or subscribers</p>
        </div>
        <button onClick={() => { setShowComposer(true); setStep('compose'); setResult(null); setError(''); }} className="btn-primary">
          <span className="material-symbols-outlined text-lg">campaign</span>
          New Campaign
        </button>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm flex items-center gap-2">
          <span className="material-symbols-outlined text-lg">error</span>
          {error}
        </div>
      )}

      {result && (
        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-lg">check_circle</span>
            {progress.sent} sent, {progress.failed} failed ({progress.total} total)
          </div>
          <button onClick={() => setResult(null)} className="text-green-700 hover:text-green-900">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>
      )}

      {showComposer && !result && (
        <div className="card p-6 mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-slate-900">Compose Campaign</h2>
            <button onClick={() => setShowComposer(false)} className="text-slate-400 hover:text-slate-600">
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <label className="label">Email Template</label>
              <select className="input-field" value={selectedTemplate} onChange={e => handleSelectTemplate(e.target.value)}>
                <option value="">-- Select a template --</option>
                {templates.map(t => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="label">Subject</label>
              <input className="input-field" value={subject} onChange={e => setSubject(e.target.value)} placeholder="e.g. Hello {{name}}, welcome to DevOrbit!" />
              <p className="text-xs text-slate-400 mt-1">Use {'{{variable}}'} for personalization</p>
            </div>

            <div>
              <label className="label">Recipient Segment</label>
              <select className="input-field" value={segment} onChange={e => setSegment(e.target.value)}>
                <option value="users">All Users</option>
                <option value="applicants">Applicants</option>
                <option value="subscribers">Subscribers</option>
              </select>
              {recipients && (
                <p className="text-xs text-slate-400 mt-1">
                  {segment === 'users' && `${recipients.users.length} users available`}
                  {segment === 'applicants' && `${recipients.applicants.length} applicants available`}
                  {segment === 'subscribers' && `${recipients.subscribers.length} subscribers available`}
                </p>
              )}
            </div>

            {selectedTemplate && (
              <div>
                <label className="label">Template Preview</label>
                <div className="border border-slate-200 rounded-lg p-4 bg-white max-h-60 overflow-y-auto text-xs">
                  <div dangerouslySetInnerHTML={{ __html: previewHtml }} />
                </div>
              </div>
            )}

            <div className="flex items-center gap-3 pt-2">
              <button onClick={handleSend} disabled={!subject || !selectedTemplate} className="btn-primary">
                <span className="material-symbols-outlined text-lg">send</span>
                Send Campaign
              </button>
              <button onClick={() => setShowComposer(false)} className="btn-secondary">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {step === 'sending' && (
        <div className="card p-6 mb-8 text-center">
          <span className="material-symbols-outlined animate-spin text-blue-600 text-4xl mb-3">progress_activity</span>
          <p className="text-slate-600">Sending emails...</p>
          <div className="mt-3 flex justify-center gap-6 text-sm">
            <span className="text-green-600 font-medium">{progress.sent} sent</span>
            <span className="text-red-500 font-medium">{progress.failed} failed</span>
            <span className="text-slate-500">{progress.total} total</span>
          </div>
          {progress.total > 0 && (
            <div className="mt-3 w-full max-w-md mx-auto bg-slate-200 rounded-full h-2 overflow-hidden">
              <div
                className="bg-blue-600 h-full rounded-full transition-all duration-500"
                style={{ width: `${((progress.sent + progress.failed) / progress.total) * 100}%` }}
              />
            </div>
          )}
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="p-5 border-b border-slate-200">
          <h2 className="font-semibold text-slate-900">Campaign History</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-left">
                <th className="p-3 font-medium text-slate-600">Subject</th>
                <th className="p-3 font-medium text-slate-600">Status</th>
                <th className="p-3 font-medium text-slate-600">Recipients</th>
                <th className="p-3 font-medium text-slate-600">Sent</th>
                <th className="p-3 font-medium text-slate-600">Failed</th>
                <th className="p-3 font-medium text-slate-600">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {campaigns.length === 0 ? (
                <tr><td colSpan={6} className="p-6 text-center text-slate-400">No campaigns yet</td></tr>
              ) : (
                campaigns.map(c => (
                  <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-3 font-medium text-slate-900 max-w-xs truncate">{c.subject}</td>
                    <td className="p-3">
                      <span className={`badge ${statusColor(c.status)}`}>{c.status}</span>
                    </td>
                    <td className="p-3 text-slate-600">{c.totalRecipients}</td>
                    <td className="p-3 text-green-600 font-medium">{c.sentCount}</td>
                    <td className="p-3 text-red-500 font-medium">{c.failedCount}</td>
                    <td className="p-3 text-slate-500 text-xs">{new Date(c.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
