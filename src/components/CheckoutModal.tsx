import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, Loader2, ShieldCheck, X } from 'lucide-react';
import { CHECKOUT_FUNCTION_URL } from '../lib/supabase';
import { isSafeHttpUrl, isValidEmail } from '../lib/lessons';

interface CheckoutModalProps {
  open: boolean;
  initialEmail?: string;
  onClose: () => void;
}

interface CheckoutResponse {
  init_point?: string;
  sandbox_init_point?: string;
  error?: string;
  message?: string;
}

export function CheckoutModal({
  open,
  initialEmail = '',
  onClose,
}: CheckoutModalProps) {
  const [email, setEmail] = useState(initialEmail);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setEmail(initialEmail);
      setError(null);
      setSubmitting(false);
    }
  }, [open, initialEmail]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, submitting, onClose]);

  if (!open) return null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!isValidEmail(trimmedEmail)) {
      setError('Ingresá un correo electrónico válido para enviarte tu acceso.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(CHECKOUT_FUNCTION_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: trimmedEmail }),
      });

      const payload = (await response.json().catch(() => ({}))) as CheckoutResponse;

      if (!response.ok) {
        throw new Error(
          payload.error ||
            payload.message ||
            'No pudimos generar el link de pago. Intentá nuevamente.'
        );
      }

      const redirectUrl = payload.sandbox_init_point || payload.init_point;
      if (!redirectUrl || !isSafeHttpUrl(redirectUrl)) {
        throw new Error(
          'El servicio de pago no devolvió una URL válida. Probá de nuevo en unos segundos.'
        );
      }

      window.location.href = redirectUrl;
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Ocurrió un error al conectar con Mercado Pago. Intentá nuevamente.';
      setError(message);
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040812]/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        className="w-full max-w-md rounded-xl border border-slate-800 bg-[#111827] p-6 sm:p-8 text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-emerald-400">
              Pago único · Acceso de por vida
            </p>
            <h2
              id="checkout-modal-title"
              className="mt-1.5 text-2xl font-bold tracking-tight text-white"
            >
              Inscripción al curso SQL
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Cerrar ventana de compra"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-800 hover:text-white disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 flex items-baseline justify-between border-y border-slate-800/90 py-4">
          <span className="text-sm text-slate-300">Curso completo (10 módulos)</span>
          <span className="font-mono text-xl font-semibold text-white tabular-nums">
            $15.000 ARS
          </span>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label
              htmlFor="checkout-email"
              className="block text-sm font-medium text-slate-200"
            >
              Tu correo electrónico
            </label>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              A este email te vamos a enviar la invitación para activar tu cuenta en el campus apenas se acredite el pago.
            </p>
            <input
              id="checkout-email"
              name="email"
              type="email"
              autoComplete="email"
              autoFocus
              required
              disabled={submitting}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError(null);
              }}
              placeholder="tu-email@ejemplo.com"
              className="mt-3 block w-full rounded-lg border border-slate-700 bg-[#0B1120] px-4 py-3 text-sm text-white placeholder:text-slate-500 transition-colors focus:border-indigo-500 focus:outline-none disabled:opacity-60"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Redirigiendo a Mercado Pago...</span>
              </>
            ) : (
              <>
                <span>Continuar al pago</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-5 flex items-center justify-center gap-2 text-xs text-slate-400">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>Procesado de forma segura mediante Mercado Pago</span>
        </div>
      </div>
    </div>
  );
}
