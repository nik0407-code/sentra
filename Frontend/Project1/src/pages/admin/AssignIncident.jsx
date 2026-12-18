import { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertCircle, Mail, RefreshCw, Shield, UserCheck } from 'lucide-react';
import useFetchData from '../../hooks/useFetchData';
import useToast from '../../hooks/useToast';
import incidentService from '../../services/incidentService';
import userService from '../../services/userService';
import { ROLES } from '../../utils/constants';
import { formatDate, getErrorMessage, getIncidentReferenceId } from '../../utils/helpers';
import PageHeader from '../../components/PageHeader';
import FormSelect from '../../components/FormSelect';
import StatusBadge from '../../components/StatusBadge';
import ConfirmDialog from '../../components/ConfirmDialog';
import Loading from '../../components/Loading';

export default function AssignIncident() {
  const { toast } = useToast();
  const [searchParams] = useSearchParams();
  const preselectedIncidentId = searchParams.get('incidentId') || '';

  const [selectedIncidentId, setSelectedIncidentId] = useState(preselectedIncidentId);
  const [staffIdOverride, setStaffIdOverride] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const fetcher = useCallback(async () => {
    const [incRes, staffRes] = await Promise.all([
      incidentService.getStudentIncidents(),
      userService.getAllStaff(),
    ]);
    return {
      incidents: incRes?.incidents || [],
      staffList: (staffRes?.staff || []).filter((u) => u.role === ROLES.STAFF),
    };
  }, []);

  const { data, setData, loading, error, reload } = useFetchData(fetcher, {
    initialData: { incidents: [], staffList: [] },
    errorMessage: 'Failed to load incidents and staff list.',
  });

  const incidents = data.incidents;
  const staffList = data.staffList;

  const selectedIncident = useMemo(
    () => incidents.find((i) => i._id === selectedIncidentId) || null,
    [incidents, selectedIncidentId]
  );

  const selectedStaffId = staffIdOverride ?? selectedIncident?.assignedTo?._id ?? '';

  const selectedStaff = useMemo(
    () => staffList.find((s) => s._id === selectedStaffId) || null,
    [staffList, selectedStaffId]
  );

  const incidentOptions = useMemo(
    () =>
      incidents.map((item) => ({
        value: item._id,
        label: `[${getIncidentReferenceId(item)}] ${item.title} — [${item.status}]${item.assignedTo?.name ? ` (Assigned: ${item.assignedTo.name})` : ' (Unassigned)'}`,
      })),
    [incidents]
  );

  const staffOptions = useMemo(
    () => staffList.map((s) => ({ value: s._id, label: `${s.name} (${s.email})` })),
    [staffList]
  );

  const handleIncidentChange = (e) => {
    setSelectedIncidentId(e.target.value);
    setStaffIdOverride(null);
  };

  const handleRequestAssign = (e) => {
    e.preventDefault();
    if (!selectedIncidentId) {
      toast.warning('Please select an incident to assign.');
      return;
    }
    if (!selectedStaffId) {
      toast.warning('Please select a staff member.');
      return;
    }
    setConfirmOpen(true);
  };

  const handleConfirmAssign = async () => {
    setSubmitting(true);
    try {
      const res = await incidentService.assignIncident(selectedIncidentId, selectedStaffId);
      if (res?.incident) {
        setData((prev) => ({
          ...prev,
          incidents: prev.incidents.map((item) =>
            item._id === selectedIncidentId
              ? { ...item, ...res.incident, reportedBy: item.reportedBy }
              : item
          ),
        }));
      }
      setConfirmOpen(false);
      toast.success(res?.message || 'Incident assigned successfully.');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to assign incident.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assign Student Incidents"
        subtitle="Route Student-reported incidents to verified campus safety staff members."
      />

      {loading ? (
        <Loading message="Loading incidents and staff..." />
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
        <div className="grid gap-6 lg:grid-cols-3">
          <form
            onSubmit={handleRequestAssign}
            className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2"
          >
            <FormSelect
              id="assign-incident-select"
              label="Select Incident"
              required
              value={selectedIncidentId}
              onChange={handleIncidentChange}
              options={incidentOptions}
              placeholder="Choose an incident"
            />

            <FormSelect
              id="assign-staff-select"
              label="Select Staff Member"
              required
              value={selectedStaffId}
              onChange={(e) => setStaffIdOverride(e.target.value)}
              options={staffOptions}
              placeholder={
                staffOptions.length === 0 ? 'No staff accounts available' : 'Choose a staff member'
              }
            />

            {selectedStaff && (
              <div className="rounded-xl border border-blue-100 bg-[#EFF6FF] p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#2563EB]">
                  Selected Responder
                </p>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-[#14243A]">{selectedStaff.name}</p>
                    <p className="inline-flex items-center gap-1.5 text-xs text-[#64748B]">
                      <Mail className="h-3.5 w-3.5" />
                      {selectedStaff.email}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-semibold uppercase text-[#14243A]">
                    <Shield className="h-3 w-3 text-[#2563EB]" />
                    {selectedStaff.role}
                  </span>
                </div>
              </div>
            )}

            <div className="flex justify-end border-t border-slate-100 pt-4">
              <button
                type="submit"
                disabled={submitting || staffList.length === 0}
                className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                <UserCheck className="h-4 w-4" />
                <span>
                  {selectedIncident?.assignedTo ? 'Reassign Incident' : 'Assign Incident'}
                </span>
              </button>
            </div>
          </form>

          <aside className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="text-sm font-bold uppercase tracking-wide text-[#64748B]">
              Incident Summary
            </h2>
            {selectedIncident ? (
              <div className="mt-4 space-y-3 text-sm">
                <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-[#14243A]">
                  {getIncidentReferenceId(selectedIncident)}
                </span>
                <div className="flex items-start justify-between gap-2">
                  <p className="font-bold text-[#14243A]">{selectedIncident.title}</p>
                  <StatusBadge status={selectedIncident.status} />
                </div>
                <p className="text-xs text-[#64748B]">
                  {selectedIncident.category} &bull; {selectedIncident.location}
                </p>
                <p className="text-xs leading-relaxed text-[#1E293B]">
                  {selectedIncident.description}
                </p>
                <div className="space-y-1 border-t border-slate-100 pt-3 text-xs text-[#64748B]">
                  <p>
                    Reported by:{' '}
                    <strong
                      className={
                        selectedIncident.isAnonymous ? 'text-[#2563EB]' : 'text-[#14243A]'
                      }
                    >
                      {selectedIncident.isAnonymous
                        ? 'Anonymous Report (Identity Protected)'
                        : selectedIncident.reportedBy?.name || 'Unknown'}
                    </strong>
                  </p>
                  <p>Incident Date: {formatDate(selectedIncident.incidentDate)}</p>
                  <p>
                    Currently Assigned:{' '}
                    <strong className="text-[#2563EB]">
                      {selectedIncident.assignedTo?.name || 'Unassigned'}
                    </strong>
                  </p>
                </div>
              </div>
            ) : (
              <p className="mt-4 text-sm text-[#64748B]">
                Select an incident on the left to review its details before assigning.
              </p>
            )}
          </aside>
        </div>
      )}

      <ConfirmDialog
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirmAssign}
        loading={submitting}
        title={selectedIncident?.assignedTo ? 'Confirm Reassignment' : 'Confirm Assignment'}
        description={`Assign "${selectedIncident?.title || 'this incident'}" to ${
          selectedStaff?.name || 'selected staff'
        }? The incident status will be set to In Progress.`}
        confirmText="Confirm Assignment"
      />
    </div>
  );
}
