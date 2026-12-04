import { useEffect } from 'react';
import { business, displayBranches } from '../config/business';
import { useRevealScope } from '../hooks/useRevealScope';
import { buildWhatsAppUrl } from '../lib/whatsapp';
import { BOOKING_FALLBACK_HREF } from '../lib/booking';
import '../styles/booking-premium.css';
import '../styles/branch-booking.css';

type Messenger = 'whatsapp' | 'telegram' | 'max';

type Channel = {
  name: string;
  subtitle: string;
  href: string;
  messenger: Messenger;
};

function MessengerIcon({ messenger }: { messenger: Messenger }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
      {messenger === 'whatsapp' ? (
        <>
          <path d="M20.2 11.4a8.8 8.8 0 0 1-13 7.7l-3 .8.9-3a8.8 8.8 0 1 1 15.1-5.5Z" />
          <path d="M8.3 7.9c.2-.4.4-.5.7-.5h.6c.2 0 .4.2.5.4l.8 1.8c.1.3.1.5-.1.7l-.6.7c-.2.2-.2.4 0 .7.4.7 1.1 1.4 1.8 1.8.3.2.5.2.7-.1l.8-.8c.2-.2.4-.3.7-.1l1.8.8c.3.1.4.3.4.5 0 .4-.2 1.1-.6 1.4-.4.4-1.1.6-1.8.5-1-.1-2.4-.7-3.8-1.8-1.6-1.3-2.8-3-3.1-4.3-.2-.8.1-1.5.5-1.8Z" />
        </>
      ) : messenger === 'telegram' ? (
        <path d="m21 3-7.1 18-3.8-7.2L3 10.1 21 3Zm0 0L10.1 13.8" />
      ) : (
        <>
          <path d="M20 11.3a8 8 0 0 1-11.8 7L4 19.5l1.1-4.1A8 8 0 1 1 20 11.3Z" />
          <path d="M8 9.4h8M8 12.1h6M8 14.8h4" />
        </>
      )}
    </svg>
  );
}

export default function Booking() {
  const revealRef = useRevealScope();
  const initialWhatsAppUrl = buildWhatsAppUrl('');
  const channels: Channel[] = [];

  if (initialWhatsAppUrl) {
    channels.push({
      name: 'WhatsApp',
      subtitle: 'Быстрая запись',
      href: initialWhatsAppUrl,
      messenger: 'whatsapp',
    });
  }
  if (business.telegramUrl.trim()) {
    channels.push({
      name: 'Telegram',
      subtitle: 'Напиши нам',
      href: business.telegramUrl,
      messenger: 'telegram',
    });
  }
  if (business.maxUrl.trim()) {
    channels.push({
      name: 'MAX',
      subtitle: 'Удобный способ связи',
      href: business.maxUrl,
      messenger: 'max',
    });
  }

  useEffect(() => {
    const selection = document.getElementById('booking-selected');
    const whatsapp = document.querySelector<HTMLAnchorElement>('[data-whatsapp]');
    const handleService = (event: Event) => {
      const detail = (event as CustomEvent<{ service?: string }>).detail;
      const service = detail?.service ?? '';
      if (selection) selection.textContent = service ? `Вы выбрали: ${service}` : '';
      if (whatsapp) whatsapp.href = buildWhatsAppUrl(service);
    };

    window.addEventListener('prime:service-selected', handleService);
    return () => window.removeEventListener('prime:service-selected', handleService);
  }, []);

  return (
    <section className="booking-section booking-section--premium" aria-labelledby="booking-title" data-reveal-scene>
      <span className="booking-premium__word" data-booking-watermark aria-hidden="true">YOUR STYLE</span>
      <div className="container booking-layout" data-booking-foreground ref={revealRef}>
        <div className="booking-premium__main">
          <p className="eyebrow" data-reveal>ПРАЙМ • ЗАПИСЬ</p>
          <div className="booking-premium__copy" data-reveal-group>
            <h2 id="booking-title" data-reveal>Время обновить<br />{' '}свой стиль?</h2>
            <p className="booking-copy" data-reveal>Выбери удобный способ связи и запишись в ПРАЙМ</p>
            <p id="booking-selected" className="booking-selected" aria-live="polite"></p>
          </div>
          <div className="booking-actions" data-reveal>
            <a className="btn btn--black booking-premium__call" href={BOOKING_FALLBACK_HREF} data-booking-primary data-booking-trigger aria-haspopup="dialog" aria-controls="branch-booking-dialog">
              Записаться <span aria-hidden="true">↗</span>
            </a>
          </div>
          <nav id="branch-booking" className="booking-branch-links" aria-label="Онлайн-запись по филиалам" data-reveal-group>
            <p className="booking-branch-links__title" data-reveal>Выбери филиал для онлайн-записи</p>
            {displayBranches.map((branch) => (
              <a className="branch-booking-option" href={branch.bookingUrl} target="_blank" rel="noopener noreferrer" key={branch.id} data-branch-booking-id={branch.id} data-reveal>
                <span className="branch-booking-option__copy">
                  <span className="branch-booking-option__address">{branch.addressShort}</span>
                  <span className="branch-booking-option__provider">Онлайн-запись · {branch.bookingProvider}</span>
                </span>
                <span className="branch-booking-option__action">Записаться <span aria-hidden="true">↗</span></span>
              </a>
            ))}
          </nav>
        </div>

        <aside className="booking-premium__aside" aria-label="Мессенджеры для записи">
          <nav className="booking-messenger-card" data-messenger-card aria-label="Выбери мессенджер" data-reveal-group>
            <p className="booking-messenger-card__title" data-reveal>ВЫБЕРИ МЕССЕНДЖЕР</p>
            {channels.length > 0 ? (
              <div className="booking-messenger-card__rows">
                {channels.map((channel) => (
                  <div className="booking-messenger-card__item" data-reveal key={channel.messenger}>
                  <a
                    className="booking-messenger-row"
                    href={channel.href}
                    aria-label={`${channel.name}: ${channel.subtitle}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-whatsapp={channel.messenger === 'whatsapp' ? '' : undefined}
                  >
                    <span className="booking-messenger-row__icon" aria-hidden="true">
                      <MessengerIcon messenger={channel.messenger} />
                    </span>
                    <span className="booking-messenger-row__copy">
                      <span className="booking-messenger-row__name">{channel.name}</span>
                      <span className="booking-messenger-row__subtitle">{channel.subtitle}</span>
                    </span>
                    <span className="booking-messenger-row__arrow" aria-hidden="true">↗</span>
                  </a>
                  </div>
                ))}
              </div>
            ) : (
              <p className="booking-messenger-card__empty">
                Каналы связи пока не настроены. Пожалуйста, позвоните в салон.
              </p>
            )}
          </nav>

        </aside>
      </div>
    </section>
  );
}
