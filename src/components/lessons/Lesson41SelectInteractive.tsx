import {
  LESSON_41_CHALLENGES,
  LESSON_41_DEFAULT_QUERY,
  LESSON_41_SECTIONS,
} from '../../lib/sqlSimulator/lesson41Content';
import {
  SqlWorkbenchLesson,
  type SqlWorkbenchLessonConfig,
} from './SqlWorkbenchLesson';

export interface Lesson41SelectInteractiveProps {
  onComplete?: () => void;
  isCompleted?: boolean;
  onBack?: () => void;
  backLabel?: string;
}

const LESSON_41_CONFIG: SqlWorkbenchLessonConfig = {
  lessonHeaderLabel: 'Lección 4.1 · SELECT',
  moduleSubtitle: 'Módulo 4: Consultas SQL desde cero',
  completedTitle: 'Lección 4.1 completada',
  defaultQuery: LESSON_41_DEFAULT_QUERY,
  stepShortLabels: [
    'Qué es SELECT',
    'Sintaxis y orden',
    'Columnas',
    'Atajo *',
    'Sin tabla',
    'Alias y cálculos',
    'Retos',
  ],
  sections: LESSON_41_SECTIONS,
  challenges: LESSON_41_CHALLENGES,
  storageKeyChallenges: 'doctadatabi_lesson_4_1_challenges',
  storageKeyCompleted: 'doctadatabi_lesson_4_1_completed',
  nextLesson: {
    label: 'Ir a Lección 4.2 · WHERE',
    to: '/campus/leccion-4-2',
  },
};

export function Lesson41SelectInteractive(
  props: Lesson41SelectInteractiveProps
) {
  return <SqlWorkbenchLesson config={LESSON_41_CONFIG} {...props} />;
}
