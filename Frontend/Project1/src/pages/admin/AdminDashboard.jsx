import { useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  Megaphone,
  RefreshCw,
  ShieldAlert,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import useFetchData from '../../hooks/useFetchData';
import authService from '../../services/authService';
import incidentService from '../../services/incidentService';
import userService from '../../services/userService';
import awarenessService from '../../services/awarenessService';
import { computeIncidentStats, formatDate, getCategoryBreakdown } from '../../utils/helpers';
import PageHeader from '../../components/PageHeader';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import DataTable from '../../components/DataTable';
import EmptyState from '../../components/EmptyState';
import { DashboardSkeleton } from '../../components/Loading';

export default function AdminDashboard() {
  const { user } = useAuth();

  const fetcher = useCallback(async () => {
    const [dashRes, incRes, staffRes, awarenessRes] = await Promise.all([
      authService.getAdminDashboard().catch(() => null),
      incidentService.getAllIncidents(),
      userService.getAllStaff().catch(() => ({ staff: [] })),
      awarenessService.getAllAwareness().catch(() => ({ awarenessPosts: [] })),
    ]);

    return {
      welcomeBanner: dashRes?.message || '',
      incidents: incRes?.incidents || [],
      staffCount: (staffRes?.staff || []).length,
      awarenessCount: (awarenessRes?.awarenessPosts || []).length,
    };
  }, []);

  const { data, loading, error, reload } = useFetchData(fetcher, {
    initialData: { welcomeBanner: '', incidents: [], staffCount: 0, awarenessCount: 0 },
    errorMessage: 'Failed to load admin dashboard.',
  });

  const incidents = data.incidents;
  const stats = useMemo(() => computeIncidentStats(incidents), [incidents]);
  const categories = useMemo(() => getCategoryBreakdown(incidents), [incidents]);
  const recentIncidents = useMemo(() => incidents.slice(0, 6), [incidents]);

  const statusDistribution = useMemo(() => {
    const total = stats.total || 1;
    return [
      { label: 'Pending', count: stats.pending, pct: Math.round((stats.pending / total) * 100), bar: 'bg-[#F59E0B]' },
      { label: 'In Progress', count: stats.inProgress, pct: Math.round((stats.inProgress / total) * 100), bar: 'bg-[#2563EB]' },
      { label: 'Resolved', count: stats.resolved, pct: Math.round((stats.resolved / total) * 100), bar: 'bg-[#16A34A]' },
      { label: 'Rejected', count: stats.rejected, pct: Math.round((stats.rejected / total) * 100), bar: 'bg-[#DC2626]' },
    ];
  }, [stats]);

  const tableColumns = [
    {
      key: 'title',
      label: 'Incident',
      render: (row) => (
        <div>
          <p className="font-semibold text-[#14243A]">{row.title}</p>
          <p className="text-xs text-[#64748B]">{row.location}</p>
        </div>
      ),
    },
    { key: 'category', label: 'Category' },
    {
      key: 'reportedBy',
      label: 'Reporter',
      render: (row) =>
        row.isAnonymous ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-xs font-semibold text-[#2563EB]">
            Anonymous Report
          </span>
        ) : (
          row.reportedBy?.name || 'Unknown'
        ),
    },
    {
      key: 'assignedTo',
      label: 'Assigned Staff',
      render: (row) => row.assignedTo?.name || <span className="text-[#64748B]">Unassigned</span>,
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'createdAt',
      label: 'Submitted',
      render: (row) => <span className="text-xs text-[#64748B]">{formatDate(row.createdAt)}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Admin Console — ${user?.name || 'Administrator'}`}
        subtitle={
          data.welcomeBanner ||
          'Campus-wide safety analytics, assignments, and awareness control.'
        }
        action={
          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/admin/assign"
              className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <UserCheck className="h-4 w-4" />
              <span>Assign Incidents</span>
            </Link>
            <Link
              to="/admin/awareness/create"
              className="inline-flex items-center gap-2 rounded-xl bg-[#14243A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1E3555]"
            >
              <Megaphone className="h-4 w-4" />
              <span>Post Awareness</span>
            </Link>
          </div>
        }
      />

      {loading ? (
        <DashboardSkeleton />
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-white p-6 text-center">
          <AlertCircle className="mx-auto h-8 w-8 text-[#DC2626]" />
          <p className="mt-2 text-sm font-semibold text-[#14243A]">{error}</p>
          <button
            type="button"
            onClick={reload}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#14243A] px-4 py-2 text-sm font-semibold text-white"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Retry</span>
          </button>
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard label="Total Incidents" value={stats.total} icon={FileSpreadsheet} tone="navy" />
            <StatCard label="Pending" value={stats.pending} icon={Clock} tone="amber" />
            <StatCard label="In Progress" value={stats.inProgress} icon={ShieldAlert} tone="blue" />
            <StatCard label="Resolved" value={stats.resolved} icon={CheckCircle2} tone="green" />
            <StatCard label="Rejected" value={stats.rejected} icon={XCircle} tone="red" />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h2 className="text-base font-bold text-[#14243A]">Status Distribution</h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Live breakdown of all reported campus incidents
              </p>

              {stats.total === 0 ? (
                <p className="mt-6 text-sm text-[#64748B]">No incident data available yet.</p>
              ) : (
                <div className="mt-5 space-y-4">
                  {statusDistribution.map((row) => (
                    <div key={row.label} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-medium">
                        <span className="text-[#1E293B]">{row.label}</span>
                        <span className="text-[#64748B]">
                          {row.count} ({row.pct}%)
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full transition-all ${row.bar}`}
                          style={{ width: `${row.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h2 className="text-base font-bold text-[#14243A]">Category Distribution</h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Incidents grouped by reported safety category
              </p>

              {categories.length === 0 ? (
                <p className="mt-6 text-sm text-[#64748B]">No category breakdown available yet.</p>
              ) : (
                <div className="mt-5 space-y-3.5">
                  {categories.map((item) => {
                    const pct = Math.round((item.count / (stats.total || 1)) * 100);
                    return (
                      <div key={item.category} className="space-y-1">
                        <div className="flex items-center justify-between text-xs font-medium">
                          <span className="text-[#1E293B]">{item.category}</span>
                          <span className="text-[#64748B]">
                            {item.count} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-[#1E3555]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Link
              to="/admin/incidents"
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-[#2563EB]"
            >
              <FileSpreadsheet className="h-5 w-5 text-[#2563EB]" />
              <p className="mt-3 text-sm font-semibold text-[#14243A]">All Incidents</p>
              <p className="mt-1 text-xs text-[#64748B]">Filter, sort, and inspect all reports</p>
            </Link>
            <Link
              to="/admin/manage-incidents"
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-[#2563EB]"
            >
              <ShieldAlert className="h-5 w-5 text-[#F59E0B]" />
              <p className="mt-3 text-sm font-semibold text-[#14243A]">Manage Incidents</p>
              <p className="mt-1 text-xs text-[#64748B]">Assign staff or update status</p>
            </Link>
            <Link
              to="/admin/staff"
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-[#2563EB]"
            >
              <Users className="h-5 w-5 text-[#16A34A]" />
              <p className="mt-3 text-sm font-semibold text-[#14243A]">
                Manage Staff ({data.staffCount})
              </p>
              <p className="mt-1 text-xs text-[#64748B]">View campus safety responders</p>
            </Link>
            <Link
              to="/admin/awareness"
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-[#2563EB]"
            >
              <Megaphone className="h-5 w-5 text-[#2563EB]" />
              <p className="mt-3 text-sm font-semibold text-[#14243A]">
                Awareness ({data.awarenessCount})
              </p>
              <p className="mt-1 text-xs text-[#64748B]">Manage campus safety videos</p>
            </Link>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#14243A]">Recent Incidents</h2>
              <Link
                to="/admin/incidents"
                className="text-sm font-semibold text-[#2563EB] hover:underline"
              >
                View all
              </Link>
            </div>

            {recentIncidents.length === 0 ? (
              <EmptyState
                title="No incidents reported yet"
                description="Submitted student and staff reports will appear here."
              />
            ) : (
              <DataTable
                columns={tableColumns}
                data={recentIncidents}
                renderMobileCard={(row) => (
                  <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-semibold text-[#14243A]">{row.title}</p>
                      <StatusBadge status={row.status} />
                    </div>
                    <p className="mt-1 text-xs text-[#64748B]">
                      {row.category} &bull; {row.location}
                    </p>
                    <p className="mt-2 text-xs text-[#64748B]">
                      Assigned: {row.assignedTo?.name || 'Unassigned'} &bull;{' '}
                      {formatDate(row.createdAt)}
                    </p>
                  </div>
                )}
              />
            )}
          </div>
        </>
      )}
    </div>
  );
}
