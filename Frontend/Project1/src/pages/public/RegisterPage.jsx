import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2, UserPlus } from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import useToast from '../../hooks/useToast';
import FormInput from '../../components/FormInput';
import FormSelect from '../../components/FormSelect';
import { ROLES } from '../../utils/constants';
import { getErrorMessage } from '../../utils/helpers';

const ROLE_OPTIONS = [
  { value: ROLES.STUDENT, label: 'Student' },
  { value: ROLES.STAFF, label: 'Staff' },
  { value: ROLES.ADMIN, label: 'Admin' },
];

export default function RegisterPage() {
  const { register, loading } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: ROLES.STUDENT,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const validate = () => {
    const nextErrors = {};
    if (!form.name.trim()) {
      nextErrors.name = 'Full name is required.';
    }
    if (!form.email.trim()) {
      nextErrors.email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (!form.password) {
      nextErrors.password = 'Password is required.';
    } else if (form.password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.';
    }
    if (form.confirmPassword !== form.password) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    try {
      const data = await register({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        role: form.role,
      });

      toast.success(data?.message || 'Registration successful! Please sign in.');
      navigate('/login');
    } catch (error) {
      const msg = getErrorMessage(error, 'Registration failed.');
      setServerError(msg);
      toast.error(msg);
    }
  };

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#14243A]">Create Account</h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Register for Sentra to report and track campus safety incidents.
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
          id="register-name"
          label="Full Name"
          type="text"
          required
          autoComplete="name"
          value={form.name}
          onChange={handleChange('name')}
          error={errors.name}
          placeholder="Alex Rivera"
        />

        <FormInput
          id="register-email"
          label="Email Address"
          type="email"
          required
          autoComplete="email"
          value={form.email}
          onChange={handleChange('email')}
          error={errors.email}
          placeholder="alex@university.edu"
        />

        <FormSelect
          id="register-role"
          label="Account Role"
          required
          value={form.role}
          onChange={handleChange('role')}
          options={ROLE_OPTIONS}
          placeholder=""
        />

        <FormInput
          id="register-password"
          label="Password"
          type={showPassword ? 'text' : 'password'}
          required
          autoComplete="new-password"
          value={form.password}
          onChange={handleChange('password')}
          error={errors.password}
          placeholder="Minimum 6 characters"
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

        <FormInput
          id="register-confirm-password"
          label="Confirm Password"
          type={showPassword ? 'text' : 'password'}
          required
          autoComplete="new-password"
          value={form.confirmPassword}
          onChange={handleChange('confirmPassword')}
          error={errors.confirmPassword}
          placeholder="Re-enter your password"
        />

        <button
          type="submit"
          disabled={loading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 disabled:opacity-60"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <UserPlus className="h-4 w-4" />
          )}
          <span>{loading ? 'Creating account...' : 'Create Account'}</span>
        </button>
      </form>

      <p className="text-center text-sm text-[#64748B]">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-[#2563EB] hover:underline">
          Sign in
        </Link>
      </p>
    </section>
  );
}
