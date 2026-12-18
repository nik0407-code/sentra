import { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, ClipboardList, RefreshCw } from 'lucide-react';
import useFetchData from '../../hooks/useFetchData';
import incidentService from '../../services/incidentService';
import { INCIDENT_CATEGORIES, INCIDENT_STATUSES } from '../../utils/constants';
import { getIncidentReferenceId } from '../../utils/helpers';
import PageHeader from '../../components/PageHeader';
import SearchBar from '../../components/SearchBar';
import FilterDropdown from '../../components/FilterDropdown';
import IncidentCard from '../../components/IncidentCard';
import EmptyState from '../../components/EmptyState';
import { SkeletonCard } from '../../components/Loading';

export default function AssignedIncidents() {
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  const fetcher = useCallback(async () => {
    const res = await incidentService.getAssignedIncidents();
    return res?.incidents || [];
  }, []);

  const { data: incidents, loading, error, reload } = useFetchData(fetcher, {
    initialData: [],
    errorMessage: 'Failed to fetch assigned incidents.',
  });

  const filteredIncidents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return incidents.filter((item) => {
      const refId = getIncidentReferenceId(item).toLowerCase();
      const matchesSearch =
        !q ||
        refId.includes(q) ||
        item.title?.toLowerCase().includes(q) ||
        item.description?.toLowerCase().includes(q) ||
        item.location?.toLowerCase().includes(q) ||
        (!item.isAnonymous && item.reportedBy?.name?.toLowerCase().includes(q));
      const matchesStatus = !statusFilter || item.status === statusFilter;
      const matchesCategory = !categoryFilter || item.category === categoryFilter;
      return matchesSearch && matchesStatus && matchesCategory;
    });
  }, [incidents, search, statusFilter, categoryFilter]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assigned Incidents"
        subtitle="Inspect cases assigned to you and update investigation status with remarks."
      />

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search by reference ID, title, location, or reporter..."
        />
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
          icon={ClipboardList}
          title={
            incidents.length === 0 ? 'No incidents currently assigned' : 'No matching incidents'
          }
          description={
            incidents.length === 0
              ? 'Incidents assigned to your account by an administrator will appear here.'
              : 'Try adjusting your search or filter selections.'
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredIncidents.map((incident) => (
            <IncidentCard
              key={incident._id}
              incident={incident}
              onSelect={(item) => navigate(`/staff/incidents/${item._id}`)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
