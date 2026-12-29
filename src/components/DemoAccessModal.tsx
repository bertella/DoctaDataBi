import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  X,
} from 'lucide-react';
import { isValidEmail, isValidPhone } from '../lib/lessons';

interface CountryCodeOption {
  iso: string;
  flag: string;
  dialCode: string;
  name: string;
  placeholder: string;
}

const COUNTRY_CODES: CountryCodeOption[] = [
  { iso: 'AR', flag: '🇦🇷', dialCode: '+54', name: 'Argentina', placeholder: '9 351 123 4567' },
  { iso: 'MX', flag: '🇲🇽', dialCode: '+52', name: 'México', placeholder: '55 1234 5678' },
  { iso: 'CL', flag: '🇨🇱', dialCode: '+56', name: 'Chile', placeholder: '9 1234 5678' },
  { iso: 'UY', flag: '🇺🇾', dialCode: '+598', name: 'Uruguay', placeholder: '99 123 456' },
  { iso: 'CO', flag: '🇨🇴', dialCode: '+57', name: 'Colombia', placeholder: '300 123 4567' },
  { iso: 'PE', flag: '🇵🇪', dialCode: '+51', name: 'Perú', placeholder: '912 345 678' },
  { iso: 'PY', flag: '🇵🇾', dialCode: '+595', name: 'Paraguay', placeholder: '981 123 456' },
  { iso: 'BO', flag: '🇧🇴', dialCode: '+591', name: 'Bolivia', placeholder: '7123 4567' },
  { iso: 'EC', flag: '🇪🇨', dialCode: '+593', name: 'Ecuador', placeholder: '99 123 4567' },
  { iso: 'VE', flag: '🇻🇪', dialCode: '+58', name: 'Venezuela', placeholder: '412 123 4567' },
  { iso: 'ES', flag: '🇪🇸', dialCode: '+34', name: 'España', placeholder: '612 345 678' },
  { iso: 'BR', flag: '🇧🇷', dialCode: '+55', name: 'Brasil', placeholder: '11 91234 5678' },
  { iso: 'US', flag: '🇺🇸', dialCode: '+1', name: 'Estados Unidos', placeholder: '305 123 4567' },
  { iso: 'CA', flag: '🇨🇦', dialCode: '+1', name: 'Canadá', placeholder: '416 123 4567' },
  { iso: 'CR', flag: '🇨🇷', dialCode: '+506', name: 'Costa Rica', placeholder: '8123 4567' },
  { iso: 'PA', flag: '🇵🇦', dialCode: '+507', name: 'Panamá', placeholder: '6123 4567' },
  { iso: 'GT', flag: '🇬🇹', dialCode: '+502', name: 'Guatemala', placeholder: '5123 4567' },
  { iso: 'SV', flag: '🇸🇻', dialCode: '+503', name: 'El Salvador', placeholder: '7123 4567' },
  { iso: 'HN', flag: '🇭🇳', dialCode: '+504', name: 'Honduras', placeholder: '9123 4567' },
  { iso: 'NI', flag: '🇳🇮', dialCode: '+505', name: 'Nicaragua', placeholder: '8123 4567' },
  { iso: 'DO', flag: '🇩🇴', dialCode: '+1809', name: 'República Dominicana', placeholder: '555 1234' },
  { iso: 'CU', flag: '🇨🇺', dialCode: '+53', name: 'Cuba', placeholder: '5 123 4567' },
  { iso: 'PT', flag: '🇵🇹', dialCode: '+351', name: 'Portugal', placeholder: '912 345 678' },
  { iso: 'IT', flag: '🇮🇹', dialCode: '+39', name: 'Italia', placeholder: '312 345 6789' },
  { iso: 'FR', flag: '🇫🇷', dialCode: '+33', name: 'Francia', placeholder: '6 12 34 56 78' },
  { iso: 'DE', flag: '🇩🇪', dialCode: '+49', name: 'Alemania', placeholder: '151 12345678' },
  { iso: 'GB', flag: '🇬🇧', dialCode: '+44', name: 'Reino Unido', placeholder: '7700 900123' },
];

function formatInternationalPhone(dialCode: string, rawInput: string): string {
  const trimmed = rawInput.trim();
  const dialDigits = dialCode.replace(/\D/g, '');
  let localDigits = trimmed.replace(/\D/g, '');

  // If the user pasted a full number including "+<dialCode>", avoid duplicating the prefix.
  if (trimmed.startsWith('+') && localDigits.startsWith(dialDigits)) {
    localDigits = localDigits.slice(dialDigits.length);
  }

  return localDigits ? `${dialCode}${localDigits}` : '';
}

interface DemoSignupResponse {
  ok?: boolean;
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
  submitLabel = 'Solicitar acceso demo (48 h)',
}: DemoAccessFormProps) {
  const [email, setEmail] = useState(initialEmail);
  const [countryIso, setCountryIso] = useState('AR');
  const [phone, setPhone] = useState(initialPhone);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const selectedCountry =
    COUNTRY_CODES.find((country) => country.iso === countryIso) ??
    COUNTRY_CODES[0];

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccessMessage(null);

    const cleanEmail = email.trim().toLowerCase();
    const formattedPhone = formatInternationalPhone(
      selectedCountry.dialCode,
      phone
    );

    if (!isValidEmail(cleanEmail)) {
      setError('Ingresá un correo electrónico válido para activar tu demo.');
      return;
    }

    if (!formattedPhone || !isValidPhone(formattedPhone)) {
      setError(
        'Ingresá un número de teléfono o WhatsApp válido (entre 8 y 15 dígitos).'
      );
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/demo', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: cleanEmail,
          phone: formattedPhone,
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
          'Revisá tu correo, te enviamos tu acceso por 48 horas'
      );
      onSuccess?.({ email: cleanEmail, phone: formattedPhone });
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
        <div className="mt-1.5 flex items-stretch gap-2">
          <select
            id="demo-country-code"
            name="countryCode"
            aria-label="Código de país"
            disabled={submitting}
            value={countryIso}
            onChange={(e) => {
              setCountryIso(e.target.value);
              if (error) setError(null);
            }}
            className="w-[126px] shrink-0 rounded-lg border border-[#BDBCB8] bg-white px-2.5 py-3 text-sm font-medium text-[#191919] transition-colors focus:border-[#0A66C2] focus:outline-none disabled:bg-[#F4F2EE] disabled:opacity-70 sm:w-[134px]"
          >
            {COUNTRY_CODES.map((country) => (
              <option key={country.iso} value={country.iso} title={country.name}>
                {country.flag} {country.iso} {country.dialCode}
              </option>
            ))}
          </select>

          <input
            id="demo-phone"
            name="phone"
            type="tel"
            autoComplete="tel-national"
            inputMode="tel"
            required
            disabled={submitting}
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              if (error) setError(null);
            }}
            placeholder={selectedCountry.placeholder}
            className="block min-w-0 flex-1 rounded-lg border border-[#BDBCB8] bg-white px-4 py-3 text-sm text-[#191919] placeholder:text-[#767676] transition-colors focus:border-[#0A66C2] focus:outline-none disabled:bg-[#F4F2EE] disabled:opacity-70"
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
