import { business } from '../config/business';

export const DEFAULT_BOOKING_MESSAGE = 'Здравствуйте! Хочу записаться на стрижку в ПРАЙМ. Подскажите, пожалуйста, какое ближайшее время свободно?';

export function buildWhatsAppUrl(service = ''): string {
  if (!business.whatsappConfirmed || !business.whatsappUrl.trim()) return '';
  const name = service.trim();
  const message = name
    ? `Здравствуйте! Хочу записаться в ПРАЙМ на услугу «${name}». Подскажите, пожалуйста, какое ближайшее время свободно?`
    : DEFAULT_BOOKING_MESSAGE;

  try {
    const url = new URL(business.whatsappUrl);
    url.searchParams.set('text', message);
    return url.toString();
  } catch {
    return '';
  }
}

export function bookingHref(service = ''): string {
  return buildWhatsAppUrl(service) || business.phoneHref;
}
