import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { isValidEmail, translateAuthError } from '../lib/lessons';
import { BrandWordmark } from '../components/BrandWordmark';

type AuthMode = 'login' | 'reset' | 'update';

function detectRecoveryFromUrl(): boolean {
  const hash = window.location.hash.toLowerCase();
  const search = window.location.search.toLowerCase();
  return (
    search.includes('modo=nueva-clave') ||
    hash.includes('type=recovery') ||
    hash.includes('type=invite') ||
    hash.includes('type=signup')
  );
}

export function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const paymentSuccess = searchParams.get('pago') === 'ok';

  const [mode, setMode] = useState<AuthMode>(() =>
    detectRecoveryFromUrl() ? 'update' : 'login'
  );
  const [checkingSession, setCheckingSession] = useState(true);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const isRecoveryLink = detectRecoveryFromUrl();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;

      if (event === 'PASSWORD_RECOVERY') {
        setMode('update');
        setCheckingSession(false);
        return;
      }

      if (session && event === 'SIGNED_IN' && !isRecoveryLink) {
        navigate('/campus', { replace: true });
      }
    });

    async function verifyCurrentSession() {
      const { data } = await supabase.auth.getSession();
      if (!active) return;

      if (isRecoveryLink) {
        setMode('update');
        setCheckingSession(false);
        return;
      }

      if (data.session) {
        navigate('/campus', { replace: true });
        return;
      }

      setCheckingSession(false);
    }

    void verifyCurrentSession();

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [navigate]);

  async function handleLoginSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) {
      setError('Ingresá un correo electrónico válido.');
      return;
    }
    if (!password) {
      setError('Ingresá tu contraseña.');
      return;
    }

    setSubmitting(true);
    const { error: authError } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (authError) {
      setError(translateAuthError(authError.message));
      setSubmitting(false);
      return;
    }

    navigate('/campus', { replace: true });
  }

  async function handleResetSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) {
      setError('Ingresá el correo electrónico con el que te inscribiste.');
      return;
    }

    setSubmitting(true);
    const redirectTo = `${window.location.origin}/login?modo=nueva-clave`;
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(
      cleanEmail,
      { redirectTo }
    );

    setSubmitting(false);

    if (resetError) {
      setError(translateAuthError(resetError.message));
      return;
    }

    setNotice(
      'Te enviamos un correo con el enlace para crear o restablecer tu contraseña. Revisá también la carpeta de spam.'
    );
  }

  async function handleUpdatePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);

    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setSubmitting(true);
    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session) {
      setSubmitting(false);
      setError(
        'El enlace de activación venció o no es válido. Pedí uno nuevo desde "Recuperar o definir contraseña".'
      );
      return;
    }

    const { error: updateError } = await supabase.auth.updateUser({ password });
    setSubmitting(false);

    if (updateError) {
      setError(translateAuthError(updateError.message));
      return;
    }

    setNotice('¡Contraseña guardada! Ingresando al campus...');
    window.setTimeout(() => {
      navigate('/campus', { replace: true });
    }, 900);
  }

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode);
    setError(null);
    setNotice(null);
    setPassword('');
    setConfirmPassword('');
  }

  if (checkingSession) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F2EE] text-[#5E5E5E]">
        <div className="flex items-center gap-3 text-sm">
          <Loader2 className="h-5 w-5 animate-spin text-[#0A66C2]" />
          <span>Verificando tu sesión...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F2EE] text-[#191919]">
      <header className="border-b border-[#E0DFDC] bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-6 lg:px-8">
          <Link to="/" className="whitespace-nowrap shrink-0">
            <BrandWordmark size="md" />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5E5E5E] transition-colors hover:text-[#191919] whitespace-nowrap"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Volver al inicio</span>
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-5 py-12 sm:px-6">
        <div className="w-full max-w-md">
          {paymentSuccess && (
            <div
              role="status"
              className="mb-5 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm leading-relaxed text-emerald-900"
            >
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#057642]" />
              <p>
                ¡Pago acreditado! Revisá tu email para activar tu cuenta y acceder a todos los módulos.
              </p>
            </div>
          )}

          <div className="rounded-xl border border-[#E0DFDC] bg-white p-6 shadow-sm sm:p-8">
            {mode === 'login' && (
              <>
                <h1 className="text-2xl font-bold tracking-tight text-[#191919]">
                  Ingresar al campus
                </h1>
                <p className="mt-2 text-sm text-[#5E5E5E]">
                  Accedé con el correo electrónico con el que te inscribiste al curso de SQL.
                </p>

                <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4" noValidate>
                  <div>
                    <label
                      htmlFor="login-email"
                      className="block text-sm font-semibold text-[#191919]"
                    >
                      Email
                    </label>
                    <input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      required
                      disabled={submitting}
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="tu-email@ejemplo.com"
                      className="mt-1.5 block w-full rounded-lg border border-[#BDBCB8] bg-white px-4 py-3 text-sm text-[#191919] placeholder:text-[#767676] focus:border-[#0A66C2] focus:outline-none disabled:bg-[#F4F2EE] disabled:opacity-70"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="login-password"
                        className="block text-sm font-semibold text-[#191919]"
                      >
                        Contraseña
                      </label>
                      <button
                        type="button"
                        onClick={() => switchMode('reset')}
                        className="text-xs font-semibold text-[#0A66C2] transition-colors hover:underline"
                      >
                        ¿Primera vez o la olvidaste?
                      </button>
                    </div>
                    <div className="relative mt-1.5">
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        required
                        disabled={submitting}
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (error) setError(null);
                        }}
                        placeholder="Tu contraseña"
                        className="block w-full rounded-lg border border-[#BDBCB8] bg-white py-3 pl-4 pr-11 text-sm text-[#191919] placeholder:text-[#767676] focus:border-[#0A66C2] focus:outline-none disabled:bg-[#F4F2EE] disabled:opacity-70"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-[#5E5E5E] hover:text-[#191919]"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {error && (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                      <span>{error}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-[#0A66C2] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#004182] disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Ingresando...</span>
                      </>
                    ) : (
                      <span>Iniciar sesión</span>
                    )}
                  </button>
                </form>

                <div className="mt-6 border-t border-[#E0DFDC] pt-5 text-center text-sm text-[#5E5E5E]">
                  ¿Todavía no te inscribiste?{' '}
                  <Link
                    to="/"
                    className="font-semibold text-[#0A66C2] transition-colors hover:underline"
                  >
                    Conocé el curso
                  </Link>
                </div>
              </>
            )}

            {mode === 'reset' && (
              <>
                <h1 className="text-2xl font-bold tracking-tight text-[#191919]">
                  Definir o recuperar contraseña
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-[#5E5E5E]">
                  Ingresá tu correo electrónico y te enviamos un enlace seguro para crear tu contraseña por primera vez o restablecerla.
                </p>

                <form onSubmit={handleResetSubmit} className="mt-6 space-y-4" noValidate>
                  <div>
                    <label
                      htmlFor="reset-email"
                      className="block text-sm font-semibold text-[#191919]"
                    >
                      Email
                    </label>
                    <input
                      id="reset-email"
                      type="email"
                      autoComplete="email"
                      required
                      disabled={submitting}
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="tu-email@ejemplo.com"
                      className="mt-1.5 block w-full rounded-lg border border-[#BDBCB8] bg-white px-4 py-3 text-sm text-[#191919] placeholder:text-[#767676] focus:border-[#0A66C2] focus:outline-none disabled:bg-[#F4F2EE] disabled:opacity-70"
                    />
                  </div>

                  {error && (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                      <span>{error}</span>
                    </div>
                  )}

                  {notice && (
                    <div
                      role="status"
                      className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#057642]" />
                      <span>{notice}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-[#0A66C2] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#004182] disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Enviando enlace...</span>
                      </>
                    ) : (
                      <span>Enviar enlace por email</span>
                    )}
                  </button>
                </form>

                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="mt-5 w-full text-center text-sm font-medium text-[#5E5E5E] transition-colors hover:text-[#191919]"
                >
                  Volver a iniciar sesión
                </button>
              </>
            )}

            {mode === 'update' && (
              <>
                <h1 className="text-2xl font-bold tracking-tight text-[#191919]">
                  Creá tu contraseña
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-[#5E5E5E]">
                  Elegí una contraseña para ingresar al campus de DoctaDataBI cuando quieras.
                </p>

                <form
                  onSubmit={handleUpdatePasswordSubmit}
                  className="mt-6 space-y-4"
                  noValidate
                >
                  <div>
                    <label
                      htmlFor="new-password"
                      className="block text-sm font-semibold text-[#191919]"
                    >
                      Nueva contraseña
                    </label>
                    <input
                      id="new-password"
                      type="password"
                      autoComplete="new-password"
                      required
                      disabled={submitting}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="Mínimo 6 caracteres"
                      className="mt-1.5 block w-full rounded-lg border border-[#BDBCB8] bg-white px-4 py-3 text-sm text-[#191919] placeholder:text-[#767676] focus:border-[#0A66C2] focus:outline-none disabled:bg-[#F4F2EE] disabled:opacity-70"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="confirm-password"
                      className="block text-sm font-semibold text-[#191919]"
                    >
                      Repetir contraseña
                    </label>
                    <input
                      id="confirm-password"
                      type="password"
                      autoComplete="new-password"
                      required
                      disabled={submitting}
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="Repetí la nueva contraseña"
                      className="mt-1.5 block w-full rounded-lg border border-[#BDBCB8] bg-white px-4 py-3 text-sm text-[#191919] placeholder:text-[#767676] focus:border-[#0A66C2] focus:outline-none disabled:bg-[#F4F2EE] disabled:opacity-70"
                    />
                  </div>

                  {error && (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                      <span>{error}</span>
                    </div>
                  )}

                  {notice && (
                    <div
                      role="status"
                      className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#057642]" />
                      <span>{notice}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-[#0A66C2] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#004182] disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Guardando...</span>
                      </>
                    ) : (
                      <span>Guardar contraseña y entrar</span>
                    )}
                  </button>
                </form>

                <button
                  type="button"
                  onClick={() => switchMode('reset')}
                  className="mt-5 w-full text-center text-sm font-medium text-[#5E5E5E] transition-colors hover:text-[#191919]"
                >
                  ¿Necesitás un enlace nuevo?
                </button>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
