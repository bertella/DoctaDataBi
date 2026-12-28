import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { BrandWordmark } from '../components/BrandWordmark';
import { DemoAccessForm } from '../components/DemoAccessModal';

export function DemoPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F4F2EE] text-[#191919]">
      <header className="border-b border-[#E0DFDC] bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-6 lg:px-8">
          <Link to="/" className="shrink-0 whitespace-nowrap">
            <BrandWordmark size="md" />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium text-[#5E5E5E] transition-colors hover:text-[#191919]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Volver al inicio</span>
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-5 py-12 sm:px-6">
        <div className="w-full max-w-md rounded-xl border border-[#E0DFDC] bg-white p-6 shadow-sm sm:p-8">
          <p className="text-xs font-semibold text-[#057642]">
            Prueba gratuita · Acceso temporal
          </p>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-[#191919]">
            Ingresá a la demo del campus
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#5E5E5E]">
            Dejanos tu email y tu teléfono para activar tu prueba y recorrer las lecciones demo del curso de SQL.
          </p>

          <div className="mt-6">
            <DemoAccessForm />
          </div>

          <div className="mt-6 border-t border-[#E0DFDC] pt-5 text-center text-sm text-[#5E5E5E]">
            ¿Ya tenés acceso?{' '}
            <Link
              to="/login"
              className="font-semibold text-[#0A66C2] transition-colors hover:underline"
            >
              Ingresar al campus
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
