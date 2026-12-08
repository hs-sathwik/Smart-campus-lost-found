import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, GraduationCap, KeyRound, Loader2, Lock, Mail, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { validateAuthForm, isStrongPassword } from '../utils/validators.js';

export default function AuthPage() {
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') || 'login';
  const [mode, setMode] = useState(
    ['login', 'register', 'forgot', 'reset'].includes(initialMode) ? initialMode : 'login'
  );

  const {
    isAuthenticated,
    isPasswordRecovery,
    signIn,
    signUp,
    resetPassword,
    updatePassword,
  } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    role: 'student',
    department: '',
    campus_id: '',
    phone: '',
  });
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    const paramMode = searchParams.get('mode');
    if (paramMode && ['login', 'register', 'forgot', 'reset'].includes(paramMode)) {
      setMode(paramMode);
    }
  }, [searchParams]);

  useEffect(() => {
    if (isPasswordRecovery) {
      setMode('reset');
    } else if (isAuthenticated && mode !== 'reset') {
      const dest = location.state?.from?.pathname || '/dashboard';
      navigate(dest, { replace: true });
    }
  }, [isAuthenticated, isPasswordRecovery, mode, navigate, location.state]);

  const handleFieldChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});

    if (mode === 'reset') {
      const passErr = isStrongPassword(newPassword);
      if (passErr) {
        setErrors({ password: passErr });
        return;
      }
      setSubmitting(true);
      try {
        await updatePassword(newPassword);
        showToast('Password updated successfully! Welcome back.', 'success');
        navigate('/dashboard');
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const validationErrors = validateAuthForm(form, mode);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await signIn({ email: form.email, password: form.password });
        showToast('Signed in to Smart Campus Portal.', 'success');
        const dest = location.state?.from?.pathname || '/dashboard';
        navigate(dest, { replace: true });
      } else if (mode === 'register') {
        const data = await signUp(form);
        if (data?.session) {
          showToast('Account created and signed in!', 'success');
          navigate('/dashboard');
        } else {
          showToast('Registration successful! Please sign in.', 'success');
          setMode('login');
        }
      } else if (mode === 'forgot') {
        await resetPassword(form.email);
        showToast(
          'If that account exists, a reset link was printed in the server terminal.',
          'success',
          6000
        );
        setMode('login');
      }
    } catch (err) {
      showToast(err.message || 'Authentication failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-10rem)] max-w-6xl items-center justify-center px-4 py-10 sm:px-6">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-card-hover md:grid-cols-5">
        {/* Left Informational Panel */}
        <div className="flex flex-col justify-between bg-gradient-to-br from-campus-800 via-campus-700 to-campus-900 p-8 text-white md:col-span-2">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15">
                <GraduationCap className="h-5 w-5" />
              </div>
              <span className="text-sm font-bold tracking-wide">SMART CAMPUS</span>
            </div>

            <h2 className="mt-8 text-2xl font-bold leading-snug">
              {mode === 'register'
                ? 'Join the Campus Recovery Network'
                : mode === 'forgot'
                  ? 'Reset Your Campus Password'
                  : mode === 'reset'
                    ? 'Set a New Password'
                    : 'Welcome Back to Campus Portal'}
            </h2>

            <p className="mt-3 text-sm text-campus-100">
              Access lost &amp; found reporting, smart duplicate alerts, claim tracking, and real-time recovery updates.
            </p>
          </div>

          <div className="mt-8 space-y-3 rounded-2xl bg-white/10 p-4 text-xs text-campus-100">
            <div className="flex items-center gap-2 font-semibold text-white">
              <UserCheck className="h-4 w-4 text-emerald-300" />
              <span>Role-Based Access Control</span>
            </div>
            <p>
              Students &amp; Faculty can register directly. Administrator privileges are verified and assigned securely in the campus database.
            </p>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="p-6 sm:p-10 md:col-span-3">
          {mode !== 'reset' && (
            <div className="mb-6 flex rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setErrors({});
                }}
                className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                  mode === 'login'
                    ? 'bg-white text-campus-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setErrors({});
                }}
                className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                  mode === 'register'
                    ? 'bg-white text-campus-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Register
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {mode === 'register' && (
              <>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={form.full_name}
                    onChange={(e) => handleFieldChange('full_name', e.target.value)}
                    placeholder="Alex Johnson"
                    className="input-field"
                  />
                  {errors.full_name && (
                    <p className="mt-1 text-xs text-rose-600">{errors.full_name}</p>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Campus Role
                    </label>
                    <select
                      value={form.role}
                      onChange={(e) => handleFieldChange('role', e.target.value)}
                      className="input-field"
                    >
                      <option value="student">Student</option>
                      <option value="faculty">Faculty</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Campus / Student ID
                    </label>
                    <input
                      type="text"
                      value={form.campus_id}
                      onChange={(e) => handleFieldChange('campus_id', e.target.value)}
                      placeholder="STU-2026-0412"
                      className="input-field"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Department
                    </label>
                    <input
                      type="text"
                      value={form.department}
                      onChange={(e) => handleFieldChange('department', e.target.value)}
                      placeholder="Computer Science"
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Phone (Optional)
                    </label>
                    <input
                      type="tel"
                      value={form.phone}
                      onChange={(e) => handleFieldChange('phone', e.target.value)}
                      placeholder="+1 (555) 234-5678"
                      className="input-field"
                    />
                  </div>
                </div>
              </>
            )}

            {mode !== 'reset' && (
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  University Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => handleFieldChange('email', e.target.value)}
                    placeholder="name@university.edu"
                    className="input-field pl-10"
                  />
                </div>
                {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email}</p>}
              </div>
            )}

            {(mode === 'login' || mode === 'register') && (
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Password
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('forgot');
                        setErrors({});
                      }}
                      className="text-xs font-medium text-campus-600 hover:underline"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={form.password}
                    onChange={(e) => handleFieldChange('password', e.target.value)}
                    placeholder={
                      mode === 'register'
                        ? 'Min 8 chars with letters & numbers'
                        : 'Enter your password'
                    }
                    className="input-field pl-10 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1 text-xs text-rose-600">{errors.password}</p>
                )}
              </div>
            )}

            {mode === 'reset' && (
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  New Password
                </label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min 8 chars with letters & numbers"
                    className="input-field pl-10 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1 text-xs text-rose-600">{errors.password}</p>
                )}
              </div>
            )}

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Processing...</span>
                </>
              ) : mode === 'register' ? (
                'Create Campus Account'
              ) : mode === 'forgot' ? (
                'Send Reset Link'
              ) : mode === 'reset' ? (
                'Update Password'
              ) : (
                'Sign In'
              )}
            </button>

            {mode === 'forgot' && (
              <button
                type="button"
                onClick={() => setMode('login')}
                className="w-full text-center text-xs font-medium text-slate-500 hover:text-campus-600"
              >
                Back to Sign In
              </button>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
