import {
  LESSON_46_CHALLENGES,
  LESSON_46_DEFAULT_QUERY,
  LESSON_46_SECTIONS,
  LESSON_46_STEP_SHORT_LABELS,
} from '../../lib/sqlSimulator/lesson46Content';
import {
  SqlWorkbenchLesson,
  type SqlWorkbenchLessonConfig,
} from './SqlWorkbenchLesson';

export interface Lesson46AliasInteractiveProps {
  onComplete?: () => void;
  isCompleted?: boolean;
  onBack?: () => void;
  backLabel?: string;
}

const LESSON_46_CONFIG: SqlWorkbenchLessonConfig = {
  lessonHeaderLabel: 'Lección 4.6 · Alias',
  moduleSubtitle: 'Módulo 4: Consultas SQL desde cero',
  completedTitle: 'Lección 4.6 completada',
  defaultQuery: LESSON_46_DEFAULT_QUERY,
  stepShortLabels: LESSON_46_STEP_SHORT_LABELS,
  sections: LESSON_46_SECTIONS,
  challenges: LESSON_46_CHALLENGES,
  storageKeyChallenges: 'doctadatabi_lesson_4_6_challenges',
  storageKeyCompleted: 'doctadatabi_lesson_4_6_completed',
  nextLesson: {
    label: 'Ir a Lección 4.7 · Comentarios',
    to: '/campus/leccion-4-7',
  },
};

export function Lesson46AliasInteractive(props: Lesson46AliasInteractiveProps) {
  return <SqlWorkbenchLesson config={LESSON_46_CONFIG} {...props} />;
}
