import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, ArrowRight, Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';
import { BrandMark } from '@/components/common/BrandMark';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { normalizeApiError } from '@/lib/apiError';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }
    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      navigate(user.role === 'ADMIN' ? '/admin' : '/associate', { replace: true });
    } catch (err) {
      const normalized = normalizeApiError(err);
      setError(normalized.message || 'Invalid email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError(null);
  };

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-slate-50 lg:grid lg:grid-cols-12">
      {/* Enterprise Brand Panel (compact header on mobile, full split panel on desktop) */}
      <section className="flex flex-col justify-center bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 px-5 py-6 text-white sm:px-8 sm:py-8 lg:col-span-6 lg:p-12">
        <div className="mx-auto w-full max-w-lg space-y-3 sm:space-y-5 lg:space-y-8">
          <div className="flex items-center gap-3">
            <BrandMark className="h-9 w-9 shrink-0 lg:h-10 lg:w-10" />
            <p className="text-base font-bold tracking-tight sm:text-lg">Prep &amp; Deploy</p>
          </div>

          <div className="space-y-2 lg:space-y-4">
            <h1 className="text-2xl font-bold leading-tight tracking-tight sm:text-3xl lg:text-4xl">
              Prepare Smarter. Deploy Confidently.
            </h1>
            <p className="hidden text-sm leading-relaxed text-slate-200 sm:block lg:text-base">
              Prepare for client account requirements with skill profiling, personalized learning,
              mock interviews, adaptive assessments, and readiness tracking.
            </p>
          </div>

          <div className="hidden grid-cols-2 gap-3 lg:grid">
            <div className="rounded-xl border border-white/10 bg-white/5 p-4">
              <Activity className="mb-2 h-5 w-5 text-teal-300" />
              <p className="text-sm font-semibold">8 Specialized Agents</p>
              <p className="mt-0.5 text-xs text-slate-300">
                Automated handoffs with live execution activity.
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-4">
              <ShieldCheck className="mb-2 h-5 w-5 text-blue-300" />
              <p className="text-sm font-semibold">Improvement Loop</p>
              <p className="mt-0.5 text-xs text-slate-300">
                Targeted learning and reassessment with escalation.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Sign-in Form */}
      <section className="flex flex-1 items-start justify-center bg-slate-50 px-4 py-6 sm:p-6 lg:col-span-6 lg:items-center lg:p-12">
        <div className="w-full max-w-md space-y-4 sm:space-y-5">
          <Card className="shadow-elevated">
            <CardHeader className="p-5 sm:p-6">
              <CardTitle className="text-xl sm:text-2xl">Sign in to Portal</CardTitle>
              <CardDescription className="text-xs sm:text-sm">
                Enter your corporate email and password to access your workspace.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-5 pt-0 sm:p-6 sm:pt-0">
              <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4" noValidate autoComplete="off">
                {error && (
                  <div
                    role="alert"
                    data-testid="login-error"
                    className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
                  >
                    {error}
                  </div>
                )}

                <div className="space-y-1.5">
                  <label htmlFor="email" className="text-sm font-medium text-navy-900">
                    Email address
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                    <input
                      id="email"
                      name="email"
                      type="email"
                      autoComplete="off"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter your email"
                      required
                      className="h-11 w-full rounded-lg border border-input bg-white pl-9 pr-3 text-base outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 sm:h-10 sm:text-sm"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="password" className="text-sm font-medium text-navy-900">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                    <input
                      id="password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      required
                      className="h-11 w-full rounded-lg border border-input bg-white pl-9 pr-10 text-base outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 sm:h-10 sm:text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-3 rounded p-0.5 text-slate-400 transition hover:text-navy-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/40 sm:top-2.5"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <Button
                  type="submit"
                  variant="accent"
                  size="lg"
                  className="w-full"
                  disabled={submitting}
                  data-testid="login-submit"
                >
                  {submitting ? 'Signing in...' : 'Sign In'}
                  {!submitting && <ArrowRight className="h-4 w-4" />}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="border-dashed border-slate-300 bg-white/80">
            <CardHeader className="p-4 pb-2 sm:p-6 sm:pb-3">
              <CardTitle className="text-sm text-slate-700">Demo Accounts</CardTitle>
              <CardDescription className="text-xs">
                Click a role to populate credentials for the live competition walkthrough.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-2 p-4 pt-0 sm:grid-cols-2 sm:p-6 sm:pt-0">
              <button
                type="button"
                onClick={() => fillDemo('admin@techtitans.demo', 'Admin@123')}
                className="rounded-lg border border-border bg-slate-50 px-3 py-2.5 text-left text-xs transition hover:border-blue-400 hover:bg-blue-50/50 sm:py-2"
              >
                <p className="font-semibold text-navy-900">Admin / Trainer</p>
                <p className="truncate text-muted-foreground">admin@techtitans.demo</p>
              </button>
              <button
                type="button"
                onClick={() => fillDemo('arjun@techtitans.demo', 'Associate@123')}
                className="rounded-lg border border-border bg-slate-50 px-3 py-2.5 text-left text-xs transition hover:border-teal-400 hover:bg-teal-50/50 sm:py-2"
              >
                <p className="font-semibold text-navy-900">Associate (Arjun)</p>
                <p className="truncate text-muted-foreground">arjun@techtitans.demo</p>
              </button>
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}
