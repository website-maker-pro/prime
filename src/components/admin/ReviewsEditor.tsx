import { useState } from 'react';
import type { ReviewItem, ReviewsContent } from '../../lib/site-content';

type ReviewsEditorProps = {
  value: ReviewsContent;
  saving: boolean;
  onSave: (next: ReviewsContent) => Promise<void>;
};

export default function ReviewsEditor({ value, saving, onSave }: ReviewsEditorProps) {
  const [draft, setDraft] = useState<ReviewsContent>(() => ({
    enabled: value.enabled,
    title: value.title,
    items: value.items.map((item) => ({ ...item })),
  }));

  const addReview = () => {
    const today = new Date().toLocaleDateString('ru-RU');
    setDraft((prev) => ({
      ...prev,
      enabled: true,
      items: [
        {
          id: `rev-${Date.now().toString(36)}`,
          author: '',
          branch: 'Проспект Кирова, 58',
          rating: 5,
          date: today,
          text: '',
        },
        ...prev.items,
      ],
    }));
  };

  const updateReview = (idx: number, patch: Partial<ReviewItem>) => {
    setDraft((prev) => ({
      ...prev,
      items: prev.items.map((item, rIdx) => (rIdx === idx ? { ...item, ...patch } : item)),
    }));
  };

  const removeReview = (idx: number) => {
    setDraft((prev) => ({
      ...prev,
      items: prev.items.filter((_, rIdx) => rIdx !== idx),
    }));
  };

  const handleSave = () => {
    const cleaned: ReviewsContent = {
      enabled: draft.enabled,
      title: draft.title.trim() || 'Отзывы клиентов',
      items: draft.items
        .filter((item) => item.author.trim() || item.text.trim())
        .map((item) => ({
          ...item,
          author: item.author.trim() || 'Гость ПРАЙМ',
          branch: item.branch.trim(),
          date: item.date.trim(),
          text: item.text.trim(),
          rating: Math.min(5, Math.max(1, Number(item.rating) || 5)),
        })),
    };
    return onSave(cleaned);
  };

  return (
    <div className="admin-panel">
      <div className="admin-panel__head">
        <div>
          <h2>Отзывы клиентов</h2>
          <p className="admin-panel__desc">Добавляйте реальные отзывы с Яндекс Карт или 2ГИС и включайте показ блока на сайте.</p>
        </div>
        <div className="admin-row-actions">
          <button type="button" className="admin-btn" onClick={addReview}>+ Добавить отзыв</button>
          <button type="button" className="admin-btn admin-btn--primary" disabled={saving} onClick={handleSave}>
            {saving ? 'Сохраняем…' : 'Сохранить отзывы'}
          </button>
        </div>
      </div>

      <div className="admin-card">
        <div className="admin-grid-2" style={{ alignItems: 'center' }}>
          <div className="admin-field">
            <span className="admin-field__label">Заголовок раздела</span>
            <input
              className="admin-input"
              value={draft.title}
              onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))}
            />
          </div>
          <div style={{ paddingTop: '1.25rem' }}>
            <label className="admin-checkbox">
              <input
                type="checkbox"
                checked={draft.enabled}
                onChange={(e) => setDraft((prev) => ({ ...prev, enabled: e.target.checked }))}
              />
              Показывать блок отзывов на сайте
            </label>
          </div>
        </div>
      </div>

      {draft.items.length === 0 ? (
        <div className="admin-card admin-card--muted">
          <p style={{ margin: 0, color: 'var(--admin-muted)' }}>
            Отзывов пока нет. Нажмите «+ Добавить отзыв», чтобы добавить первый реальный отзыв клиента.
          </p>
        </div>
      ) : (
        draft.items.map((item, idx) => (
          <section className="admin-card" key={item.id}>
            <div className="admin-card__head">
              <h3 className="admin-card__title">Отзыв #{idx + 1}</h3>
              <button type="button" className="admin-btn admin-btn--sm admin-btn--danger" onClick={() => removeReview(idx)}>
                Удалить
              </button>
            </div>
            <div className="admin-grid-3" style={{ marginBottom: '0.85rem' }}>
              <div className="admin-field">
                <span className="admin-field__label">Имя клиента</span>
                <input
                  className="admin-input"
                  value={item.author}
                  placeholder="Например: Алексей"
                  onChange={(e) => updateReview(idx, { author: e.target.value })}
                />
              </div>
              <div className="admin-field">
                <span className="admin-field__label">Филиал</span>
                <select
                  className="admin-select"
                  value={item.branch}
                  onChange={(e) => updateReview(idx, { branch: e.target.value })}
                >
                  <option value="Проспект Кирова, 58">Проспект Кирова, 58</option>
                  <option value="Красноармейская, 135">Красноармейская, 135</option>
                  <option value="">Без указания филиала</option>
                </select>
              </div>
              <div className="admin-grid-2">
                <div className="admin-field">
                  <span className="admin-field__label">Оценка</span>
                  <select
                    className="admin-select"
                    value={item.rating}
                    onChange={(e) => updateReview(idx, { rating: Number(e.target.value) })}
                  >
                    <option value={5}>5 ★</option>
                    <option value={4}>4 ★</option>
                    <option value={3}>3 ★</option>
                  </select>
                </div>
                <div className="admin-field">
                  <span className="admin-field__label">Дата</span>
                  <input
                    className="admin-input"
                    value={item.date}
                    onChange={(e) => updateReview(idx, { date: e.target.value })}
                  />
                </div>
              </div>
            </div>
            <div className="admin-field">
              <span className="admin-field__label">Текст отзыва</span>
              <textarea
                className="admin-textarea"
                value={item.text}
                placeholder="Текст отзыва клиента…"
                onChange={(e) => updateReview(idx, { text: e.target.value })}
              />
            </div>
          </section>
        ))
      )}
    </div>
  );
}
