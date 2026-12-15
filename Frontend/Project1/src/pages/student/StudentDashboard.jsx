import { useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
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

export default function StudentDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const fetcher = useCallback(async () => {
    const [dashRes, incRes] = await Promise.all([
      authService.getStudentDashboard().catch(() => null),
      incidentService.getMyIncidents(),
    ]);
    return {
      welcomeBanner: dashRes?.message || '',
      incidents: incRes?.incidents || [],
    };
  }, []);

  const { data, loading, error, reload } = useFetchData(fetcher, {
    initialData: { welcomeBanner: '', incidents: [] },
    errorMessage: 'Failed to load dashboard data.',
  });

  const incidents = data.incidents;
  const stats = useMemo(() => computeIncidentStats(incidents), [incidents]);
  const recentIncidents = useMemo(() => incidents.slice(0, 4), [incidents]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${user?.name || 'Student'}`}
        subtitle={
          data.welcomeBanner ||
          'Monitor your incident reports and explore campus safety resources.'
        }
        action={
          <Link
            to="/student/report"
            className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-700"
          >
            <FilePlus2 className="h-4 w-4" />
            <span>Report Incident</span>
          </Link>
        }
      />

      {loading ? (
        <DashboardSkeleton />
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-white p-6 text-center shadow-xs">
          <AlertCircle className="mx-auto h-8 w-8 text-[#DC2626]" />
          <p className="mt-2 text-sm font-semibold text-[#14243A]">{error}</p>
          <button
            type="button"
            onClick={reload}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#14243A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E3555]"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Retry</span>
          </button>
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Total Reports" value={stats.total} icon={FolderKanban} tone="navy" />
            <StatCard label="Pending" value={stats.pending} icon={Clock} tone="amber" />
            <StatCard label="In Progress" value={stats.inProgress} icon={ShieldAlert} tone="blue" />
            <StatCard label="Resolved" value={stats.resolved} icon={CheckCircle2} tone="green" />
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <Link
              to="/student/report"
              className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-[#2563EB] hover:shadow-md"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                <FilePlus2 className="h-5 w-5" />
              </div>
              <h2 className="mt-3 text-base font-semibold text-[#14243A] group-hover:text-[#2563EB]">
                Report an Incident
              </h2>
              <p className="mt-1 text-xs text-[#64748B]">
                File a new safety complaint with location, date, and details.
              </p>
            </Link>

            <Link
              to="/student/incidents"
              className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-[#2563EB] hover:shadow-md"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-[#14243A]">
                <FolderKanban className="h-5 w-5" />
              </div>
              <h2 className="mt-3 text-base font-semibold text-[#14243A] group-hover:text-[#2563EB]">
                View My Reports
              </h2>
              <p className="mt-1 text-xs text-[#64748B]">
                Filter and inspect the status timeline of your submissions.
              </p>
            </Link>

            <Link
              to="/student/awareness"
              className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-[#2563EB] hover:shadow-md"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50 text-[#16A34A]">
                <BookOpen className="h-5 w-5" />
              </div>
              <h2 className="mt-3 text-base font-semibold text-[#14243A] group-hover:text-[#2563EB]">
                Explore Awareness
              </h2>
              <p className="mt-1 text-xs text-[#64748B]">
                Watch official campus safety and prevention briefings.
              </p>
            </Link>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#14243A]">Recent Incidents</h2>
              {incidents.length > 0 && (
                <Link
                  to="/student/incidents"
                  className="text-sm font-semibold text-[#2563EB] hover:underline"
                >
                  View all
                </Link>
              )}
            </div>

            {recentIncidents.length === 0 ? (
              <EmptyState
                title="No incidents reported yet"
                description="When you submit a campus safety report, it will appear here with live status updates."
                action={
                  <Link
                    to="/student/report"
                    className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                  >
                    <FilePlus2 className="h-4 w-4" />
                    <span>Report an Incident</span>
                  </Link>
                }
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {recentIncidents.map((incident) => (
                  <IncidentCard
                    key={incident._id}
                    incident={incident}
                    onSelect={(item) => navigate(`/student/incidents/${item._id}`)}
                  />
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
