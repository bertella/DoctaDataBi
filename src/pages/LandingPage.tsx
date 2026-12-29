import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Clock, Menu, X } from 'lucide-react';
import { CheckoutModal } from '../components/CheckoutModal';
import { BrandWordmark } from '../components/BrandWordmark';
import {
  LANDING_CONFIG,
  getVisibleFaq,
  getVisibleModules,
  hasEnoughRatingData,
  isConfigured,
  isInstructorVisible,
  warnMissingConfigInDev,
} from '../config/landing';
import { trackEvent } from '../lib/analytics';
import { Hero } from '../components/landing/Hero';
import { CompanyLogosMarquee } from '../components/landing/CompanyLogosMarquee';
import { Audience } from '../components/landing/Audience';
import { Features } from '../components/landing/Features';
import { Curriculum } from '../components/landing/Curriculum';
import { Instructor } from '../components/landing/Instructor';
import { Testimonials } from '../components/landing/Testimonials';
import { Guarantee } from '../components/landing/Guarantee';
import { HowItWorks } from '../components/landing/HowItWorks';
import { Pricing } from '../components/landing/Pricing';
import { Faq } from '../components/landing/Faq';
import { FinalCta } from '../components/landing/FinalCta';
import { Footer } from '../components/landing/Footer';
import { StickyBuyBar } from '../components/landing/StickyBuyBar';
import { BuyButton } from '../components/landing/BuyButton';
import { AnnouncementBar } from '../components/landing/AnnouncementBar';
import { PromoPopup } from '../components/landing/PromoPopup';

function buildStructuredData(): Array<Record<string, unknown>> {
  const { brandName, course, seo, instructor, reviewsMeta } = LANDING_CONFIG;
  const hasSiteUrl = isConfigured(seo.siteUrl);
  const canonicalUrl = hasSiteUrl ? seo.siteUrl.replace(/\/+$/, '') : undefined;

  const courseSchema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: `${brandName} — ${course.title}`,
    description: seo.description,
    inLanguage: 'es-AR',
    provider: {
      '@type': 'Organization',
      name: brandName,
      ...(canonicalUrl ? { sameAs: canonicalUrl } : {}),
    },
    offers: {
      '@type': 'Offer',
      price: course.priceARS,
      priceCurrency: course.currency,
      availability: 'https://schema.org/InStock',
      ...(canonicalUrl ? { url: `${canonicalUrl}/#precio` } : {}),
    },
    hasCourseInstance: {
      '@type': 'CourseInstance',
      courseMode: 'online',
      inLanguage: 'es-AR',
      ...(isInstructorVisible()
        ? {
            instructor: {
              '@type': 'Person',
              name: instructor.name,
            },
          }
        : {}),
    },
  };

  if (hasEnoughRatingData()) {
    courseSchema.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: reviewsMeta.averageRating,
      reviewCount: reviewsMeta.verifiedCount,
    };
  }

  const schemas: Array<Record<string, unknown>> = [courseSchema];
  const visibleFaq = getVisibleFaq();

  if (visibleFaq.length > 0) {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: visibleFaq.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      })),
    });
  }

  return schemas;
}

