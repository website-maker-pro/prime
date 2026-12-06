import { business } from '../config/business';

export const DEFAULT_BOOKING_MESSAGE = 'Здравствуйте! Хочу записаться на стрижку в ПРАЙМ. Подскажите, пожалуйста, какое ближайшее время свободно?';

export function buildWhatsAppUrl(service = '', baseUrl: string = business.whatsappUrl): string {
  const target = baseUrl.trim();
  if (!target) return '';
  if (baseUrl === business.whatsappUrl && !business.whatsappConfirmed) return '';
  const name = service.trim();
  const message = name
    ? `Здравствуйте! Хочу записаться в ПРАЙМ на услугу «${name}». Подскажите, пожалуйста, какое ближайшее время свободно?`
    : DEFAULT_BOOKING_MESSAGE;

  try {
    const url = new URL(target);
    url.searchParams.set('text', message);
    return url.toString();
  } catch {
    return '';
  }
}

export function bookingHref(service = ''): string {
  return buildWhatsAppUrl(service) || business.phoneHref;
}
