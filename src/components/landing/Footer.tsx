import { Link } from 'react-router-dom';
import { BrandWordmark } from '../BrandWordmark';
import {
  LANDING_CONFIG,
  getVisibleFaq,
  getVisibleModules,
  isConfigured,
  isInstructorVisible,
} from '../../config/landing';
import { trackEvent } from '../../lib/analytics';

export function Footer() {
  const { contact, legal, paymentMethodsText, brandName, course } = LANDING_CONFIG;
  const showModules = getVisibleModules().length > 0;
  const showInstructor = isInstructorVisible();
  const showFaq = getVisibleFaq().length > 0;

  const hasEmail = isConfigured(contact.supportEmail);
  const hasWhatsApp = isConfigured(contact.whatsappUrl);
  const hasInstagram = isConfigured(contact.instagramUrl);
  const hasLinkedIn = isConfigured(contact.linkedinUrl);
  const hasTerms = isConfigured(legal.termsUrl);
  const hasPrivacy = isConfigured(legal.privacyUrl);
  const hasContactRow = hasEmail || hasWhatsApp || hasInstagram || hasLinkedIn;
  const hasLegalRow = hasTerms || hasPrivacy;

  return (
    <footer className="mt-8 border-t border-[#E0DFDC] bg-white pb-24 pt-8 md:pb-8">
      <div className="mx-auto max-w-6xl space-y-6 px-5 text-sm text-[#5E5E5E] sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <BrandWordmark size="sm" />
            <span aria-hidden="true">·</span>
            <span>{course.title}</span>
          </div>

          <nav
            aria-label="Enlaces del pie de página"
            className="flex flex-wrap items-center gap-x-5 gap-y-2"
          >
            <a href="#que-incluye" className="transition-colors hover:text-[#191919]">
              Qué incluye
            </a>
            {showModules && (
              <a href="#temario" className="transition-colors hover:text-[#191919]">
                Temario
              </a>
            )}
            {showInstructor && (
              <a href="#instructor" className="transition-colors hover:text-[#191919]">
                Instructor
              </a>
            )}
            <a href="#testimonios" className="transition-colors hover:text-[#191919]">
              Testimonios
            </a>
            <a href="#precio" className="transition-colors hover:text-[#191919]">
              Precio
            </a>
            {showFaq && (
              <a href="#faq" className="transition-colors hover:text-[#191919]">
                Preguntas
              </a>
            )}
            <Link
              to="/login"
              onClick={() => trackEvent('login_click', { location: 'footer' })}
              className="transition-colors hover:text-[#191919]"
            >
              Ingresar
            </Link>
          </nav>
        </div>

        {(hasContactRow || hasLegalRow) && (
          <div className="flex flex-col gap-3 border-t border-[#ECEBE7] pt-5 sm:flex-row sm:items-center sm:justify-between">
            {hasContactRow && (
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                {hasEmail && (
                  <a
                    href={`mailto:${contact.supportEmail}`}
                    className="transition-colors hover:text-[#191919]"
                  >
                    {contact.supportEmail}
                  </a>
                )}
                {hasWhatsApp && (
                  <a
                    href={contact.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-[#191919]"
                  >
                    WhatsApp
                  </a>
                )}
                {hasInstagram && (
                  <a
                    href={contact.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-[#191919]"
                  >
                    Instagram
                  </a>
                )}
                {hasLinkedIn && (
                  <a
                    href={contact.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-[#191919]"
                  >
                    LinkedIn
                  </a>
                )}
              </div>
            )}

            {hasLegalRow && (
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                {hasTerms && (
                  <a
                    href={legal.termsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-[#191919]"
                  >
                    Términos y condiciones
                  </a>
                )}
                {hasPrivacy && (
                  <a
                    href={legal.privacyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-[#191919]"
                  >
                    Política de privacidad
                  </a>
                )}
              </div>
            )}
          </div>
        )}

        <div className="flex flex-col gap-2 border-t border-[#ECEBE7] pt-5 text-xs text-[#5E5E5E] sm:flex-row sm:items-center sm:justify-between">
          <p>{paymentMethodsText}</p>
          <p>
            © {new Date().getFullYear()} {brandName}
          </p>
        </div>
      </div>
    </footer>
  );
}
