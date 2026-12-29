import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, Loader2, ShieldCheck, X } from 'lucide-react';
import { isSafeHttpUrl, isValidEmail } from '../lib/lessons';
import { LANDING_CONFIG, formatARS } from '../config/landing';

const CHECKOUT_ENDPOINT =
  import.meta.env.VITE_CHECKOUT_FUNCTION_URL?.trim() || '/api/checkout';

interface CheckoutModalProps {
  open: boolean;
  initialEmail?: string;
  onClose: () => void;
}

interface CheckoutResponse {
  init_point?: string;
  sandbox_init_point?: string;
  mode?: 'production' | 'sandbox';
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
      const response = await fetch(CHECKOUT_ENDPOINT, {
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

      const useSandbox = payload.mode === 'sandbox';
      const redirectUrl = useSandbox
        ? payload.sandbox_init_point
        : payload.init_point;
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#191919]/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        className="w-full max-w-md rounded-xl border border-[#E0DFDC] bg-white p-6 text-[#191919] shadow-xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#057642]">
              Pago único · Acceso de por vida
            </p>
            <h2
              id="checkout-modal-title"
              className="mt-1.5 text-2xl font-bold tracking-tight text-[#191919]"
            >
              Inscripción al curso SQL
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Cerrar ventana de compra"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#5E5E5E] transition-colors hover:bg-[#F4F2EE] hover:text-[#191919] disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 flex items-baseline justify-between border-y border-[#E0DFDC] py-4">
          <span className="text-sm text-[#4B4B4B]">
            Curso completo ({LANDING_CONFIG.course.modulesCount} módulos · 90% práctico)
          </span>
          <span className="font-mono text-xl font-semibold text-[#191919] tabular-nums">
            {formatARS(LANDING_CONFIG.course.priceARS)} {LANDING_CONFIG.course.currency}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label
              htmlFor="checkout-email"
              className="block text-sm font-semibold text-[#191919]"
            >
              Tu correo electrónico
            </label>
            <p className="mt-1 text-xs leading-relaxed text-[#5E5E5E]">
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
              className="mt-3 block w-full rounded-lg border border-[#BDBCB8] bg-white px-4 py-3 text-sm text-[#191919] placeholder:text-[#767676] transition-colors focus:border-[#0A66C2] focus:outline-none disabled:bg-[#F4F2EE] disabled:opacity-70"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#0A66C2] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#004182] disabled:cursor-not-allowed disabled:opacity-70"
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

        <div className="mt-5 flex items-center justify-center gap-2 text-xs text-[#5E5E5E]">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#057642]" />
          <span>Procesado de forma segura mediante Mercado Pago</span>
        </div>
      </div>
    </div>
  );
}
