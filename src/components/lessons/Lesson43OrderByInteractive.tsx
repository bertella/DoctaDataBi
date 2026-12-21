import {
  LESSON_43_CHALLENGES,
  LESSON_43_DEFAULT_QUERY,
  LESSON_43_SECTIONS,
  LESSON_43_STEP_SHORT_LABELS,
} from '../../lib/sqlSimulator/lesson43Content';
import {
  SqlWorkbenchLesson,
  type SqlWorkbenchLessonConfig,
} from './SqlWorkbenchLesson';

export interface Lesson43OrderByInteractiveProps {
  onComplete?: () => void;
  isCompleted?: boolean;
  onBack?: () => void;
  backLabel?: string;
}

const LESSON_43_CONFIG: SqlWorkbenchLessonConfig = {
  lessonHeaderLabel: 'Lección 4.3 · ORDER BY',
  moduleSubtitle: 'Módulo 4: Consultas SQL desde cero',
  completedTitle: 'Lección 4.3 completada',
  defaultQuery: LESSON_43_DEFAULT_QUERY,
  stepShortLabels: LESSON_43_STEP_SHORT_LABELS,
  sections: LESSON_43_SECTIONS,
  challenges: LESSON_43_CHALLENGES,
  storageKeyChallenges: 'doctadatabi_lesson_4_3_challenges',
  storageKeyCompleted: 'doctadatabi_lesson_4_3_completed',
  nextLesson: {
    label: 'Ir a Lección 4.4 · LIMIT',
    to: '/campus/leccion-4-4',
  },
};

export function Lesson43OrderByInteractive(
  props: Lesson43OrderByInteractiveProps
) {
  return <SqlWorkbenchLesson config={LESSON_43_CONFIG} {...props} />;
}
