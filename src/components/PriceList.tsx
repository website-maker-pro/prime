import { useState } from 'react';
import type { PriceCategory } from '../data/services';
import { useRevealScope } from '../hooks/useRevealScope';
import { BOOKING_FALLBACK_HREF } from '../lib/booking';

type PriceListProps = {
  categories: PriceCategory[];
  generalNote: string;
};

export default function PriceList({ categories, generalNote }: PriceListProps) {
  const [activeId, setActiveId] = useState('men');
  const revealRef = useRevealScope(activeId);

  const bookService = (service: string) => {
    window.dispatchEvent(new CustomEvent('prime:service-selected', { detail: { service } }));
  };

  return (
    <div className="price-widget" ref={revealRef}>
      <div className="price-tabs" role="group" aria-label="Фильтр категорий услуг и цен" data-reveal data-reveal-group>
        {categories.map((category) => (
          <button
            className="price-tab"
            type="button"
            aria-pressed={activeId === category.id}
            onClick={() => setActiveId(category.id)}
            key={category.id}
          >
            {category.name}
          </button>
        ))}
        <button
          className="price-tab"
          type="button"
          aria-pressed={activeId === 'all'}
          onClick={() => setActiveId('all')}
        >
          Все услуги
        </button>
      </div>

      {categories.map((category) => (
        <section
          className="price-panel"
          id={`price-category-${category.id}`}
          aria-labelledby={`price-heading-${category.id}`}
          hidden={activeId !== 'all' && activeId !== category.id}
          key={category.id}
        >
          <div className="price-category-head" data-reveal data-reveal-group>
            <h3 id={`price-heading-${category.id}`}>{category.name}</h3>
            {category.intro && <p>{category.intro}</p>}
          </div>
          <div className="price-list" data-reveal-group>
            {category.items.map((item) => (
              <article className="price-row" key={item.id} data-reveal>
                <div className="price-details">
                  <div className="price-name">{item.name}</div>
                  {item.note && <p className="price-note">{item.note}</p>}
                </div>
                <div className="price-value">{item.price}</div>
                <a
                  className="price-book"
                  href={BOOKING_FALLBACK_HREF}
                  data-booking-trigger
                  data-booking-service={item.name}
                  aria-label={`Записаться: ${item.name}`}
                  aria-haspopup="dialog"
                  aria-controls="branch-booking-dialog"
                  onClick={() => bookService(item.name)}
                >
                  Записаться <span aria-hidden="true">↗</span>
                </a>
              </article>
            ))}
          </div>
        </section>
      ))}
      <p className="general-price-note" data-reveal>{generalNote}</p>
    </div>
  );
}
