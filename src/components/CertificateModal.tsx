import { useEffect, useMemo, useState } from 'react';
import { Award, Check, Copy, Download, X } from 'lucide-react';
import { BrandWordmark } from './BrandWordmark';

interface CertificateModalProps {
  open: boolean;
  userEmail: string;
  userId: string;
  totalLessons: number;
  onClose: () => void;
}

function getDefaultNameFromEmail(email: string): string {
  const local = email.split('@')[0] ?? '';
  if (!local) return '';
  return local
    .replace(/[._-]+/g, ' ')
    .replace(/\d+/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

function buildCertificateCode(userId: string, email: string): string {
  const seed = `${userId || email}-doctadatabi-sql`;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const code = (hash >>> 0).toString(36).toUpperCase().padStart(7, '0').slice(0, 7);
  return `DDB-${code}`;
}

function formatArgentineDate(date: Date): string {
  return new Intl.DateTimeFormat('es-AR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

function getNameStorageKey(email: string): string {
  return `doctadatabi_certificate_name_${email.trim().toLowerCase()}`;
}

function renderCertificateCanvas(params: {
  studentName: string;
  dateLabel: string;
  code: string;
  totalLessons: number;
}): HTMLCanvasElement {
  const { studentName, dateLabel, code, totalLessons } = params;
  const width = 1600;
  const height = 1131;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  // Clean crisp background
  ctx.fillStyle = '#F4F2EE';
  ctx.fillRect(0, 0, width, height);

  // Inner white sheet
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(56, 56, width - 112, height - 112);

  // Subtle corporate border
  ctx.strokeStyle = '#D6D4CF';
  ctx.lineWidth = 2;
  ctx.strokeRect(56, 56, width - 112, height - 112);

  // Top tricolor brand bar (slate -> corporate blue -> emerald)
  const barGrad = ctx.createLinearGradient(56, 0, width - 56, 0);
  barGrad.addColorStop(0, '#0F172A');
  barGrad.addColorStop(0.5, '#0A66C2');
  barGrad.addColorStop(1, '#057642');
  ctx.fillStyle = barGrad;
  ctx.fillRect(56, 56, width - 112, 16);

  // Subtle inner frame
  ctx.strokeStyle = '#E8E6E1';
  ctx.lineWidth = 2;
  ctx.strokeRect(92, 96, width - 184, height - 192);

  // DoctaDataBI fanned emblem centered at top
  const iconX = width / 2 - 166;
  const iconY = 152;
  const badgeSize = 62;
  const scale = badgeSize / 40;

  ctx.save();
  ctx.translate(iconX, iconY);
  ctx.scale(scale, scale);

  // Rounded dark navy badge
  ctx.fillStyle = '#0E1C2D';
  ctx.beginPath();
  ctx.roundRect(0, 0, 40, 40, 9);
  ctx.fill();

  const petals: Array<{
    angle: number;
    len: number;
    stops: Array<[number, string]>;
  }> = [
    {
      angle: 56,
      len: 21.2,
      stops: [
        [0, '#F59E0B'],
        [0.65, '#EA580C'],
        [1, '#C2410C'],
      ],
    },
    {
      angle: 38,
      len: 21.6,
      stops: [
        [0, '#FBBF24'],
        [0.55, '#F97316'],
        [1, '#DC2626'],
      ],
    },
    {
      angle: 19,
      len: 22.2,
      stops: [
        [0, '#FCD34D'],
        [0.5, '#FB923C'],
        [1, '#EA580C'],
      ],
    },
    {
      angle: 1,
      len: 23.0,
      stops: [
        [0, '#FDE047'],
        [0.38, '#F59E0B'],
        [0.78, '#F97316'],
        [1, '#DC2626'],
      ],
    },
  ];

  ctx.translate(29.8, 29.2);
  for (const petal of petals) {
    ctx.save();
    ctx.rotate((petal.angle * Math.PI) / 180);
    const grad = ctx.createLinearGradient(-petal.len, 0, 2.5, 7.2);
    for (const [offset, color] of petal.stops) {
      grad.addColorStop(offset, color);
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-petal.len, 0);
    ctx.bezierCurveTo(-petal.len + 1.2, 4.3, -17.2, 7.2, -11.6, 7.2);
    ctx.lineTo(-1.4, 7.2);
    ctx.bezierCurveTo(2.0, 7.2, 3.2, 4.4, 2.4, 1.2);
    ctx.bezierCurveTo(2.0, 0.2, 1.2, 0, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Multi-tone DoctaDataBI wordmark
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = '800 44px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  let cursorX = iconX + badgeSize + 18;
  const wordY = iconY + badgeSize / 2 + 2;

  ctx.fillStyle = '#0F172A';
  ctx.fillText('Docta', cursorX, wordY);
  cursorX += ctx.measureText('Docta').width;

  ctx.fillStyle = '#0A66C2';
  ctx.fillText('Data', cursorX, wordY);
  cursorX += ctx.measureText('Data').width;

  ctx.fillStyle = '#057642';
  ctx.fillText('BI', cursorX, wordY);

  // Subtitle eyebrow
  ctx.textAlign = 'center';
  ctx.fillStyle = '#0A66C2';
  ctx.font = '600 22px "DM Sans", system-ui, sans-serif';
  ctx.fillText('CERTIFICADO DE FINALIZACIÓN', width / 2, 290);

  // Intro line
  ctx.fillStyle = '#5E5E5E';
  ctx.font = '400 28px "DM Sans", system-ui, sans-serif';
  ctx.fillText('Se otorga el presente certificado a', width / 2, 385);

  // Student name
  ctx.fillStyle = '#0F172A';
  ctx.font = '700 68px "Plus Jakarta Sans", system-ui, sans-serif';
  const displayName = studentName.trim() || 'Alumno/a';
  const maxNameWidth = width - 320;
  let fittedFont = 68;
  while (ctx.measureText(displayName).width > maxNameWidth && fittedFont > 38) {
    fittedFont -= 4;
    ctx.font = `700 ${fittedFont}px "Plus Jakarta Sans", system-ui, sans-serif`;
  }
  ctx.fillText(displayName, width / 2, 480);

  // Underline under name
  const lineHalf = Math.min(440, Math.max(240, ctx.measureText(displayName).width / 2 + 40));
  ctx.strokeStyle = '#0A66C2';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(width / 2 - lineHalf, 534);
  ctx.lineTo(width / 2 + lineHalf, 534);
  ctx.stroke();

  // Course completion prose
  ctx.fillStyle = '#4B4B4B';
  ctx.font = '400 26px "DM Sans", system-ui, sans-serif';
  ctx.fillText('por haber completado satisfactoriamente el 100% del curso', width / 2, 610);

  ctx.fillStyle = '#0F172A';
  ctx.font = '700 40px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('SQL desde cero en 10 módulos', width / 2, 676);

  ctx.fillStyle = '#5E5E5E';
  ctx.font = '400 22px "DM Sans", system-ui, sans-serif';
  ctx.fillText(
    `${totalLessons} clases completadas · Ejercicios prácticos · Proyecto aplicado para portafolio`,
    width / 2,
    732
  );

  // Divider above footer metadata
  ctx.strokeStyle = '#E0DFDC';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(180, 845);
  ctx.lineTo(width - 180, 845);
  ctx.stroke();

  // Footer columns
  const footerY = 910;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#5E5E5E';
  ctx.font = '500 18px "DM Sans", system-ui, sans-serif';
  ctx.fillText('Fecha de emisión', 180, footerY - 22);
  ctx.fillStyle = '#0F172A';
  ctx.font = '600 24px "DM Sans", system-ui, sans-serif';
  ctx.fillText(dateLabel, 180, footerY + 12);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#5E5E5E';
  ctx.font = '500 18px "DM Sans", system-ui, sans-serif';
  ctx.fillText('Emitido por', width / 2, footerY - 22);
  ctx.fillStyle = '#057642';
  ctx.font = '700 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('DoctaDataBI', width / 2, footerY + 12);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#5E5E5E';
  ctx.font = '500 18px "DM Sans", system-ui, sans-serif';
  ctx.fillText('Código de certificado', width - 180, footerY - 22);
  ctx.fillStyle = '#0F172A';
  ctx.font = '600 24px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText(code, width - 180, footerY + 12);

  return canvas;
}

export function CertificateModal({
  open,
  userEmail,
  userId,
  totalLessons,
  onClose,
}: CertificateModalProps) {
  const [studentName, setStudentName] = useState('');
  const [copied, setCopied] = useState(false);

  const certificateCode = useMemo(
    () => buildCertificateCode(userId, userEmail),
    [userId, userEmail]
  );

  const dateLabel = useMemo(() => formatArgentineDate(new Date()), []);

  useEffect(() => {
    if (!open) return;
    let saved = '';
    try {
      saved = localStorage.getItem(getNameStorageKey(userEmail)) ?? '';
    } catch {
      saved = '';
    }
    setStudentName(saved || getDefaultNameFromEmail(userEmail));
    setCopied(false);
  }, [open, userEmail]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  function handleNameChange(value: string) {
    setStudentName(value);
    try {
      localStorage.setItem(getNameStorageKey(userEmail), value);
    } catch {
      // Ignore storage quota restrictions
    }
  }

  function handleDownloadPng() {
    const cleanName = studentName.trim() || getDefaultNameFromEmail(userEmail) || 'Alumno';
    const canvas = renderCertificateCanvas({
      studentName: cleanName,
      dateLabel,
      code: certificateCode,
      totalLessons,
    });
    const link = document.createElement('a');
    const safeSlug = cleanName
      .toLowerCase()
      .replace(/[^a-z0-9áéíóúñ]+/gi, '-')
      .replace(/^-+|-+$/g, '');
    link.download = `certificado-doctadatabi-${safeSlug || 'sql'}.png`;
    link.href = canvas.toDataURL('image/png');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  async function handleCopyCode() {
    try {
      await navigator.clipboard.writeText(certificateCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#191919]/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="certificate-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-[#E0DFDC] bg-white p-6 text-[#191919] shadow-2xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#057642]">
              <Award className="h-4 w-4" />
              <span>Curso completado al 100%</span>
            </div>
            <h2
              id="certificate-modal-title"
              className="mt-1 text-2xl font-bold tracking-tight text-[#0F172A]"
            >
              Tu certificado de DoctaDataBI
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar certificado"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#5E5E5E] transition-colors hover:bg-[#F4F2EE] hover:text-[#191919]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5">
          <label
            htmlFor="certificate-student-name"
            className="block text-sm font-semibold text-[#191919]"
          >
            Nombre y apellido como querés que figure
          </label>
          <input
            id="certificate-student-name"
            type="text"
            value={studentName}
            onChange={(e) => handleNameChange(e.target.value)}
            placeholder="Ej: Lucía Martínez"
            maxLength={60}
            className="mt-1.5 block w-full rounded-lg border border-[#BDBCB8] bg-white px-4 py-2.5 text-sm text-[#191919] placeholder:text-[#767676] focus:border-[#0A66C2] focus:outline-none"
          />
        </div>

        {/* Live Certificate Preview */}
        <div className="mt-6 overflow-hidden rounded-lg border border-[#D6D4CF] bg-white shadow-sm">
          <div className="h-2 w-full bg-gradient-to-r from-[#0F172A] via-[#0A66C2] to-[#057642]" />
          <div className="p-6 text-center sm:p-8">
            <div className="flex justify-center">
              <BrandWordmark size="md" />
            </div>

            <p className="mt-4 text-xs font-semibold tracking-[0.14em] text-[#0A66C2]">
              CERTIFICADO DE FINALIZACIÓN
            </p>
            <p className="mt-3 text-sm text-[#5E5E5E]">
              Se otorga el presente certificado a
            </p>
            <p className="mt-1.5 font-display text-2xl font-bold text-[#0F172A] sm:text-3xl">
              {studentName.trim() || 'Tu Nombre y Apellido'}
            </p>
            <div className="mx-auto mt-2.5 h-0.5 w-48 bg-[#0A66C2]" />

            <p className="mt-4 text-sm text-[#4B4B4B]">
              por haber completado el 100% del curso{' '}
              <span className="font-bold text-[#0F172A]">
                SQL desde cero en 10 módulos
              </span>
            </p>
            <p className="mt-1 text-xs text-[#5E5E5E] tabular-nums">
              {totalLessons} clases completadas · Ejercicios prácticos · Proyecto aplicado
            </p>

            <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[#E0DFDC] pt-4 text-xs sm:grid-cols-3">
              <div className="sm:text-left">
                <p className="text-[#5E5E5E]">Fecha de emisión</p>
                <p className="mt-0.5 font-semibold text-[#0F172A]">{dateLabel}</p>
              </div>
              <div className="sm:text-center">
                <p className="text-[#5E5E5E]">Emitido por</p>
                <p className="mt-0.5 font-semibold text-[#057642]">DoctaDataBI</p>
              </div>
              <div className="sm:text-right">
                <p className="text-[#5E5E5E]">Código</p>
                <p className="mt-0.5 font-mono font-semibold text-[#0F172A]">
                  {certificateCode}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={() => void handleCopyCode()}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-[#BDBCB8] bg-white px-4 py-2.5 text-sm font-medium text-[#191919] transition-colors hover:bg-[#F4F2EE]"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-[#057642]" />
                <span>Código copiado</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                <span>Copiar código ({certificateCode})</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadPng}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0A66C2] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#004182]"
          >
            <Download className="h-4 w-4" />
            <span>Descargar certificado (PNG)</span>
          </button>
        </div>
      </div>
    </div>
  );
}
