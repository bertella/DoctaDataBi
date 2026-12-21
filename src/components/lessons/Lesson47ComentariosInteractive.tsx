import {
  LESSON_47_CHALLENGES,
  LESSON_47_DEFAULT_QUERY,
  LESSON_47_SECTIONS,
  LESSON_47_STEP_SHORT_LABELS,
} from '../../lib/sqlSimulator/lesson47Content';
import {
  SqlWorkbenchLesson,
  type SqlWorkbenchLessonConfig,
} from './SqlWorkbenchLesson';

export interface Lesson47ComentariosInteractiveProps {
  onComplete?: () => void;
  isCompleted?: boolean;
  onBack?: () => void;
  backLabel?: string;
}

const LESSON_47_CONFIG: SqlWorkbenchLessonConfig = {
  lessonHeaderLabel: 'Lección 4.7 · Comentarios',
  moduleSubtitle: 'Módulo 4: Consultas SQL desde cero',
  completedTitle: 'Lección 4.7 completada',
  defaultQuery: LESSON_47_DEFAULT_QUERY,
  stepShortLabels: LESSON_47_STEP_SHORT_LABELS,
  sections: LESSON_47_SECTIONS,
  challenges: LESSON_47_CHALLENGES,
  storageKeyChallenges: 'doctadatabi_lesson_4_7_challenges',
  storageKeyCompleted: 'doctadatabi_lesson_4_7_completed',
  nextLesson: {
    label: 'Ir a Operadores: 5.1 · AND',
    to: '/campus/leccion-5-1',
  },
};

export function Lesson47ComentariosInteractive(
  props: Lesson47ComentariosInteractiveProps
) {
  return <SqlWorkbenchLesson config={LESSON_47_CONFIG} {...props} />;
}
