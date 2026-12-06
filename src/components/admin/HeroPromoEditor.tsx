import { useState, type ChangeEvent } from 'react';
import { uploadMediaFile, type HeroContent, type PromoContent } from '../../lib/site-content';

type HeroPromoEditorProps = {
  heroValue: HeroContent;
  promoValue: PromoContent;
  demoMode: boolean;
  saving: boolean;
  onSaveHero: (next: HeroContent) => Promise<void>;
  onSavePromo: (next: PromoContent) => Promise<void>;
  onNotify: (message: string, isError?: boolean) => void;
};

export default function HeroPromoEditor({
  heroValue,
  promoValue,
  demoMode,
  saving,
  onSaveHero,
  onSavePromo,
  onNotify,
}: HeroPromoEditorProps) {
  const [promo, setPromo] = useState<PromoContent>({ ...promoValue });
  const [hero, setHero] = useState<HeroContent>({ ...heroValue });
  const [uploadingHero, setUploadingHero] = useState(false);

  const handleHeroPhoto = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setUploadingHero(true);
    try {
      if (demoMode) {
        const preview = URL.createObjectURL(file);
        setHero((prev) => ({ ...prev, imageUrl: preview }));
        onNotify('Демо-фото выбрано. Нажмите «Сохранить первый экран».');
      } else {
        const uploaded = await uploadMediaFile(file, 'hero');
        setHero((prev) => ({ ...prev, imageUrl: uploaded.publicUrl }));
        onNotify('Новое фото загружено. Нажмите «Сохранить первый экран».');
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Ошибка загрузки фото.', true);
    } finally {
      setUploadingHero(false);
    }
  };

  return (
    <div className="admin-panel">
      <div className="admin-panel__head">
        <div>
          <h2>Главная страница и акции</h2>
          <p className="admin-panel__desc">Управляйте баннером акций вверху сайта и текстами / фоном первого экрана.</p>
        </div>
      </div>

      <section className="admin-card">
        <div className="admin-card__head">
          <div>
            <h3 className="admin-card__title">Баннер акций и объявлений</h3>
            <p className="admin-panel__desc">Показывается узкой полосой над главным экраном (например, скидка или праздничный график).</p>
          </div>
          <div className="admin-row-actions">
            <label className="admin-checkbox">
              <input
                type="checkbox"
                checked={promo.enabled}
                onChange={(e) => setPromo((prev) => ({ ...prev, enabled: e.target.checked }))}
              />
              Показывать на сайте
            </label>
            <button
              type="button"
              className="admin-btn admin-btn--primary"
              disabled={saving}
              onClick={() => onSavePromo({
                ...promo,
                badge: promo.badge.trim(),
                text: promo.text.trim(),
                linkLabel: promo.linkLabel.trim(),
                linkHref: promo.linkHref.trim(),
              })}
            >
              {saving ? 'Сохраняем…' : 'Сохранить баннер'}
            </button>
          </div>
        </div>

        <div className="admin-grid-2">
          <div className="admin-field">
            <span className="admin-field__label">Метка (бейдж)</span>
            <input
              className="admin-input"
              value={promo.badge}
              placeholder="АКЦИЯ"
              onChange={(e) => setPromo((prev) => ({ ...prev, badge: e.target.value }))}
            />
          </div>
          <div className="admin-field">
            <span className="admin-field__label">Текст объявления</span>
            <input
              className="admin-input"
              value={promo.text}
              placeholder="Например: Скидка 15% на первое посещение до конца месяца"
              onChange={(e) => setPromo((prev) => ({ ...prev, text: e.target.value }))}
            />
          </div>
          <div className="admin-field">
            <span className="admin-field__label">Текст ссылки (необязательно)</span>
            <input
              className="admin-input"
              value={promo.linkLabel}
              placeholder="Например: Записаться"
              onChange={(e) => setPromo((prev) => ({ ...prev, linkLabel: e.target.value }))}
            />
          </div>
          <div className="admin-field">
            <span className="admin-field__label">Ссылка (необязательно)</span>
            <input
              className="admin-input"
              value={promo.linkHref}
              placeholder="#booking или https://..."
              onChange={(e) => setPromo((prev) => ({ ...prev, linkHref: e.target.value }))}
            />
          </div>
        </div>
      </section>

      <section className="admin-card">
        <div className="admin-card__head">
          <h3 className="admin-card__title">Первый экран (Hero)</h3>
          <button
            type="button"
            className="admin-btn admin-btn--primary"
            disabled={saving || uploadingHero}
            onClick={() => onSaveHero(hero)}
          >
            {saving ? 'Сохраняем…' : 'Сохранить первый экран'}
          </button>
        </div>

        <div className="admin-hero-preview" style={{ marginBottom: '1rem' }}>
          <img src={hero.imageUrl} alt="Фон первого экрана" />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            <div className="admin-field">
              <span className="admin-field__label">URL фонового фото</span>
              <input
                className="admin-input"
                value={hero.imageUrl}
                onChange={(e) => setHero((prev) => ({ ...prev, imageUrl: e.target.value }))}
              />
            </div>
            <div>
              <label className="admin-btn" style={{ cursor: uploadingHero ? 'wait' : 'pointer' }}>
                {uploadingHero ? 'Загрузка…' : 'Загрузить новое фоновое фото'}
                <input type="file" accept="image/*" hidden disabled={uploadingHero} onChange={handleHeroPhoto} />
              </label>
            </div>
          </div>
        </div>

        <div className="admin-grid-2">
          <div className="admin-field">
            <span className="admin-field__label">Верхняя подпись</span>
            <input
              className="admin-input"
              value={hero.kicker}
              onChange={(e) => setHero((prev) => ({ ...prev, kicker: e.target.value }))}
            />
          </div>
          <div className="admin-field">
            <span className="admin-field__label">Слоган под описанием</span>
            <input
              className="admin-input"
              value={hero.line}
              onChange={(e) => setHero((prev) => ({ ...prev, line: e.target.value }))}
            />
          </div>
          <div className="admin-field">
            <span className="admin-field__label">Заголовок (строка 1)</span>
            <input
              className="admin-input"
              value={hero.titleLine1}
              onChange={(e) => setHero((prev) => ({ ...prev, titleLine1: e.target.value }))}
            />
          </div>
          <div className="admin-field">
            <span className="admin-field__label">Заголовок (строка 2)</span>
            <input
              className="admin-input"
              value={hero.titleLine2}
              onChange={(e) => setHero((prev) => ({ ...prev, titleLine2: e.target.value }))}
            />
          </div>
        </div>

        <div className="admin-field" style={{ marginTop: '0.85rem' }}>
          <span className="admin-field__label">Подзаголовок</span>
          <textarea
            className="admin-textarea"
            value={hero.subtitle}
            onChange={(e) => setHero((prev) => ({ ...prev, subtitle: e.target.value }))}
          />
        </div>
      </section>
    </div>
  );
}
