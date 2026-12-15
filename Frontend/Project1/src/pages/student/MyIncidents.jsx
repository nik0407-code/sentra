import { useCallback, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, FilePlus2, FolderKanban, RefreshCw } from 'lucide-react';
import useFetchData from '../../hooks/useFetchData';
import incidentService from '../../services/incidentService';
import { INCIDENT_CATEGORIES, INCIDENT_STATUSES } from '../../utils/constants';
import PageHeader from '../../components/PageHeader';
import SearchBar from '../../components/SearchBar';
import FilterDropdown from '../../components/FilterDropdown';
import IncidentCard from '../../components/IncidentCard';
import EmptyState from '../../components/EmptyState';
import { SkeletonCard } from '../../components/Loading';

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest Submitted' },
  { value: 'oldest', label: 'Oldest Submitted' },
  { value: 'incident_desc', label: 'Latest Incident Date' },
];

export default function MyIncidents() {
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [sortBy, setSortBy] = useState('newest');

  const fetcher = useCallback(async () => {
    const res = await incidentService.getMyIncidents();
    return res?.incidents || [];
  }, []);

  const { data: incidents, loading, error, reload } = useFetchData(fetcher, {
    initialData: [],
    errorMessage: 'Failed to fetch your incidents.',
  });

  const filteredIncidents = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = incidents.filter((item) => {
      const matchesSearch =
        !q ||
        item.title?.toLowerCase().includes(q) ||
        item.description?.toLowerCase().includes(q) ||
        item.location?.toLowerCase().includes(q);
      const matchesStatus = !statusFilter || item.status === statusFilter;
      const matchesCategory = !categoryFilter || item.category === categoryFilter;
      return matchesSearch && matchesStatus && matchesCategory;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'oldest') return new Date(a.createdAt) - new Date(b.createdAt);
      if (sortBy === 'incident_desc') return new Date(b.incidentDate) - new Date(a.incidentDate);
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
  }, [incidents, search, statusFilter, categoryFilter, sortBy]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Incidents"
        subtitle="Track all campus safety reports you have submitted."
        action={
          <Link
            to="/student/report"
            className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <FilePlus2 className="h-4 w-4" />
            <span>New Report</span>
          </Link>
        }
      />

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search by title, location, or description..."
        />
        <div className="grid gap-3 sm:grid-cols-3 lg:flex lg:items-center">
          <FilterDropdown
            value={statusFilter}
            onChange={setStatusFilter}
            options={INCIDENT_STATUSES}
            allLabel="All Statuses"
          />
          <FilterDropdown
            value={categoryFilter}
            onChange={setCategoryFilter}
            options={INCIDENT_CATEGORIES}
            allLabel="All Categories"
          />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort incidents"
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#1E293B] focus:border-[#2563EB] focus:outline-none"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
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
      ) : filteredIncidents.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title={incidents.length === 0 ? 'You have not reported any incidents' : 'No matching reports'}
          description={
            incidents.length === 0
              ? 'Submit a report whenever you witness or experience a campus safety issue.'
              : 'Try adjusting your search query or clearing active filters.'
          }
          action={
            incidents.length === 0 ? (
              <Link
                to="/student/report"
                className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                <FilePlus2 className="h-4 w-4" />
                <span>Report an Incident</span>
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('');
                  setCategoryFilter('');
                }}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-[#14243A] hover:bg-slate-50"
              >
                Reset Filters
              </button>
            )
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredIncidents.map((incident) => (
            <IncidentCard
              key={incident._id}
              incident={incident}
              onSelect={(item) => navigate(`/student/incidents/${item._id}`)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
