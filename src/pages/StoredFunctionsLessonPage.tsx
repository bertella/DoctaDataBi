import { Link, useNavigate } from 'react-router-dom';
import { BrandWordmark } from '../components/BrandWordmark';
import { SqlWorkbenchLesson } from '../components/lessons/SqlWorkbenchLesson';
import {
  getStoredFunctionsLesson,
  type StoredFunctionsLessonKey,
} from '../lib/sqlSimulator/storedFunctionsLessonsContent';

export interface StoredFunctionsLessonPageProps {
  lessonKey: StoredFunctionsLessonKey;
}

export function StoredFunctionsLessonPage({
  lessonKey,
}: StoredFunctionsLessonPageProps) {
  const navigate = useNavigate();
  const meta = getStoredFunctionsLesson(lessonKey);

  return (
    <div className="flex min-h-screen flex-col bg-[#ECEFF3] text-[#1F2937] lg:h-screen lg:overflow-hidden">
      <header className="shrink-0 border-b border-[#C9CFD6] bg-[#F5F6F8]">
        <div className="mx-auto flex h-16 max-w-full items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            to="/"
            className="inline-flex shrink-0 items-center whitespace-nowrap"
          >
            <BrandWordmark size="md" />
          </Link>

          <div className="flex items-center gap-4 text-sm font-medium">
            <span className="hidden text-[#4B5563] whitespace-nowrap sm:inline">
              {meta.headerBadge}
            </span>
            <Link
              to="/campus"
              className="shrink-0 rounded-md border border-[#C2C8D0] bg-white px-4 py-2 text-sm font-medium text-[#1F2937] transition-colors hover:border-[#00758F] hover:text-[#00618A] whitespace-nowrap"
            >
              Ir al campus
            </Link>
          </div>
        </div>
      </header>

      <main className="min-h-0 flex-1 lg:overflow-hidden">
        <SqlWorkbenchLesson
          key={meta.key}
          config={meta.config}
          onBack={() => navigate('/campus')}
          backLabel="Volver al campus"
        />
      </main>
    </div>
  );
}
