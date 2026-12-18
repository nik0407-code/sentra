import { useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Clock,
  FilePlus2,
  FolderKanban,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import useFetchData from '../../hooks/useFetchData';
import authService from '../../services/authService';
import incidentService from '../../services/incidentService';
import { computeIncidentStats } from '../../utils/helpers';
import PageHeader from '../../components/PageHeader';
import StatCard from '../../components/StatCard';
import IncidentCard from '../../components/IncidentCard';
import EmptyState from '../../components/EmptyState';
import { DashboardSkeleton } from '../../components/Loading';

export default function StaffDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const fetcher = useCallback(async () => {
    const [dashRes, assignedRes, myRes] = await Promise.all([
      authService.getStaffDashboard().catch(() => null),
      incidentService.getAssignedIncidents(),
      incidentService.getMyIncidents().catch(() => ({ incidents: [] })),
    ]);
    return {
      welcomeBanner: dashRes?.message || '',
      assignedIncidents: assignedRes?.incidents || [],
      myIncidents: myRes?.incidents || [],
    };
  }, []);

  const { data, loading, error, reload } = useFetchData(fetcher, {
    initialData: { welcomeBanner: '', assignedIncidents: [], myIncidents: [] },
    errorMessage: 'Failed to load staff dashboard.',
  });

  const assignedIncidents = data.assignedIncidents;
  const myIncidents = data.myIncidents;
  const stats = useMemo(() => computeIncidentStats(assignedIncidents), [assignedIncidents]);
  const recentAssigned = useMemo(() => assignedIncidents.slice(0, 4), [assignedIncidents]);
  const recentMyReports = useMemo(() => myIncidents.slice(0, 2), [myIncidents]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${user?.name || 'Staff Member'}`}
        subtitle={
          data.welcomeBanner ||
          'Handle assigned campus incidents, submit your own reports, and access safety awareness.'
        }
        action={
          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/staff/report"
              className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <FilePlus2 className="h-4 w-4" />
              <span>Report Incident</span>
            </Link>
            <Link
              to="/staff/incidents"
              className="inline-flex items-center gap-2 rounded-xl bg-[#14243A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1E3555]"
            >
              <ClipboardList className="h-4 w-4" />
              <span>Assigned Queue</span>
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
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Total Assigned" value={stats.total} icon={ClipboardList} tone="navy" />
            <StatCard label="Pending" value={stats.pending} icon={Clock} tone="amber" />
            <StatCard label="In Progress" value={stats.inProgress} icon={ShieldAlert} tone="blue" />
            <StatCard label="Resolved" value={stats.resolved} icon={CheckCircle2} tone="green" />
          </div>

          {/* Quick Actions */}
          <div className="grid gap-4 md:grid-cols-3">
            <Link
              to="/staff/report"
              className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-[#2563EB] hover:shadow-md"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                <FilePlus2 className="h-5 w-5" />
              </div>
              <h2 className="mt-3 text-base font-semibold text-[#14243A] group-hover:text-[#2563EB]">
                Report an Incident
              </h2>
              <p className="mt-1 text-xs text-[#64748B]">
                Submit a campus safety report with optional attachments or anonymity.
              </p>
            </Link>

            <Link
              to="/staff/my-incidents"
              className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-[#2563EB] hover:shadow-md"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-[#14243A]">
                <FolderKanban className="h-5 w-5" />
              </div>
              <h2 className="mt-3 text-base font-semibold text-[#14243A] group-hover:text-[#2563EB]">
                My Reported Incidents ({myIncidents.length})
              </h2>
              <p className="mt-1 text-xs text-[#64748B]">
                Track incidents you submitted and monitor Admin assignment &amp; updates.
              </p>
            </Link>

            <Link
              to="/staff/awareness"
              className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-[#2563EB] hover:shadow-md"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50 text-[#16A34A]">
                <BookOpen className="h-5 w-5" />
              </div>
              <h2 className="mt-3 text-base font-semibold text-[#14243A] group-hover:text-[#2563EB]">
                Awareness Hub
              </h2>
              <p className="mt-1 text-xs text-[#64748B]">
                View official campus safety images, videos, and prevention guides.
              </p>
            </Link>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#14243A]">Recent Assigned Incidents</h2>
              {assignedIncidents.length > 0 && (
                <Link
                  to="/staff/incidents"
                  className="text-sm font-semibold text-[#2563EB] hover:underline"
                >
                  View all
                </Link>
              )}
            </div>

            {recentAssigned.length === 0 ? (
              <EmptyState
                icon={ClipboardList}
                title="No incidents assigned to you"
                description="When an administrator assigns an incident to you, it will appear in this queue."
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {recentAssigned.map((incident) => (
                  <IncidentCard
                    key={incident._id}
                    incident={incident}
                    onSelect={(item) => navigate(`/staff/incidents/${item._id}`)}
                  />
                ))}
              </div>
            )}
          </div>

          {recentMyReports.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-[#14243A]">My Submitted Reports</h2>
                <Link
                  to="/staff/my-incidents"
                  className="text-sm font-semibold text-[#2563EB] hover:underline"
                >
                  View all
                </Link>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {recentMyReports.map((incident) => (
                  <IncidentCard
                    key={incident._id}
                    incident={incident}
                    onSelect={(item) => navigate(`/staff/my-incidents/${item._id}`)}
                  />
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
