export default function StatCard({
  label,
  value,
  icon: Icon,
  tone = 'blue',
  helperText,
}) {
  const toneStyles = {
    navy: 'bg-slate-100 text-[#14243A]',
    blue: 'bg-[#EFF6FF] text-[#2563EB]',
    amber: 'bg-amber-50 text-[#F59E0B]',
    green: 'bg-green-50 text-[#16A34A]',
    red: 'bg-red-50 text-[#DC2626]',
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">{label}</p>
          <p className="mt-2 text-2xl font-bold text-[#14243A]">{value}</p>
          {helperText && <p className="mt-1 text-xs text-[#64748B]">{helperText}</p>}
        </div>
        {Icon && (
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${toneStyles[tone] || toneStyles.blue}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}
