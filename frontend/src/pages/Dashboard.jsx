import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { FolderKanban, Users, Rocket, Server, TrendingUp, AlertCircle, CheckCircle2, Clock } from 'lucide-react';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [deployments, setDeployments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.all([api.get('/stats'), api.get('/deployments')])
      .then(([statsData, deploymentsData]) => {
        setStats(statsData);
        setDeployments(deploymentsData.slice(0, 5));
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-gray-200 rounded animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="card p-6 space-y-3">
              <div className="h-4 w-24 bg-gray-200 rounded animate-pulse" />
              <div className="h-8 w-16 bg-gray-200 rounded animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card p-8 text-center">
        <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-3" />
        <p className="text-red-600 font-medium">Failed to load dashboard</p>
        <p className="text-gray-500 text-sm mt-1">{error}</p>
      </div>
    );
  }

  const statCards = [
    { label: 'Active Projects', value: stats.projects.active, total: stats.projects.total, icon: FolderKanban, color: 'text-blue-600', bg: 'bg-blue-50', link: '/projects' },
    { label: 'Team Members', value: stats.contractors.active, total: stats.contractors.total, icon: Users, color: 'text-violet-600', bg: 'bg-violet-50', link: '/contractors' },
    { label: 'Deployments', value: stats.deployments.successful, total: stats.deployments.total, icon: Rocket, color: 'text-emerald-600', bg: 'bg-emerald-50', link: '/deployments' },
    { label: 'Monthly Infra Cost', value: `$${Number(stats.infrastructure.total_monthly_cost).toLocaleString()}`, total: `${stats.infrastructure.running} running`, icon: Server, color: 'text-amber-600', bg: 'bg-amber-50', link: '/infrastructure' },
  ];

  const statusIcon = (status) => {
    switch (status) {
      case 'success': return <CheckCircle2 className="w-4 h-4 text-emerald-500" />;
      case 'failed': return <AlertCircle className="w-4 h-4 text-red-500" />;
      case 'in_progress': return <Clock className="w-4 h-4 text-blue-500 animate-pulse" />;
      default: return <Clock className="w-4 h-4 text-gray-400" />;
    }
  };

  const statusBadge = (status) => {
    const map = { success: 'badge-success', failed: 'badge-danger', in_progress: 'badge-primary', pending: 'badge-warning' };
    return map[status] || 'badge-warning';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">Dashboard</h1>
        <p className="text-gray-500 mt-1">Cloud platform overview for Acme Insurance</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <Link to={card.link} key={card.label} className="card p-6 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">{card.label}</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{card.value}</p>
                <p className="text-xs text-gray-400 mt-1">{typeof card.total === 'string' ? card.total : `${card.total} total`}</p>
              </div>
              <div className={`${card.bg} p-3 rounded-xl`}>
                <card.icon className={`w-6 h-6 ${card.color}`} />
              </div>
            </div>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Deployments */}
        <div className="card">
          <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
            <h2 className="section-title">Recent Deployments</h2>
            <Link to="/deployments" className="text-sm text-blue-600 hover:text-blue-700">View all</Link>
          </div>
          <div className="divide-y divide-gray-100">
            {deployments.map((d) => (
              <div key={d.id} className="px-6 py-3 flex items-center gap-3">
                {statusIcon(d.status)}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{d.project_name}</p>
                  <p className="text-xs text-gray-500">{d.version} &middot; {d.environment}</p>
                </div>
                <span className={statusBadge(d.status)}>{d.status}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Stats */}
        <div className="card">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="section-title">Platform Health</h2>
          </div>
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Deployment Success Rate</span>
              <span className="text-sm font-semibold text-emerald-600">
                {stats.deployments.total > 0
                  ? Math.round((stats.deployments.successful / stats.deployments.total) * 100)
                  : 0}%
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-emerald-500 h-2 rounded-full transition-all"
                style={{ width: `${stats.deployments.total > 0 ? (stats.deployments.successful / stats.deployments.total) * 100 : 0}%` }}
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-sm text-gray-600">IaC Coverage</span>
              <span className="text-sm font-semibold text-blue-600">
                {stats.infrastructure.total > 0
                  ? Math.round((stats.infrastructure.iac_managed / stats.infrastructure.total) * 100)
                  : 0}%
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-blue-500 h-2 rounded-full transition-all"
                style={{ width: `${stats.infrastructure.total > 0 ? (stats.infrastructure.iac_managed / stats.infrastructure.total) * 100 : 0}%` }}
              />
            </div>

            <div className="grid grid-cols-2 gap-4 pt-4">
              <div className="text-center p-3 bg-gray-50 rounded-lg">
                <p className="text-lg font-bold text-gray-900">{stats.contractors.full_time}</p>
                <p className="text-xs text-gray-500">Full-time Contractors</p>
              </div>
              <div className="text-center p-3 bg-gray-50 rounded-lg">
                <p className="text-lg font-bold text-gray-900">{stats.infrastructure.running}</p>
                <p className="text-xs text-gray-500">Running Resources</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
