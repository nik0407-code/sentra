export default function FormTextarea({
  id,
  label,
  required = false,
  error,
  rows = 4,
  className = '',
  ...props
}) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-[#1E293B]">
          {label}
          {required && <span className="ml-1 text-[#DC2626]">*</span>}
        </label>
      )}
      <textarea
        id={id}
        rows={rows}
        className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#1E293B] placeholder:text-[#64748B] focus:outline-none focus:ring-2 ${
          error
            ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-red-500/15'
            : 'border-slate-200 focus:border-[#2563EB] focus:ring-[#2563EB]/15'
        } ${className}`}
        {...props}
      />
      {error && <p className="text-xs font-medium text-[#DC2626]">{error}</p>}
    </div>
  );
}
