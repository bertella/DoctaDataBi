import { useState } from 'react';
import { LANDING_CONFIG, getVisibleModules, isConfigured } from '../../config/landing';
import { trackEvent } from '../../lib/analytics';
import { Accordion, type AccordionEntry } from './Accordion';

export function Curriculum() {
  const modules = getVisibleModules();
  const [expandedIds, setExpandedIds] = useState<string[]>(() =>
    modules.length > 0 ? [`mod-${modules[0].number}`] : []
  );

  if (modules.length === 0) return null;

  const { course } = LANDING_CONFIG;
  const allExpanded = expandedIds.length === modules.length;

  function handleToggle(id: string) {
    setExpandedIds((prev) => {
      const opening = !prev.includes(id);
      if (opening) {
        trackEvent('module_open', { module_id: id });
        return [...prev, id];
      }
      return prev.filter((item) => item !== id);
    });
  }

  function handleToggleAll() {
    if (allExpanded) {
      setExpandedIds([]);
    } else {
      setExpandedIds(modules.map((mod) => `mod-${mod.number}`));
    }
  }

  const summaryParts: string[] = [`${modules.length} módulos`];
  if (isConfigured(course.totalVideoHours)) {
    summaryParts.push(`${course.totalVideoHours} h de video`);
  }
  if (isConfigured(course.totalExercises)) {
    summaryParts.push(`${course.totalExercises} ejercicios`);
  }

  const entries: AccordionEntry[] = modules.map((mod) => {
    const validLessons = mod.lessons.filter(isConfigured);
    return {
      id: `mod-${mod.number}`,
      title: (
        <span className="flex items-baseline gap-2.5">
          <span className="font-mono text-xs font-semibold text-[#0A66C2] tabular-nums">
            {String(mod.number).padStart(2, '0')}
          </span>
          <span>{mod.title}</span>
        </span>
      ),
      meta: isConfigured(mod.duration) ? mod.duration : undefined,
      content: (
        <div className="space-y-3">
          {isConfigured(mod.description) && (
            <p className="text-[#3D3D3D]">{mod.description}</p>
          )}
          {validLessons.length > 0 && (
            <ul className="space-y-1.5 pl-4 text-[#4B4B4B] list-disc">
              {validLessons.map((lesson, idx) => (
                <li key={idx}>{lesson}</li>
              ))}
            </ul>
          )}
        </div>
      ),
    };
  });

  return (
    <section
      id="temario"
      className="scroll-mt-20 rounded-xl border border-[#E0DFDC] bg-white p-6 sm:p-8 lg:p-10"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-[#0A66C2]">Temario completo</p>
          <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
            Todo lo que vas a aprender, paso a paso
          </h2>
          <p className="mt-1.5 font-mono text-xs text-[#5E5E5E] tabular-nums sm:text-sm">
            {summaryParts.join(' · ')}
          </p>
        </div>

        <button
          type="button"
          onClick={handleToggleAll}
          className="self-start text-sm font-semibold text-[#0A66C2] underline-offset-4 transition-colors hover:text-[#004182] hover:underline sm:self-auto whitespace-nowrap"
        >
          {allExpanded ? 'Contraer todos' : 'Expandir todos'}
        </button>
      </div>

      <div className="mt-6">
        <Accordion
          entries={entries}
          expandedIds={expandedIds}
          onToggle={handleToggle}
          idPrefix="curriculum"
        />
      </div>

      <div className="mt-6 flex justify-start sm:justify-end">
        <a
          href="#precio"
          className="inline-flex items-center justify-center rounded-full border border-[#0A66C2] bg-white px-6 py-2.5 text-sm font-semibold text-[#0A66C2] transition-colors hover:bg-[#EAF3FC] whitespace-nowrap"
        >
          Ver precio y empezar
        </a>
      </div>
    </section>
  );
}
