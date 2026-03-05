import { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { Search, Plus, X, AlertCircle, Rocket, CheckCircle2, Clock, XCircle } from 'lucide-react';

const STATUS_OPTIONS = ['pending', 'in_progress', 'success', 'failed'];
const ENV_OPTIONS = ['development', 'staging', 'production'];

const statusConfig = {
  success: { badge: 'badge-success', icon: CheckCircle2, color: 'text-emerald-500' },
  failed: { badge: 'badge-danger', icon: XCircle, color: 'text-red-500' },
  in_progress: { badge: 'badge-primary', icon: Clock, color: 'text-blue-500' },
  pending: { badge: 'badge-warning', icon: Clock, color: 'text-amber-500' },
};

const emptyForm = { project_id: '', environment: 'staging', version: '', status: 'pending', deployed_by: '', commit_hash: '', duration_seconds: '', notes: '' };

export default function Deployments() {
  const [deployments, setDeployments] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filterEnv, setFilterEnv] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const fetchData = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (filterEnv) params.set('environment', filterEnv);
    if (filterStatus) params.set('status', filterStatus);
    Promise.all([api.get(`/deployments?${params}`), api.get('/projects')])
      .then(([deps, projs]) => { setDeployments(deps); setProjects(projs); })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchData(); }, [filterEnv, filterStatus]);

  const openNew = () => { setForm(emptyForm); setFormErrors({}); setShowForm(true); };
  const closeForm = () => setShowForm(false);

  const validate = () => {
    const errs = {};
    if (!form.project_id) errs.project_id = 'Project is required';
    if (!form.version.trim()) errs.version = 'Version is required';
    if (!form.environment) errs.environment = 'Environment is required';
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      const body = { ...form, project_id: Number(form.project_id), duration_seconds: form.duration_seconds ? Number(form.duration_seconds) : null };
      await api.post('/deployments', body);
      closeForm();
      fetchData();
    } catch (err) {
      setFormErrors({ submit: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this deployment record?')) return;
    try {
      await api.delete(`/deployments/${id}`);
      fetchData();
    } catch (err) {
      setError(err.message);
    }
  };

  const formatDate = (d) => {
    if (!d) return '-';
    return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  if (error && !deployments.length) {
    return (
      <div className="card p-8 text-center">
        <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-3" />
        <p className="text-red-600 font-medium">Failed to load deployments</p>
        <p className="text-gray-500 text-sm mt-1">{error}</p>
        <button onClick={fetchData} className="btn-primary mt-4">Retry</button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="page-title">Deployments</h1>
          <p className="text-gray-500 mt-1">Track releases across environments</p>
        </div>
        <button onClick={openNew} className="btn-primary">
          <Plus className="w-4 h-4 mr-2" /> New Deployment
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <select className="select-field w-full sm:w-44" value={filterEnv} onChange={(e) => setFilterEnv(e.target.value)}>
          <option value="">All Environments</option>
          {ENV_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="select-field w-full sm:w-44" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>

      {loading ? (
        <div className="card overflow-hidden">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="px-6 py-4 border-b border-gray-100 animate-pulse">
              <div className="h-4 w-64 bg-gray-200 rounded mb-2" />
              <div className="h-3 w-48 bg-gray-100 rounded" />
            </div>
          ))}
        </div>
      ) : deployments.length === 0 ? (
        <div className="card p-12 text-center">
          <Rocket className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 font-medium">No deployments found</p>
          <p className="text-gray-400 text-sm mt-1">Trigger a new deployment to get started</p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="table-header">Project</th>
                  <th className="table-header">Version</th>
                  <th className="table-header">Environment</th>
                  <th className="table-header">Status</th>
                  <th className="table-header">Deployed By</th>
                  <th className="table-header">Date</th>
                  <th className="table-header">Duration</th>
                  <th className="table-header"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {deployments.map((d) => {
                  const sc = statusConfig[d.status] || statusConfig.pending;
                  return (
                    <tr key={d.id} className="hover:bg-gray-50">
                      <td className="table-cell font-medium">{d.project_name}</td>
                      <td className="table-cell"><code className="text-xs bg-gray-100 px-1.5 py-0.5 rounded">{d.version}</code></td>
                      <td className="table-cell">
                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                          d.environment === 'production' ? 'bg-red-50 text-red-700' :
                          d.environment === 'staging' ? 'bg-amber-50 text-amber-700' :
                          'bg-blue-50 text-blue-700'
                        }`}>{d.environment}</span>
                      </td>
                      <td className="table-cell">
                        <span className={sc.badge}>{d.status.replace('_', ' ')}</span>
                      </td>
                      <td className="table-cell text-gray-500">{d.deployed_by}</td>
                      <td className="table-cell text-gray-500 text-xs">{formatDate(d.deployed_at)}</td>
                      <td className="table-cell text-gray-500 text-xs">{d.duration_seconds ? `${d.duration_seconds}s` : '-'}</td>
                      <td className="table-cell">
                        <button onClick={() => handleDelete(d.id)} className="text-xs text-red-500 hover:text-red-600">Delete</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold">New Deployment</h2>
              <button onClick={closeForm}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="label">Project *</label>
                <select className={`select-field ${formErrors.project_id ? 'border-red-500' : ''}`} value={form.project_id} onChange={(e) => setForm({ ...form, project_id: e.target.value })}>
                  <option value="">Select project...</option>
                  {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
                {formErrors.project_id && <p className="text-red-500 text-xs mt-1">{formErrors.project_id}</p>}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Version *</label>
                  <input className={`input-field ${formErrors.version ? 'border-red-500' : ''}`} placeholder="v1.0.0" value={form.version} onChange={(e) => setForm({ ...form, version: e.target.value })} />
                  {formErrors.version && <p className="text-red-500 text-xs mt-1">{formErrors.version}</p>}
                </div>
                <div>
                  <label className="label">Environment *</label>
                  <select className="select-field" value={form.environment} onChange={(e) => setForm({ ...form, environment: e.target.value })}>
                    {ENV_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Deployed By</label>
                  <input className="input-field" value={form.deployed_by} onChange={(e) => setForm({ ...form, deployed_by: e.target.value })} />
                </div>
                <div>
                  <label className="label">Commit Hash</label>
                  <input className="input-field" placeholder="abc123" value={form.commit_hash} onChange={(e) => setForm({ ...form, commit_hash: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="label">Notes</label>
                <textarea className="input-field" rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
              {formErrors.submit && <p className="text-red-500 text-sm">{formErrors.submit}</p>}
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={closeForm} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? 'Deploying...' : 'Create Deployment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
