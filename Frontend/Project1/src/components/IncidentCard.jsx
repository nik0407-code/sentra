import { ArrowRight, Calendar, MapPin, Shield, Tag, UserCheck } from 'lucide-react';
import StatusBadge from './StatusBadge';
import { formatDate, truncateText } from '../utils/helpers';

export default function IncidentCard({ incident = {}, onSelect, actions }) {
  const {
    title = 'Untitled Incident',
    category = 'Other',
    location = 'Campus',
    status = 'Pending',
    incidentDate,
    createdAt,
    description = '',
    assignedTo,
    isAnonymous = false,
  } = incident;

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-slate-300 hover:shadow-md">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1.5">
            <h3 className="text-base font-semibold text-[#14243A] line-clamp-1">{title}</h3>
            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs text-[#64748B]">
              <span className="inline-flex items-center gap-1 font-medium text-[#1E3555]">
                <Tag className="h-3.5 w-3.5 text-[#2563EB]" />
                {category}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-slate-400" />
                {location}
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                Incident: {formatDate(incidentDate)}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {isAnonymous && (
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-[#F8FAFC] px-2.5 py-0.5 text-[11px] font-semibold text-[#14243A]">
                <Shield className="h-3 w-3 text-[#2563EB]" />
                Anonymous
              </span>
            )}
            <StatusBadge status={status} />
          </div>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-[#64748B]">
          {truncateText(description, 150)}
        </p>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
        <div className="flex flex-wrap items-center gap-3 text-xs text-[#64748B]">
          <span>Submitted {formatDate(createdAt)}</span>
          {assignedTo?.name && (
            <span className="inline-flex items-center gap-1 rounded-md bg-[#EFF6FF] px-2 py-0.5 font-medium text-[#2563EB]">
              <UserCheck className="h-3 w-3" />
              {assignedTo.name}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {actions}
          {onSelect && (
            <button
              type="button"
              onClick={() => onSelect(incident)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700"
            >
              <span>View Details</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
