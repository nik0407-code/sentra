import { useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  GraduationCap,
  Megaphone,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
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
import {
  computeIncidentStats,
  formatDate,
  getCategoryBreakdown,
  getIncidentReferenceId,
  getIncidentReporterRole,
} from '../../utils/helpers';
import PageHeader from '../../components/PageHeader';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import PriorityBadge from '../../components/PriorityBadge';
import DataTable from '../../components/DataTable';
import EmptyState from '../../components/EmptyState';
import { DashboardSkeleton } from '../../components/Loading';

export default function AdminDashboard() {
  const { user } = useAuth();

  const fetcher = useCallback(async () => {
    const [dashRes, stuRes, stfRes, staffRes, awarenessRes] = await Promise.all([
      authService.getAdminDashboard().catch(() => null),
      incidentService.getStudentIncidents(),
      incidentService.getStaffIncidents(),
      userService.getAllStaff().catch(() => ({ staff: [] })),
      awarenessService.getAllAwareness().catch(() => ({ awarenessPosts: [] })),
    ]);

    const studentIncidents = stuRes?.incidents || [];
    const staffIncidents = stfRes?.incidents || [];
    const combined = [...studentIncidents, ...staffIncidents].sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );

    return {
      welcomeBanner: dashRes?.message || '',
      studentIncidents,
      staffIncidents,
      incidents: combined,
      staffCount: (staffRes?.staff || []).length,
      awarenessCount: (awarenessRes?.awarenessPosts || []).length,
    };
  }, []);

  const { data, loading, error, reload } = useFetchData(fetcher, {
    initialData: {
      welcomeBanner: '',
      studentIncidents: [],
      staffIncidents: [],
      incidents: [],
      staffCount: 0,
      awarenessCount: 0,
    },
    errorMessage: 'Failed to load admin dashboard.',
  });

  const incidents = data.incidents;
  const stats = useMemo(() => computeIncidentStats(incidents), [incidents]);
  const categories = useMemo(() => getCategoryBreakdown(incidents), [incidents]);
  const recentStudentIncidents = useMemo(
    () => data.studentIncidents.slice(0, 5),
    [data.studentIncidents]
  );
  const recentStaffIncidents = useMemo(
    () => data.staffIncidents.slice(0, 5),
    [data.staffIncidents]
  );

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
      key: 'referenceId',
      label: 'Reference ID',
      render: (row) => (
        <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-[#14243A] whitespace-nowrap">
          {getIncidentReferenceId(row)}
        </span>
      ),
    },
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
    {
      key: 'reporterRole',
      label: 'Source',
      render: (row) => {
        const role = getIncidentReporterRole(row);
        return (
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
              role === 'staff'
                ? 'bg-slate-100 text-[#14243A]'
                : 'bg-[#EFF6FF] text-[#2563EB]'
            }`}
          >
            {role}
          </span>
        );
      },
    },
    {
      key: 'priority',
      label: 'Priority',
      render: (row) => <PriorityBadge priority={row.priority || 'Medium'} />,
    },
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
          'Campus-wide safety analytics, Student & Staff incident queues, and awareness control.'
        }
        action={
          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/admin/assign"
              className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <UserCheck className="h-4 w-4" />
              <span>Assign Student Incidents</span>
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

          {/* Separate Student vs Staff Incident Sections */}
          <div className="grid gap-4 md:grid-cols-2">
            <Link
              to="/admin/student-incidents"
              className="group flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-[#2563EB] hover:shadow-md"
            >
              <div className="flex items-center gap-4">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#2563EB]">
                  <GraduationCap className="h-6 w-6" />
                </span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                    incidents Collection
                  </p>
                  <h2 className="text-lg font-bold text-[#14243A] group-hover:text-[#2563EB]">
                    Student Incidents ({data.studentIncidents.length})
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Review Student reports and assign campus safety staff
                  </p>
                </div>
              </div>
              <span className="text-xs font-semibold text-[#2563EB]">Open &rarr;</span>
            </Link>

            <Link
              to="/admin/staff-incidents"
              className="group flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-[#14243A] hover:shadow-md"
            >
              <div className="flex items-center gap-4">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-[#14243A]">
                  <ShieldCheck className="h-6 w-6" />
                </span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                    staffincidents Collection
                  </p>
                  <h2 className="text-lg font-bold text-[#14243A] group-hover:text-[#2563EB]">
                    Staff Incidents ({data.staffIncidents.length})
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Review Staff reports and resolve directly as Admin
                  </p>
                </div>
              </div>
              <span className="text-xs font-semibold text-[#14243A]">Open &rarr;</span>
            </Link>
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
              <p className="mt-1 text-xs text-[#64748B]">Combined Student &amp; Staff view</p>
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
              <p className="mt-1 text-xs text-[#64748B]">Manage campus safety media</p>
            </Link>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-[#14243A]">Recent Student Incidents</h2>
                <Link
                  to="/admin/student-incidents"
                  className="text-sm font-semibold text-[#2563EB] hover:underline"
                >
                  View all
                </Link>
              </div>

              {recentStudentIncidents.length === 0 ? (
                <EmptyState
                  title="No student incidents yet"
                  description="Reports submitted by students appear here."
                />
              ) : (
                <DataTable
                  columns={tableColumns.filter((col) => col.key !== 'reporterRole')}
                  data={recentStudentIncidents}
                  renderMobileCard={(row) => (
                    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#14243A]">
                            {getIncidentReferenceId(row)}
                          </span>
                          <p className="mt-1 font-semibold text-[#14243A]">{row.title}</p>
                        </div>
                        <StatusBadge status={row.status} />
                      </div>
                      <p className="mt-1 text-xs text-[#64748B]">
                        {row.category} &bull; {row.location}
                      </p>
                      <p className="mt-2 text-xs text-[#64748B]">
                        Submitted {formatDate(row.createdAt)}
                      </p>
                    </div>
                  )}
                />
              )}
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-[#14243A]">Recent Staff Incidents</h2>
                <Link
                  to="/admin/staff-incidents"
                  className="text-sm font-semibold text-[#2563EB] hover:underline"
                >
                  View all
                </Link>
              </div>

              {recentStaffIncidents.length === 0 ? (
                <EmptyState
                  title="No staff incidents yet"
                  description="Reports submitted by staff members appear here."
                />
              ) : (
                <DataTable
                  columns={tableColumns.filter((col) => col.key !== 'reporterRole')}
                  data={recentStaffIncidents}
                  renderMobileCard={(row) => (
                    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#14243A]">
                            {getIncidentReferenceId(row)}
                          </span>
                          <p className="mt-1 font-semibold text-[#14243A]">{row.title}</p>
                        </div>
                        <StatusBadge status={row.status} />
                      </div>
                      <p className="mt-1 text-xs text-[#64748B]">
                        {row.category} &bull; {row.location}
                      </p>
                      <p className="mt-2 text-xs text-[#64748B]">
                        Submitted {formatDate(row.createdAt)}
                      </p>
                    </div>
                  )}
                />
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
