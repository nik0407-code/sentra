import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import useToast from '../hooks/useToast';

const TOAST_STYLES = {
  success: {
    container: 'border-green-200 bg-white text-[#1E293B]',
    iconWrap: 'bg-green-50 text-[#16A34A]',
    Icon: CheckCircle2,
  },
  error: {
    container: 'border-red-200 bg-white text-[#1E293B]',
    iconWrap: 'bg-red-50 text-[#DC2626]',
    Icon: XCircle,
  },
  warning: {
    container: 'border-amber-200 bg-white text-[#1E293B]',
    iconWrap: 'bg-amber-50 text-[#F59E0B]',
    Icon: AlertTriangle,
  },
  info: {
    container: 'border-blue-200 bg-white text-[#1E293B]',
    iconWrap: 'bg-[#EFF6FF] text-[#2563EB]',
    Icon: Info,
  },
};

export default function ToastContainer() {
  const { toasts, removeToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="pointer-events-none fixed right-4 top-4 z-[60] flex w-full max-w-sm flex-col gap-2.5"
    >
      {toasts.map((item) => {
        const style = TOAST_STYLES[item.type] || TOAST_STYLES.info;
        const Icon = style.Icon;

        return (
          <div
            key={item.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border p-3.5 shadow-lg transition-all ${style.container}`}
          >
            <div className={`mt-0.5 rounded-lg p-1.5 ${style.iconWrap}`}>
              <Icon className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              {item.title && (
                <p className="text-xs font-semibold uppercase tracking-wide text-[#14243A]">
                  {item.title}
                </p>
              )}
              <p className="mt-0.5 text-sm text-[#1E293B]">{item.message}</p>
            </div>
            <button
              type="button"
              onClick={() => removeToast(item.id)}
              aria-label="Dismiss notification"
              className="rounded-lg p-1 text-[#64748B] hover:bg-slate-100 hover:text-[#14243A]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
