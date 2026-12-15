import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import { getDashboardPathByRole } from '../../utils/helpers';

export default function NotFoundPage() {
  const { isAuthenticated, user } = useAuth();
  const backPath = isAuthenticated ? getDashboardPathByRole(user?.role) : '/';

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] px-4 text-center">
      <div className="max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#2563EB]">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <p className="mt-4 text-xs font-bold uppercase tracking-widest text-[#2563EB]">
          404 Error
        </p>
        <h1 className="mt-2 text-2xl font-bold text-[#14243A]">Page Not Found</h1>
        <p className="mt-2 text-sm text-[#64748B]">
          The page you are looking for does not exist or has been moved.
        </p>
        <Link
          to={backPath}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{isAuthenticated ? 'Back to Dashboard' : 'Back to Home'}</span>
        </Link>
      </div>
    </div>
  );
}
