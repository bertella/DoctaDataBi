import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Phone,
  ShieldCheck,
  X,
} from 'lucide-react';
import { DEMO_FUNCTION_URL } from '../lib/supabase';
import {
  COURSE_SLUG,
  isValidEmail,
  isValidPhone,
  normalizePhone,
} from '../lib/lessons';

interface DemoSignupResponse {
  error?: string;
  message?: string;
}

export interface DemoAccessFormProps {
  initialEmail?: string;
  initialPhone?: string;
  onSuccess?: (payload: { email: string; phone: string }) => void;
  submitLabel?: string;
}

export function DemoAccessForm({
  initialEmail = '',
  initialPhone = '',
  onSuccess,
  submitLabel = 'Solicitar acceso demo',
}: DemoAccessFormProps) {
  const [email, setEmail] = useState(initialEmail);
  const [phone, setPhone] = useState(initialPhone);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccessMessage(null);

    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = normalizePhone(phone);

    if (!isValidEmail(cleanEmail)) {
      setError('Ingresá un correo electrónico válido para activar tu demo.');
      return;
    }

    if (!isValidPhone(cleanPhone)) {
      setError(
        'Ingresá un número de teléfono o WhatsApp válido (entre 8 y 15 dígitos).'
      );
      return;
    }

    if (!DEMO_FUNCTION_URL) {
      setError(
        'Falta configurar la URL de alta de demo (VITE_DEMO_FUNCTION_URL) en las variables de entorno.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(DEMO_FUNCTION_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: cleanEmail,
          phone: cleanPhone,
          course_slug: COURSE_SLUG,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as DemoSignupResponse;

      if (!response.ok) {
        throw new Error(
          payload.error ||
            payload.message ||
            'No pudimos activar tu acceso demo en este momento. Intentá nuevamente.'
        );
      }

      setSuccessMessage(
        payload.message ||
          '¡Listo! Revisá tu email para definir tu contraseña e ingresar al campus demo.'
      );
      onSuccess?.({ email: cleanEmail, phone: cleanPhone });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Ocurrió un error al enviar tu solicitud. Intentá nuevamente.';
      setError(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div>
        <label
          htmlFor="demo-email"
          className="block text-sm font-semibold text-[#191919]"
        >
          Tu correo electrónico
        </label>
        <input
          id="demo-email"
          name="email"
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
          className="mt-1.5 block w-full rounded-lg border border-[#BDBCB8] bg-white px-4 py-3 text-sm text-[#191919] placeholder:text-[#767676] transition-colors focus:border-[#0A66C2] focus:outline-none disabled:bg-[#F4F2EE] disabled:opacity-70"
        />
      </div>

      <div>
        <label
          htmlFor="demo-phone"
          className="block text-sm font-semibold text-[#191919]"
        >
          Teléfono / WhatsApp <span className="text-rose-600">*</span>
        </label>
        <p className="mt-1 text-xs leading-relaxed text-[#5E5E5E]">
          Lo usamos por si necesitás ayuda para ingresar o consultar dudas durante tu prueba.
        </p>
        <div className="relative mt-1.5">
          <Phone
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5E5E5E]"
            aria-hidden="true"
          />
          <input
            id="demo-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            required
            disabled={submitting}
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              if (error) setError(null);
            }}
            placeholder="+54 9 351 123 4567"
            className="block w-full rounded-lg border border-[#BDBCB8] bg-white py-3 pl-10 pr-4 text-sm text-[#191919] placeholder:text-[#767676] transition-colors focus:border-[#0A66C2] focus:outline-none disabled:bg-[#F4F2EE] disabled:opacity-70"
          />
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

      {successMessage && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#057642]" />
          <span>{successMessage}</span>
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
            <span>Activando tu demo...</span>
          </>
        ) : (
          <>
            <span>{submitLabel}</span>
            <ArrowRight className="h-4 w-4" />
          </>
        )}
      </button>

      <div className="flex items-center justify-center gap-2 pt-1 text-xs text-[#5E5E5E]">
        <ShieldCheck className="h-4 w-4 shrink-0 text-[#057642]" aria-hidden="true" />
        <span>Acceso temporal sin tarjeta de crédito</span>
      </div>
    </form>
  );
}

interface DemoAccessModalProps {
  open: boolean;
  initialEmail?: string;
  initialPhone?: string;
  onClose: () => void;
}

export function DemoAccessModal({
  open,
  initialEmail = '',
  initialPhone = '',
  onClose,
}: DemoAccessModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#191919]/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="demo-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl border border-[#E0DFDC] bg-white p-6 text-[#191919] shadow-xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#057642]">
              Prueba gratuita · Acceso limitado
            </p>
            <h2
              id="demo-modal-title"
              className="mt-1.5 text-2xl font-bold tracking-tight text-[#191919]"
            >
              Probá el campus demo
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana de demo"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#5E5E5E] transition-colors hover:bg-[#F4F2EE] hover:text-[#191919]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-[#5E5E5E]">
          Completá tus datos para recibir acceso temporal a las clases habilitadas del curso de SQL.
        </p>

        <div className="mt-6">
          <DemoAccessForm
            initialEmail={initialEmail}
            initialPhone={initialPhone}
          />
        </div>
      </div>
    </div>
  );
}
