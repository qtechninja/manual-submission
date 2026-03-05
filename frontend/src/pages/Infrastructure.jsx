import { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { Search, Plus, X, AlertCircle, Server, Cloud, DollarSign, Shield } from 'lucide-react';

const STATUS_OPTIONS = ['running', 'stopped', 'degraded', 'provisioning'];

const statusBadge = (s) => {
  const m = { running: 'badge-success', stopped: 'badge-danger', degraded: 'badge-warning', provisioning: 'badge-primary' };
  return m[s] || 'badge-primary';
};

const emptyForm = { name: '', resource_type: '', provider: 'Azure', region: '', status: 'running', monthly_cost: '', project_id: '', iac_managed: true, tags: '' };

export default function Infrastructure() {
  const [resources, setResources] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const fetchData = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (filterStatus) params.set('status', filterStatus);
    Promise.all([api.get(`/infrastructure?${params}`), api.get('/projects')])
      .then(([res, projs]) => { setResources(res); setProjects(projs); })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchData(); }, [search, filterStatus]);

  const openNew = () => { setForm(emptyForm); setEditing(null); setFormErrors({}); setShowForm(true); };
  const openEdit = (r) => {
    setForm({
      ...r,
      monthly_cost: r.monthly_cost || '',
      project_id: r.project_id || '',
      tags: Array.isArray(r.tags) ? r.tags.join(', ') : '',
    });
    setEditing(r.id); setFormErrors({}); setShowForm(true);
  };
  const closeForm = () => { setShowForm(false); setEditing(null); };

  const validate = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = 'Name is required';
    if (!form.resource_type.trim()) errs.resource_type = 'Resource type is required';
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      const body = {
        ...form,
        monthly_cost: form.monthly_cost ? Number(form.monthly_cost) : 0,
        project_id: form.project_id ? Number(form.project_id) : null,
        tags: form.tags.split(',').map(s => s.trim()).filter(Boolean),
      };
      if (editing) {
        await api.put(`/infrastructure/${editing}`, body);
      } else {
        await api.post('/infrastructure', body);
      }
      closeForm();
      fetchData();
    } catch (err) {
      setFormErrors({ submit: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this resource?')) return;
    try {
      await api.delete(`/infrastructure/${id}`);
      fetchData();
    } catch (err) {
      setError(err.message);
    }
  };

  const totalCost = resources.reduce((sum, r) => sum + Number(r.monthly_cost || 0), 0);
  const runningCount = resources.filter(r => r.status === 'running').length;

  if (error && !resources.length) {
    return (
      <div className="card p-8 text-center">
        <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-3" />
        <p className="text-red-600 font-medium">Failed to load infrastructure</p>
        <p className="text-gray-500 text-sm mt-1">{error}</p>
        <button onClick={fetchData} className="btn-primary mt-4">Retry</button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="page-title">Infrastructure</h1>
          <p className="text-gray-500 mt-1">Azure cloud resources and IaC management</p>
        </div>
        <button onClick={openNew} className="btn-primary">
          <Plus className="w-4 h-4 mr-2" /> Add Resource
        </button>
      </div>

      {/* Summary */}
      {!loading && resources.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="stat-card">
            <div className="flex items-center justify-center gap-2">
              <Cloud className="w-5 h-5 text-blue-500" />
              <span className="stat-value">{resources.length}</span>
            </div>
            <p className="stat-label">Total Resources</p>
          </div>
          <div className="stat-card">
            <div className="flex items-center justify-center gap-2">
              <DollarSign className="w-5 h-5 text-emerald-500" />
              <span className="stat-value">${totalCost.toLocaleString()}</span>
            </div>
            <p className="stat-label">Monthly Cost</p>
          </div>
          <div className="stat-card">
            <div className="flex items-center justify-center gap-2">
              <Shield className="w-5 h-5 text-violet-500" />
              <span className="stat-value">{runningCount}/{resources.length}</span>
            </div>
            <p className="stat-label">Running</p>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input className="input-field pl-10" placeholder="Search resources..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="select-field w-full sm:w-44" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="card p-6 animate-pulse">
              <div className="h-5 w-48 bg-gray-200 rounded mb-2" />
              <div className="h-4 w-64 bg-gray-100 rounded" />
            </div>
          ))}
        </div>
      ) : resources.length === 0 ? (
        <div className="card p-12 text-center">
          <Server className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 font-medium">No resources found</p>
          <p className="text-gray-400 text-sm mt-1">Add your first cloud resource</p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="table-header">Resource</th>
                  <th className="table-header">Type</th>
                  <th className="table-header">Region</th>
                  <th className="table-header">Project</th>
                  <th className="table-header">Status</th>
                  <th className="table-header">Cost/mo</th>
                  <th className="table-header">IaC</th>
                  <th className="table-header"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {resources.map((r) => (
                  <tr key={r.id} className="hover:bg-gray-50">
                    <td className="table-cell">
                      <div>
                        <p className="font-medium text-gray-900 text-sm">{r.name}</p>
                        <div className="flex gap-1 mt-1">
                          {(r.tags || []).slice(0, 3).map(t => (
                            <span key={t} className="px-1.5 py-0.5 bg-gray-100 text-gray-500 text-[10px] rounded">{t}</span>
                          ))}
                        </div>
                      </div>
                    </td>
                    <td className="table-cell text-sm">{r.resource_type}</td>
                    <td className="table-cell text-sm text-gray-500">{r.region}</td>
                    <td className="table-cell text-sm text-gray-500">{r.project_name || '-'}</td>
                    <td className="table-cell"><span className={statusBadge(r.status)}>{r.status}</span></td>
                    <td className="table-cell text-sm font-medium">${Number(r.monthly_cost).toLocaleString()}</td>
                    <td className="table-cell">
                      <span className={`text-xs font-medium ${r.iac_managed ? 'text-emerald-600' : 'text-amber-600'}`}>
                        {r.iac_managed ? 'Managed' : 'Manual'}
                      </span>
                    </td>
                    <td className="table-cell">
                      <div className="flex gap-2">
                        <button onClick={() => openEdit(r)} className="text-xs text-blue-600 hover:text-blue-700 font-medium">Edit</button>
                        <button onClick={() => handleDelete(r.id)} className="text-xs text-red-500 hover:text-red-600 font-medium">Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold">{editing ? 'Edit Resource' : 'Add Resource'}</h2>
              <button onClick={closeForm}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="label">Resource Name *</label>
                <input className={`input-field ${formErrors.name ? 'border-red-500' : ''}`} placeholder="acme-webapp-prod" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                {formErrors.name && <p className="text-red-500 text-xs mt-1">{formErrors.name}</p>}
              </div>
              <div>
                <label className="label">Resource Type *</label>
                <input className={`input-field ${formErrors.resource_type ? 'border-red-500' : ''}`} placeholder="App Service (P1v3)" value={form.resource_type} onChange={(e) => setForm({ ...form, resource_type: e.target.value })} />
                {formErrors.resource_type && <p className="text-red-500 text-xs mt-1">{formErrors.resource_type}</p>}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Provider</label>
                  <input className="input-field" value={form.provider} onChange={(e) => setForm({ ...form, provider: e.target.value })} />
                </div>
                <div>
                  <label className="label">Region</label>
                  <input className="input-field" placeholder="Canada Central" value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })} />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="label">Status</label>
                  <select className="select-field" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                    {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Cost/mo ($)</label>
                  <input className="input-field" type="number" step="0.01" value={form.monthly_cost} onChange={(e) => setForm({ ...form, monthly_cost: e.target.value })} />
                </div>
                <div>
                  <label className="label">Project</label>
                  <select className="select-field" value={form.project_id} onChange={(e) => setForm({ ...form, project_id: e.target.value })}>
                    <option value="">None</option>
                    {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="iac" className="rounded border-gray-300" checked={form.iac_managed} onChange={(e) => setForm({ ...form, iac_managed: e.target.checked })} />
                <label htmlFor="iac" className="text-sm text-gray-700">Managed by Infrastructure-as-Code</label>
              </div>
              <div>
                <label className="label">Tags (comma-separated)</label>
                <input className="input-field" placeholder="production, web, api" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} />
              </div>
              {formErrors.submit && <p className="text-red-500 text-sm">{formErrors.submit}</p>}
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={closeForm} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? 'Saving...' : editing ? 'Update' : 'Add Resource'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
