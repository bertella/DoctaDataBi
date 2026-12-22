import { useRef, type KeyboardEvent, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

export interface AccordionEntry {
  id: string;
  title: ReactNode;
  meta?: ReactNode;
  content: ReactNode;
}

interface AccordionProps {
  entries: AccordionEntry[];
  expandedIds: string[];
  onToggle: (id: string) => void;
  idPrefix: string;
  className?: string;
}

export function Accordion({
  entries,
  expandedIds,
  onToggle,
  idPrefix,
  className = '',
}: AccordionProps) {
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const count = entries.length;
    if (count === 0) return;

    let nextIndex: number | null = null;
    if (event.key === 'ArrowDown') nextIndex = (index + 1) % count;
    else if (event.key === 'ArrowUp') nextIndex = (index - 1 + count) % count;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = count - 1;

    if (nextIndex !== null) {
      event.preventDefault();
      buttonRefs.current[nextIndex]?.focus();
    }
  }

  return (
    <div
      className={`divide-y divide-[#E0DFDC] rounded-xl border border-[#E0DFDC] bg-white ${className}`}
    >
      {entries.map((entry, index) => {
        const isOpen = expandedIds.includes(entry.id);
        const triggerId = `${idPrefix}-trigger-${entry.id}`;
        const panelId = `${idPrefix}-panel-${entry.id}`;

        return (
          <div key={entry.id}>
            <h3 className="m-0">
              <button
                ref={(el) => {
                  buttonRefs.current[index] = el;
                }}
                id={triggerId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => onToggle(entry.id)}
                onKeyDown={(event) => handleKeyDown(event, index)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-[#FAF9F7] sm:px-6"
              >
                <span className="min-w-0 flex-1 text-sm font-semibold text-[#191919] sm:text-[15px]">
                  {entry.title}
                </span>
                <span className="flex shrink-0 items-center gap-3">
                  {entry.meta && (
                    <span className="hidden font-mono text-xs text-[#5E5E5E] tabular-nums sm:inline">
                      {entry.meta}
                    </span>
                  )}
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#5E5E5E] transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-[#0A66C2]' : ''
                    }`}
                    aria-hidden="true"
                  />
                </span>
              </button>
            </h3>

            <div
              id={panelId}
              role="region"
              aria-labelledby={triggerId}
              className={`grid transition-[grid-template-rows] duration-200 ease-out ${
                isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
              }`}
            >
              <div className="overflow-hidden">
                <div className="border-t border-[#ECEBE7] bg-[#FAF9F7]/70 px-5 py-4 text-sm leading-relaxed text-[#3D3D3D] sm:px-6">
                  {entry.content}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
