import { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { Search, Plus, X, AlertCircle, Users, MapPin, Mail, DollarSign } from 'lucide-react';

const AVAILABILITY_OPTIONS = ['available', 'full_time', 'part_time', 'unavailable'];
const STATUS_OPTIONS = ['active', 'on_leave', 'inactive'];

const availabilityBadge = (a) => {
  const m = { available: 'badge-success', full_time: 'badge-primary', part_time: 'badge-warning', unavailable: 'badge-danger' };
  return m[a] || 'badge-primary';
};

const emptyForm = { name: '', email: '', role: '', skills: '', hourly_rate: '', availability: 'available', location: '', status: 'active' };

export default function Contractors() {
  const [contractors, setContractors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [filterAvail, setFilterAvail] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const fetchContractors = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (filterAvail) params.set('availability', filterAvail);
    api.get(`/contractors?${params}`)
      .then(setContractors)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchContractors(); }, [search, filterAvail]);

  const openNew = () => { setForm(emptyForm); setEditing(null); setFormErrors({}); setShowForm(true); };
  const openEdit = (c) => {
    setForm({ ...c, skills: Array.isArray(c.skills) ? c.skills.join(', ') : '', hourly_rate: c.hourly_rate || '' });
    setEditing(c.id); setFormErrors({}); setShowForm(true);
  };
  const closeForm = () => { setShowForm(false); setEditing(null); };

  const validate = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = 'Name is required';
    if (!form.email.trim()) errs.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(form.email)) errs.email = 'Invalid email';
    if (!form.role.trim()) errs.role = 'Role is required';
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
        skills: form.skills.split(',').map(s => s.trim()).filter(Boolean),
        hourly_rate: form.hourly_rate ? Number(form.hourly_rate) : 0,
      };
      if (editing) {
        await api.put(`/contractors/${editing}`, body);
      } else {
        await api.post('/contractors', body);
      }
      closeForm();
      fetchContractors();
    } catch (err) {
      setFormErrors({ submit: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this contractor?')) return;
    try {
      await api.delete(`/contractors/${id}`);
      fetchContractors();
    } catch (err) {
      setError(err.message);
    }
  };

  if (error && !contractors.length) {
    return (
      <div className="card p-8 text-center">
        <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-3" />
        <p className="text-red-600 font-medium">Failed to load contractors</p>
        <p className="text-gray-500 text-sm mt-1">{error}</p>
        <button onClick={fetchContractors} className="btn-primary mt-4">Retry</button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="page-title">Contractors</h1>
          <p className="text-gray-500 mt-1">Independent contractors on the platform</p>
        </div>
        <button onClick={openNew} className="btn-primary">
          <Plus className="w-4 h-4 mr-2" /> Add Contractor
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input className="input-field pl-10" placeholder="Search by name, role, or email..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="select-field w-full sm:w-44" value={filterAvail} onChange={(e) => setFilterAvail(e.target.value)}>
          <option value="">All Availability</option>
          {AVAILABILITY_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="card p-6 animate-pulse space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gray-200 rounded-full" />
                <div><div className="h-4 w-24 bg-gray-200 rounded" /><div className="h-3 w-32 bg-gray-100 rounded mt-1" /></div>
              </div>
            </div>
          ))}
        </div>
      ) : contractors.length === 0 ? (
        <div className="card p-12 text-center">
          <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 font-medium">No contractors found</p>
          <p className="text-gray-400 text-sm mt-1">Add your first team member</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {contractors.map((c) => (
            <div key={c.id} className="card p-6 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-violet-500 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                    {c.name.split(' ').map(n => n[0]).join('')}
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">{c.name}</h3>
                    <p className="text-sm text-gray-500">{c.role}</p>
                  </div>
                </div>
                <span className={availabilityBadge(c.availability)}>{c.availability.replace('_', ' ')}</span>
              </div>
              <div className="mt-4 space-y-2 text-sm">
                <div className="flex items-center gap-2 text-gray-500">
                  <Mail className="w-3.5 h-3.5" />{c.email}
                </div>
                <div className="flex items-center gap-2 text-gray-500">
                  <MapPin className="w-3.5 h-3.5" />{c.location || 'Remote'}
                </div>
                <div className="flex items-center gap-2 text-gray-500">
                  <DollarSign className="w-3.5 h-3.5" />${Number(c.hourly_rate).toFixed(0)}/hr
                </div>
              </div>
              <div className="flex flex-wrap gap-1 mt-3">
                {(c.skills || []).slice(0, 4).map((s) => (
                  <span key={s} className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded-md">{s}</span>
                ))}
                {(c.skills || []).length > 4 && <span className="text-xs text-gray-400">+{c.skills.length - 4} more</span>}
              </div>
              <div className="flex justify-end gap-2 mt-4 pt-3 border-t border-gray-100">
                <button onClick={() => openEdit(c)} className="text-xs text-blue-600 hover:text-blue-700 font-medium">Edit</button>
                <button onClick={() => handleDelete(c.id)} className="text-xs text-red-500 hover:text-red-600 font-medium">Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold">{editing ? 'Edit Contractor' : 'Add Contractor'}</h2>
              <button onClick={closeForm}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Name *</label>
                  <input className={`input-field ${formErrors.name ? 'border-red-500' : ''}`} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                  {formErrors.name && <p className="text-red-500 text-xs mt-1">{formErrors.name}</p>}
                </div>
                <div>
                  <label className="label">Email *</label>
                  <input className={`input-field ${formErrors.email ? 'border-red-500' : ''}`} type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                  {formErrors.email && <p className="text-red-500 text-xs mt-1">{formErrors.email}</p>}
                </div>
              </div>
              <div>
                <label className="label">Role *</label>
                <input className={`input-field ${formErrors.role ? 'border-red-500' : ''}`} placeholder="Senior Full Stack Developer" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} />
                {formErrors.role && <p className="text-red-500 text-xs mt-1">{formErrors.role}</p>}
              </div>
              <div>
                <label className="label">Skills (comma-separated)</label>
                <input className="input-field" placeholder="React, TypeScript, Azure" value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="label">Rate ($/hr)</label>
                  <input className="input-field" type="number" value={form.hourly_rate} onChange={(e) => setForm({ ...form, hourly_rate: e.target.value })} />
                </div>
                <div>
                  <label className="label">Availability</label>
                  <select className="select-field" value={form.availability} onChange={(e) => setForm({ ...form, availability: e.target.value })}>
                    {AVAILABILITY_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Status</label>
                  <select className="select-field" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                    {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="label">Location</label>
                <input className="input-field" placeholder="Toronto, Canada" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
              </div>
              {formErrors.submit && <p className="text-red-500 text-sm">{formErrors.submit}</p>}
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={closeForm} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? 'Saving...' : editing ? 'Update' : 'Add Contractor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
