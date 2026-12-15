import { CheckCircle2, Clock, UserCheck } from 'lucide-react';
import { formatDateTime } from '../utils/helpers';

export default function IncidentTimeline({
  history = [],
  createdAt,
  reportedBy,
  isAnonymous = false,
}) {
  let submissionDetail = 'Submitted. Initial status set to Pending.';
  if (isAnonymous) {
    submissionDetail = reportedBy?.name
      ? `Submitted anonymously by you (${reportedBy.name}). Initial status set to Pending.`
      : 'Submitted anonymously. Initial status set to Pending.';
  } else if (reportedBy?.name) {
    submissionDetail = `Submitted by ${reportedBy.name}. Initial status set to Pending.`;
  }

  return (
    <div className="space-y-4">
      <div className="relative pl-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
        {/* Initial submission entry */}
        <div className="relative pb-6">
          <span className="absolute -left-6 top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#EFF6FF] text-[#2563EB] ring-4 ring-white">
            <Clock className="h-3 w-3" />
          </span>
          <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-[#14243A]">Incident Reported</p>
              <span className="text-xs text-[#64748B]">{formatDateTime(createdAt)}</span>
            </div>
            <p className="mt-1 text-xs text-[#64748B]">{submissionDetail}</p>
          </div>
        </div>

        {/* History updates */}
        {history.map((entry, idx) => {
          const isAssignment = entry.action?.toLowerCase().includes('assigned');
          const Icon = isAssignment ? UserCheck : CheckCircle2;

          return (
            <div key={entry._id || idx} className="relative pb-6 last:pb-0">
              <span className="absolute -left-6 top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#14243A] text-white ring-4 ring-white">
                <Icon className="h-3 w-3" />
              </span>
              <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[#14243A]">{entry.action}</p>
                  <span className="text-xs text-[#64748B]">
                    {formatDateTime(entry.createdAt)}
                  </span>
                </div>
                {entry.remark && (
                  <p className="mt-1.5 text-sm text-[#1E293B]">{entry.remark}</p>
                )}
                {entry.updatedBy?.name && (
                  <p className="mt-1.5 text-xs text-[#64748B]">
                    Updated by{' '}
                    <span className="font-medium text-[#1E3555]">{entry.updatedBy.name}</span>
                    {entry.updatedBy.role ? ` (${entry.updatedBy.role})` : ''}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
