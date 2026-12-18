import { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  FileSpreadsheet,
  Loader2,
  RefreshCw,
  UserCheck,
} from 'lucide-react';
import useFetchData from '../../hooks/useFetchData';
import useToast from '../../hooks/useToast';
import incidentService from '../../services/incidentService';
import {
  INCIDENT_CATEGORIES,
  INCIDENT_PRIORITIES,
  INCIDENT_STATUSES,
} from '../../utils/constants';
import {
  formatDate,
  getErrorMessage,
  getIncidentReferenceId,
  getIncidentReporterRole,
} from '../../utils/helpers';
import PageHeader from '../../components/PageHeader';
import SearchBar from '../../components/SearchBar';
import FilterDropdown from '../../components/FilterDropdown';
import StatusBadge from '../../components/StatusBadge';
import PriorityBadge from '../../components/PriorityBadge';
import DataTable from '../../components/DataTable';
import Pagination from '../../components/Pagination';
import EmptyState from '../../components/EmptyState';
import Modal from '../../components/Modal';
import IncidentDetailsView from '../../components/IncidentDetailsView';
import FormSelect from '../../components/FormSelect';
import FormTextarea from '../../components/FormTextarea';
import { SkeletonCard } from '../../components/Loading';

const PAGE_SIZE = 8;

const VIEW_META = {
  student: {
    title: 'Student Incidents',
    subtitle: 'Manage incident reports submitted by students and assign safety staff.',
  },
  staff: {
    title: 'Staff Incidents',
    subtitle:
      'Review incident reports submitted by staff members and resolve them directly.',
  },
  all: {
    title: 'All Incidents',
    subtitle: 'Combined view of all Student and Staff campus safety incident reports.',
  },
};

