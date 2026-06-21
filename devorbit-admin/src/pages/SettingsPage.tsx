import { useState, useEffect, FormEvent } from 'react';
import { api } from '../lib/api';
import { SiteSettings } from '../types';

export default function SettingsPage() {
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [form, setForm] = useState({ siteName: '', tagline: '', heroTitle: '', heroSubtitle: '', heroBadge: '', docbotApiKey: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [showKey, setShowKey] = useState(false);

  useEffect(() => {
    api.get<SiteSettings>('/settings')
      .then((s) => {
        setSettings(s);
        setForm({
          siteName: s.siteName,
          tagline: s.tagline,
          heroTitle: s.heroTitle,
          heroSubtitle: s.heroSubtitle,
          heroBadge: s.heroBadge || '',
          docbotApiKey: s.docbotApiKey || '',
        });
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault(); setSaving(true); setSaved(false);
    try {
      const updated = await api.put<SiteSettings>('/settings', form);
      setSettings(updated); setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (e: any) { alert(e.message); }
    setSaving(false);
  };

  if (loading) {
    return <div className="flex justify-center py-12"><span className="material-symbols-outlined animate-spin text-blue-600 text-3xl">progress_activity</span></div>;
  }

  return (
    <div className="animate-fade-in max-w-2xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 font-display">Settings</h1>
        <p className="text-slate-500 mt-1">Configure your site settings</p>
      </div>

      <form onSubmit={handleSubmit} className="card p-6 space-y-5">
        <div>
          <label className="label">Site Name</label>
          <input className="input-field" value={form.siteName} onChange={e => setForm({ ...form, siteName: e.target.value })} required />
        </div>
        <div>
          <label className="label">Tagline</label>
          <input className="input-field" value={form.tagline} onChange={e => setForm({ ...form, tagline: e.target.value })} />
        </div>
        <div>
          <label className="label">Hero Title</label>
          <input className="input-field" value={form.heroTitle} onChange={e => setForm({ ...form, heroTitle: e.target.value })} />
        </div>
        <div>
          <label className="label">Hero Subtitle</label>
          <textarea className="input-field" rows={3} value={form.heroSubtitle} onChange={e => setForm({ ...form, heroSubtitle: e.target.value })} />
        </div>
        <div>
          <label className="label">Hero Badge Text</label>
          <input className="input-field" value={form.heroBadge} onChange={e => setForm({ ...form, heroBadge: e.target.value })} placeholder="e.g. We are hiring globally" />
          <p className="text-xs text-slate-400 mt-1">Leave empty to hide the badge. Shows a pill with ping dot when set.</p>
        </div>

        <div className="border-t border-slate-200 pt-5">
          <h2 className="text-lg font-semibold text-slate-800 mb-1">AI Chatbot Configuration</h2>
          <p className="text-sm text-slate-500 mb-4">Configure the API key used by the AI Assistant widget.</p>
          <div className="space-y-4">
            <div>
              <label className="label">API Key</label>
              <div className="flex gap-2">
                <input
                  className="input-field flex-1 font-mono text-sm"
                  type={showKey ? 'text' : 'password'}
                  value={form.docbotApiKey}
                  onChange={e => setForm({ ...form, docbotApiKey: e.target.value })}
                  placeholder="sk-or-v1-..."
                />
                <button type="button" className="btn-secondary px-3 text-sm" onClick={() => setShowKey(!showKey)}>
                  <span className="material-symbols-outlined text-lg">{showKey ? 'visibility_off' : 'visibility'}</span>
                </button>
              </div>
              <p className="text-xs text-slate-400 mt-1">The API key for the LLM provider (e.g., OpenRouter, OpenAI, DeepSeek). Stored securely in the database.</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 pt-4 border-t border-slate-200">
          <button type="submit" disabled={saving} className="btn-primary">
            <span className="material-symbols-outlined text-lg">save</span>
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
          {saved && (
            <div className="flex items-center gap-1 text-green-600 text-sm font-medium animate-fade-in">
              <span className="material-symbols-outlined text-lg">check_circle</span> Saved successfully
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
