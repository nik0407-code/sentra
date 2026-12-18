import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  FilePlus2,
  FileText,
  Image as ImageIcon,
  Info,
  Music,
  Paperclip,
  Shield,
  ShieldCheck,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';
import incidentService from '../../services/incidentService';
import useAuth from '../../hooks/useAuth';
import useToast from '../../hooks/useToast';
import { INCIDENT_CATEGORIES, INCIDENT_PRIORITIES, ROLES } from '../../utils/constants';
import {
  INCIDENT_ATTACHMENT_LIMITS,
  formatFileSize,
  getErrorMessage,
  getIncidentReferenceId,
  validateIncidentAttachmentFile,
} from '../../utils/helpers';
import PageHeader from '../../components/PageHeader';
import FormInput from '../../components/FormInput';
import FormSelect from '../../components/FormSelect';
import FormTextarea from '../../components/FormTextarea';
import ConfirmDialog from '../../components/ConfirmDialog';

const INITIAL_FORM = {
  title: '',
  category: '',
  priority: 'Medium',
  location: '',
  incidentDate: '',
  description: '',
  isAnonymous: false,
};

function AttachmentIcon({ fileType }) {
  if (fileType === 'image') return <ImageIcon className="h-4 w-4 text-[#2563EB]" />;
  if (fileType === 'pdf') return <FileText className="h-4 w-4 text-[#DC2626]" />;
  if (fileType === 'audio') return <Music className="h-4 w-4 text-[#2563EB]" />;
  return <Video className="h-4 w-4 text-[#2563EB]" />;
}

