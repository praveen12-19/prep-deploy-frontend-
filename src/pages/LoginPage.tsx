import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Activity, ArrowRight, Eye, EyeOff, Lock, Mail, ShieldCheck, Sparkles } from 'lucide-react';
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
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-12">
      {/* Left Enterprise Brand Panel */}
      <section className="flex flex-col justify-between bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 p-8 text-white lg:col-span-6 lg:p-12">
        <div className="flex items-center gap-3">
          <BrandMark className="h-10 w-10 shrink-0" />
          <div>
            <p className="text-lg font-bold tracking-tight">Prep &amp; Deploy</p>
            <p className="text-xs text-teal-200">Team Tech Titans · Virtusa Jatayu Stage 2</p>
          </div>
        </div>

        <div className="my-12 max-w-lg space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-400/30 bg-teal-500/15 px-3 py-1 text-xs font-medium text-teal-100">
            <Sparkles className="h-3.5 w-3.5" />
            AI-Powered Account Readiness Portal
          </div>
          <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
            Prepare Smarter. Deploy Confidently.
          </h1>
          <p className="text-sm leading-relaxed text-slate-200 sm:text-base">
            Enterprise platform combining account-specific skill profiling, personalized quick
            learning, AI mock interviews, adaptive assessments, and deterministic readiness scoring
            through collaborative agent orchestration.
          </p>

          <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-white/5 p-4">
              <Activity className="mb-2 h-5 w-5 text-teal-300" />
              <p className="text-sm font-semibold">8 Specialized Agents</p>
              <p className="mt-0.5 text-xs text-slate-300">
                Automated handoffs with live persisted execution activity.
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-4">
              <ShieldCheck className="mb-2 h-5 w-5 text-blue-300" />
              <p className="text-sm font-semibold">Improvement Loop</p>
              <p className="mt-0.5 text-xs text-slate-300">
                Targeted learning and reassessment with trainer escalation rules.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>AI-Powered Prep &amp; Deploy Portal</span>
          <Link to="/status" className="text-teal-200 underline-offset-4 hover:underline">
            System Health Status
          </Link>
        </div>
      </section>

      {/* Right Sign-in Form */}
      <section className="flex items-center justify-center bg-slate-50 p-6 lg:col-span-6 lg:p-12">
        <div className="w-full max-w-md space-y-5">
          <Card className="shadow-elevated">
            <CardHeader>
              <CardTitle className="text-2xl">Sign in to Portal</CardTitle>
              <CardDescription>
                Enter your corporate email and password to access your workspace.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4" noValidate>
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
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@techtitans.demo"
                      required
                      className="h-10 w-full rounded-lg border border-input bg-white pl-9 pr-3 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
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
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      required
                      className="h-10 w-full rounded-lg border border-input bg-white pl-9 pr-10 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-2.5 rounded p-0.5 text-slate-400 transition hover:text-navy-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/40"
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
            <CardHeader className="pb-3">
              <CardTitle className="text-sm text-slate-700">Demo Accounts</CardTitle>
              <CardDescription className="text-xs">
                Click a role to populate credentials for the live competition walkthrough.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => fillDemo('admin@techtitans.demo', 'Admin@123')}
                className="rounded-lg border border-border bg-slate-50 px-3 py-2 text-left text-xs transition hover:border-blue-400 hover:bg-blue-50/50"
              >
                <p className="font-semibold text-navy-900">Admin / Trainer</p>
                <p className="truncate text-muted-foreground">admin@techtitans.demo</p>
              </button>
              <button
                type="button"
                onClick={() => fillDemo('arjun@techtitans.demo', 'Associate@123')}
                className="rounded-lg border border-border bg-slate-50 px-3 py-2 text-left text-xs transition hover:border-teal-400 hover:bg-teal-50/50"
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
