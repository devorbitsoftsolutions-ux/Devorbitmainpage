import { useState, useEffect, FormEvent } from 'react';
import { api } from '../lib/api';
import { FooterSection, FooterLink, FooterSocial, FooterSetting, FooterPublic } from '../types';
import Modal from '../components/Modal';

const SOCIAL_ICONS = ['fab fa-linkedin-in', 'fab fa-github', 'fab fa-facebook-f', 'fab fa-x-twitter', 'fab fa-instagram', 'fab fa-youtube', 'fab fa-dribbble', 'fab fa-behance', 'fab fa-medium', 'fab fa-dev'];

export default function FooterPage() {
  // ── Data ──
  const [sections, setSections] = useState<FooterSection[]>([]);
  const [socials, setSocials] = useState<FooterSocial[]>([]);
  const [settings, setSettings] = useState<FooterSetting | null>(null);
  const [loading, setLoading] = useState(true);

  // ── Settings form ──
  const [settingsForm, setSettingsForm] = useState<FooterSetting>({
    companyName: 'DevOrbit', description: '', copyright: '', privacyUrl: '', termsUrl: '',
    bgColor: '#112D4E', contactEmail: '', contactPhone: '', contactLocation: '', addressCoords: '',
    showSocial: true, showDescription: true, showCopyright: true, showLegal: true,
  });

  // ── Section modal ──
  const [sectionModal, setSectionModal] = useState(false);
  const [editingSection, setEditingSection] = useState<FooterSection | null>(null);
  const [sectionForm, setSectionForm] = useState({ title: '', isActive: true });

  // ── Link modal ──
  const [linkModal, setLinkModal] = useState(false);
  const [editingLink, setEditingLink] = useState<FooterLink | null>(null);
  const [linkSectionId, setLinkSectionId] = useState('');
  const [linkForm, setLinkForm] = useState({ sectionId: '', title: '', url: '', openInNewTab: true, isActive: true });

  // ── Social modal ──
  const [socialModal, setSocialModal] = useState(false);
  const [editingSocial, setEditingSocial] = useState<FooterSocial | null>(null);
  const [socialForm, setSocialForm] = useState({ platform: '', url: '', icon: 'fab fa-linkedin-in', isActive: true });

  // ── Saving ──
  const [saving, setSaving] = useState(false);
  const [settingsSaving, setSettingsSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const data = await api.get<FooterPublic>('/footer/public');
      setSections(data.sections || []);
      setSocials(data.socials || []);
      if (data.settings) {
        setSettings(data.settings);
        setSettingsForm(data.settings);
      }
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const loadFull = async () => {
    try {
      const [secs, socs, setg] = await Promise.all([
        api.get<FooterSection[]>('/footer/sections'),
        api.get<FooterSocial[]>('/footer/socials'),
        api.get<FooterSetting>('/footer/settings'),
      ]);
      setSections(secs);
      setSocials(socs);
      setSettings(setg);
      setSettingsForm(setg);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { loadFull(); }, []);

  // ── Settings ──
  const saveSettings = async () => {
    setSettingsSaving(true);
    try { await api.put('/footer/settings', settingsForm); setSettings({ ...settingsForm }); } catch (e: any) { alert(e.message); }
    setSettingsSaving(false);
  };

  // ── Sections ──
  const openNewSection = () => { setEditingSection(null); setSectionForm({ title: '', isActive: true }); setSectionModal(true); };
  const openEditSection = (s: FooterSection) => { setEditingSection(s); setSectionForm({ title: s.title, isActive: s.isActive }); setSectionModal(true); };

  const saveSection = async (e: FormEvent) => {
    e.preventDefault(); setSaving(true);
    try {
      if (editingSection) { await api.put(`/footer/sections/${editingSection.id}`, sectionForm); }
      else { await api.post('/footer/sections', sectionForm); }
      setSectionModal(false); loadFull();
    } catch (e: any) { alert(e.message); }
    setSaving(false);
  };

  const deleteSection = async (id: string) => {
    if (!confirm('Delete this column and all its links?')) return;
    try { await api.delete(`/footer/sections/${id}`); loadFull(); } catch (e: any) { alert(e.message); }
  };

  const toggleSection = async (s: FooterSection) => {
    try { await api.put(`/footer/sections/${s.id}`, { title: s.title, isActive: !s.isActive }); loadFull(); } catch (e: any) { alert(e.message); }
  };

  const moveSection = async (index: number, dir: -1 | 1) => {
    const newItems = [...sections];
    const target = index + dir;
    if (target < 0 || target >= newItems.length) return;
    [newItems[index], newItems[target]] = [newItems[target], newItems[index]];
    setSections(newItems);
    try {
      await api.patch('/footer/sections/reorder', newItems.map((item, i) => ({ id: item.id, sortOrder: i })));
      loadFull();
    } catch { loadFull(); }
  };

  // ── Links ──
  const openNewLink = (sectionId: string) => {
    setEditingLink(null); setLinkSectionId(sectionId);
    setLinkForm({ sectionId, title: '', url: '', openInNewTab: true, isActive: true });
    setLinkModal(true);
  };
  const openEditLink = (link: FooterLink) => {
    setEditingLink(link); setLinkSectionId(link.sectionId);
    setLinkForm({ sectionId: link.sectionId, title: link.title, url: link.url, openInNewTab: link.openInNewTab, isActive: link.isActive });
    setLinkModal(true);
  };

  const saveLink = async (e: FormEvent) => {
    e.preventDefault(); setSaving(true);
    try {
      if (editingLink) { await api.put(`/footer/links/${editingLink.id}`, linkForm); }
      else { await api.post('/footer/links', linkForm); }
      setLinkModal(false); loadFull();
    } catch (e: any) { alert(e.message); }
    setSaving(false);
  };

  const deleteLink = async (id: string) => {
    if (!confirm('Delete this link?')) return;
    try { await api.delete(`/footer/links/${id}`); loadFull(); } catch (e: any) { alert(e.message); }
  };

  const toggleLink = async (link: FooterLink) => {
    try { await api.put(`/footer/links/${link.id}`, { sectionId: link.sectionId, title: link.title, url: link.url, openInNewTab: link.openInNewTab, isActive: !link.isActive }); loadFull(); } catch (e: any) { alert(e.message); }
  };

  const moveLink = async (sectionId: string, index: number, dir: -1 | 1) => {
    const sec = sections.find(s => s.id === sectionId);
    if (!sec || !sec.links) return;
    const links = [...sec.links];
    const target = index + dir;
    if (target < 0 || target >= links.length) return;
    [links[index], links[target]] = [links[target], links[index]];
    try {
      await api.patch('/footer/links/reorder', links.map((l, i) => ({ id: l.id, sortOrder: i })));
      loadFull();
    } catch { loadFull(); }
  };

  // ── Socials ──
  const openNewSocial = () => { setEditingSocial(null); setSocialForm({ platform: '', url: '', icon: 'fab fa-linkedin-in', isActive: true }); setSocialModal(true); };
  const openEditSocial = (s: FooterSocial) => { setEditingSocial(s); setSocialForm({ platform: s.platform, url: s.url, icon: s.icon, isActive: s.isActive }); setSocialModal(true); };

  const saveSocial = async (e: FormEvent) => {
    e.preventDefault(); setSaving(true);
    try {
      if (editingSocial) { await api.put(`/footer/socials/${editingSocial.id}`, socialForm); }
      else { await api.post('/footer/socials', socialForm); }
      setSocialModal(false); loadFull();
    } catch (e: any) { alert(e.message); }
    setSaving(false);
  };

  const deleteSocial = async (id: string) => {
    if (!confirm('Delete this social platform?')) return;
    try { await api.delete(`/footer/socials/${id}`); loadFull(); } catch (e: any) { alert(e.message); }
  };

  const toggleSocial = async (s: FooterSocial) => {
    try { await api.put(`/footer/socials/${s.id}`, { platform: s.platform, url: s.url, icon: s.icon, isActive: !s.isActive }); loadFull(); } catch (e: any) { alert(e.message); }
  };

  const moveSocial = async (index: number, dir: -1 | 1) => {
    const newItems = [...socials];
    const target = index + dir;
    if (target < 0 || target >= newItems.length) return;
    [newItems[index], newItems[target]] = [newItems[target], newItems[index]];
    setSocials(newItems);
    try {
      await api.patch('/footer/socials/reorder', newItems.map((s, i) => ({ id: s.id, sortOrder: i })));
      loadFull();
    } catch { loadFull(); }
  };

  // ── Render ──
  if (loading) return <div className="flex justify-center py-12"><span className="material-symbols-outlined animate-spin text-blue-600 text-3xl">progress_activity</span></div>;

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex items-center justify-between mb-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-display">Footer</h1>
          <p className="text-slate-500 mt-1">Manage the website footer content</p>
        </div>
      </div>

      {/* ═══ SETTINGS ═══ */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-slate-900">Footer Settings</h2>
          <button onClick={saveSettings} disabled={settingsSaving} className="btn-primary text-sm px-4 py-1.5">{settingsSaving ? 'Saving...' : 'Save Settings'}</button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div><label className="label">Company Name</label><input className="input-field" value={settingsForm.companyName} onChange={e => setSettingsForm({ ...settingsForm, companyName: e.target.value })} /></div>
          <div><label className="label">Copyright Text</label><input className="input-field" value={settingsForm.copyright} onChange={e => setSettingsForm({ ...settingsForm, copyright: e.target.value })} /></div>
          <div className="md:col-span-2"><label className="label">Description</label><textarea className="input-field" rows={2} value={settingsForm.description} onChange={e => setSettingsForm({ ...settingsForm, description: e.target.value })} /></div>
          <div><label className="label">Privacy Policy URL</label><input className="input-field" value={settingsForm.privacyUrl} onChange={e => setSettingsForm({ ...settingsForm, privacyUrl: e.target.value })} /></div>
          <div><label className="label">Terms of Service URL</label><input className="input-field" value={settingsForm.termsUrl} onChange={e => setSettingsForm({ ...settingsForm, termsUrl: e.target.value })} /></div>
          <div>
            <label className="label">Footer Background Color</label>
            <div className="flex items-center gap-3">
              <input type="color" value={settingsForm.bgColor} onChange={e => setSettingsForm({ ...settingsForm, bgColor: e.target.value })} className="w-10 h-10 rounded cursor-pointer border border-slate-300 p-0.5" />
              <input className="input-field w-28 font-mono text-sm" value={settingsForm.bgColor} onChange={e => setSettingsForm({ ...settingsForm, bgColor: e.target.value })} placeholder="#112D4E" />
            </div>
          </div>
          <div><label className="label">Contact Email</label><input className="input-field" value={settingsForm.contactEmail} onChange={e => setSettingsForm({ ...settingsForm, contactEmail: e.target.value })} placeholder="hello@devorbit.co" /></div>
          <div><label className="label">Contact Phone</label><input className="input-field" value={settingsForm.contactPhone} onChange={e => setSettingsForm({ ...settingsForm, contactPhone: e.target.value })} placeholder="+91 98765 43210" /></div>
          <div><label className="label">Location</label><input className="input-field" value={settingsForm.contactLocation} onChange={e => setSettingsForm({ ...settingsForm, contactLocation: e.target.value })} placeholder="Bengaluru, India" /></div>
          <div><label className="label">Address URL or Coordinates (lat, lng)</label><input className="input-field" value={settingsForm.addressCoords} onChange={e => setSettingsForm({ ...settingsForm, addressCoords: e.target.value })} placeholder="27.75149, 68.82009 or https://maps.app.goo.gl/..." /></div>
        </div>
        <div className="flex flex-wrap gap-6">
          {([
            ['showDescription', 'Show Description'] as const,
            ['showSocial', 'Show Social Icons'] as const,
            ['showCopyright', 'Show Copyright'] as const,
            ['showLegal', 'Show Legal Links'] as const,
          ]).map(([key, label]) => (
            <label key={key} className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={settingsForm[key]} onChange={e => setSettingsForm({ ...settingsForm, [key]: e.target.checked })} className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500" />
              <span className="text-sm text-slate-700">{label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* ═══ SOCIAL LINKS ═══ */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-slate-900">Social Links</h2>
          <button onClick={openNewSocial} className="btn-primary text-sm px-4 py-1.5"><span className="material-symbols-outlined text-lg">add</span> Add Social</button>
        </div>
        {socials.length === 0 ? (
          <p className="text-slate-400 text-sm py-4 text-center">No social platforms added yet</p>
        ) : (
          <div className="space-y-2">
            {socials.map((s, i) => (
              <div key={s.id} className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg group">
                <div className="flex gap-1">
                  <button onClick={() => moveSocial(i, -1)} disabled={i === 0} className="p-1 rounded hover:bg-slate-200 text-slate-400 disabled:opacity-20"><span className="material-symbols-outlined text-sm">arrow_upward</span></button>
                  <button onClick={() => moveSocial(i, 1)} disabled={i === socials.length - 1} className="p-1 rounded hover:bg-slate-200 text-slate-400 disabled:opacity-20"><span className="material-symbols-outlined text-sm">arrow_downward</span></button>
                </div>
                <i className={`${s.icon} w-8 text-center text-lg ${s.isActive ? 'text-blue-600' : 'text-slate-300'}`}></i>
                <span className={`flex-1 text-sm font-medium ${s.isActive ? 'text-slate-900' : 'text-slate-400'}`}>{s.platform}</span>
                <span className="text-xs text-slate-400 truncate max-w-[200px]">{s.url}</span>
                <button onClick={() => toggleSocial(s)} className={`px-2 py-0.5 rounded text-xs font-medium ${s.isActive ? 'badge-navy' : 'badge-gray'}`}>{s.isActive ? 'Active' : 'Inactive'}</button>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => openEditSocial(s)} className="p-1.5 rounded hover:bg-blue-50 text-slate-400 hover:text-blue-600"><span className="material-symbols-outlined text-lg">edit</span></button>
                  <button onClick={() => deleteSocial(s.id)} className="p-1.5 rounded hover:bg-red-50 text-slate-400 hover:text-red-600"><span className="material-symbols-outlined text-lg">delete</span></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ═══ FOOTER COLUMNS ═══ */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-slate-900">Footer Columns</h2>
          <button onClick={openNewSection} className="btn-primary text-sm px-4 py-1.5"><span className="material-symbols-outlined text-lg">add</span> Add Column</button>
        </div>
        {sections.length === 0 ? (
          <p className="text-slate-400 text-sm py-4 text-center">No footer columns yet. Add your first column to get started.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sections.map((sec, si) => (
              <div key={sec.id} className="border border-slate-200 rounded-xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className="flex gap-0.5">
                      <button onClick={() => moveSection(si, -1)} disabled={si === 0} className="p-0.5 rounded hover:bg-slate-200 text-slate-400 disabled:opacity-20"><span className="material-symbols-outlined text-sm">arrow_upward</span></button>
                      <button onClick={() => moveSection(si, 1)} disabled={si === sections.length - 1} className="p-0.5 rounded hover:bg-slate-200 text-slate-400 disabled:opacity-20"><span className="material-symbols-outlined text-sm">arrow_downward</span></button>
                    </div>
                    <h3 className={`font-semibold ${sec.isActive ? 'text-slate-900' : 'text-slate-400'}`}>{sec.title}</h3>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => toggleSection(sec)} className={`px-2 py-0.5 rounded text-xs font-medium ${sec.isActive ? 'badge-navy' : 'badge-gray'}`}>{sec.isActive ? 'Active' : 'Inactive'}</button>
                    <button onClick={() => openEditSection(sec)} className="p-1 rounded hover:bg-blue-50 text-slate-400 hover:text-blue-600"><span className="material-symbols-outlined text-lg">edit</span></button>
                    <button onClick={() => deleteSection(sec.id)} className="p-1 rounded hover:bg-red-50 text-slate-400 hover:text-red-600"><span className="material-symbols-outlined text-lg">delete</span></button>
                  </div>
                </div>

                {/* Links within section */}
                <div className="space-y-1 ml-2">
                  {(!sec.links || sec.links.length === 0) ? (
                    <p className="text-xs text-slate-400 py-1">No links yet</p>
                  ) : (
                    sec.links.map((link, li) => (
                      <div key={link.id} className="flex items-center gap-2 py-1.5 px-2 rounded-lg hover:bg-slate-50 group/link">
                        <div className="flex gap-0.5">
                          <button onClick={() => moveLink(sec.id, li, -1)} disabled={li === 0} className="p-0.5 rounded hover:bg-slate-200 text-slate-400 disabled:opacity-20"><span className="material-symbols-outlined text-xs">arrow_upward</span></button>
                          <button onClick={() => moveLink(sec.id, li, 1)} disabled={li === (sec.links?.length || 0) - 1} className="p-0.5 rounded hover:bg-slate-200 text-slate-400 disabled:opacity-20"><span className="material-symbols-outlined text-xs">arrow_downward</span></button>
                        </div>
                        <span className={`flex-1 text-sm ${link.isActive ? 'text-slate-700' : 'text-slate-300'}`}>{link.title}</span>
                        <span className="text-xs text-slate-400 truncate max-w-[150px]">{link.url}</span>
                        {link.openInNewTab && <span className="text-xs text-slate-400 material-symbols-outlined text-sm">open_in_new</span>}
                        <button onClick={() => toggleLink(link)} className={`px-1.5 py-0.5 rounded text-xs font-medium ${link.isActive ? 'badge-navy' : 'badge-gray'}`}>{link.isActive ? 'On' : 'Off'}</button>
                        <button onClick={() => openEditLink(link)} className="p-0.5 rounded hover:bg-blue-50 text-slate-400 hover:text-blue-600 opacity-0 group-hover/link:opacity-100"><span className="material-symbols-outlined text-sm">edit</span></button>
                        <button onClick={() => deleteLink(link.id)} className="p-0.5 rounded hover:bg-red-50 text-slate-400 hover:text-red-600 opacity-0 group-hover/link:opacity-100"><span className="material-symbols-outlined text-sm">close</span></button>
                      </div>
                    ))
                  )}
                  <button onClick={() => openNewLink(sec.id)} className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 mt-1 px-2 py-1 rounded-lg hover:bg-blue-50 transition-colors">
                    <span className="material-symbols-outlined text-sm">add</span> Add Link
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* SECTION MODAL */}
      <Modal open={sectionModal} onClose={() => setSectionModal(false)} title={editingSection ? 'Edit Column' : 'Add Column'}>
        <form onSubmit={saveSection} className="space-y-4">
          <div><label className="label">Column Title</label><input className="input-field" value={sectionForm.title} onChange={e => setSectionForm({ ...sectionForm, title: e.target.value })} required /></div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={sectionForm.isActive} onChange={e => setSectionForm({ ...sectionForm, isActive: e.target.checked })} className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500" />
            <span className="text-sm text-slate-700">Active</span>
          </label>
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
            <button type="button" onClick={() => setSectionModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : editingSection ? 'Update' : 'Create'}</button>
          </div>
        </form>
      </Modal>

      {/* LINK MODAL */}
      <Modal open={linkModal} onClose={() => setLinkModal(false)} title={editingLink ? 'Edit Link' : 'Add Link'}>
        <form onSubmit={saveLink} className="space-y-4">
          <div><label className="label">Link Title</label><input className="input-field" value={linkForm.title} onChange={e => setLinkForm({ ...linkForm, title: e.target.value })} required /></div>
          <div><label className="label">URL</label><input className="input-field" value={linkForm.url} onChange={e => setLinkForm({ ...linkForm, url: e.target.value })} required placeholder="/about or https://..." /></div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={linkForm.openInNewTab} onChange={e => setLinkForm({ ...linkForm, openInNewTab: e.target.checked })} className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500" />
            <span className="text-sm text-slate-700">Open in new tab</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={linkForm.isActive} onChange={e => setLinkForm({ ...linkForm, isActive: e.target.checked })} className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500" />
            <span className="text-sm text-slate-700">Active</span>
          </label>
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
            <button type="button" onClick={() => setLinkModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : editingLink ? 'Update' : 'Create'}</button>
          </div>
        </form>
      </Modal>

      {/* SOCIAL MODAL */}
      <Modal open={socialModal} onClose={() => setSocialModal(false)} title={editingSocial ? 'Edit Social Platform' : 'Add Social Platform'}>
        <form onSubmit={saveSocial} className="space-y-4">
          <div><label className="label">Platform Name</label><input className="input-field" value={socialForm.platform} onChange={e => setSocialForm({ ...socialForm, platform: e.target.value })} required placeholder="LinkedIn" /></div>
          <div><label className="label">URL</label><input className="input-field" value={socialForm.url} onChange={e => setSocialForm({ ...socialForm, url: e.target.value })} required placeholder="https://linkedin.com/..." /></div>
          <div><label className="label">Icon</label>
            <div className="flex flex-wrap gap-2">{SOCIAL_ICONS.map(icon => (
              <button key={icon} type="button" onClick={() => setSocialForm({ ...socialForm, icon })} className={`w-10 h-10 rounded-lg flex items-center justify-center border-2 transition-colors ${socialForm.icon === icon ? 'border-blue-600 bg-blue-50 text-blue-600' : 'border-slate-200 text-slate-400 hover:border-slate-300'}`}>
                <i className={icon}></i>
              </button>
            ))}</div>
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={socialForm.isActive} onChange={e => setSocialForm({ ...socialForm, isActive: e.target.checked })} className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500" />
            <span className="text-sm text-slate-700">Active</span>
          </label>
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
            <button type="button" onClick={() => setSocialModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : editingSocial ? 'Update' : 'Create'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
