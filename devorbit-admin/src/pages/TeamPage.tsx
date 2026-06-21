import { useState, useEffect, useCallback } from 'react';
import { api } from '../lib/api';
import Modal from '../components/Modal';

const TABS = [
  { key: 'settings', label: 'Settings' },
  { key: 'leadership', label: 'Leadership' },
  { key: 'departments', label: 'Departments' },
  { key: 'members', label: 'Team Members' },
  { key: 'orgNodes', label: 'Org Chart' },
  { key: 'founders', label: 'Founders' },
  { key: 'advisors', label: 'Advisors' },
  { key: 'statistics', label: 'Statistics' },
  { key: 'awards', label: 'Awards' },
  { key: 'testimonials', label: 'Testimonials' },
  { key: 'locations', label: 'Locations' },
  { key: 'customSections', label: 'Custom' },
  { key: 'media', label: 'Media' },
];

interface Field {
  key: string; label: string; type?: string; required?: boolean; options?: string[];
}
interface CrudEntity {
  name: string; endpoint: string; fields: Field[]; displayFields?: { key: string; label: string }[];
}

const CRUD_CONFIG: Record<string, CrudEntity> = {
  leadership: {
    name: 'Leadership Member', endpoint: '/team/leadership',
    fields: [
      { key: 'name', label: 'Name', required: true },
      { key: 'position', label: 'Position' },
      { key: 'department', label: 'Department' },
      { key: 'photo', label: 'Photo URL' },
      { key: 'bio', label: 'Bio', type: 'textarea' },
      { key: 'email', label: 'Email', type: 'email' },
      { key: 'linkedIn', label: 'LinkedIn URL' },
      { key: 'twitter', label: 'Twitter URL' },
      { key: 'github', label: 'GitHub URL' },
      { key: 'displayOrder', label: 'Display Order', type: 'number' },
      { key: 'isActive', label: 'Active', type: 'checkbox' },
    ],
    displayFields: [{ key: 'name', label: 'Name' }, { key: 'position', label: 'Position' }, { key: 'department', label: 'Dept' }],
  },
  departments: {
    name: 'Department', endpoint: '/team/departments',
    fields: [
      { key: 'name', label: 'Name', required: true },
      { key: 'description', label: 'Description', type: 'textarea' },
      { key: 'departmentHead', label: 'Department Head' },
      { key: 'image', label: 'Image URL' },
      { key: 'displayOrder', label: 'Display Order', type: 'number' },
      { key: 'isActive', label: 'Active', type: 'checkbox' },
    ],
    displayFields: [{ key: 'name', label: 'Name' }, { key: 'departmentHead', label: 'Head' }],
  },
  members: {
    name: 'Team Member', endpoint: '/team/members',
    fields: [
      { key: 'fullName', label: 'Full Name', required: true },
      { key: 'jobTitle', label: 'Job Title' },
      { key: 'departmentId', label: 'Department ID' },
      { key: 'reportsToId', label: 'Reports To ID' },
      { key: 'image', label: 'Image URL' },
      { key: 'email', label: 'Email', type: 'email' },
      { key: 'phone', label: 'Phone' },
      { key: 'linkedIn', label: 'LinkedIn URL' },
      { key: 'github', label: 'GitHub URL' },
      { key: 'bio', label: 'Bio', type: 'textarea' },
      { key: 'skills', label: 'Skills (JSON array)' },
      { key: 'experience', label: 'Experience' },
      { key: 'joinDate', label: 'Join Date' },
      { key: 'location', label: 'Location' },
      { key: 'displayOrder', label: 'Display Order', type: 'number' },
      { key: 'isActive', label: 'Active', type: 'checkbox' },
    ],
    displayFields: [{ key: 'fullName', label: 'Name' }, { key: 'jobTitle', label: 'Title' }, { key: 'departmentId', label: 'Dept ID' }],
  },
  orgNodes: {
    name: 'Org Node', endpoint: '/team/org-nodes',
    fields: [
      { key: 'label', label: 'Label', required: true },
      { key: 'parentId', label: 'Parent ID' },
      { key: 'level', label: 'Level', type: 'number' },
      { key: 'displayOrder', label: 'Display Order', type: 'number' },
    ],
    displayFields: [{ key: 'label', label: 'Label' }, { key: 'level', label: 'Level' }],
  },
  founders: {
    name: 'Founder', endpoint: '/team/founders',
    fields: [
      { key: 'name', label: 'Name', required: true },
      { key: 'position', label: 'Position' },
      { key: 'story', label: 'Story', type: 'textarea' },
      { key: 'photo', label: 'Photo URL' },
      { key: 'linkedIn', label: 'LinkedIn URL' },
      { key: 'twitter', label: 'Twitter URL' },
      { key: 'github', label: 'GitHub URL' },
      { key: 'displayOrder', label: 'Display Order', type: 'number' },
    ],
    displayFields: [{ key: 'name', label: 'Name' }, { key: 'position', label: 'Position' }],
  },
  advisors: {
    name: 'Advisor', endpoint: '/team/advisors',
    fields: [
      { key: 'name', label: 'Name', required: true },
      { key: 'designation', label: 'Designation' },
      { key: 'company', label: 'Company' },
      { key: 'photo', label: 'Photo URL' },
      { key: 'bio', label: 'Bio', type: 'textarea' },
      { key: 'linkedIn', label: 'LinkedIn URL' },
      { key: 'twitter', label: 'Twitter URL' },
      { key: 'displayOrder', label: 'Display Order', type: 'number' },
    ],
    displayFields: [{ key: 'name', label: 'Name' }, { key: 'designation', label: 'Designation' }, { key: 'company', label: 'Company' }],
  },
  statistics: {
    name: 'Statistic', endpoint: '/team/statistics',
    fields: [
      { key: 'number', label: 'Number', required: true },
      { key: 'label', label: 'Label', required: true },
      { key: 'icon', label: 'Icon' },
      { key: 'displayOrder', label: 'Display Order', type: 'number' },
    ],
    displayFields: [{ key: 'number', label: 'Number' }, { key: 'label', label: 'Label' }, { key: 'icon', label: 'Icon' }],
  },
  awards: {
    name: 'Award', endpoint: '/team/awards',
    fields: [
      { key: 'title', label: 'Title', required: true },
      { key: 'description', label: 'Description', type: 'textarea' },
      { key: 'date', label: 'Date' },
      { key: 'image', label: 'Image URL' },
      { key: 'externalLink', label: 'External Link' },
      { key: 'displayOrder', label: 'Display Order', type: 'number' },
    ],
    displayFields: [{ key: 'title', label: 'Title' }, { key: 'date', label: 'Date' }],
  },
  testimonials: {
    name: 'Testimonial', endpoint: '/team/testimonials',
    fields: [
      { key: 'name', label: 'Name', required: true },
      { key: 'position', label: 'Position' },
      { key: 'photo', label: 'Photo URL' },
      { key: 'testimonial', label: 'Testimonial', type: 'textarea', required: true },
      { key: 'rating', label: 'Rating (1-5)', type: 'number' },
      { key: 'displayOrder', label: 'Display Order', type: 'number' },
    ],
    displayFields: [{ key: 'name', label: 'Name' }, { key: 'rating', label: 'Rating' }],
  },
  locations: {
    name: 'Office Location', endpoint: '/team/locations',
    fields: [
      { key: 'country', label: 'Country', required: true },
      { key: 'city', label: 'City', required: true },
      { key: 'officeName', label: 'Office Name' },
      { key: 'address', label: 'Address', type: 'textarea' },
      { key: 'mapUrl', label: 'Map URL' },
      { key: 'image', label: 'Image URL' },
      { key: 'displayOrder', label: 'Display Order', type: 'number' },
    ],
    displayFields: [{ key: 'country', label: 'Country' }, { key: 'city', label: 'City' }, { key: 'officeName', label: 'Office' }],
  },
  customSections: {
    name: 'Custom Section', endpoint: '/team/custom-sections',
    fields: [
      { key: 'title', label: 'Title', required: true },
      { key: 'subtitle', label: 'Subtitle' },
      { key: 'content', label: 'Content', type: 'textarea' },
      { key: 'images', label: 'Images (JSON array)' },
      { key: 'videos', label: 'Videos (JSON array)' },
      { key: 'ctaText', label: 'CTA Text' },
      { key: 'ctaUrl', label: 'CTA URL' },
      { key: 'displayOrder', label: 'Display Order', type: 'number' },
      { key: 'isActive', label: 'Active', type: 'checkbox' },
    ],
    displayFields: [{ key: 'title', label: 'Title' }, { key: 'subtitle', label: 'Subtitle' }],
  },
  media: {
    name: 'Media Item', endpoint: '/team/media',
    fields: [
      { key: 'url', label: 'URL', required: true },
      { key: 'type', label: 'Type', options: ['IMAGE', 'VIDEO', 'DOCUMENT'] },
      { key: 'altText', label: 'Alt Text' },
      { key: 'filename', label: 'Filename' },
    ],
    displayFields: [{ key: 'filename', label: 'Filename' }, { key: 'type', label: 'Type' }, { key: 'url', label: 'URL' }],
  },
};

