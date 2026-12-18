const PRIORITY_STYLES = {
  Low: 'bg-slate-100 text-slate-700 border-slate-200',
  Medium: 'bg-[#EFF6FF] text-[#2563EB] border-blue-200',
  High: 'bg-amber-50 text-[#B45309] border-amber-200',
  Critical: 'bg-red-50 text-[#DC2626] border-red-200',
};

export default function PriorityBadge({ priority = 'Medium', className = '' }) {
  const label = priority || 'Medium';
  const style = PRIORITY_STYLES[label] || PRIORITY_STYLES.Medium;

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${style} ${className}`}
    >
      {label}
    </span>
  );
}
