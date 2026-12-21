import {
  LESSON_44_CHALLENGES,
  LESSON_44_DEFAULT_QUERY,
  LESSON_44_SECTIONS,
  LESSON_44_STEP_SHORT_LABELS,
} from '../../lib/sqlSimulator/lesson44Content';
import {
  SqlWorkbenchLesson,
  type SqlWorkbenchLessonConfig,
} from './SqlWorkbenchLesson';

export interface Lesson44LimitInteractiveProps {
  onComplete?: () => void;
  isCompleted?: boolean;
  onBack?: () => void;
  backLabel?: string;
}

const LESSON_44_CONFIG: SqlWorkbenchLessonConfig = {
  lessonHeaderLabel: 'Lección 4.4 · LIMIT',
  moduleSubtitle: 'Módulo 4: Consultas SQL desde cero',
  completedTitle: 'Lección 4.4 completada',
  defaultQuery: LESSON_44_DEFAULT_QUERY,
  stepShortLabels: LESSON_44_STEP_SHORT_LABELS,
  sections: LESSON_44_SECTIONS,
  challenges: LESSON_44_CHALLENGES,
  storageKeyChallenges: 'doctadatabi_lesson_4_4_challenges',
  storageKeyCompleted: 'doctadatabi_lesson_4_4_completed',
  nextLesson: {
    label: 'Ir a Lección 4.5 · DISTINCT',
    to: '/campus/leccion-4-5',
  },
};

export function Lesson44LimitInteractive(props: Lesson44LimitInteractiveProps) {
  return <SqlWorkbenchLesson config={LESSON_44_CONFIG} {...props} />;
}
