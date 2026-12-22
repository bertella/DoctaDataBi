import { useState } from 'react';
import { getVisibleFaq } from '../../config/landing';
import { trackEvent } from '../../lib/analytics';
import { Accordion, type AccordionEntry } from './Accordion';

export function Faq() {
  const faqItems = getVisibleFaq();
  const [expandedIds, setExpandedIds] = useState<string[]>([]);

  if (faqItems.length === 0) return null;

  function handleToggle(id: string) {
    setExpandedIds((prev) => {
      const opening = !prev.includes(id);
      if (opening) {
        const found = faqItems.find((item) => item.id === id);
        trackEvent('faq_open', {
          faq_id: id,
          question: found?.question,
        });
        return [...prev, id];
      }
      return prev.filter((item) => item !== id);
    });
  }

  const entries: AccordionEntry[] = faqItems.map((item) => ({
    id: item.id,
    title: item.question,
    content: <p>{item.answer}</p>,
  }));

  return (
    <section
      id="faq"
      className="scroll-mt-20 rounded-xl border border-[#E0DFDC] bg-white p-6 sm:p-8 lg:p-10"
    >
      <div className="max-w-2xl">
        <p className="text-sm font-semibold text-[#0A66C2]">Preguntas frecuentes</p>
        <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
          Antes de inscribirte
        </h2>
      </div>

      <div className="mt-6">
        <Accordion
          entries={entries}
          expandedIds={expandedIds}
          onToggle={handleToggle}
          idPrefix="faq"
        />
      </div>
    </section>
  );
}
