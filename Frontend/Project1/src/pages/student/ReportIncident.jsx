import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, FilePlus2, Info, Shield, ShieldCheck } from 'lucide-react';
import incidentService from '../../services/incidentService';
import useToast from '../../hooks/useToast';
import { INCIDENT_CATEGORIES } from '../../utils/constants';
import { getErrorMessage } from '../../utils/helpers';
import PageHeader from '../../components/PageHeader';
import FormInput from '../../components/FormInput';
import FormSelect from '../../components/FormSelect';
import FormTextarea from '../../components/FormTextarea';
import ConfirmDialog from '../../components/ConfirmDialog';

const INITIAL_FORM = {
  title: '',
  category: '',
  location: '',
  incidentDate: '',
  description: '',
  isAnonymous: false,
};

export default function ReportIncident() {
  const { toast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const handleToggleAnonymous = () => {
    setForm((prev) => ({ ...prev, isAnonymous: !prev.isAnonymous }));
  };

  const validate = () => {
    const nextErrors = {};
    if (!form.title.trim()) nextErrors.title = 'Incident title is required.';
    if (!form.category) nextErrors.category = 'Please select an incident category.';
    if (!form.location.trim()) nextErrors.location = 'Campus location is required.';
    if (!form.incidentDate) nextErrors.incidentDate = 'Incident date and time are required.';
    if (!form.description.trim()) {
      nextErrors.description = 'Description is required.';
    } else if (form.description.trim().length < 10) {
      nextErrors.description = 'Please provide at least 10 characters describing what happened.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleRequestSubmit = (e) => {
    e.preventDefault();
    if (!validate()) {
      toast.warning('Please complete all required fields before submitting.');
      return;
    }
    setConfirmOpen(true);
  };

  const handleConfirmSubmit = async () => {
    setSubmitting(true);
    try {
      const payload = {
        title: form.title.trim(),
        category: form.category,
        location: form.location.trim(),
        incidentDate: new Date(form.incidentDate).toISOString(),
        description: form.description.trim(),
        isAnonymous: Boolean(form.isAnonymous),
      };

      const data = await incidentService.createIncident(payload);
      toast.success(data?.message || 'Incident reported successfully.');
      setForm(INITIAL_FORM);
      setConfirmOpen(false);
      navigate('/student/incidents');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to submit incident report.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Report an Incident"
        subtitle="Provide accurate details so campus safety staff can review and respond promptly."
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <form
          onSubmit={handleRequestSubmit}
          className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2"
          noValidate
        >
          <FormInput
            id="incident-title"
            label="Incident Title"
            required
            value={form.title}
            onChange={handleChange('title')}
            error={errors.title}
            placeholder="Brief summary of the incident"
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <FormSelect
              id="incident-category"
              label="Category"
              required
              value={form.category}
              onChange={handleChange('category')}
              error={errors.category}
              options={INCIDENT_CATEGORIES}
              placeholder="Select incident category"
            />

            <FormInput
              id="incident-date"
              label="Incident Date & Time"
              type="datetime-local"
              required
              value={form.incidentDate}
              onChange={handleChange('incidentDate')}
              error={errors.incidentDate}
            />
          </div>

          <FormInput
            id="incident-location"
            label="Campus Location"
            required
            value={form.location}
            onChange={handleChange('location')}
            error={errors.location}
            placeholder="e.g., Library 2nd Floor, North Hostel Block B"
          />

          <FormTextarea
            id="incident-description"
            label="Detailed Description"
            required
            rows={5}
            value={form.description}
            onChange={handleChange('description')}
            error={errors.description}
            placeholder="Describe what happened, who was involved, and any immediate safety concerns..."
          />

          {/* Reporter Identity / Anonymous Reporting Option */}
          <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4 sm:p-5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                  <Shield className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
                    Reporter Identity
                  </p>
                  <label
                    htmlFor="incident-anonymous"
                    className="mt-0.5 block cursor-pointer text-sm font-semibold text-[#14243A]"
                  >
                    Submit this report anonymously
                  </label>
                  <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                    When enabled, your name and email will be hidden from administrators and
                    assigned staff. You can still track this report from your account.
                  </p>
                </div>
              </div>

              <button
                id="incident-anonymous"
                type="button"
                role="switch"
                aria-checked={form.isAnonymous}
                aria-label="Submit this report anonymously"
                onClick={handleToggleAnonymous}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 ${
                  form.isAnonymous ? 'bg-[#2563EB]' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                    form.isAnonymous ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => {
                setForm(INITIAL_FORM);
                setErrors({});
              }}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-[#1E293B] hover:bg-slate-50"
            >
              Clear Form
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 disabled:opacity-60"
            >
              <FilePlus2 className="h-4 w-4" />
              <span>Review &amp; Submit</span>
            </button>
          </div>
        </form>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center gap-2 text-[#14243A]">
              <ShieldCheck className="h-5 w-5 text-[#2563EB]" />
              <h2 className="text-sm font-semibold">Reporting Guidelines</h2>
            </div>
            <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-[#64748B]">
              <li className="flex items-start gap-2">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
                <span>Include specific building names, floors, or landmarks for faster dispatch.</span>
              </li>
              <li className="flex items-start gap-2">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
                <span>Provide an accurate date and approximate time of the incident.</span>
              </li>
              <li className="flex items-start gap-2">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
                <span>After submission, track progress anytime in My Incidents.</span>
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-red-200 bg-red-50/70 p-5">
            <div className="flex items-center gap-2 text-[#DC2626]">
              <AlertTriangle className="h-5 w-5" />
              <h2 className="text-sm font-semibold">In Immediate Danger?</h2>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#1E293B]">
              If someone is at immediate risk of harm, contact campus security or local emergency
              services right away rather than waiting for online review.
            </p>
          </div>
        </aside>
      </div>

      <ConfirmDialog
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirmSubmit}
        loading={submitting}
        title="Confirm Incident Submission"
        description="Please confirm that the incident details below are accurate before submitting to campus safety."
        confirmText="Submit Report"
      >
        <div className="mt-2 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 text-xs space-y-1">
          <p>
            <span className="font-semibold text-[#14243A]">Title:</span> {form.title}
          </p>
          <p>
            <span className="font-semibold text-[#14243A]">Category:</span> {form.category}
          </p>
          <p>
            <span className="font-semibold text-[#14243A]">Location:</span> {form.location}
          </p>
          <p>
            <span className="font-semibold text-[#14243A]">Reporter Identity:</span>{' '}
            {form.isAnonymous ? 'Anonymous (Identity Protected)' : 'Standard (Visible to Staff/Admin)'}
          </p>
        </div>
      </ConfirmDialog>
    </div>
  );
}