export default function ReportIncident() {
  const { user } = useAuth();
  const { toast } = useToast();
  const fileInputRef = useRef(null);
  const previewUrlsRef = useRef([]);

  const [form, setForm] = useState(INITIAL_FORM);
  const [attachments, setAttachments] = useState([]);
  const [errors, setErrors] = useState({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedIncident, setSubmittedIncident] = useState(null);

  const isStaffUser = user?.role === ROLES.STAFF;
  const myIncidentsPath = isStaffUser ? '/staff/my-incidents' : '/student/incidents';

  useEffect(() => {
    const urls = previewUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const clearAllAttachmentPreviews = (items) => {
    items.forEach((item) => {
      if (item.previewUrl) {
        URL.revokeObjectURL(item.previewUrl);
      }
    });
    previewUrlsRef.current = [];
  };

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const handleToggleAnonymous = () => {
    setForm((prev) => ({ ...prev, isAnonymous: !prev.isAnonymous }));
  };

  const handleFilesSelected = (e) => {
    const incoming = Array.from(e.target.files || []);
    if (incoming.length === 0) return;

    const remainingSlots = INCIDENT_ATTACHMENT_LIMITS.MAX_FILES - attachments.length;
    if (remainingSlots <= 0) {
      toast.error(
        `Maximum ${INCIDENT_ATTACHMENT_LIMITS.MAX_FILES} attachments allowed per report.`
      );
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const accepted = [];
    for (const file of incoming) {
      if (accepted.length >= remainingSlots) {
        toast.warning(
          `Only the first ${INCIDENT_ATTACHMENT_LIMITS.MAX_FILES} attachments were kept.`
        );
        break;
      }

      const duplicate = attachments.some(
        (existing) =>
          existing.file.name === file.name &&
          existing.file.size === file.size &&
          existing.file.lastModified === file.lastModified
      );
      if (duplicate) continue;

      const check = validateIncidentAttachmentFile(file);
      if (!check.valid) {
        toast.error(check.error);
        setErrors((prev) => ({ ...prev, attachments: check.error }));
        continue;
      }

      const previewUrl =
        check.fileType === 'image' ? URL.createObjectURL(file) : '';
      if (previewUrl) {
        previewUrlsRef.current.push(previewUrl);
      }

      accepted.push({
        id: `${file.name}-${file.size}-${file.lastModified}`,
        file,
        fileType: check.fileType,
        previewUrl,
      });
    }

    if (accepted.length > 0) {
      setAttachments((prev) => [...prev, ...accepted]);
      setErrors((prev) => ({ ...prev, attachments: '' }));
    }

    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleRemoveAttachment = (id) => {
    setAttachments((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target?.previewUrl) {
        URL.revokeObjectURL(target.previewUrl);
        previewUrlsRef.current = previewUrlsRef.current.filter(
          (url) => url !== target.previewUrl
        );
      }
      return prev.filter((item) => item.id !== id);
    });
  };

  const validate = () => {
    const nextErrors = {};
    if (!form.title.trim()) nextErrors.title = 'Incident title is required.';
    if (!form.category) nextErrors.category = 'Please select an incident category.';
    if (!form.priority) nextErrors.priority = 'Please select an incident priority.';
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
        priority: form.priority,
        location: form.location.trim(),
        incidentDate: new Date(form.incidentDate).toISOString(),
        description: form.description.trim(),
        isAnonymous: Boolean(form.isAnonymous),
        attachments: attachments.map((item) => item.file),
      };

      const data = await incidentService.createIncident(payload);
      toast.success(data?.message || 'Incident reported successfully.');
      clearAllAttachmentPreviews(attachments);
      setForm(INITIAL_FORM);
      setAttachments([]);
      setConfirmOpen(false);
      setSubmittedIncident(data?.incident || { referenceId: data?.referenceId });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to submit incident report.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyReferenceId = async (refId) => {
    try {
      await navigator.clipboard.writeText(refId);
      toast.success(`Copied ${refId} to clipboard.`);
    } catch {
      toast.info(`Reference ID: ${refId}`);
    }
  };

  if (submittedIncident) {
    const refId = getIncidentReferenceId(submittedIncident);
    const detailsPath = submittedIncident._id
      ? `${myIncidentsPath}/${submittedIncident._id}`
      : myIncidentsPath;

    return (
      <div className="space-y-6">
        <PageHeader
          title="Incident Submitted"
          subtitle="Your campus safety report has been recorded."
        />

        <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex flex-col items-center text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-green-50 text-[#16A34A]">
              <CheckCircle2 className="h-8 w-8" />
            </span>
            <h2 className="mt-4 text-xl font-bold text-[#14243A]">
              Report Submitted Successfully
            </h2>
            <p className="mt-1.5 text-sm text-[#64748B]">
              Save your unique Reference ID below to track or reference this incident.
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-blue-100 bg-[#EFF6FF] px-5 py-4">
              <div className="text-left">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
                  Incident Reference ID
                </p>
                <p className="font-mono text-xl font-extrabold text-[#14243A]">{refId}</p>
              </div>
              <button
                type="button"
                onClick={() => handleCopyReferenceId(refId)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3 py-2 text-xs font-semibold text-[#14243A] hover:bg-slate-50"
              >
                <Copy className="h-3.5 w-3.5 text-[#2563EB]" />
                <span>Copy ID</span>
              </button>
            </div>

            {submittedIncident.title && (
              <div className="mt-5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 text-left text-xs space-y-1.5">
                <p>
                  <span className="font-semibold text-[#14243A]">Title:</span>{' '}
                  {submittedIncident.title}
                </p>
                <p>
                  <span className="font-semibold text-[#14243A]">Category:</span>{' '}
                  {submittedIncident.category} &bull;{' '}
                  <span className="font-semibold text-[#14243A]">Priority:</span>{' '}
                  {submittedIncident.priority || 'Medium'}
                </p>
                <p>
                  <span className="font-semibold text-[#14243A]">Attachments Uploaded:</span>{' '}
                  {submittedIncident.attachments?.length || 0}
                </p>
                <p>
                  <span className="font-semibold text-[#14243A]">Identity Mode:</span>{' '}
                  {submittedIncident.isAnonymous ? 'Anonymous Report' : 'Standard'}
                </p>
              </div>
            )}

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {submittedIncident._id && (
                <Link
                  to={detailsPath}
                  className="rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  View Report Details
                </Link>
              )}
              <Link
                to={myIncidentsPath}
                className="rounded-xl bg-[#14243A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1E3555]"
              >
                Go to My Reported Incidents
              </Link>
              <button
                type="button"
                onClick={() => setSubmittedIncident(null)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-[#1E293B] hover:bg-slate-50"
              >
                Submit Another Report
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Report an Incident"
        subtitle="Provide accurate details so campus safety administrators can review and assign your report promptly."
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

          <div className="grid gap-4 sm:grid-cols-3">
            <FormSelect
              id="incident-category"
              label="Category"
              required
              value={form.category}
              onChange={handleChange('category')}
              error={errors.category}
              options={INCIDENT_CATEGORIES}
              placeholder="Select category"
            />

            <FormSelect
              id="incident-priority"
              label="Priority"
              required
              value={form.priority}
              onChange={handleChange('priority')}
              error={errors.priority}
              options={INCIDENT_PRIORITIES}
              placeholder=""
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

          {/* Supporting Evidence Attachments */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="incident-attachments"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1E293B]"
              >
                <Paperclip className="h-4 w-4 text-[#2563EB]" />
                <span>Supporting Evidence Attachments (Optional)</span>
              </label>
              <span className="text-xs text-[#64748B]">
                {attachments.length}/{INCIDENT_ATTACHMENT_LIMITS.MAX_FILES} files
              </span>
            </div>

            <input
              ref={fileInputRef}
              id="incident-attachments"
              type="file"
              multiple
              accept={INCIDENT_ATTACHMENT_LIMITS.ACCEPT_ATTR}
              onChange={handleFilesSelected}
              className="sr-only"
            />

            <label
              htmlFor="incident-attachments"
              className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-[#F8FAFC] px-6 py-6 text-center transition-colors hover:border-[#2563EB] hover:bg-[#EFF6FF]/40"
            >
              <Upload className="h-6 w-6 text-[#2563EB]" />
              <p className="mt-2 text-sm font-semibold text-[#14243A]">
                Click to attach supporting evidence
              </p>
              <p className="mt-1 text-xs text-[#64748B]">
                JPG, JPEG, PNG, WEBP, PDF (max 10 MB) &bull; MP3 audio (max 20 MB) &bull; MP4 video
                (max 100 MB)
              </p>
            </label>

            {errors.attachments && (
              <p className="text-xs font-medium text-[#DC2626]">{errors.attachments}</p>
            )}

            {attachments.length > 0 && (
              <ul className="space-y-2">
                {attachments.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      {item.previewUrl ? (
                        <img
                          src={item.previewUrl}
                          alt={item.file.name}
                          className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 object-cover"
                        />
                      ) : (
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white">
                          <AttachmentIcon fileType={item.fileType} />
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#14243A]">
                          {item.file.name}
                        </p>
                        <p className="text-[11px] text-[#64748B]">
                          <span className="font-medium uppercase text-[#2563EB]">
                            {item.fileType}
                          </span>{' '}
                          &bull; {formatFileSize(item.file.size)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveAttachment(item.id)}
                      aria-label={`Remove ${item.file.name}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-[#DC2626] hover:bg-red-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Remove</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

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
                clearAllAttachmentPreviews(attachments);
                setForm(INITIAL_FORM);
                setAttachments([]);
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
                <span>
                  Attach up to 5 supporting files (photos, PDFs, MP3 audio recordings, or MP4
                  clips).
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
                <span>After submission, you will receive a unique Reference ID for tracking.</span>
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
        confirmText={submitting ? 'Uploading...' : 'Submit Report'}
      >
        <div className="mt-2 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 text-xs space-y-1">
          <p>
            <span className="font-semibold text-[#14243A]">Title:</span> {form.title}
          </p>
          <p>
            <span className="font-semibold text-[#14243A]">Category:</span> {form.category} &bull;{' '}
            <span className="font-semibold text-[#14243A]">Priority:</span> {form.priority}
          </p>
          <p>
            <span className="font-semibold text-[#14243A]">Location:</span> {form.location}
          </p>
          <p>
            <span className="font-semibold text-[#14243A]">Attachments:</span>{' '}
            {attachments.length > 0 ? `${attachments.length} file(s) selected` : 'None'}
          </p>
          <p>
            <span className="font-semibold text-[#14243A]">Reporter Identity:</span>{' '}
            {form.isAnonymous
              ? 'Anonymous (Identity Protected)'
              : 'Standard (Visible to Staff/Admin)'}
          </p>
        </div>
      </ConfirmDialog>
    </div>
  );
}