type TabKey = keyof typeof CRUD_CONFIG | 'settings';

export default function TeamPage() {
  const [activeTab, setActiveTab] = useState<string>('settings');
  const [settings, setSettings] = useState<any>(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [crudData, setCrudData] = useState<Record<string, any[]>>({});
  const [loadingCrud, setLoadingCrud] = useState<Record<string, boolean>>({});

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [saving, setSaving] = useState(false);

  const isSettings = activeTab === 'settings';
  const config = !isSettings ? CRUD_CONFIG[activeTab] : null;

  const loadData = useCallback(async (tab: string) => {
    if (tab === 'settings') {
      try {
        const data = await api.get<any>('/team/settings');
        setSettings(data);
      } catch { }
      return;
    }
    const cfg = CRUD_CONFIG[tab];
    if (!cfg) return;
    setLoadingCrud(prev => ({ ...prev, [tab]: true }));
    try {
      let data = await api.get<any[]>(cfg.endpoint);
      if (tab === 'orgNodes' && Array.isArray(data) && data.length > 0 && data[0].children !== undefined) {
        const flatten = (nodes: any[]): any[] => {
          const result: any[] = [];
          for (const n of nodes) { result.push(n); if (n.children) result.push(...flatten(n.children)); }
          return result;
        };
        const flat = flatten(data);
        setCrudData(prev => ({ ...prev, orgNodes: flat }));
      } else {
        setCrudData(prev => ({ ...prev, [tab]: data }));
      }
    } catch (e) { console.error(e); }
    setLoadingCrud(prev => ({ ...prev, [tab]: false }));
  }, []);

  useEffect(() => { loadData(activeTab); }, [activeTab, loadData]);

  const openCreate = () => {
    setEditingItem(null);
    const initial: Record<string, any> = {};
    if (config) {
      for (const f of config.fields) {
        initial[f.key] = f.type === 'checkbox' ? true : f.type === 'number' ? 0 : '';
      }
    }
    setFormData(initial);
    setModalOpen(true);
  };

  const openEdit = (item: any) => {
    setEditingItem(item);
    const initial: Record<string, any> = {};
    if (config) {
      for (const f of config.fields) {
        initial[f.key] = item[f.key] ?? (f.type === 'checkbox' ? true : f.type === 'number' ? 0 : '');
      }
    }
    setFormData(initial);
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!config) return;
    setSaving(true);
    try {
      const payload = { ...formData };
      for (const f of config.fields) {
        if (f.type === 'number') payload[f.key] = Number(payload[f.key]) || 0;
      }
      if (editingItem) {
        await api.put(`${config.endpoint}/${editingItem.id}`, payload);
      } else {
        await api.post(config.endpoint, payload);
      }
      setModalOpen(false);
      loadData(activeTab);
    } catch (e: any) { alert(e.message); }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    if (!config || !confirm('Delete this item?')) return;
    try { await api.del(`${config.endpoint}/${id}`); loadData(activeTab); }
    catch (e: any) { alert(e.message); }
  };

  const saveSettings = async () => {
    setSavingSettings(true);
    try { await api.put('/team/settings', settings); } catch (e: any) { alert(e.message); }
    setSavingSettings(false);
  };

  const renderSettingsForm = () => {
    if (!settings) return <div className="text-slate-500">Loading...</div>;
    const fields = [
      { key: 'pageTitle', label: 'Page Title' },
      { key: 'heroHeading', label: 'Hero Heading' },
      { key: 'heroSubheading', label: 'Hero Subheading' },
      { key: 'heroBgImage', label: 'Hero BG Image URL' },
      { key: 'seoTitle', label: 'SEO Title' },
      { key: 'seoDescription', label: 'SEO Description' },
      { key: 'metaKeywords', label: 'Meta Keywords' },
      { key: 'ogImage', label: 'OG Image URL' },
    ];
    const toggles = [
      { key: 'showLeadership', label: 'Show Leadership' },
      { key: 'showDepartments', label: 'Show Departments' },
      { key: 'showTeamMembers', label: 'Show Team Members' },
      { key: 'showHierarchy', label: 'Show Hierarchy' },
      { key: 'showTestimonials', label: 'Show Testimonials' },
      { key: 'showAwards', label: 'Show Awards' },
      { key: 'showLocations', label: 'Show Locations' },
      { key: 'showStatistics', label: 'Show Statistics' },
      { key: 'showCustomSections', label: 'Show Custom Sections' },
    ];

    return (
      <div className="max-w-2xl space-y-6">
        <div className="grid grid-cols-2 gap-4">
          {fields.map(f => (
            <div key={f.key}>
              <label className="block text-sm font-medium text-slate-700 mb-1">{f.label}</label>
              <input
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                value={settings[f.key] || ''}
                onChange={e => setSettings({ ...settings, [f.key]: e.target.value })}
              />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-3">
          {toggles.map(t => (
            <label key={t.key} className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" checked={settings[t.key] ?? true}
                onChange={e => setSettings({ ...settings, [t.key]: e.target.checked })} />
              {t.label}
            </label>
          ))}
        </div>
        <button onClick={saveSettings} disabled={savingSettings}
          className="bg-blue-600 text-white px-6 py-2 rounded-lg text-sm hover:bg-blue-700 transition-colors disabled:opacity-50">
          {savingSettings ? 'Saving...' : 'Save Settings'}
        </button>
      </div>
    );
  };

  const renderCrudTab = () => {
    if (!config) return null;
    const data = crudData[activeTab] || [];
    const isLoading = loadingCrud[activeTab];

    return (
      <div>
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold text-slate-800">{config.name}s</h3>
          <button onClick={openCreate} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700 transition-colors">
            + Add {config.name}
          </button>
        </div>
        {isLoading ? (
          <div className="text-slate-500">Loading...</div>
        ) : data.length === 0 ? (
          <div className="text-slate-400 py-8 text-center">No {config.name.toLowerCase()}s yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200">
                  {(config.displayFields || []).map(d => (
                    <th key={d.key} className="text-left py-3 px-4 font-medium text-slate-600">{d.label}</th>
                  ))}
                  <th className="text-right py-3 px-4 font-medium text-slate-600">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.map((item: any) => (
                  <tr key={item.id} className="border-b border-slate-100 hover:bg-slate-50">
                    {(config.displayFields || []).map(d => (
                      <td key={d.key} className="py-3 px-4 text-slate-700 max-w-[200px] truncate">
                        {d.key === 'rating' ? '★'.repeat(item[d.key] || 0) : String(item[d.key] ?? '')}
                      </td>
                    ))}
                    <td className="py-3 px-4 text-right">
                      <button onClick={() => openEdit(item)} className="text-blue-600 hover:text-blue-800 mr-3">Edit</button>
                      <button onClick={() => handleDelete(item.id)} className="text-red-500 hover:text-red-700">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  };

  const renderModalForm = () => {
    if (!config) return null;
    return (
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={`${editingItem ? 'Edit' : 'Add'} ${config.name}`}>
        <div className="space-y-4">
          {config.fields.filter(f => f.key !== 'id').map(f => (
            <div key={f.key}>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {f.label}{f.required ? ' *' : ''}
              </label>
              {f.type === 'checkbox' ? (
                <input type="checkbox" checked={formData[f.key] ?? false}
                  onChange={e => setFormData({ ...formData, [f.key]: e.target.checked })} />
              ) : f.type === 'textarea' ? (
                <textarea className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm min-h-[80px]"
                  value={formData[f.key] ?? ''}
                  onChange={e => setFormData({ ...formData, [f.key]: e.target.value })} />
              ) : f.options ? (
                <select className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  value={formData[f.key] ?? ''}
                  onChange={e => setFormData({ ...formData, [f.key]: e.target.value })}>
                  <option value="">Select...</option>
                  {f.options.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              ) : (
                <input type={f.type || 'text'} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  value={formData[f.key] ?? ''}
                  onChange={e => setFormData({ ...formData, [f.key]: e.target.value })} />
              )}
            </div>
          ))}
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setModalOpen(false)} className="px-4 py-2 text-sm text-slate-600 hover:text-slate-800">Cancel</button>
            <button onClick={handleSave} disabled={saving}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50">
              {saving ? 'Saving...' : editingItem ? 'Update' : 'Create'}
            </button>
          </div>
        </div>
      </Modal>
    );
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-slate-800 mb-1">Team Management</h2>
      <p className="text-sm text-slate-500 mb-6">Manage your team, leadership, and organization data.</p>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 mb-6 border-b border-slate-200 pb-px">
        {TABS.map(t => (
          <button key={t.key}
            onClick={() => setActiveTab(t.key)}
            className={`px-4 py-2.5 text-sm font-medium rounded-t-lg transition-colors ${activeTab === t.key ? 'bg-white text-blue-600 border border-b-white border-slate-200 -mb-px' : 'text-slate-500 hover:text-slate-700'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        {isSettings ? renderSettingsForm() : renderCrudTab()}
      </div>

      {renderModalForm()}
    </div>
  );
}