export default function AllIncidents({ reporterType = 'all' }) {
  const navigate = useNavigate();
  const { toast } = useToast();
  const meta = VIEW_META[reporterType] || VIEW_META.all;

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedIncident, setSelectedIncident] = useState(null);

  // Direct Admin Resolution Modal (for Staff-reported incidents)
  const [resolveTarget, setResolveTarget] = useState(null);
  const [resolveStatus, setResolveStatus] = useState('');
  const [resolveRemark, setResolveRemark] = useState('');
  const [resolving, setResolving] = useState(false);

  const fetcher = useCallback(async () => {
    if (reporterType === 'student') {
      const res = await incidentService.getStudentIncidents();
      return res?.incidents || [];
    }
    if (reporterType === 'staff') {
      const res = await incidentService.getStaffIncidents();
      return res?.incidents || [];
    }
    const res = await incidentService.getAllIncidents();
    return res?.incidents || [];
  }, [reporterType]);

  const { data: incidents, setData: setIncidents, loading, error, reload } = useFetchData(fetcher, {
    initialData: [],
    errorMessage: 'Failed to fetch incidents.',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = incidents.filter((item) => {
      const itemRole = getIncidentReporterRole(item);
      if (reporterType === 'all' && typeFilter && itemRole !== typeFilter) {
        return false;
      }

      const refId = getIncidentReferenceId(item).toLowerCase();
      const matchesSearch =
        !q ||
        refId.includes(q) ||
        item.title?.toLowerCase().includes(q) ||
        item.location?.toLowerCase().includes(q) ||
        (!item.isAnonymous && item.reportedBy?.name?.toLowerCase().includes(q)) ||
        item.assignedTo?.name?.toLowerCase().includes(q);
      const matchesCategory = !categoryFilter || item.category === categoryFilter;
      const matchesStatus = !statusFilter || item.status === statusFilter;
      const matchesPriority = !priorityFilter || (item.priority || 'Medium') === priorityFilter;

      const itemTime = new Date(item.incidentDate || item.createdAt).getTime();
      const afterFrom = !dateFrom || itemTime >= new Date(dateFrom).setHours(0, 0, 0, 0);
      const beforeTo = !dateTo || itemTime <= new Date(dateTo).setHours(23, 59, 59, 999);

      return (
        matchesSearch &&
        matchesCategory &&
        matchesStatus &&
        matchesPriority &&
        afterFrom &&
        beforeTo
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'oldest') return new Date(a.createdAt) - new Date(b.createdAt);
      if (sortBy === 'incident_desc') return new Date(b.incidentDate) - new Date(a.incidentDate);
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
  }, [
    incidents,
    reporterType,
    typeFilter,
    search,
    categoryFilter,
    statusFilter,
    priorityFilter,
    dateFrom,
    dateTo,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginated = useMemo(
    () => filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filtered, safePage]
  );

  const openResolveModal = (incident) => {
    setResolveTarget(incident);
    setResolveStatus(incident.status || 'In Progress');
    setResolveRemark('');
  };

  const handleResolveSubmit = async (e) => {
    e.preventDefault();
    if (!resolveStatus || !resolveRemark.trim()) {
      toast.warning('Please select a status and enter resolution remarks.');
      return;
    }

    setResolving(true);
    try {
      const res = await incidentService.updateIncidentStatus(resolveTarget._id, {
        status: resolveStatus,
        remark: resolveRemark.trim(),
      });
      if (res?.incident) {
        setIncidents((prev) =>
          prev.map((item) =>
            item._id === resolveTarget._id
              ? { ...item, ...res.incident, reportedBy: item.reportedBy }
              : item
          )
        );
      }
      toast.success(res?.message || 'Staff incident updated successfully.');
      setResolveTarget(null);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update staff incident.'));
    } finally {
      setResolving(false);
    }
  };

  const columns = useMemo(() => {
    const baseCols = [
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
    ];

    if (reporterType === 'all') {
      baseCols.push({
        key: 'reporterRole',
        label: 'Source',
        render: (row) => {
          const role = getIncidentReporterRole(row);
          return (
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                role === 'staff'
                  ? 'bg-slate-100 text-[#14243A]'
                  : 'bg-[#EFF6FF] text-[#2563EB]'
              }`}
            >
              {role}
            </span>
          );
        },
      });
    }

    baseCols.push(
      { key: 'category', label: 'Category' },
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
            <div>
              <p className="text-sm font-semibold text-[#2563EB]">Anonymous Report</p>
              <p className="text-xs text-[#64748B]">Identity protected</p>
            </div>
          ) : (
            <div>
              <p className="text-sm text-[#1E293B]">{row.reportedBy?.name || 'Unknown'}</p>
              <p className="text-xs text-[#64748B]">{row.reportedBy?.email}</p>
            </div>
          ),
      }
    );

    if (reporterType !== 'staff') {
      baseCols.push({
        key: 'assignedTo',
        label: 'Assigned Staff',
        render: (row) => {
          const role = getIncidentReporterRole(row);
          if (role === 'staff') {
            return <span className="text-xs font-medium text-[#64748B]">Admin Handled</span>;
          }
          return row.assignedTo?.name ? (
            <span className="font-medium text-[#1E3555]">{row.assignedTo.name}</span>
          ) : (
            <span className="text-xs text-[#64748B]">Unassigned</span>
          );
        },
      });
    }

    baseCols.push(
      {
        key: 'status',
        label: 'Status',
        render: (row) => <StatusBadge status={row.status} />,
      },
      {
        key: 'incidentDate',
        label: 'Incident Date',
        render: (row) => (
          <span className="text-xs text-[#64748B]">{formatDate(row.incidentDate)}</span>
        ),
      },
      {
        key: 'actions',
        label: 'Actions',
        render: (row) => {
          const isStaffReport = getIncidentReporterRole(row) === 'staff';
          return (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedIncident(row)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-[#14243A] hover:bg-slate-50"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>View</span>
              </button>

              {isStaffReport ? (
                <button
                  type="button"
                  onClick={() => openResolveModal(row)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#14243A] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1E3555]"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Resolve</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate(`/admin/assign?incidentId=${row._id}`)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#EFF6FF] px-2.5 py-1.5 text-xs font-semibold text-[#2563EB] hover:bg-blue-100"
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  <span>{row.assignedTo ? 'Reassign' : 'Assign'}</span>
                </button>
              )}
            </div>
          );
        },
      }
    );

    return baseCols;
  }, [reporterType, navigate]);

  const hasActiveFilters = Boolean(
    search ||
      categoryFilter ||
      statusFilter ||
      priorityFilter ||
      typeFilter ||
      dateFrom ||
      dateTo
  );

  return (
    <div className="space-y-6">
      <PageHeader title={meta.title} subtitle={meta.subtitle} />

      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <SearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setCurrentPage(1);
            }}
            placeholder={
              reporterType === 'staff'
                ? 'Search by reference ID, title, location, or reporter...'
                : 'Search by reference ID, title, location, reporter, or staff...'
            }
          />
          <div className="grid gap-3 sm:grid-cols-2 lg:flex lg:flex-wrap">
            {reporterType === 'all' && (
              <FilterDropdown
                value={typeFilter}
                onChange={(val) => {
                  setTypeFilter(val);
                  setCurrentPage(1);
                }}
                options={[
                  { value: 'student', label: 'Student Incidents' },
                  { value: 'staff', label: 'Staff Incidents' },
                ]}
                allLabel="All Sources"
              />
            )}
            <FilterDropdown
              value={categoryFilter}
              onChange={(val) => {
                setCategoryFilter(val);
                setCurrentPage(1);
              }}
              options={INCIDENT_CATEGORIES}
              allLabel="All Categories"
            />
            <FilterDropdown
              value={statusFilter}
              onChange={(val) => {
                setStatusFilter(val);
                setCurrentPage(1);
              }}
              options={INCIDENT_STATUSES}
              allLabel="All Statuses"
            />
            <FilterDropdown
              value={priorityFilter}
              onChange={(val) => {
                setPriorityFilter(val);
                setCurrentPage(1);
              }}
              options={INCIDENT_PRIORITIES}
              allLabel="All Priorities"
            />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort incidents"
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#1E293B]"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="incident_desc">Latest Incident Date</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3 text-xs">
          <span className="font-medium text-[#64748B]">Incident Date Range:</span>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setCurrentPage(1);
            }}
            aria-label="From date"
            className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-[#1E293B]"
          />
          <span className="text-[#64748B]">to</span>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setCurrentPage(1);
            }}
            aria-label="To date"
            className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-[#1E293B]"
          />
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategoryFilter('');
                setStatusFilter('');
                setPriorityFilter('');
                setTypeFilter('');
                setDateFrom('');
                setDateTo('');
                setCurrentPage(1);
              }}
              className="ml-auto font-semibold text-[#2563EB] hover:underline"
            >
              Reset All Filters
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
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
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={FileSpreadsheet}
          title="No incidents found"
          description="No reports match your current search or filter criteria."
        />
      ) : (
        <>
          <DataTable
            columns={columns}
            data={paginated}
            renderMobileCard={(row) => {
              const isStaffReport = getIncidentReporterRole(row) === 'staff';
              return (
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#14243A]">
                          {getIncidentReferenceId(row)}
                        </span>
                        <PriorityBadge priority={row.priority || 'Medium'} />
                        {reporterType === 'all' && (
                          <span className="rounded bg-[#EFF6FF] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#2563EB]">
                            {isStaffReport ? 'Staff' : 'Student'}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 font-semibold text-[#14243A]">{row.title}</p>
                      <p className="text-xs text-[#64748B]">
                        {row.category} &bull; {row.location}
                      </p>
                    </div>
                    <StatusBadge status={row.status} />
                  </div>
                  <p className="text-xs text-[#64748B]">
                    Reporter:{' '}
                    {row.isAnonymous ? 'Anonymous Report' : row.reportedBy?.name || 'Unknown'}
                    {!isStaffReport &&
                      ` • Assigned: ${row.assignedTo?.name || 'Unassigned'}`}
                  </p>
                  <div className="flex items-center gap-2 border-t border-slate-100 pt-2.5">
                    <button
                      type="button"
                      onClick={() => setSelectedIncident(row)}
                      className="flex-1 rounded-lg border border-slate-200 py-1.5 text-xs font-semibold text-[#14243A]"
                    >
                      View Details
                    </button>
                    {isStaffReport ? (
                      <button
                        type="button"
                        onClick={() => openResolveModal(row)}
                        className="flex-1 rounded-lg bg-[#14243A] py-1.5 text-xs font-semibold text-white"
                      >
                        Update / Resolve
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => navigate(`/admin/assign?incidentId=${row._id}`)}
                        className="flex-1 rounded-lg bg-[#2563EB] py-1.5 text-xs font-semibold text-white"
                      >
                        {row.assignedTo ? 'Reassign' : 'Assign Staff'}
                      </button>
                    )}
                  </div>
                </div>
              );
            }}
          />
          <Pagination
            currentPage={safePage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        </>
      )}

      <Modal
        isOpen={Boolean(selectedIncident)}
        onClose={() => setSelectedIncident(null)}
        title="Incident Details & Timeline"
        maxWidthClass="max-w-4xl"
      >
        <IncidentDetailsView incident={selectedIncident} />
      </Modal>

      <Modal
        isOpen={Boolean(resolveTarget)}
        onClose={() => !resolving && setResolveTarget(null)}
        title="Resolve Staff Incident"
      >
        <form onSubmit={handleResolveSubmit} className="space-y-4">
          <div className="rounded-xl bg-[#F8FAFC] p-3 text-xs">
            <p className="font-mono font-semibold text-[#2563EB]">
              {getIncidentReferenceId(resolveTarget)}
            </p>
            <p className="mt-0.5 font-semibold text-[#14243A]">{resolveTarget?.title}</p>
          </div>

          <FormSelect
            id="staff-inc-status"
            label="Status"
            required
            value={resolveStatus}
            onChange={(e) => setResolveStatus(e.target.value)}
            options={INCIDENT_STATUSES}
            placeholder="Select status"
          />

          <FormTextarea
            id="staff-inc-remark"
            label="Admin Resolution Remarks"
            required
            rows={3}
            value={resolveRemark}
            onChange={(e) => setResolveRemark(e.target.value)}
            placeholder="Record official investigation outcome or resolution remarks..."
          />

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={resolving}
              onClick={() => setResolveTarget(null)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-[#1E293B]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={resolving}
              className="inline-flex items-center gap-2 rounded-xl bg-[#14243A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E3555] disabled:opacity-60"
            >
              {resolving && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Save Resolution</span>
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