export function LandingPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const paymentStatus = searchParams.get('pago');

  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const showModules = getVisibleModules().length > 0;
  const showInstructor = isInstructorVisible();
  const showFaq = getVisibleFaq().length > 0;

  function openCheckout() {
    setCheckoutOpen(true);
  }

  function dismissPaymentBanner() {
    const next = new URLSearchParams(searchParams);
    next.delete('pago');
    setSearchParams(next, { replace: true });
  }

  useEffect(() => {
    warnMissingConfigInDev();
  }, []);

  // Inject dynamic Course + FAQPage JSON-LD synced from central config
  useEffect(() => {
    const scriptId = 'doctadatabi-jsonld';
    const existing = document.getElementById(scriptId);
    if (existing) existing.remove();

    const script = document.createElement('script');
    script.id = scriptId;
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(buildStructuredData());
    document.head.appendChild(script);

    // Optional canonical & og:url when seo.siteUrl is configured
    let canonicalLink: HTMLLinkElement | null = null;
    let ogUrlMeta: HTMLMetaElement | null = null;
    if (isConfigured(LANDING_CONFIG.seo.siteUrl)) {
      canonicalLink = document.querySelector('link[rel="canonical"]');
      if (!canonicalLink) {
        canonicalLink = document.createElement('link');
        canonicalLink.rel = 'canonical';
        document.head.appendChild(canonicalLink);
      }
      canonicalLink.href = LANDING_CONFIG.seo.siteUrl;

      ogUrlMeta = document.querySelector('meta[property="og:url"]');
      if (!ogUrlMeta) {
        ogUrlMeta = document.createElement('meta');
        ogUrlMeta.setAttribute('property', 'og:url');
        document.head.appendChild(ogUrlMeta);
      }
      ogUrlMeta.content = LANDING_CONFIG.seo.siteUrl;
    }

    return () => {
      script.remove();
    };
  }, []);

  // Scroll depth analytics milestones (25, 50, 75, 100)
  useEffect(() => {
    const milestones = [25, 50, 75, 100];
    const fired = new Set<number>();

    function onScroll() {
      const doc = document.documentElement;
      const scrollable = doc.scrollHeight - window.innerHeight;
      if (scrollable <= 0) return;
      const percent = Math.min(100, Math.round((window.scrollY / scrollable) * 100));

      milestones.forEach((mark) => {
        if (percent >= mark && !fired.has(mark)) {
          fired.add(mark);
          trackEvent('scroll_depth', { percent: mark });
        }
      });
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navItems = [
    { href: '#que-incluye', label: 'Qué incluye', show: true },
    { href: '#temario', label: 'Temario', show: showModules },
    { href: '#instructor', label: 'Instructor', show: showInstructor },
    { href: '#testimonios', label: 'Testimonios', show: true },
    { href: '#precio', label: 'Precio', show: true },
    { href: '#faq', label: 'Preguntas', show: showFaq },
  ].filter((item) => item.show);

  return (
    <div className="min-h-screen bg-[#F4F2EE] text-[#191919]">
      <AnnouncementBar />
      <header className="sticky top-0 z-30 border-b border-[#E0DFDC] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-5 sm:px-6 lg:px-8">
          <Link to="/" className="shrink-0 whitespace-nowrap">
            <BrandWordmark size="md" />
          </Link>

          <nav
            aria-label="Navegación principal"
            className="hidden items-center gap-6 text-sm font-medium text-[#5E5E5E] lg:flex"
          >
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="shrink-0 whitespace-nowrap transition-colors hover:text-[#191919]"
              >
                {item.label}
              </a>
            ))}
            <Link
              to="/login"
              onClick={() => trackEvent('login_click', { location: 'header' })}
              className="shrink-0 whitespace-nowrap transition-colors hover:text-[#191919]"
            >
              Ingresar
            </Link>
          </nav>

          <div className="flex shrink-0 items-center gap-2.5">
            <BuyButton
              onBuy={openCheckout}
              location="header"
              label="Comprar ahora"
              variant="compact"
              showArrow={false}
              className="hidden sm:inline-flex"
            />
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#5E5E5E] transition-colors hover:bg-[#F4F2EE] hover:text-[#191919] lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            id="mobile-nav"
            aria-label="Navegación móvil"
            className="border-t border-[#E0DFDC] bg-white px-5 py-4 lg:hidden"
          >
            <div className="flex flex-col gap-3 text-sm font-medium text-[#3D3D3D]">
              {navItems.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-1.5 transition-colors hover:text-[#0A66C2]"
                >
                  {item.label}
                </a>
              ))}
              <Link
                to="/login"
                onClick={() => {
                  setMobileMenuOpen(false);
                  trackEvent('login_click', { location: 'mobile_menu' });
                }}
                className="py-1.5 transition-colors hover:text-[#0A66C2]"
              >
                Ya soy alumno / Ingresar
              </Link>
              <BuyButton
                onBuy={() => {
                  setMobileMenuOpen(false);
                  openCheckout();
                }}
                location="mobile_menu"
                label="Comprar ahora"
                variant="compact"
                showArrow={false}
                className="mt-2 w-full"
              />
            </div>
          </nav>
        )}
      </header>

      {/* Mercado Pago return status banner */}
      {paymentStatus === 'error' && (
        <div className="border-b border-rose-200 bg-rose-50" role="status">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3 text-sm text-rose-900 sm:px-6 lg:px-8">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <p>
                No se pudo completar el pago en Mercado Pago. No se realizó ningún cargo:
                podés volver a intentarlo cuando quieras.
              </p>
            </div>
            <button
              type="button"
              onClick={dismissPaymentBanner}
              aria-label="Ocultar aviso"
              className="shrink-0 rounded-full p-1 text-rose-700 hover:bg-rose-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {paymentStatus === 'pendiente' && (
        <div className="border-b border-amber-200 bg-amber-50" role="status">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3 text-sm text-amber-900 sm:px-6 lg:px-8">
            <div className="flex items-start gap-2.5">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <p>
                Tu pago quedó pendiente de acreditación. Apenas Mercado Pago lo confirme,
                vas a recibir un email para activar tu acceso al campus.
              </p>
            </div>
            <button
              type="button"
              onClick={dismissPaymentBanner}
              aria-label="Ocultar aviso"
              className="shrink-0 rounded-full p-1 text-amber-800 hover:bg-amber-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {paymentStatus === 'ok' && (
        <div className="border-b border-emerald-200 bg-emerald-50" role="status">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-3 text-sm text-emerald-900 sm:px-6 lg:px-8">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#057642]" />
              <p>
                ¡Pago acreditado! Revisá tu email para activar tu cuenta y acceder a todos
                los módulos.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Link
                to="/login?pago=ok"
                className="whitespace-nowrap font-semibold text-[#057642] underline underline-offset-4 hover:text-emerald-950"
              >
                Ir a ingresar
              </Link>
              <button
                type="button"
                onClick={dismissPaymentBanner}
                aria-label="Ocultar aviso"
                className="shrink-0 rounded-full p-1 text-emerald-800 hover:bg-emerald-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <Hero onBuy={openCheckout} />
        <CompanyLogosMarquee />
        <Audience />
        <Features />
        <Curriculum />
        <Instructor />
        <Testimonials />
        <Guarantee />
        <HowItWorks />
        <Pricing onBuy={openCheckout} />
        <Faq />
        <FinalCta onBuy={openCheckout} />
      </main>

      <Footer />
      <StickyBuyBar onBuy={openCheckout} />

      <CheckoutModal open={checkoutOpen} onClose={() => setCheckoutOpen(false)} />
      <PromoPopup suppressed={checkoutOpen} />
    </div>
  );
}
