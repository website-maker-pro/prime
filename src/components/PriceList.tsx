import { useMemo, useState } from 'react';
import type { PriceCategory } from '../data/services';
import { useRevealScope } from '../hooks/useRevealScope';
import { useSiteContent } from '../hooks/useSiteContent';
import { BOOKING_FALLBACK_HREF } from '../lib/booking';

type PriceListProps = {
  categories: PriceCategory[];
  generalNote: string;
};

export default function PriceList({ categories: initialCategories, generalNote: initialNote }: PriceListProps) {
  const { content, loaded } = useSiteContent();

  const visibleCategories = useMemo(() => {
    const source = loaded ? content.services.categories : initialCategories;
    return source
      .filter((category) => !category.hidden)
      .map((category) => ({
        ...category,
        items: category.items.filter((item) => !item.hidden),
      }))
      .filter((category) => category.items.length > 0);
  }, [content.services.categories, initialCategories, loaded]);

  const generalNote = loaded ? content.services.generalNote : initialNote;
  const [selectedId, setSelectedId] = useState('men');

  const activeId = useMemo(() => {
    if (selectedId === 'all') return 'all';
    if (visibleCategories.some((category) => category.id === selectedId)) return selectedId;
    return visibleCategories[0]?.id ?? 'all';
  }, [selectedId, visibleCategories]);

  const revealRef = useRevealScope(activeId);

  const bookService = (service: string) => {
    window.dispatchEvent(new CustomEvent('prime:service-selected', { detail: { service } }));
  };

  return (
    <div className="price-widget" ref={revealRef}>
      <div className="price-tabs" role="group" aria-label="Фильтр категорий услуг и цен" data-reveal data-reveal-group>
        {visibleCategories.map((category) => (
          <button
            className="price-tab"
            type="button"
            aria-pressed={activeId === category.id}
            onClick={() => setSelectedId(category.id)}
            key={category.id}
          >
            {category.name}
          </button>
        ))}
        <button
          className="price-tab"
          type="button"
          aria-pressed={activeId === 'all'}
          onClick={() => setSelectedId('all')}
        >
          Все услуги
        </button>
      </div>

      {visibleCategories.map((category) => (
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
