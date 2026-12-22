import { Check } from 'lucide-react';
import { LANDING_CONFIG, isConfigured } from '../../config/landing';

export function Audience() {
  const { audience, course } = LANDING_CONFIG;
  const showPrerequisites = isConfigured(course.prerequisites);

  return (
    <section
      id="para-quien-es"
      className="scroll-mt-20 rounded-xl border border-[#E0DFDC] bg-white p-6 sm:p-8 lg:p-10"
    >
      <div className="max-w-2xl">
        <p className="text-sm font-semibold text-[#0A66C2]">¿Es para vos?</p>
        <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
          Pensado para quienes quieren resultados concretos con datos
        </h2>
      </div>

      <div className="mt-7 grid gap-6 border-t border-[#E0DFDC] pt-7 md:grid-cols-3 md:gap-8">
        {audience.map((profile) => (
          <div key={profile.id} className="flex items-start gap-3">
            <span
              className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#EAF3FC] text-[#0A66C2]"
              aria-hidden="true"
            >
              <Check className="h-3.5 w-3.5 stroke-[2.5]" />
            </span>
            <div>
              <h3 className="text-base font-bold leading-snug text-[#0F172A]">
                {profile.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#5E5E5E]">
                {profile.description}
              </p>
            </div>
          </div>
        ))}
      </div>

      {showPrerequisites && (
        <p className="mt-6 border-t border-[#ECEBE7] pt-4 text-sm text-[#5E5E5E]">
          <span className="font-semibold text-[#191919]">Requisitos previos:</span>{' '}
          {course.prerequisites}
        </p>
      )}
    </section>
  );
}
