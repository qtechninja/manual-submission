import { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { Search, Plus, X, AlertCircle, FolderKanban, ExternalLink } from 'lucide-react';

const STATUS_OPTIONS = ['active', 'planning', 'on_hold', 'archived'];
const ENV_OPTIONS = ['development', 'staging', 'production'];

const statusBadge = (s) => {
  const m = { active: 'badge-success', planning: 'badge-primary', on_hold: 'badge-warning', archived: 'badge-danger' };
  return m[s] || 'badge-primary';
};

const emptyForm = { name: '', description: '', tech_stack: '', status: 'planning', environment: 'development', repository_url: '' };

export default function Projects() {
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

  const fetchProjects = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (filterStatus) params.set('status', filterStatus);
    api.get(`/projects?${params}`)
      .then(setProjects)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchProjects(); }, [search, filterStatus]);

  const openNew = () => { setForm(emptyForm); setEditing(null); setFormErrors({}); setShowForm(true); };
  const openEdit = (p) => {
    setForm({ ...p, tech_stack: Array.isArray(p.tech_stack) ? p.tech_stack.join(', ') : '' });
    setEditing(p.id); setFormErrors({}); setShowForm(true);
  };
  const closeForm = () => { setShowForm(false); setEditing(null); };

  const validate = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = 'Name is required';
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      const body = { ...form, tech_stack: form.tech_stack.split(',').map(s => s.trim()).filter(Boolean) };
      if (editing) {
        await api.put(`/projects/${editing}`, body);
      } else {
        await api.post('/projects', body);
      }
      closeForm();
      fetchProjects();
    } catch (err) {
      setFormErrors({ submit: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this project? All deployments will also be removed.')) return;
    try {
      await api.delete(`/projects/${id}`);
      fetchProjects();
    } catch (err) {
      setError(err.message);
    }
  };

  if (error && !projects.length) {
    return (
      <div className="card p-8 text-center">
        <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-3" />
        <p className="text-red-600 font-medium">Failed to load projects</p>
        <p className="text-gray-500 text-sm mt-1">{error}</p>
        <button onClick={fetchProjects} className="btn-primary mt-4">Retry</button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="page-title">Projects</h1>
          <p className="text-gray-500 mt-1">Manage platform applications and services</p>
        </div>
        <button onClick={openNew} className="btn-primary">
          <Plus className="w-4 h-4 mr-2" /> New Project
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            className="input-field pl-10"
            placeholder="Search projects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className="select-field w-full sm:w-44" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>

      {/* Loading */}
      {loading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="card p-6 animate-pulse">
              <div className="h-5 w-48 bg-gray-200 rounded mb-2" />
              <div className="h-4 w-96 bg-gray-100 rounded" />
            </div>
          ))}
        </div>
      ) : projects.length === 0 ? (
        <div className="card p-12 text-center">
          <FolderKanban className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 font-medium">No projects found</p>
          <p className="text-gray-400 text-sm mt-1">Create your first project to get started</p>
          <button onClick={openNew} className="btn-primary mt-4">
            <Plus className="w-4 h-4 mr-2" /> New Project
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {projects.map((p) => (
            <div key={p.id} className="card p-6 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-gray-900 truncate">{p.name}</h3>
                    <span className={statusBadge(p.status)}>{p.status.replace('_', ' ')}</span>
                  </div>
                  <p className="text-sm text-gray-500 mt-1 line-clamp-2">{p.description}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-3">
                {(p.tech_stack || []).map((t) => (
                  <span key={t} className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded-md">{t}</span>
                ))}
              </div>
              <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100">
                <span className="text-xs text-gray-400">Env: {p.environment}</span>
                <div className="flex gap-2">
                  {p.repository_url && (
                    <a href={p.repository_url} target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-blue-600">
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                  <button onClick={() => openEdit(p)} className="text-xs text-blue-600 hover:text-blue-700 font-medium">Edit</button>
                  <button onClick={() => handleDelete(p.id)} className="text-xs text-red-500 hover:text-red-600 font-medium">Delete</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold">{editing ? 'Edit Project' : 'New Project'}</h2>
              <button onClick={closeForm}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="label">Project Name *</label>
                <input className={`input-field ${formErrors.name ? 'border-red-500' : ''}`} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                {formErrors.name && <p className="text-red-500 text-xs mt-1">{formErrors.name}</p>}
              </div>
              <div>
                <label className="label">Description</label>
                <textarea className="input-field" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div>
                <label className="label">Tech Stack (comma-separated)</label>
                <input className="input-field" placeholder="React, TypeScript, .NET Core" value={form.tech_stack} onChange={(e) => setForm({ ...form, tech_stack: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Status</label>
                  <select className="select-field" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                    {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Environment</label>
                  <select className="select-field" value={form.environment} onChange={(e) => setForm({ ...form, environment: e.target.value })}>
                    {ENV_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="label">Repository URL</label>
                <input className="input-field" value={form.repository_url} onChange={(e) => setForm({ ...form, repository_url: e.target.value })} />
              </div>
              {formErrors.submit && <p className="text-red-500 text-sm">{formErrors.submit}</p>}
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={closeForm} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? 'Saving...' : editing ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
