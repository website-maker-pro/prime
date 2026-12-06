import { useState } from 'react';
import { formatPhoneHref, type BusinessContent, type EditableBranch } from '../../lib/site-content';

type BusinessEditorProps = {
  value: BusinessContent;
  saving: boolean;
  onSave: (next: BusinessContent) => Promise<void>;
};

export default function BusinessEditor({ value, saving, onSave }: BusinessEditorProps) {
  const [branches, setBranches] = useState<EditableBranch[]>(() => (
    value.branches.map((branch) => ({ ...branch }))
  ));

  const updateBranch = (idx: number, patch: Partial<EditableBranch>) => {
    setBranches((prev) => prev.map((branch, bIdx) => (bIdx === idx ? { ...branch, ...patch } : branch)));
  };

  const handleSave = () => {
    const cleaned = branches.map((branch) => {
      const phoneDisplay = branch.phoneDisplay.trim();
      return {
        ...branch,
        addressShort: branch.addressShort.trim(),
        address: branch.address.trim(),
        phoneDisplay,
        phoneHref: formatPhoneHref(phoneDisplay) || branch.phoneHref,
        hours: branch.hours.trim(),
        landmark: branch.landmark.trim(),
        parking: branch.parking.trim(),
        bookingProvider: branch.bookingProvider.trim(),
        bookingUrl: branch.bookingUrl.trim(),
        whatsappUrl: branch.whatsappUrl.trim(),
        telegramUrl: branch.telegramUrl.trim(),
        maxUrl: branch.maxUrl.trim(),
      };
    });
    return onSave({ branches: cleaned });
  };

  return (
    <div className="admin-panel">
      <div className="admin-panel__head">
        <div>
          <h2>Филиалы, контакты и мессенджеры</h2>
          <p className="admin-panel__desc">Обновляйте телефоны, часы работы, ссылки на DIKIDI / YCLIENTS и мессенджеры для каждого филиала.</p>
        </div>
        <button type="button" className="admin-btn admin-btn--primary" disabled={saving} onClick={handleSave}>
          {saving ? 'Сохраняем…' : 'Сохранить контакты'}
        </button>
      </div>

      {branches.map((branch, idx) => (
        <section className="admin-card" key={branch.id}>
          <div className="admin-card__head">
            <h3 className="admin-card__title">{branch.title} ({branch.addressShort})</h3>
          </div>

          <div className="admin-grid-2" style={{ marginBottom: '1rem' }}>
            <div className="admin-field">
              <span className="admin-field__label">Короткий адрес (в заголовках и карточках)</span>
              <input
                className="admin-input"
                value={branch.addressShort}
                onChange={(e) => updateBranch(idx, { addressShort: e.target.value })}
              />
            </div>
            <div className="admin-field">
              <span className="admin-field__label">Телефон</span>
              <input
                className="admin-input"
                value={branch.phoneDisplay}
                placeholder="+7-906-955-66-67"
                onChange={(e) => updateBranch(idx, { phoneDisplay: e.target.value })}
              />
            </div>
            <div className="admin-field">
              <span className="admin-field__label">Полный адрес</span>
              <input
                className="admin-input"
                value={branch.address}
                onChange={(e) => updateBranch(idx, { address: e.target.value })}
              />
            </div>
            <div className="admin-field">
              <span className="admin-field__label">График работы</span>
              <input
                className="admin-input"
                value={branch.hours}
                onChange={(e) => updateBranch(idx, { hours: e.target.value })}
              />
            </div>
            <div className="admin-field">
              <span className="admin-field__label">Ориентир</span>
              <input
                className="admin-input"
                value={branch.landmark}
                onChange={(e) => updateBranch(idx, { landmark: e.target.value })}
              />
            </div>
            <div className="admin-field">
              <span className="admin-field__label">Парковка</span>
              <input
                className="admin-input"
                value={branch.parking}
                onChange={(e) => updateBranch(idx, { parking: e.target.value })}
              />
            </div>
            <div className="admin-field">
              <span className="admin-field__label">Сервис онлайн-записи</span>
              <input
                className="admin-input"
                value={branch.bookingProvider}
                placeholder="DIKIDI или YCLIENTS"
                onChange={(e) => updateBranch(idx, { bookingProvider: e.target.value })}
              />
            </div>
            <div className="admin-field">
              <span className="admin-field__label">Ссылка онлайн-записи</span>
              <input
                className="admin-input"
                value={branch.bookingUrl}
                onChange={(e) => updateBranch(idx, { bookingUrl: e.target.value })}
              />
            </div>
          </div>

          <div className="admin-card admin-card--muted" style={{ padding: '1rem' }}>
            <h4 style={{ fontSize: '0.92rem', marginBottom: '0.75rem' }}>Мессенджеры филиала</h4>
            <div className="admin-grid-3">
              <div className="admin-field">
                <span className="admin-field__label">WhatsApp URL</span>
                <input
                  className="admin-input"
                  value={branch.whatsappUrl}
                  placeholder="https://wa.me/79069556667"
                  onChange={(e) => updateBranch(idx, { whatsappUrl: e.target.value })}
                />
                <span className="admin-field__hint">Формат: https://wa.me/7906...</span>
              </div>
              <div className="admin-field">
                <span className="admin-field__label">Telegram URL</span>
                <input
                  className="admin-input"
                  value={branch.telegramUrl}
                  placeholder="https://t.me/username или https://t.me/+7..."
                  onChange={(e) => updateBranch(idx, { telegramUrl: e.target.value })}
                />
                <span className="admin-field__hint">Ссылка на @username или номер</span>
              </div>
              <div className="admin-field">
                <span className="admin-field__label">MAX URL</span>
                <input
                  className="admin-input"
                  value={branch.maxUrl}
                  placeholder="https://max.ru/u/..."
                  onChange={(e) => updateBranch(idx, { maxUrl: e.target.value })}
                />
                <span className="admin-field__hint">Профиль → QR / Поделиться → Копировать</span>
              </div>
            </div>
          </div>
        </section>
      ))}
    </div>
  );
}
