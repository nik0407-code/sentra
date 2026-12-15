import { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, FileSpreadsheet, RefreshCw, UserCheck } from 'lucide-react';
import useFetchData from '../../hooks/useFetchData';
import incidentService from '../../services/incidentService';
import { INCIDENT_CATEGORIES, INCIDENT_STATUSES } from '../../utils/constants';
import { formatDate } from '../../utils/helpers';
import PageHeader from '../../components/PageHeader';
import SearchBar from '../../components/SearchBar';
import FilterDropdown from '../../components/FilterDropdown';
import StatusBadge from '../../components/StatusBadge';
import DataTable from '../../components/DataTable';
import Pagination from '../../components/Pagination';
import EmptyState from '../../components/EmptyState';
import Modal from '../../components/Modal';
import IncidentDetailsView from '../../components/IncidentDetailsView';
import { SkeletonCard } from '../../components/Loading';

const PAGE_SIZE = 8;

export default function AllIncidents() {
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedIncident, setSelectedIncident] = useState(null);

  const fetcher = useCallback(async () => {
    const res = await incidentService.getAllIncidents();
    return res?.incidents || [];
  }, []);

  const { data: incidents, loading, error, reload } = useFetchData(fetcher, {
    initialData: [],
    errorMessage: 'Failed to fetch incidents.',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = incidents.filter((item) => {
      const matchesSearch =
        !q ||
        item.title?.toLowerCase().includes(q) ||
        item.location?.toLowerCase().includes(q) ||
        (!item.isAnonymous && item.reportedBy?.name?.toLowerCase().includes(q)) ||
        item.assignedTo?.name?.toLowerCase().includes(q);
      const matchesCategory = !categoryFilter || item.category === categoryFilter;
      const matchesStatus = !statusFilter || item.status === statusFilter;

      const itemTime = new Date(item.incidentDate || item.createdAt).getTime();
      const afterFrom = !dateFrom || itemTime >= new Date(dateFrom).setHours(0, 0, 0, 0);
      const beforeTo = !dateTo || itemTime <= new Date(dateTo).setHours(23, 59, 59, 999);

      return matchesSearch && matchesCategory && matchesStatus && afterFrom && beforeTo;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'oldest') return new Date(a.createdAt) - new Date(b.createdAt);
      if (sortBy === 'incident_desc') return new Date(b.incidentDate) - new Date(a.incidentDate);
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
  }, [incidents, search, categoryFilter, statusFilter, dateFrom, dateTo, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginated = useMemo(
    () => filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filtered, safePage]
  );

  const columns = [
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
    },
    {
      key: 'assignedTo',
      label: 'Assigned Staff',
      render: (row) =>
        row.assignedTo?.name ? (
          <span className="font-medium text-[#1E3555]">{row.assignedTo.name}</span>
        ) : (
          <span className="text-xs text-[#64748B]">Unassigned</span>
        ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'incidentDate',
      label: 'Incident Date',
      render: (row) => <span className="text-xs text-[#64748B]">{formatDate(row.incidentDate)}</span>,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedIncident(row)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-[#14243A] hover:bg-slate-50"
          >
            <Eye className="h-3.5 w-3.5" />
            <span>View</span>
          </button>
          <button
            type="button"
            onClick={() => navigate(`/admin/assign?incidentId=${row._id}`)}
            className="inline-flex items-center gap-1 rounded-lg bg-[#EFF6FF] px-2.5 py-1.5 text-xs font-semibold text-[#2563EB] hover:bg-blue-100"
          >
            <UserCheck className="h-3.5 w-3.5" />
            <span>{row.assignedTo ? 'Reassign' : 'Assign'}</span>
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="All Incidents"
        subtitle="Browse, filter, and inspect every campus incident report."
      />

      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <SearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setCurrentPage(1);
            }}
            placeholder="Search by title, location, reporter, or staff..."
          />
          <div className="grid gap-3 sm:grid-cols-3 lg:flex">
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
          {(search || categoryFilter || statusFilter || dateFrom || dateTo) && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategoryFilter('');
                setStatusFilter('');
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
            renderMobileCard={(row) => (
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-[#14243A]">{row.title}</p>
                    <p className="text-xs text-[#64748B]">
                      {row.category} &bull; {row.location}
                    </p>
                  </div>
                  <StatusBadge status={row.status} />
                </div>
                <p className="text-xs text-[#64748B]">
                  Reporter:{' '}
                  {row.isAnonymous ? 'Anonymous Report' : row.reportedBy?.name || 'Unknown'} &bull;{' '}
                  Assigned: {row.assignedTo?.name || 'Unassigned'}
                </p>
                <div className="flex items-center gap-2 border-t border-slate-100 pt-2.5">
                  <button
                    type="button"
                    onClick={() => setSelectedIncident(row)}
                    className="flex-1 rounded-lg border border-slate-200 py-1.5 text-xs font-semibold text-[#14243A]"
                  >
                    View Details
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/admin/assign?incidentId=${row._id}`)}
                    className="flex-1 rounded-lg bg-[#2563EB] py-1.5 text-xs font-semibold text-white"
                  >
                    {row.assignedTo ? 'Reassign' : 'Assign Staff'}
                  </button>
                </div>
              </div>
            )}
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
    </div>
  );
}
