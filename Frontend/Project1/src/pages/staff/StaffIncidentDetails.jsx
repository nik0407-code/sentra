import { useCallback, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, Lock, RefreshCw } from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import useFetchData from '../../hooks/useFetchData';
import useToast from '../../hooks/useToast';
import incidentService from '../../services/incidentService';
import { INCIDENT_STATUSES } from '../../utils/constants';
import { getErrorMessage, getUserId } from '../../utils/helpers';
import PageHeader from '../../components/PageHeader';
import Loading from '../../components/Loading';
import IncidentDetailsView from '../../components/IncidentDetailsView';
import FormSelect from '../../components/FormSelect';
import FormTextarea from '../../components/FormTextarea';
import ConfirmDialog from '../../components/ConfirmDialog';

export default function StaffIncidentDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const { toast } = useToast();

  const [statusOverride, setStatusOverride] = useState(null);
  const [remark, setRemark] = useState('');
  const [formErrors, setFormErrors] = useState({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [updating, setUpdating] = useState(false);

  const fetcher = useCallback(async () => {
    const res = await incidentService.getIncidentById(id);
    return res?.incident || null;
  }, [id]);

  const { data: incident, setData: setIncident, loading, error, reload } = useFetchData(fetcher, {
    initialData: null,
    errorMessage: 'Failed to fetch incident details.',
  });

  const status = statusOverride ?? incident?.status ?? '';

  const currentUserId = getUserId(user);
  const assignedStaffId = incident?.assignedTo?._id || incident?.assignedTo;
  const isAssignedToCurrentStaff = Boolean(
    assignedStaffId && currentUserId && String(assignedStaffId) === String(currentUserId)
  );

  const handleRequestUpdate = (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!status) nextErrors.status = 'Please choose a status.';
    if (!remark.trim()) nextErrors.remark = 'An official remark is required.';
    setFormErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) return;
    setConfirmOpen(true);
  };

  const handleConfirmUpdate = async () => {
    setUpdating(true);
    try {
      const data = await incidentService.updateIncidentStatus(id, {
        status,
        remark: remark.trim(),
      });
      if (data?.incident) {
        setIncident((prev) => ({
          ...prev,
          ...data.incident,
          reportedBy: data.incident.reportedBy || prev?.reportedBy,
        }));
        setStatusOverride(data.incident.status);
      }
      setRemark('');
      setConfirmOpen(false);
      toast.success(data?.message || 'Incident status updated successfully.');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update incident status.'));
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff Incident Review"
        subtitle="Inspect incident details and log status updates with official remarks."
        action={
          <Link
            to="/staff/incidents"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-[#14243A] hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Assigned Incidents</span>
          </Link>
        }
      />

      {loading ? (
        <Loading message="Loading incident details..." />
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
          {isAssignedToCurrentStaff ? (
            <form
              onSubmit={handleRequestUpdate}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
              noValidate
            >
              <h2 className="text-base font-bold text-[#14243A]">Update Incident Status</h2>
              <p className="mt-1 text-xs text-[#64748B]">
                Both status and remark are recorded in the incident audit timeline.
              </p>

              <div className="mt-4 grid gap-4 md:grid-cols-3">
                <FormSelect
                  id="staff-status-select"
                  label="New Status"
                  required
                  value={status}
                  onChange={(e) => setStatusOverride(e.target.value)}
                  options={INCIDENT_STATUSES}
                  error={formErrors.status}
                  placeholder="Select status"
                />

                <div className="md:col-span-2">
                  <FormTextarea
                    id="staff-remark-input"
                    label="Official Remark"
                    required
                    rows={2}
                    value={remark}
                    onChange={(e) => setRemark(e.target.value)}
                    error={formErrors.remark}
                    placeholder="Summarize action taken or investigation findings..."
                  />
                </div>
              </div>

              <div className="mt-4 flex justify-end">
                <button
                  type="submit"
                  disabled={updating}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Update Status</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-[#14243A]">
              <Lock className="h-5 w-5 shrink-0 text-[#F59E0B]" />
              <span>
                You are not assigned to this incident. Only the assigned staff member can update its
                status.
              </span>
            </div>
          )}

          <IncidentDetailsView incident={incident} />

          <ConfirmDialog
            isOpen={confirmOpen}
            onClose={() => setConfirmOpen(false)}
            onConfirm={handleConfirmUpdate}
            loading={updating}
            title="Confirm Status Update"
            description={`Update incident status to "${status}" with your remark?`}
            confirmText="Confirm Update"
          >
            <div className="mt-2 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 text-xs text-[#1E293B]">
              <span className="font-semibold text-[#14243A]">Remark:</span> {remark}
            </div>
          </ConfirmDialog>
        </>
      )}
    </div>
  );
}
