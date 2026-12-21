import {
  LESSON_42_CHALLENGES,
  LESSON_42_DEFAULT_QUERY,
  LESSON_42_SECTIONS,
  LESSON_42_STEP_SHORT_LABELS,
} from '../../lib/sqlSimulator/lesson42Content';
import {
  SqlWorkbenchLesson,
  type SqlWorkbenchLessonConfig,
} from './SqlWorkbenchLesson';

export interface Lesson42WhereInteractiveProps {
  onComplete?: () => void;
  isCompleted?: boolean;
  onBack?: () => void;
  backLabel?: string;
}

const LESSON_42_CONFIG: SqlWorkbenchLessonConfig = {
  lessonHeaderLabel: 'Lección 4.2 · WHERE',
  moduleSubtitle: 'Módulo 4: Consultas SQL desde cero',
  completedTitle: 'Lección 4.2 completada',
  defaultQuery: LESSON_42_DEFAULT_QUERY,
  stepShortLabels: LESSON_42_STEP_SHORT_LABELS,
  sections: LESSON_42_SECTIONS,
  challenges: LESSON_42_CHALLENGES,
  storageKeyChallenges: 'doctadatabi_lesson_4_2_challenges',
  storageKeyCompleted: 'doctadatabi_lesson_4_2_completed',
  nextLesson: {
    label: 'Ir a Lección 4.3 · ORDER BY',
    to: '/campus/leccion-4-3',
  },
};

export function Lesson42WhereInteractive(props: Lesson42WhereInteractiveProps) {
  return <SqlWorkbenchLesson config={LESSON_42_CONFIG} {...props} />;
}
