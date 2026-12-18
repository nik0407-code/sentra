import { Calendar, Clock, MapPin, Shield, Tag, User, UserCheck } from 'lucide-react';
import StatusBadge from './StatusBadge';
import PriorityBadge from './PriorityBadge';
import IncidentTimeline from './IncidentTimeline';
import IncidentAttachments from './IncidentAttachments';
import {
  formatDate,
  formatDateTime,
  getIncidentReferenceId,
  getIncidentReporterRole,
} from '../utils/helpers';

export default function IncidentDetailsView({ incident }) {
  if (!incident) return null;

  const latestRemark =
    incident.history && incident.history.length > 0
      ? incident.history[incident.history.length - 1]
      : null;

  const referenceId = getIncidentReferenceId(incident);
  const reporterRole = getIncidentReporterRole(incident);

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1 font-mono text-xs font-bold text-[#14243A]">
                  {referenceId}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#EFF6FF] px-2.5 py-1 text-xs font-semibold text-[#2563EB]">
                  <Tag className="h-3.5 w-3.5" />
                  {incident.category}
                </span>
                <PriorityBadge priority={incident.priority || 'Medium'} className="px-2.5 py-1" />
                {incident.isAnonymous && (
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-1 text-xs font-semibold text-[#14243A]">
                    <Shield className="h-3.5 w-3.5 text-[#2563EB]" />
                    Anonymous Report
                  </span>
                )}
              </div>
              <h2 className="mt-2.5 text-xl font-bold text-[#14243A]">{incident.title}</h2>
            </div>
            <StatusBadge status={incident.status} className="px-3 py-1 text-xs" />
          </div>

          <div className="mt-5 space-y-4">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                Description
              </h3>
              <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-[#1E293B]">
                {incident.description}
              </p>
            </div>

            <div className="grid gap-4 rounded-xl border border-slate-100 bg-[#F8FAFC] p-4 sm:grid-cols-2">
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 text-[#2563EB]" />
                <div>
                  <p className="text-xs font-medium text-[#64748B]">Location</p>
                  <p className="text-sm font-semibold text-[#14243A]">{incident.location}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Calendar className="mt-0.5 h-4 w-4 text-[#2563EB]" />
                <div>
                  <p className="text-xs font-medium text-[#64748B]">Incident Date</p>
                  <p className="text-sm font-semibold text-[#14243A]">
                    {formatDateTime(incident.incidentDate)}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 text-[#2563EB]" />
                <div>
                  <p className="text-xs font-medium text-[#64748B]">Submitted On</p>
                  <p className="text-sm font-semibold text-[#14243A]">
                    {formatDate(incident.createdAt)}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <UserCheck className="mt-0.5 h-4 w-4 text-[#2563EB]" />
                <div>
                  <p className="text-xs font-medium text-[#64748B]">
                    {reporterRole === 'staff' ? 'Resolution Authority' : 'Assigned Staff'}
                  </p>
                  {reporterRole === 'staff' ? (
                    <p className="text-sm font-semibold text-[#14243A]">
                      Admin Direct Handling
                    </p>
                  ) : (
                    <>
                      <p className="text-sm font-semibold text-[#14243A]">
                        {incident.assignedTo?.name || 'Not assigned yet'}
                      </p>
                      {incident.assignedTo?.email && (
                        <p className="text-xs text-[#64748B]">{incident.assignedTo.email}</p>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>

            {incident.isAnonymous ? (
              <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-[#EFF6FF] px-4 py-3.5 text-sm">
                <Shield className="mt-0.5 h-5 w-5 shrink-0 text-[#2563EB]" />
                <div>
                  <p className="font-semibold text-[#14243A]">🛡️ Anonymous Report</p>
                  <p className="mt-0.5 text-xs text-[#1E3555]">
                    {incident.reportedBy?.name
                      ? `Submitted anonymously by you (${incident.reportedBy.name}). Reporter identity is protected from administrators and assigned staff.`
                      : `Reporter identity is protected (${reporterRole === 'staff' ? 'Staff' : 'Student'} report).`}
                  </p>
                </div>
              </div>
            ) : (
              incident.reportedBy?.name && (
                <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm">
                  <User className="h-4 w-4 text-[#64748B]" />
                  <span className="text-[#64748B]">Reported by:</span>
                  <span className="font-semibold text-[#14243A]">{incident.reportedBy.name}</span>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#64748B]">
                    {reporterRole}
                  </span>
                  {incident.reportedBy.email && (
                    <span className="text-xs text-[#64748B]">({incident.reportedBy.email})</span>
                  )}
                </div>
              )
            )}

            <IncidentAttachments
              attachments={incident.attachments}
              incidentId={incident._id}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h3 className="text-base font-semibold text-[#14243A]">Incident History &amp; Timeline</h3>
          <p className="mt-1 mb-5 text-xs text-[#64748B]">
            Chronological log of status changes, staff assignments, and official remarks.
          </p>
          <IncidentTimeline
            history={incident.history}
            createdAt={incident.createdAt}
            reportedBy={incident.reportedBy}
            isAnonymous={incident.isAnonymous}
          />
        </div>
      </div>

      <aside className="space-y-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-semibold text-[#14243A]">Latest Remark</h3>
          {latestRemark ? (
            <div className="mt-3 space-y-2 rounded-xl bg-[#F8FAFC] p-3.5 text-sm">
              <p className="font-semibold text-[#1E3555]">{latestRemark.action}</p>
              <p className="text-[#1E293B]">{latestRemark.remark || 'No remark recorded.'}</p>
              <p className="text-xs text-[#64748B]">
                {formatDateTime(latestRemark.createdAt)}
              </p>
            </div>
          ) : (
            <p className="mt-2 text-sm text-[#64748B]">
              No status remarks yet. Your report is queued for review.
            </p>
          )}
        </div>
      </aside>
    </div>
  );
}
