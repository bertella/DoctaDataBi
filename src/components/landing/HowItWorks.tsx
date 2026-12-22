import { LANDING_CONFIG } from '../../config/landing';

export function HowItWorks() {
  const { modulesCount } = LANDING_CONFIG.course;

  return (
    <section
      id="como-funciona"
      className="scroll-mt-20 rounded-xl border border-[#E0DFDC] bg-white p-6 sm:p-8 lg:p-10"
    >
      <div className="max-w-2xl">
        <h2 className="text-2xl font-bold tracking-tight text-[#191919] sm:text-3xl">
          Cómo accedés al curso
        </h2>
        <p className="mt-1.5 text-sm text-[#5E5E5E] sm:text-base">
          Sin vueltas ni suscripciones mensuales. Todo el proceso toma menos de dos minutos.
        </p>
      </div>

      <div className="mt-7 grid gap-6 md:grid-cols-3 md:gap-8">
        <div className="border-t border-[#E0DFDC] pt-4">
          <span className="font-mono text-sm font-semibold text-[#0A66C2] tabular-nums">
            01
          </span>
          <h3 className="mt-2 text-base font-bold text-[#191919]">
            Abonás una vez con Mercado Pago
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#5E5E5E]">
            Ingresás tu email y pagás en pesos argentinos con tarjeta de crédito, débito o
            dinero en cuenta de forma segura.
          </p>
        </div>

        <div className="border-t border-[#E0DFDC] pt-4">
          <span className="font-mono text-sm font-semibold text-[#0A66C2] tabular-nums">
            02
          </span>
          <h3 className="mt-2 text-base font-bold text-[#191919]">
            Activás tu cuenta desde tu email
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#5E5E5E]">
            Apenas se acredita el pago recibís una invitación para definir tu contraseña
            personal e ingresar al campus.
          </p>
        </div>

        <div className="border-t border-[#E0DFDC] pt-4">
          <span className="font-mono text-sm font-semibold text-[#057642] tabular-nums">
            03
          </span>
          <h3 className="mt-2 text-base font-bold text-[#191919]">
            Cursás los {modulesCount} módulos a tu ritmo
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#5E5E5E]">
            Las clases quedan guardadas con tu progreso sincronizado para que avances desde
            cualquier dispositivo cuando quieras.
          </p>
        </div>
      </div>
    </section>
  );
}
