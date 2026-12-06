import { useMemo, useState, type ChangeEvent } from 'react';
import type { GalleryCategoryConfig, GalleryItem } from '../../data/gallery';
import { deleteMediaByUrl, uploadMediaFile, type GalleryContent } from '../../lib/site-content';

type GalleryEditorProps = {
  value: GalleryContent;
  demoMode: boolean;
  saving: boolean;
  onSave: (next: GalleryContent) => Promise<void>;
  onNotify: (message: string, isError?: boolean) => void;
};

function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list;
  const copy = [...list];
  const [item] = copy.splice(from, 1);
  copy.splice(to, 0, item);
  return copy;
}

export default function GalleryEditor({ value, demoMode, saving, onSave, onNotify }: GalleryEditorProps) {
  const [categories, setCategories] = useState<GalleryCategoryConfig[]>(() => (
    value.categories.map((cat) => ({ ...cat, caption: [...cat.caption] as [string, string] }))
  ));
  const [items, setItems] = useState<GalleryItem[]>(() => value.items.map((item) => ({ ...item })));
  const [filterCat, setFilterCat] = useState<string>('all');
  const [uploadCat, setUploadCat] = useState<string>(value.categories[1]?.id || value.categories[0]?.id || 'men');
  const [uploading, setUploading] = useState(false);
  const [newCatName, setNewCatName] = useState('');

  const categoryById = useMemo(
    () => new Map(categories.map((cat) => [cat.id, cat])),
    [categories],
  );

  const visibleItems = useMemo(
    () => (filterCat === 'all' ? items : items.filter((item) => item.category === filterCat)),
    [filterCat, items],
  );

  const addCategory = () => {
    const tag = newCatName.trim();
    if (!tag) return;
    const id = `cat-${Date.now().toString(36)}`;
    setCategories((prev) => [
      ...prev,
      { id, tag, caption: [tag, 'работы ПРАЙМ'] },
    ]);
    setUploadCat(id);
    setFilterCat(id);
    setNewCatName('');
  };

  const updateCategory = (catIdx: number, patch: Partial<GalleryCategoryConfig>) => {
    setCategories((prev) => prev.map((cat, idx) => (idx === catIdx ? { ...cat, ...patch } : cat)));
  };

  const removeCategory = (catIdx: number) => {
    const target = categories[catIdx];
    if (!target) return;
    const count = items.filter((item) => item.category === target.id).length;
    if (!window.confirm(`Удалить направление «${target.tag}»? (${count} фото в нём останутся в разделе «Все» или перенесутся в другой раздел.)`)) {
      return;
    }
    const fallbackId = categories.find((_, idx) => idx !== catIdx)?.id || 'men';
    setCategories((prev) => prev.filter((_, idx) => idx !== catIdx));
    setItems((prev) => prev.map((item) => (
      item.category === target.id
        ? { ...item, category: fallbackId, categoryLabel: categoryById.get(fallbackId)?.tag || item.categoryLabel }
        : item
    )));
    if (filterCat === target.id) setFilterCat('all');
  };

  const handleFilesSelected = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (!files.length) return;

    setUploading(true);
    try {
      const catConfig = categoryById.get(uploadCat) || categories[0];
      const added: GalleryItem[] = [];

      for (const file of files) {
        if (demoMode) {
          const previewUrl = URL.createObjectURL(file);
          const isVideo = file.type.startsWith('video/');
          added.push({
            id: `demo-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
            category: catConfig?.id || 'men',
            categoryLabel: catConfig?.tag || 'Фото',
            caption: file.name.replace(/\.[^.]+$/, ''),
            alt: `${catConfig?.tag || 'ПРАЙМ'}: новая работа`,
            src: previewUrl,
            mediaType: isVideo ? 'video' : 'image',
            mimeType: isVideo ? (file.type || 'video/mp4') : undefined,
            sourceLabel: 'Фото предоставлено для сайта ПРАЙМ',
            illustrative: false,
            userProvided: true,
          });
        } else {
          const uploaded = await uploadMediaFile(file, `gallery/${catConfig?.id || 'general'}`);
          added.push({
            id: `prime-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
            category: catConfig?.id || 'men',
            categoryLabel: catConfig?.tag || 'Фото',
            caption: file.name.replace(/\.[^.]+$/, ''),
            alt: `${catConfig?.tag || 'ПРАЙМ'}: новая работа`,
            src: uploaded.publicUrl,
            width: uploaded.width,
            height: uploaded.height,
            mediaType: uploaded.mediaType,
            mimeType: uploaded.mediaType === 'video' ? uploaded.mimeType : undefined,
            sourceLabel: 'Фото предоставлено для сайта ПРАЙМ',
            illustrative: false,
            userProvided: true,
          });
        }
      }

      setItems((prev) => [...added, ...prev]);
      onNotify(`Загружено файлов: ${added.length}. Нажмите «Сохранить галерею», чтобы опубликовать.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Ошибка загрузки фото.', true);
    } finally {
      setUploading(false);
    }
  };

  const updateItem = (itemId: string, patch: Partial<GalleryItem>) => {
    setItems((prev) => prev.map((item) => (item.id === itemId ? { ...item, ...patch } : item)));
  };

  const deleteItem = async (item: GalleryItem) => {
    if (!window.confirm(`Удалить «${item.caption || item.id}» из галереи?`)) return;
    setItems((prev) => prev.filter((entry) => entry.id !== item.id));
    if (!demoMode) {
      await deleteMediaByUrl(item.src);
    }
  };

  const setAsCover = (item: GalleryItem) => {
    setCategories((prev) => prev.map((cat) => (
      cat.id === item.category ? { ...cat, photoId: item.id } : cat
    )));
    onNotify(`Фото назначено обложкой направления «${categoryById.get(item.category)?.tag || item.category}».`);
  };

  return (
    <div className="admin-panel">
      <div className="admin-panel__head">
        <div>
          <h2>Галерея работ и интерьера</h2>
          <p className="admin-panel__desc">Фото автоматически сжимаются в WebP перед загрузкой. Можно добавлять новые разделы и обложки.</p>
        </div>
        <button
          type="button"
          className="admin-btn admin-btn--primary"
          disabled={saving || uploading}
          onClick={() => onSave({ categories, items })}
        >
          {saving ? 'Сохраняем…' : 'Сохранить галерею'}
        </button>
      </div>

      <div className="admin-card">
        <div className="admin-upload-box">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <strong>Загрузить новые фото (или MP4 до 15 МБ)</strong>
            <span className="admin-field__hint">Выберите направление и отметьте одно или несколько фото с телефона/ПК.</span>
          </div>
          <div className="admin-row-actions">
            <select
              className="admin-select"
              style={{ width: 'auto', minWidth: '190px' }}
              aria-label="Раздел для загрузки"
              value={uploadCat}
              onChange={(e) => setUploadCat(e.target.value)}
            >
              {categories.map((cat) => (
                <option value={cat.id} key={cat.id}>{cat.tag}</option>
              ))}
            </select>
            <label className="admin-btn admin-btn--primary" style={{ cursor: uploading ? 'wait' : 'pointer' }}>
              {uploading ? 'Загрузка…' : '+ Выбрать фото'}
              <input
                type="file"
                accept="image/*,video/mp4"
                multiple
                hidden
                disabled={uploading}
                onChange={handleFilesSelected}
              />
            </label>
          </div>
        </div>
      </div>

      <div className="admin-card">
        <div className="admin-card__head">
          <h3 className="admin-card__title">Направления галереи ({categories.length})</h3>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <input
              className="admin-input"
              style={{ width: '220px' }}
              placeholder="Новое направление"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') addCategory(); }}
            />
            <button type="button" className="admin-btn admin-btn--sm" onClick={addCategory}>+ Добавить</button>
          </div>
        </div>

        <div className="admin-service-list">
          {categories.map((cat, idx) => (
            <div className="admin-service-row" key={cat.id}>
              <div className="admin-field">
                <span className="admin-field__label">Тег карточки</span>
                <input
                  className="admin-input"
                  value={cat.tag}
                  onChange={(e) => updateCategory(idx, { tag: e.target.value })}
                />
              </div>
              <div className="admin-field">
                <span className="admin-field__label">Заголовок (строка 1)</span>
                <input
                  className="admin-input"
                  value={cat.caption[0]}
                  onChange={(e) => updateCategory(idx, { caption: [e.target.value, cat.caption[1]] })}
                />
              </div>
              <div className="admin-field">
                <span className="admin-field__label">Заголовок (строка 2)</span>
                <input
                  className="admin-input"
                  value={cat.caption[1]}
                  onChange={(e) => updateCategory(idx, { caption: [cat.caption[0], e.target.value] })}
                />
              </div>
              <div className="admin-row-actions" style={{ alignSelf: 'end' }}>
                <button
                  type="button"
                  className="admin-btn admin-btn--sm"
                  disabled={idx === 0}
                  onClick={() => setCategories((prev) => moveItem(prev, idx, idx - 1))}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="admin-btn admin-btn--sm"
                  disabled={idx === categories.length - 1}
                  onClick={() => setCategories((prev) => moveItem(prev, idx, idx + 1))}
                >
                  ↓
                </button>
                {categories.length > 1 && (
                  <button
                    type="button"
                    className="admin-btn admin-btn--sm admin-btn--danger"
                    onClick={() => removeCategory(idx)}
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="admin-card">
        <div className="admin-card__head">
          <h3 className="admin-card__title">Все медиафайлы ({visibleItems.length})</h3>
          <div className="admin-row-actions">
            <button
              type="button"
              className={`admin-btn admin-btn--sm${filterCat === 'all' ? ' admin-btn--primary' : ''}`}
              onClick={() => setFilterCat('all')}
            >
              Все ({items.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`admin-btn admin-btn--sm${filterCat === cat.id ? ' admin-btn--primary' : ''}`}
                onClick={() => setFilterCat(cat.id)}
              >
                {cat.tag} ({items.filter((i) => i.category === cat.id).length})
              </button>
            ))}
          </div>
        </div>

        <div className="admin-gallery-grid">
          {visibleItems.map((item) => {
            const globalIdx = items.findIndex((entry) => entry.id === item.id);
            const isCover = categoryById.get(item.category)?.photoId === item.id;
            const thumbSrc = item.mediaType === 'video' ? (item.poster || item.src) : item.src;

            return (
              <article className="admin-media-card" key={item.id}>
                <div className="admin-media-card__thumb">
                  {item.mediaType === 'video' && !item.poster ? (
                    <video src={item.src} muted playsInline style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <img src={thumbSrc} alt={item.alt} loading="lazy" />
                  )}
                  {isCover && <span className="admin-media-card__cover-badge">Обложка раздела</span>}
                </div>

                <div className="admin-media-card__body">
                  <div className="admin-field">
                    <span className="admin-field__label">Подпись</span>
                    <input
                      className="admin-input"
                      value={item.caption}
                      onChange={(e) => updateItem(item.id, { caption: e.target.value })}
                    />
                  </div>

                  <div className="admin-grid-2">
                    <div className="admin-field">
                      <span className="admin-field__label">Направление</span>
                      <select
                        className="admin-select"
                        value={item.category}
                        onChange={(e) => {
                          const nextCat = e.target.value;
                          updateItem(item.id, {
                            category: nextCat,
                            categoryLabel: categoryById.get(nextCat)?.tag || item.categoryLabel,
                          });
                        }}
                      >
                        {categories.map((cat) => (
                          <option value={cat.id} key={cat.id}>{cat.tag}</option>
                        ))}
                      </select>
                    </div>

                    <div className="admin-field">
                      <span className="admin-field__label">Метка</span>
                      <select
                        className="admin-select"
                        value={item.comparisonLabel ?? ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          updateItem(item.id, { comparisonLabel: val === 'До' || val === 'После' ? val : undefined });
                        }}
                      >
                        <option value="">Нет</option>
                        <option value="До">До</option>
                        <option value="После">После</option>
                      </select>
                    </div>
                  </div>

                  <div className="admin-row-actions" style={{ marginTop: 'auto', paddingTop: '0.35rem' }}>
                    {item.mediaType !== 'video' && !isCover && (
                      <button type="button" className="admin-btn admin-btn--sm" onClick={() => setAsCover(item)}>
                        На обложку
                      </button>
                    )}
                    <button
                      type="button"
                      className="admin-btn admin-btn--sm"
                      disabled={globalIdx <= 0}
                      onClick={() => setItems((prev) => moveItem(prev, globalIdx, globalIdx - 1))}
                    >
                      ←
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn--sm"
                      disabled={globalIdx < 0 || globalIdx >= items.length - 1}
                      onClick={() => setItems((prev) => moveItem(prev, globalIdx, globalIdx + 1))}
                    >
                      →
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn--sm admin-btn--danger"
                      onClick={() => deleteItem(item)}
                    >
                      Удалить
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
