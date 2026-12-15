const STATUS_STYLES = {
  Pending: 'bg-amber-50 text-[#B45309] border-amber-200',
  'In Progress': 'bg-[#EFF6FF] text-[#2563EB] border-blue-200',
  Resolved: 'bg-green-50 text-[#16A34A] border-green-200',
  Rejected: 'bg-red-50 text-[#DC2626] border-red-200',
};

const DOT_STYLES = {
  Pending: 'bg-[#F59E0B]',
  'In Progress': 'bg-[#2563EB]',
  Resolved: 'bg-[#16A34A]',
  Rejected: 'bg-[#DC2626]',
};

export default function StatusBadge({ status = 'Pending', className = '' }) {
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  const dot = DOT_STYLES[status] || 'bg-slate-400';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${style} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {status}
    </span>
  );
}
