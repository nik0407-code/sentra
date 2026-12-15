import { useCallback, useMemo, useState } from 'react';
import { AlertCircle, Info, Mail, RefreshCw, Shield, Users } from 'lucide-react';
import useFetchData from '../../hooks/useFetchData';
import userService from '../../services/userService';
import incidentService from '../../services/incidentService';
import { INCIDENT_STATUS, ROLES } from '../../utils/constants';
import { formatDate } from '../../utils/helpers';
import PageHeader from '../../components/PageHeader';
import SearchBar from '../../components/SearchBar';
import DataTable from '../../components/DataTable';
import EmptyState from '../../components/EmptyState';
import { SkeletonCard } from '../../components/Loading';

export default function ManageStaff() {
  const [search, setSearch] = useState('');

  const fetcher = useCallback(async () => {
    const [staffRes, incRes] = await Promise.all([
      userService.getAllStaff(),
      incidentService.getAllIncidents().catch(() => ({ incidents: [] })),
    ]);
    return {
      staff: (staffRes?.staff || []).filter((u) => u.role === ROLES.STAFF),
      incidents: incRes?.incidents || [],
    };
  }, []);

  const { data, loading, error, reload } = useFetchData(fetcher, {
    initialData: { staff: [], incidents: [] },
    errorMessage: 'Failed to fetch staff members.',
  });

  const staff = data.staff;
  const incidents = data.incidents;

  const assignmentCounts = useMemo(() => {
    const map = {};
    incidents.forEach((inc) => {
      const staffId = inc.assignedTo?._id || inc.assignedTo;
      if (!staffId) return;
      if (!map[staffId]) {
        map[staffId] = { total: 0, active: 0, resolved: 0 };
      }
      map[staffId].total += 1;
      if (inc.status === INCIDENT_STATUS.RESOLVED) {
        map[staffId].resolved += 1;
      } else if (inc.status !== INCIDENT_STATUS.REJECTED) {
        map[staffId].active += 1;
      }
    });
    return map;
  }, [incidents]);

  const filteredStaff = useMemo(() => {
    const q = search.trim().toLowerCase();
    return staff.filter(
      (member) =>
        !q ||
        member.name?.toLowerCase().includes(q) ||
        member.email?.toLowerCase().includes(q)
    );
  }, [staff, search]);

  const columns = [
    {
      key: 'name',
      label: 'Staff Member',
      render: (row) => (
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#14243A] text-xs font-bold text-white">
            {(row.name || 'S').charAt(0).toUpperCase()}
          </span>
          <div>
            <p className="font-semibold text-[#14243A]">{row.name}</p>
            <p className="text-xs text-[#64748B]">{row.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      label: 'Role',
      render: (row) => (
        <span className="inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-xs font-semibold uppercase text-[#2563EB]">
          <Shield className="h-3 w-3" />
          {row.role}
        </span>
      ),
    },
    {
      key: 'assignedCount',
      label: 'Assigned Incidents',
      render: (row) => {
        const counts = assignmentCounts[row._id] || { total: 0, active: 0, resolved: 0 };
        return (
          <div className="text-xs">
            <span className="font-semibold text-[#14243A]">{counts.total} total</span>
            <span className="text-[#64748B]">
              {' '}
              ({counts.active} active, {counts.resolved} resolved)
            </span>
          </div>
        );
      },
    },
    {
      key: 'createdAt',
      label: 'Joined',
      render: (row) => <span className="text-xs text-[#64748B]">{formatDate(row.createdAt)}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manage Staff"
        subtitle="Directory of registered campus safety staff responders and their caseloads."
      />

      <div className="flex items-start gap-2.5 rounded-2xl border border-blue-100 bg-[#EFF6FF] px-4 py-3 text-xs text-[#1E3555]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
        <span>
          Staff accounts are fetched from <code>GET /staff</code>. Direct staff creation or removal
          from the admin console is not exposed by the current backend API; staff members can
          register via the registration page.
        </span>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search staff by name or email..."
        />
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2].map((n) => (
            <SkeletonCard key={n} />
          ))}
        </div>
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
      ) : filteredStaff.length === 0 ? (
        <EmptyState
          icon={Users}
          title={staff.length === 0 ? 'No staff members found' : 'No matching staff'}
          description="Staff accounts registered with the staff role will appear here."
        />
      ) : (
        <DataTable
          columns={columns}
          data={filteredStaff}
          renderMobileCard={(row) => {
            const counts = assignmentCounts[row._id] || { total: 0, active: 0, resolved: 0 };
            return (
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-2">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-[#14243A]">{row.name}</p>
                  <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-xs font-semibold uppercase text-[#2563EB]">
                    {row.role}
                  </span>
                </div>
                <p className="inline-flex items-center gap-1.5 text-xs text-[#64748B]">
                  <Mail className="h-3.5 w-3.5" />
                  {row.email}
                </p>
                <p className="text-xs text-[#1E293B]">
                  Assigned: <strong>{counts.total}</strong> ({counts.active} active,{' '}
                  {counts.resolved} resolved)
                </p>
              </div>
            );
          }}
        />
      )}
    </div>
  );
}
