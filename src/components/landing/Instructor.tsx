import { CheckCircle2, ExternalLink } from 'lucide-react';
import { LANDING_CONFIG, isConfigured, isInstructorVisible } from '../../config/landing';

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function Instructor() {
  if (!isInstructorVisible()) return null;

  const { instructor } = LANDING_CONFIG;
  const hasPhoto = isConfigured(instructor.photoUrl);
  const hasLinkedIn = isConfigured(instructor.linkedinUrl);
  const credentials = instructor.credentials.filter(isConfigured);

  return (
    <section
      id="instructor"
      className="scroll-mt-20 rounded-xl border border-[#E0DFDC] bg-white p-6 sm:p-8 lg:p-10"
    >
      <div className="grid items-center gap-8 md:grid-cols-12">
        <div className="flex justify-center md:col-span-4 md:justify-start">
          {hasPhoto ? (
            <img
              src={instructor.photoUrl}
              alt={`Foto de ${instructor.name}`}
              loading="lazy"
              decoding="async"
              width={260}
              height={260}
              className="h-52 w-52 rounded-xl border border-[#E0DFDC] object-cover object-top sm:h-60 sm:w-60"
            />
          ) : (
            <div
              className="flex h-48 w-48 items-center justify-center rounded-xl border border-[#E0DFDC] bg-[#0F172A] font-display text-4xl font-bold tracking-tight text-white sm:h-56 sm:w-56"
              aria-hidden="true"
            >
              {getInitials(instructor.name)}
            </div>
          )}
        </div>

        <div className="md:col-span-8">
          <p className="text-sm font-semibold text-[#0A66C2]">Quién dicta el curso</p>
          <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
            {instructor.name}
          </h2>
          {isConfigured(instructor.role) && (
            <p className="mt-1 text-sm font-medium text-[#5E5E5E]">{instructor.role}</p>
          )}
          <p className="mt-4 text-sm leading-relaxed text-[#3D3D3D] sm:text-base">
            {instructor.bio}
          </p>

          {credentials.length > 0 && (
            <ul className="mt-5 grid gap-2.5 text-sm text-[#3D3D3D] sm:grid-cols-2">
              {credentials.map((cred, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#057642]"
                    aria-hidden="true"
                  />
                  <span>{cred}</span>
                </li>
              ))}
            </ul>
          )}

          {hasLinkedIn && (
            <a
              href={instructor.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0A66C2] underline-offset-4 transition-colors hover:text-[#004182] hover:underline"
            >
              <span>Ver perfil en LinkedIn</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
