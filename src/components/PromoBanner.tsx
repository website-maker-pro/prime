import { useState } from 'react';
import { useSiteContent } from '../hooks/useSiteContent';
import { sanitizeHref } from '../lib/site-content';

export default function PromoBanner() {
  const { content } = useSiteContent();
  const [dismissed, setDismissed] = useState(false);

  const { promo } = content;
  if (dismissed || !promo.enabled || !promo.text.trim()) {
    return null;
  }

  const href = sanitizeHref(promo.linkHref);

  return (
    <aside className="promo-banner" aria-label="Акция и объявление">
      <div className="promo-banner__inner">
        <div className="promo-banner__main">
          {promo.badge.trim() && <span className="promo-banner__badge">{promo.badge.trim()}</span>}
          <p className="promo-banner__text">{promo.text.trim()}</p>
        </div>
        <div className="promo-banner__actions">
          {href && promo.linkLabel.trim() && (
            <a
              className="promo-banner__link"
              href={href}
              target={href.startsWith('http') ? '_blank' : undefined}
              rel={href.startsWith('http') ? 'noopener noreferrer' : undefined}
            >
              {promo.linkLabel.trim()} ↗
            </a>
          )}
          <button
            type="button"
            className="promo-banner__close"
            aria-label="Скрыть объявление"
            onClick={() => setDismissed(true)}
          >
            ×
          </button>
        </div>
      </div>
    </aside>
  );
}
