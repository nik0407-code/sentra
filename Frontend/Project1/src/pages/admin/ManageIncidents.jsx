import { useCallback, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  FolderCog,
  Loader2,
  RefreshCw,
  UserCheck,
} from 'lucide-react';
import useFetchData from '../../hooks/useFetchData';
import useToast from '../../hooks/useToast';
import incidentService from '../../services/incidentService';
import userService from '../../services/userService';
import {
  INCIDENT_CATEGORIES,
  INCIDENT_PRIORITIES,
  INCIDENT_STATUSES,
  ROLES,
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
import Modal from '../../components/Modal';
import IncidentDetailsView from '../../components/IncidentDetailsView';
import FormSelect from '../../components/FormSelect';
import FormTextarea from '../../components/FormTextarea';
import EmptyState from '../../components/EmptyState';
import { SkeletonCard } from '../../components/Loading';

export default function ManageIncidents() {
  const { toast } = useToast();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  const [detailIncident, setDetailIncident] = useState(null);
  const [assignTarget, setAssignTarget] = useState(null);
  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [assigning, setAssigning] = useState(false);

  const [statusTarget, setStatusTarget] = useState(null);
  const [newStatus, setNewStatus] = useState('');
  const [statusRemark, setStatusRemark] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const fetcher = useCallback(async () => {
    const [incRes, staffRes] = await Promise.all([
      incidentService.getAllIncidents(),
      userService.getAllStaff(),
    ]);
    return {
      incidents: incRes?.incidents || [],
      staffList: (staffRes?.staff || []).filter((s) => s.role === ROLES.STAFF),
    };
  }, []);

  const { data, setData, loading, error, reload } = useFetchData(fetcher, {
    initialData: { incidents: [], staffList: [] },
    errorMessage: 'Failed to load incidents management data.',
  });

  const incidents = data.incidents;
  const staffList = data.staffList;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return incidents.filter((item) => {
      const refId = getIncidentReferenceId(item).toLowerCase();
      const role = getIncidentReporterRole(item);
      const matchesSearch =
        !q ||
        refId.includes(q) ||
        item.title?.toLowerCase().includes(q) ||
        item.location?.toLowerCase().includes(q) ||
        (!item.isAnonymous && item.reportedBy?.name?.toLowerCase().includes(q));
      const matchesStatus = !statusFilter || item.status === statusFilter;
      const matchesPriority = !priorityFilter || (item.priority || 'Medium') === priorityFilter;
      const matchesCategory = !categoryFilter || item.category === categoryFilter;
      const matchesType = !typeFilter || role === typeFilter;
      return (
        matchesSearch &&
        matchesStatus &&
        matchesPriority &&
        matchesCategory &&
        matchesType
      );
    });
  }, [incidents, search, statusFilter, priorityFilter, categoryFilter, typeFilter]);

  const staffOptions = useMemo(
    () => staffList.map((s) => ({ value: s._id, label: `${s.name} (${s.email})` })),
    [staffList]
  );

  const openAssignModal = (incident) => {
    setAssignTarget(incident);
    setSelectedStaffId(incident.assignedTo?._id || '');
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!selectedStaffId) {
      toast.warning('Please select a staff member.');
      return;
    }
    setAssigning(true);
    try {
      const res = await incidentService.assignIncident(assignTarget._id, selectedStaffId);
      if (res?.incident) {
        setData((prev) => ({
          ...prev,
          incidents: prev.incidents.map((item) =>
            item._id === assignTarget._id
              ? { ...item, ...res.incident, reportedBy: item.reportedBy }
              : item
          ),
        }));
      }
      toast.success(res?.message || 'Incident assigned successfully.');
      setAssignTarget(null);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to assign incident.'));
    } finally {
      setAssigning(false);
    }
  };

  const openStatusModal = (incident) => {
    setStatusTarget(incident);
    setNewStatus(incident.status || 'Pending');
    setStatusRemark('');
  };

  const handleStatusSubmit = async (e) => {
    e.preventDefault();
    if (!newStatus || !statusRemark.trim()) {
      toast.warning('Both status and remark are required.');
      return;
    }
    setUpdatingStatus(true);
    try {
      const res = await incidentService.updateIncidentStatus(statusTarget._id, {
        status: newStatus,
        remark: statusRemark.trim(),
      });
      if (res?.incident) {
        setData((prev) => ({
          ...prev,
          incidents: prev.incidents.map((item) =>
            item._id === statusTarget._id
              ? { ...item, ...res.incident, reportedBy: item.reportedBy }
              : item
          ),
        }));
      }
      toast.success(res?.message || 'Incident status updated.');
      setStatusTarget(null);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update status.'));
    } finally {
      setUpdatingStatus(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manage Incidents"
        subtitle="Assign safety staff to Student incidents and resolve Staff-reported incidents directly."
      />

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search incidents by reference ID, title, location, or reporter..."
        />
        <div className="grid gap-3 sm:grid-cols-2 lg:flex lg:flex-wrap">
          <FilterDropdown
            value={typeFilter}
            onChange={setTypeFilter}
            options={[
              { value: 'student', label: 'Student Incidents' },
              { value: 'staff', label: 'Staff Incidents' },
            ]}
            allLabel="All Sources"
          />
          <FilterDropdown
            value={statusFilter}
            onChange={setStatusFilter}
            options={INCIDENT_STATUSES}
            allLabel="All Statuses"
          />
          <FilterDropdown
            value={priorityFilter}
            onChange={setPriorityFilter}
            options={INCIDENT_PRIORITIES}
            allLabel="All Priorities"
          />
          <FilterDropdown
            value={categoryFilter}
            onChange={setCategoryFilter}
            options={INCIDENT_CATEGORIES}
            allLabel="All Categories"
          />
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
          icon={FolderCog}
          title="No incidents to manage"
          description="No incident reports match your current filter selection."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((incident) => {
            const isStaffReport = getIncidentReporterRole(incident) === 'staff';
            return (
              <article
                key={incident._id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#14243A]">
                          {getIncidentReferenceId(incident)}
                        </span>
                        <PriorityBadge priority={incident.priority || 'Medium'} />
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase ${
                            isStaffReport
                              ? 'bg-slate-100 text-[#14243A]'
                              : 'bg-[#EFF6FF] text-[#2563EB]'
                          }`}
                        >
                          {isStaffReport ? 'Staff Report' : 'Student Report'}
                        </span>
                      </div>
                      <h2 className="mt-1.5 text-base font-bold text-[#14243A]">
                        {incident.title}
                      </h2>
                      <p className="mt-0.5 text-xs text-[#64748B]">
                        {incident.category} &bull; {incident.location} &bull;{' '}
                        {formatDate(incident.incidentDate)}
                      </p>
                    </div>
                    <StatusBadge status={incident.status} />
                  </div>

                  <p className="mt-3 text-sm text-[#64748B] line-clamp-2">
                    {incident.description}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-3 text-xs text-[#64748B]">
                    <span>
                      Reporter:{' '}
                      <strong
                        className={
                          incident.isAnonymous ? 'text-[#2563EB]' : 'text-[#14243A]'
                        }
                      >
                        {incident.isAnonymous
                          ? 'Anonymous Report'
                          : incident.reportedBy?.name || 'Unknown'}
                      </strong>
                    </span>
                    {!isStaffReport && (
                      <span>
                        Staff:{' '}
                        <strong className="text-[#1E3555]">
                          {incident.assignedTo?.name || 'Unassigned'}
                        </strong>
                      </span>
                    )}
                    <span>History entries: {incident.history?.length || 0}</span>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3.5">
                  <button
                    type="button"
                    onClick={() => setDetailIncident(incident)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#14243A] hover:bg-slate-50"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>Details &amp; History</span>
                  </button>

                  {!isStaffReport && (
                    <button
                      type="button"
                      onClick={() => openAssignModal(incident)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#EFF6FF] px-3 py-1.5 text-xs font-semibold text-[#2563EB] hover:bg-blue-100"
                    >
                      <UserCheck className="h-3.5 w-3.5" />
                      <span>{incident.assignedTo ? 'Reassign Staff' : 'Assign Staff'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => openStatusModal(incident)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#14243A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1E3555]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Update Status</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={Boolean(detailIncident)}
        onClose={() => setDetailIncident(null)}
        title="Incident Details & Audit History"
        maxWidthClass="max-w-4xl"
      >
        <IncidentDetailsView incident={detailIncident} />
      </Modal>

      <Modal
        isOpen={Boolean(assignTarget)}
        onClose={() => setAssignTarget(null)}
        title={assignTarget?.assignedTo ? 'Reassign Staff Member' : 'Assign Staff Member'}
      >
        <form onSubmit={handleAssignSubmit} className="space-y-4">
          <div className="rounded-xl bg-[#F8FAFC] p-3 text-xs">
            <p className="font-semibold text-[#14243A]">{assignTarget?.title}</p>
            <p className="mt-0.5 text-[#64748B]">
              Current Staff: {assignTarget?.assignedTo?.name || 'Unassigned'}
            </p>
          </div>

          <FormSelect
            id="manage-assign-staff"
            label="Select Staff Member"
            required
            value={selectedStaffId}
            onChange={(e) => setSelectedStaffId(e.target.value)}
            options={staffOptions}
            placeholder="Choose a staff responder"
          />

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAssignTarget(null)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-[#1E293B]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={assigning}
              className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {assigning && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Save Assignment</span>
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        title="Update Incident Status"
      >
        <form onSubmit={handleStatusSubmit} className="space-y-4">
          <div className="rounded-xl bg-[#F8FAFC] p-3 text-xs">
            <p className="font-semibold text-[#14243A]">{statusTarget?.title}</p>
          </div>

          <FormSelect
            id="manage-status-select"
            label="Status"
            required
            value={newStatus}
            onChange={(e) => setNewStatus(e.target.value)}
            options={INCIDENT_STATUSES}
            placeholder="Select status"
          />

          <FormTextarea
            id="manage-status-remark"
            label="Official Remark"
            required
            rows={3}
            value={statusRemark}
            onChange={(e) => setStatusRemark(e.target.value)}
            placeholder="Provide reason or update note..."
          />

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setStatusTarget(null)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-[#1E293B]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={updatingStatus}
              className="inline-flex items-center gap-2 rounded-xl bg-[#14243A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E3555] disabled:opacity-60"
            >
              {updatingStatus && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Update Status</span>
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
