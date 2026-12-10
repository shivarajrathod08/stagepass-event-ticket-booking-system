import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Eye, EyeOff, Ticket } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { loginSchema, type LoginFormValues } from '../schemas/auth.schema';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const destination =
    (location.state as { from?: string } | null)?.from ?? '/';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      const signedInUser = await login(values);
      toast.success(`Welcome back, ${signedInUser.name}`);
      navigate(destination, { replace: true });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Invalid email or password.';
      setServerError(message);
    }
  };

  return (
    <div className="flex items-center justify-center px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
      <section
        aria-labelledby="signin-heading"
        className="w-full max-w-md bg-surface-container-lowest border border-outline-variant rounded-xl p-8 sm:p-10"
      >
        <div className="mb-7">
          <div className="inline-flex items-center gap-2 mb-5">
            <span className="w-7 h-7 rounded-lg bg-primary-container flex items-center justify-center text-on-primary">
              <Ticket className="w-4 h-4" aria-hidden="true" />
            </span>
            <span className="text-base font-headline font-extrabold tracking-tight text-on-surface">
              StagePass
            </span>
          </div>
          <h1
            id="signin-heading"
            className="text-2xl font-headline font-bold tracking-tight text-on-surface"
          >
            Welcome back
          </h1>
          <p className="mt-1.5 text-sm text-on-surface-variant">
            Sign in to access your tickets, upcoming events, and reservations.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
          <div>
            <label
              htmlFor="signin-email"
              className="block text-sm font-medium text-on-surface mb-1.5"
            >
              Email Address
            </label>
            <input
              id="signin-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              {...register('email')}
              className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface placeholder:text-outline focus:border-primary-container focus:outline-none focus:ring-2 focus:ring-primary-container/20"
            />
            {errors.email && (
              <p className="mt-1 text-xs font-medium text-error">
                {errors.email.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="signin-password"
              className="block text-sm font-medium text-on-surface mb-1.5"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="signin-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                {...register('password')}
                className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest pl-3.5 pr-11 py-2.5 text-sm text-on-surface placeholder:text-outline focus:border-primary-container focus:outline-none focus:ring-2 focus:ring-primary-container/20"
              />
              <button
                type="button"
                aria-label="Toggle password visibility"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-on-surface-variant hover:text-on-surface"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {errors.password && (
              <p className="mt-1 text-xs font-medium text-error">
                {errors.password.message}
              </p>
            )}
          </div>

          {serverError && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-lg bg-error-container/70 border border-error/25 px-3.5 py-2.5 text-sm text-on-error-container"
            >
              <AlertCircle
                className="w-4 h-4 text-error shrink-0"
                aria-hidden="true"
              />
              <span className="font-medium">{serverError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-lg bg-primary-container hover:bg-primary text-on-primary font-semibold text-sm py-2.5 px-4 disabled:opacity-60 transition-colors"
          >
            {isSubmitting ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-on-surface-variant">
          Don&apos;t have an account?{' '}
          <Link
            to="/register"
            className="font-semibold text-primary-container hover:text-primary"
          >
            Create Account
          </Link>
        </p>
      </section>
    </div>
  );
}
