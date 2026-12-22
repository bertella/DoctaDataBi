import {
  Award,
  BarChart3,
  Briefcase,
  Code2,
  Infinity as InfinityIcon,
  type LucideIcon,
} from 'lucide-react';
import { LANDING_CONFIG, type FeatureHighlight } from '../../config/landing';

const ICON_MAP: Record<FeatureHighlight['iconKey'], { Icon: LucideIcon; accent: string }> = {
  code: { Icon: Code2, accent: 'text-[#0A66C2] bg-[#EAF3FC]' },
  briefcase: { Icon: Briefcase, accent: 'text-[#057642] bg-emerald-50' },
  chart: { Icon: BarChart3, accent: 'text-[#0F172A] bg-slate-100' },
  infinity: { Icon: InfinityIcon, accent: 'text-[#0A66C2] bg-[#EAF3FC]' },
  award: { Icon: Award, accent: 'text-[#057642] bg-emerald-50' },
};

export function Features() {
  return (
    <section
      id="que-incluye"
      className="scroll-mt-20 rounded-xl border border-[#E0DFDC] bg-white p-6 sm:p-8 lg:p-10"
    >
      <div className="max-w-2xl">
        <p className="text-sm font-semibold text-[#0A66C2]">Qué incluye el curso</p>
        <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
          Más que videos: práctica real para aplicar en tu trabajo
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#5E5E5E] sm:text-base">
          Cada módulo está diseñado para que termines sabiendo resolver consultas reales de
          negocio y con material concreto para mostrar.
        </p>
      </div>

      <div className="mt-8 grid gap-x-8 gap-y-7 border-t border-[#E0DFDC] pt-8 md:grid-cols-2">
        {LANDING_CONFIG.features.map((item) => {
          const { Icon, accent } = ICON_MAP[item.iconKey];
          const spanClass = item.spanFull
            ? 'md:col-span-2 md:border-t md:border-[#ECEBE7] md:pt-7'
            : '';
          return (
            <div key={item.id} className={`flex items-start gap-4 ${spanClass}`}>
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${accent}`}
                aria-hidden="true"
              >
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-bold text-[#0F172A]">{item.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#5E5E5E]">
                  {item.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
