import { useState } from 'react';
import type { PriceCategory, PriceItem } from '../../data/services';
import type { ServicesContent } from '../../lib/site-content';

type ServicesEditorProps = {
  value: ServicesContent;
  saving: boolean;
  onSave: (next: ServicesContent) => Promise<void>;
};

function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list;
  const copy = [...list];
  const [item] = copy.splice(from, 1);
  copy.splice(to, 0, item);
  return copy;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export default function ServicesEditor({ value, saving, onSave }: ServicesEditorProps) {
  const [draft, setDraft] = useState<ServicesContent>(() => ({
    categories: value.categories.map((cat) => ({
      ...cat,
      items: cat.items.map((item) => ({ ...item })),
    })),
    generalNote: value.generalNote,
  }));
  const [newCategoryName, setNewCategoryName] = useState('');

  const updateCategory = (catIdx: number, patch: Partial<PriceCategory>) => {
    setDraft((prev) => ({
      ...prev,
      categories: prev.categories.map((cat, idx) => (idx === catIdx ? { ...cat, ...patch } : cat)),
    }));
  };

  const removeCategory = (catIdx: number) => {
    const name = draft.categories[catIdx]?.name || 'раздел';
    if (!window.confirm(`Удалить раздел «${name}» и все услуги в нём?`)) return;
    setDraft((prev) => ({
      ...prev,
      categories: prev.categories.filter((_, idx) => idx !== catIdx),
    }));
  };

  const addCategory = () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    setDraft((prev) => ({
      ...prev,
      categories: [
        ...prev.categories,
        {
          id: makeId('cat'),
          name: trimmed,
          intro: '',
          hidden: false,
          items: [{ id: makeId('svc'), name: 'Новая услуга', price: '500 ₽' }],
        },
      ],
    }));
    setNewCategoryName('');
  };

  const updateService = (catIdx: number, itemIdx: number, patch: Partial<PriceItem>) => {
    setDraft((prev) => ({
      ...prev,
      categories: prev.categories.map((cat, idx) => {
        if (idx !== catIdx) return cat;
        return {
          ...cat,
          items: cat.items.map((item, sIdx) => (sIdx === itemIdx ? { ...item, ...patch } : item)),
        };
      }),
    }));
  };

  const addService = (catIdx: number) => {
    setDraft((prev) => ({
      ...prev,
      categories: prev.categories.map((cat, idx) => {
        if (idx !== catIdx) return cat;
        return {
          ...cat,
          items: [...cat.items, { id: makeId('svc'), name: '', price: '', note: '' }],
        };
      }),
    }));
  };

  const removeService = (catIdx: number, itemIdx: number) => {
    setDraft((prev) => ({
      ...prev,
      categories: prev.categories.map((cat, idx) => {
        if (idx !== catIdx) return cat;
        return { ...cat, items: cat.items.filter((_, sIdx) => sIdx !== itemIdx) };
      }),
    }));
  };

  const moveService = (catIdx: number, itemIdx: number, delta: -1 | 1) => {
    setDraft((prev) => ({
      ...prev,
      categories: prev.categories.map((cat, idx) => {
        if (idx !== catIdx) return cat;
        return { ...cat, items: moveItem(cat.items, itemIdx, itemIdx + delta) };
      }),
    }));
  };

  const handleSave = () => {
    const cleaned: ServicesContent = {
      categories: draft.categories
        .map((cat) => ({
          ...cat,
          name: cat.name.trim() || 'Без названия',
          intro: cat.intro?.trim() || undefined,
          items: cat.items
            .filter((item) => item.name.trim() || item.price.trim())
            .map((item) => ({
              ...item,
              name: item.name.trim() || 'Услуга',
              price: item.price.trim() || 'Уточняйте',
              note: item.note?.trim() || undefined,
            })),
        })),
      generalNote: draft.generalNote.trim(),
    };
    return onSave(cleaned);
  };

  return (
    <div className="admin-panel">
      <div className="admin-panel__head">
        <div>
          <h2>Прайс и разделы услуг</h2>
          <p className="admin-panel__desc">Создавайте разделы, меняйте цены, скрывайте или сортируйте услуги.</p>
        </div>
        <button type="button" className="admin-btn admin-btn--primary" disabled={saving} onClick={handleSave}>
          {saving ? 'Сохраняем…' : 'Сохранить прайс'}
        </button>
      </div>

      <div className="admin-card">
        <div className="admin-grid-2">
          <div className="admin-field">
            <label className="admin-field__label" htmlFor="new-price-cat">Добавить новый раздел</label>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input
                id="new-price-cat"
                className="admin-input"
                type="text"
                placeholder="Например: Детский зал или Уход"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') addCategory(); }}
              />
              <button type="button" className="admin-btn" onClick={addCategory}>+ Раздел</button>
            </div>
          </div>

          <div className="admin-field">
            <label className="admin-field__label" htmlFor="general-price-note">Общее примечание под прайсом</label>
            <input
              id="general-price-note"
              className="admin-input"
              type="text"
              value={draft.generalNote}
              onChange={(e) => setDraft((prev) => ({ ...prev, generalNote: e.target.value }))}
            />
          </div>
        </div>
      </div>

      {draft.categories.map((category, catIdx) => (
        <section className="admin-card" key={category.id}>
          <div className="admin-card__head">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', flex: 1 }}>
              <input
                className="admin-input"
                style={{ maxWidth: '300px', fontWeight: 700 }}
                aria-label="Название раздела"
                value={category.name}
                onChange={(e) => updateCategory(catIdx, { name: e.target.value })}
              />
              <input
                className="admin-input"
                style={{ maxWidth: '340px' }}
                aria-label="Подзаголовок раздела"
                placeholder="Короткое описание (необязательно)"
                value={category.intro ?? ''}
                onChange={(e) => updateCategory(catIdx, { intro: e.target.value })}
              />
            </div>

            <div className="admin-row-actions">
              <label className="admin-checkbox">
                <input
                  type="checkbox"
                  checked={Boolean(category.hidden)}
                  onChange={(e) => updateCategory(catIdx, { hidden: e.target.checked })}
                />
                Скрыть раздел
              </label>
              <button
                type="button"
                className="admin-btn admin-btn--sm"
                disabled={catIdx === 0}
                onClick={() => setDraft((prev) => ({ ...prev, categories: moveItem(prev.categories, catIdx, catIdx - 1) }))}
                title="Переместить раздел выше"
              >
                ↑
              </button>
              <button
                type="button"
                className="admin-btn admin-btn--sm"
                disabled={catIdx === draft.categories.length - 1}
                onClick={() => setDraft((prev) => ({ ...prev, categories: moveItem(prev.categories, catIdx, catIdx + 1) }))}
                title="Переместить раздел ниже"
              >
                ↓
              </button>
              <button
                type="button"
                className="admin-btn admin-btn--sm admin-btn--danger"
                onClick={() => removeCategory(catIdx)}
              >
                Удалить раздел
              </button>
            </div>
          </div>

          <div className="admin-service-list">
            {category.items.map((item, itemIdx) => (
              <div className={`admin-service-row${item.hidden ? ' is-hidden' : ''}`} key={item.id}>
                <div className="admin-field">
                  <span className="admin-field__label">Услуга</span>
                  <input
                    className="admin-input"
                    value={item.name}
                    placeholder="Название услуги"
                    onChange={(e) => updateService(catIdx, itemIdx, { name: e.target.value })}
                  />
                </div>
                <div className="admin-field">
                  <span className="admin-field__label">Цена</span>
                  <input
                    className="admin-input"
                    value={item.price}
                    placeholder="Например: 800 ₽"
                    onChange={(e) => updateService(catIdx, itemIdx, { price: e.target.value })}
                  />
                </div>
                <div className="admin-field">
                  <span className="admin-field__label">Примечание</span>
                  <input
                    className="admin-input"
                    value={item.note ?? ''}
                    placeholder="Необязательно"
                    onChange={(e) => updateService(catIdx, itemIdx, { note: e.target.value })}
                  />
                </div>
                <div className="admin-row-actions" style={{ alignSelf: 'end' }}>
                  <button
                    type="button"
                    className="admin-btn admin-btn--sm"
                    onClick={() => updateService(catIdx, itemIdx, { hidden: !item.hidden })}
                    title={item.hidden ? 'Показать на сайте' : 'Скрыть на сайте'}
                  >
                    {item.hidden ? 'Показать' : 'Скрыть'}
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn--sm"
                    disabled={itemIdx === 0}
                    onClick={() => moveService(catIdx, itemIdx, -1)}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn--sm"
                    disabled={itemIdx === category.items.length - 1}
                    onClick={() => moveService(catIdx, itemIdx, 1)}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn--sm admin-btn--danger"
                    onClick={() => removeService(catIdx, itemIdx)}
                    aria-label="Удалить услугу"
                  >
                    ✕
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div style={{ marginTop: '0.85rem' }}>
            <button type="button" className="admin-btn admin-btn--sm" onClick={() => addService(catIdx)}>
              + Добавить услугу в «{category.name}»
            </button>
          </div>
        </section>
      ))}
    </div>
  );
}
