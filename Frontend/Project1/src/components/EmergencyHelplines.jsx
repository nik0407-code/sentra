import {
  AlertTriangle,
  Ambulance,
  Baby,
  Flame,
  HeartHandshake,
  Info,
  Laptop,
  PhoneCall,
  ShieldAlert,
} from 'lucide-react';
import { EMERGENCY_HELPLINES } from '../utils/constants';

const ICON_MAP = {
  emergency: ShieldAlert,
  women: HeartHandshake,
  child: Baby,
  cyber: Laptop,
  fire: Flame,   
  ambulance: Ambulance,
};

const TONE_MAP = {
  emergency: 'bg-red-50 text-[#DC2626] border-red-200',
  women: 'bg-[#EFF6FF] text-[#2563EB] border-blue-200',
  child: 'bg-amber-50 text-[#F59E0B] border-amber-200',
  cyber: 'bg-slate-100 text-[#14243A] border-slate-200',
  fire: 'bg-red-50 text-[#DC2626] border-red-200',
  ambulance: 'bg-emerald-50 text-[#16A34A] border-emerald-200',
};

export default function EmergencyHelplines() {
  const primaryHelpline = EMERGENCY_HELPLINES.find((item) => item.featured);
  const secondaryHelplines = EMERGENCY_HELPLINES.filter((item) => !item.featured);
  const PrimaryIcon = ICON_MAP[primaryHelpline?.iconKey] || ShieldAlert;

  return (
    <section
      aria-labelledby="emergency-helplines-heading"
      className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
    >
      {/* Section Header */}
      <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-[#DC2626]">
            <PhoneCall className="h-3.5 w-3.5" />
            <span>Immediate Assistance</span>
          </span>
          <h2
            id="emergency-helplines-heading"
            className="mt-2 text-xl font-bold text-[#14243A]"
          >
            Emergency &amp; Safety Helplines
          </h2>
          <p className="mt-1 text-sm text-[#64748B]">
            Direct national helpline numbers for urgent campus, personal, cyber, fire, and medical emergencies.
          </p>
        </div>
      </div>

      {/* Prominent Immediate Danger Notice */}
      <div
        role="alert"
        className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-start gap-3 sm:items-center">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#DC2626] text-white">
            <AlertTriangle className="h-5 w-5" />
          </span>
          <p className="text-sm font-semibold text-[#14243A]">
            If you or someone else is in immediate danger, call{' '}
            <span className="font-extrabold text-[#DC2626]">112</span>.
          </p>
        </div>
        <a
          href="tel:112"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#DC2626] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-700"
        >
          <PhoneCall className="h-3.5 w-3.5" />
          <span>Call 112 Now</span>
        </a>
      </div>

      {/* Prominent Featured 112 Card */}
      {primaryHelpline && (
        <article className="relative overflow-hidden rounded-2xl border-2 border-[#14243A] bg-[#14243A] p-5 text-white shadow-sm sm:p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <span className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-[#DC2626] text-white shadow-xs">
                <PrimaryIcon className="h-7 w-7" />
              </span>
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-red-500/20 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-red-200">
                    Primary Emergency Contact
                  </span>
                  {primaryHelpline.category && (
                    <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-slate-200">
                      {primaryHelpline.category}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-baseline gap-3">
                  <span className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                    {primaryHelpline.number}
                  </span>
                  <h3 className="text-lg font-bold text-white sm:text-xl">
                    {primaryHelpline.name}
                  </h3>
                </div>
                <p className="max-w-2xl text-sm leading-relaxed text-slate-200">
                  {primaryHelpline.description}
                </p>
              </div>
            </div>

            <a
              href={`tel:${primaryHelpline.number}`}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#DC2626] px-6 py-3 text-sm font-bold text-white shadow-xs transition-colors hover:bg-red-700"
            >
              <PhoneCall className="h-4 w-4" />
              <span>Call Now</span>
            </a>
          </div>
        </article>
      )}

      {/* Remaining Emergency Contact Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {secondaryHelplines.map((item) => {
          const IconComponent = ICON_MAP[item.iconKey] || PhoneCall;
          const badgeTone = TONE_MAP[item.iconKey] || 'bg-slate-100 text-[#14243A] border-slate-200';

          return (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5 transition-shadow hover:border-slate-300 hover:shadow-sm"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${badgeTone}`}
                  >
                    <IconComponent className="h-5 w-5" />
                  </span>
                  <span className="text-2xl font-extrabold tracking-tight text-[#14243A] sm:text-3xl">
                    {item.number}
                  </span>
                </div>

                <h3 className="mt-4 text-base font-bold text-[#14243A]">{item.name}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">
                  {item.description}
                </p>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-200/80">
                <a
                  href={`tel:${item.number}`}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
                >
                  <PhoneCall className="h-4 w-4" />
                  <span>Call Now ({item.number})</span>
                </a>
              </div>
            </article>
          );
        })}
      </div>

      {/* Verification & Availability Note */}
      <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-xs text-[#64748B]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
        <p>
          Helpline availability and regional coverage may vary by location. Please verify these helpline numbers with your campus administration and local emergency services before publication.
        </p>
      </div>
    </section>
  );
}
