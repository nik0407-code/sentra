import { useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Clock,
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
    const [dashRes, incRes] = await Promise.all([
      authService.getStaffDashboard().catch(() => null),
      incidentService.getAssignedIncidents(),
    ]);
    return {
      welcomeBanner: dashRes?.message || '',
      incidents: incRes?.incidents || [],
    };
  }, []);

  const { data, loading, error, reload } = useFetchData(fetcher, {
    initialData: { welcomeBanner: '', incidents: [] },
    errorMessage: 'Failed to load staff dashboard.',
  });

  const incidents = data.incidents;
  const stats = useMemo(() => computeIncidentStats(incidents), [incidents]);
  const recentAssigned = useMemo(() => incidents.slice(0, 4), [incidents]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${user?.name || 'Staff Member'}`}
        subtitle={
          data.welcomeBanner ||
          'Review incidents assigned to you and record official status updates.'
        }
        action={
          <Link
            to="/staff/incidents"
            className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <ClipboardList className="h-4 w-4" />
            <span>View Assigned Queue</span>
          </Link>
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

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#14243A]">Recent Assigned Incidents</h2>
              {incidents.length > 0 && (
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
        </>
      )}
    </div>
  );
}
