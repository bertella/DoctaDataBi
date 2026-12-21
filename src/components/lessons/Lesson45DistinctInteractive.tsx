import {
  LESSON_45_CHALLENGES,
  LESSON_45_DEFAULT_QUERY,
  LESSON_45_SECTIONS,
  LESSON_45_STEP_SHORT_LABELS,
} from '../../lib/sqlSimulator/lesson45Content';
import {
  SqlWorkbenchLesson,
  type SqlWorkbenchLessonConfig,
} from './SqlWorkbenchLesson';

export interface Lesson45DistinctInteractiveProps {
  onComplete?: () => void;
  isCompleted?: boolean;
  onBack?: () => void;
  backLabel?: string;
}

const LESSON_45_CONFIG: SqlWorkbenchLessonConfig = {
  lessonHeaderLabel: 'Lección 4.5 · DISTINCT',
  moduleSubtitle: 'Módulo 4: Consultas SQL desde cero',
  completedTitle: 'Lección 4.5 completada',
  defaultQuery: LESSON_45_DEFAULT_QUERY,
  stepShortLabels: LESSON_45_STEP_SHORT_LABELS,
  sections: LESSON_45_SECTIONS,
  challenges: LESSON_45_CHALLENGES,
  storageKeyChallenges: 'doctadatabi_lesson_4_5_challenges',
  storageKeyCompleted: 'doctadatabi_lesson_4_5_completed',
  nextLesson: {
    label: 'Ir a Lección 4.6 · Alias',
    to: '/campus/leccion-4-6',
  },
};

export function Lesson45DistinctInteractive(
  props: Lesson45DistinctInteractiveProps
) {
  return <SqlWorkbenchLesson config={LESSON_45_CONFIG} {...props} />;
}
