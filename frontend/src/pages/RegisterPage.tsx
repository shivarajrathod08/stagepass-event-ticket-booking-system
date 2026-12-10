import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Eye, EyeOff, Ticket } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import {
  registerSchema,
  type RegisterFormValues,
} from '../schemas/auth.schema';

export function RegisterPage() {
  const { register: registerAccount } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    try {
      const user = await registerAccount({
        name: values.name,
        email: values.email,
        password: values.password,
      });
      toast.success(`Welcome to StagePass, ${user.name}`);
      navigate('/', { replace: true });
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : 'Could not create your account.';
      setServerError(message);
    }
  };

  return (
    <div className="flex items-center justify-center px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
      <section
        aria-labelledby="signup-heading"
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
            id="signup-heading"
            className="text-2xl font-headline font-bold tracking-tight text-on-surface"
          >
            Create your StagePass account
          </h1>
          <p className="mt-1.5 text-sm text-on-surface-variant">
            Join StagePass to book live concerts, conferences, sports, and
            theatre.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
          <div>
            <label
              htmlFor="signup-name"
              className="block text-sm font-medium text-on-surface mb-1.5"
            >
              Full Name
            </label>
            <input
              id="signup-name"
              type="text"
              autoComplete="name"
              placeholder="Aarav Mehta"
              {...register('name')}
              className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface placeholder:text-outline focus:border-primary-container focus:outline-none focus:ring-2 focus:ring-primary-container/20"
            />
            {errors.name && (
              <p className="mt-1 text-xs font-medium text-error">
                {errors.name.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="signup-email"
              className="block text-sm font-medium text-on-surface mb-1.5"
            >
              Email Address
            </label>
            <input
              id="signup-email"
              type="email"
              autoComplete="email"
              placeholder="aarav.mehta@example.com"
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
              htmlFor="signup-password"
              className="block text-sm font-medium text-on-surface mb-1.5"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="signup-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Create a strong password"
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
            <p className="mt-1.5 text-xs text-on-surface-variant leading-relaxed">
              Minimum 8 characters, including uppercase, lowercase, number, and
              symbol
            </p>
            {errors.password && (
              <p className="mt-1 text-xs font-medium text-error">
                {errors.password.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="signup-confirm-password"
              className="block text-sm font-medium text-on-surface mb-1.5"
            >
              Confirm Password
            </label>
            <div className="relative">
              <input
                id="signup-confirm-password"
                type={showConfirmPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Re-enter your password"
                {...register('confirmPassword')}
                className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest pl-3.5 pr-11 py-2.5 text-sm text-on-surface placeholder:text-outline focus:border-primary-container focus:outline-none focus:ring-2 focus:ring-primary-container/20"
              />
              <button
                type="button"
                aria-label="Toggle confirm password visibility"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-on-surface-variant hover:text-on-surface"
              >
                {showConfirmPassword ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {errors.confirmPassword && (
              <p className="mt-1 text-xs font-medium text-error">
                {errors.confirmPassword.message}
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
            {isSubmitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-on-surface-variant">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-primary-container hover:text-primary"
          >
            Sign In
          </Link>
        </p>
      </section>
    </div>
  );
}
