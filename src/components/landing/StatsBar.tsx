import {
  LANDING_CONFIG,
  hasEnoughRatingData,
  isConfigured,
} from '../../config/landing';

interface StatItem {
  value: string;
  label: string;
  valueClassName: string;
}

export function StatsBar() {
  const { course, stats, reviewsMeta } = LANDING_CONFIG;

  const items: StatItem[] = [
    {
      value: String(course.modulesCount),
      label: 'Módulos progresivos',
      valueClassName: 'text-[#191919]',
    },
    {
      value: '90%',
      label: 'Práctico con casos reales',
      valueClassName: 'text-[#0A66C2]',
    },
  ];

  if (isConfigured(course.totalVideoHours)) {
    items.push({
      value: `${course.totalVideoHours} h`,
      label: 'De video práctico',
      valueClassName: 'text-[#0A66C2]',
    });
  }

  if (isConfigured(course.totalExercises)) {
    items.push({
      value: course.totalExercises,
      label: 'Ejercicios prácticos',
      valueClassName: 'text-[#191919]',
    });
  }

  if (typeof stats.studentsCount === 'number' && stats.studentsCount > 0) {
    items.push({
      value: `+${new Intl.NumberFormat('es-AR').format(stats.studentsCount)}`,
      label: 'Alumnos inscriptos',
      valueClassName: 'text-[#0A66C2]',
    });
  }

  if (hasEnoughRatingData()) {
    items.push({
      value: `${reviewsMeta.averageRating?.toFixed(1)} ★`,
      label: `${reviewsMeta.verifiedCount} reseñas verificadas`,
      valueClassName: 'text-[#0A66C2]',
    });
  }

  items.push({
    value: 'Incluido',
    label: 'Proyecto final + certificado',
    valueClassName: 'text-[#057642]',
  });

  const colClass =
    items.length >= 4
      ? 'md:grid-cols-4'
      : items.length === 3
        ? 'md:grid-cols-3'
        : 'md:grid-cols-2';

  return (
    <div
      className={`grid grid-cols-2 gap-x-6 gap-y-5 border-t border-[#E0DFDC] bg-[#FAF9F7] px-6 py-5 sm:px-8 lg:px-10 ${colClass}`}
    >
      {items.map((item) => (
        <div key={item.label}>
          <p
            className={`font-mono text-xl font-semibold tabular-nums ${item.valueClassName}`}
          >
            {item.value}
          </p>
          <p className="mt-0.5 text-sm text-[#5E5E5E]">{item.label}</p>
        </div>
      ))}
    </div>
  );
}
