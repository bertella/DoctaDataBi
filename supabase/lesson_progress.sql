-- DoctaDataBI: Tabla de progreso real de alumnos por clase
-- Ejecutá este script en el SQL Editor de Supabase.

CREATE TABLE IF NOT EXISTS public.lesson_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  lesson_id text NOT NULL,
  completed_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT lesson_progress_user_lesson_unique UNIQUE (user_id, lesson_id)
);

CREATE INDEX IF NOT EXISTS lesson_progress_user_id_idx
  ON public.lesson_progress (user_id);

ALTER TABLE public.lesson_progress ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own lesson progress" ON public.lesson_progress;
CREATE POLICY "Users can view own lesson progress"
  ON public.lesson_progress
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own lesson progress" ON public.lesson_progress;
CREATE POLICY "Users can insert own lesson progress"
  ON public.lesson_progress
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own lesson progress" ON public.lesson_progress;
CREATE POLICY "Users can update own lesson progress"
  ON public.lesson_progress
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own lesson progress" ON public.lesson_progress;
CREATE POLICY "Users can delete own lesson progress"
  ON public.lesson_progress
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Opcional: Diagnóstico de duplicados en public.lessons (ej. Módulo 3, clases 8 a 12)
-- Revisá primero qué filas aparecen antes de borrar nada:
--
-- SELECT id, module_number, order_index, title, youtube_id
-- FROM public.lessons
-- WHERE module_number = 3
-- ORDER BY order_index NULLS LAST, id;
--
-- Si confirmás que las filas 8 a 12 son duplicados, eliminalas por su ID o order_index:
-- DELETE FROM public.lessons
-- WHERE module_number = 3
--   AND order_index BETWEEN 8 AND 12;
-- ---------------------------------------------------------------------------
