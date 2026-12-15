import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2, LogIn } from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import useToast from '../../hooks/useToast';
import FormInput from '../../components/FormInput';
import { getDashboardPathByRole, getErrorMessage } from '../../utils/helpers';

export default function LoginPage() {
  const { login, loading } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');

  const validate = () => {
    const nextErrors = {};
    if (!email.trim()) {
      nextErrors.email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (!password) {
      nextErrors.password = 'Password is required.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    try {
      const data = await login({
        email: email.trim().toLowerCase(),
        password,
      });

      toast.success(`Welcome back, ${data?.user?.name || 'User'}!`);
      const roleDashboard = getDashboardPathByRole(data?.user?.role);
      const fromPath = location.state?.from?.pathname;
      const target =
        fromPath && fromPath.startsWith(`/${data?.user?.role}`) ? fromPath : roleDashboard;
      navigate(target, { replace: true });
    } catch (error) {
      const msg = getErrorMessage(error, 'Invalid email or password.');
      setServerError(msg);
      toast.error(msg);
    }
  };

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#14243A]">Sign in to Sentra</h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Access your student, staff, or admin campus safety portal.
        </p>
      </div>

      {serverError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-[#DC2626]"
        >
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <FormInput
          id="login-email"
          label="Email Address"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
          placeholder="student@university.edu"
        />

        <FormInput
          id="login-password"
          label="Password"
          type={showPassword ? 'text' : 'password'}
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
          placeholder="Enter your password"
          rightElement={
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="rounded-lg p-1 text-[#64748B] hover:bg-slate-100 hover:text-[#14243A]"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
        />

        <button
          type="submit"
          disabled={loading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 disabled:opacity-60"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
          <span>{loading ? 'Signing in...' : 'Sign In'}</span>
        </button>
      </form>

      <p className="text-center text-sm text-[#64748B]">
        Don&apos;t have an account?{' '}
        <Link to="/register" className="font-semibold text-[#2563EB] hover:underline">
          Create an account
        </Link>
      </p>
    </section>
  );
}
