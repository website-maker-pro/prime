import { useCallback, useEffect, useState, type SyntheticEvent } from 'react';
import type { Session } from '@supabase/supabase-js';
import { getSupabaseClient, isSupabaseConfigured } from '../../lib/supabase';
import {
  DEFAULT_SITE_CONTENT,
  fetchLiveSiteContent,
  saveContentSection,
  type SiteContent,
  type SiteContentKey,
} from '../../lib/site-content';
import ServicesEditor from './ServicesEditor';
import GalleryEditor from './GalleryEditor';
import BusinessEditor from './BusinessEditor';
import HeroPromoEditor from './HeroPromoEditor';
import ReviewsEditor from './ReviewsEditor';

type AdminTab = 'services' | 'gallery' | 'business' | 'hero' | 'reviews';

type AdminAppProps = {
  siteHomeHref: string;
};

const TABS: Array<{ id: AdminTab; label: string }> = [
  { id: 'services', label: 'Прайс и разделы' },
  { id: 'gallery', label: 'Галерея' },
  { id: 'business', label: 'Филиалы и мессенджеры' },
  { id: 'hero', label: 'Главная и акции' },
  { id: 'reviews', label: 'Отзывы' },
];

export default function AdminApp({ siteHomeHref }: AdminAppProps) {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured);
  const [demoMode, setDemoMode] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');

  const [content, setContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT);
  const [loadingContent, setLoadingContent] = useState(false);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>('services');
  const [toast, setToast] = useState<{ message: string; isError: boolean } | null>(null);

  const notify = useCallback((message: string, isError = false) => {
    setToast({ message, isError });
    window.setTimeout(() => {
      setToast((current) => (current?.message === message ? null : current));
    }, 3800);
  }, []);

  useEffect(() => {
    const client = getSupabaseClient();
    if (!client) return;

    client.auth.getSession().then(({ data }) => {
      setSession(data.session ?? null);
      setAuthReady(true);
    });

    const { data: sub } = client.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAuthReady(true);
    });

    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) return;
    let active = true;
    setLoadingContent(true);
    fetchLiveSiteContent(true)
      .then((live) => {
        if (active) setContent(live);
      })
      .finally(() => {
        if (active) setLoadingContent(false);
      });
    return () => { active = false; };
  }, [session]);

  const handleLogin = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    const client = getSupabaseClient();
    if (!client) return;

    setAuthError('');
    setAuthBusy(true);
    try {
      const { error } = await client.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        setAuthError(error.message === 'Invalid login credentials' ? 'Неверный email или пароль.' : error.message);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    const client = getSupabaseClient();
    if (client) await client.auth.signOut();
    setDemoMode(false);
    setSession(null);
  };

  const handleSaveSection = async <K extends SiteContentKey>(key: K, data: SiteContent[K], successText: string) => {
    if (demoMode) {
      setContent((prev) => ({ ...prev, [key]: data }));
      notify(`${successText} (демо-режим: для публикации подключите Supabase)`);
      return;
    }

    setSaving(true);
    try {
      await saveContentSection(key, data);
      setContent((prev) => ({ ...prev, [key]: data }));
      notify(successText);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Не удалось сохранить изменения.', true);
    } finally {
      setSaving(false);
    }
  };

  if (!authReady) {
    return (
      <div className="admin-auth-wrap">
        <div className="admin-auth-card">
          <p style={{ margin: 0, color: 'var(--admin-muted)' }}>Проверяем авторизацию…</p>
        </div>
      </div>
    );
  }

  if (!session && !demoMode) {
    return (
      <div className="admin-auth-wrap">
        <div className="admin-auth-card">
          <div className="admin-brand">
            <span className="admin-brand__mark">P</span>
            <div>
              <h1 style={{ fontSize: '1.25rem' }}>ПРАЙМ · Админ-панель</h1>
              <span className="admin-field__hint">Управление прайсом, галереей и контактами</span>
            </div>
          </div>

          {!isSupabaseConfigured ? (
            <>
              <div className="admin-alert admin-alert--warn">
                Ключи Supabase ещё не подключены к сайту. Выполните 4 шага настройки ниже или откройте демо-режим для проверки интерфейса.
              </div>
              <ol className="admin-setup-steps">
                <li>Создайте бесплатный проект на <strong>supabase.com</strong>.</li>
                <li>В <strong>SQL Editor</strong> выполните скрипт из файла <code>supabase/schema.sql</code>.</li>
                <li>В разделе <strong>Authentication → Users</strong> создайте аккаунт администратора (email + пароль) и отключите публичную регистрацию.</li>
                <li>Добавьте <code>PUBLIC_SUPABASE_URL</code> и <code>PUBLIC_SUPABASE_ANON_KEY</code> в <strong>GitHub → Settings → Secrets and variables → Actions</strong> (или в локальный <code>.env</code>) и перезапустите сборку.</li>
              </ol>
              <div className="admin-row-actions">
                <button type="button" className="admin-btn admin-btn--primary" onClick={() => setDemoMode(true)}>
                  Открыть демо-режим админки
                </button>
                <a className="admin-btn" href={siteHomeHref}>← На сайт</a>
              </div>
            </>
          ) : (
            <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              {authError && <div className="admin-alert admin-alert--error">{authError}</div>}
              <div className="admin-field">
                <label className="admin-field__label" htmlFor="admin-email">Email администратора</label>
                <input
                  id="admin-email"
                  className="admin-input"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="admin-field">
                <label className="admin-field__label" htmlFor="admin-password">Пароль</label>
                <input
                  id="admin-password"
                  className="admin-input"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <div className="admin-row-actions" style={{ marginTop: '0.25rem' }}>
                <button type="submit" className="admin-btn admin-btn--primary" disabled={authBusy}>
                  {authBusy ? 'Входим…' : 'Войти в админку'}
                </button>
                <a className="admin-btn" href={siteHomeHref}>← На сайт</a>
              </div>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="admin-shell">
      <header className="admin-topbar">
        <div className="admin-topbar__inner">
          <div className="admin-brand">
            <span className="admin-brand__mark">P</span>
            <span className="admin-brand__title">PRIME</span>
            <span className={`admin-brand__badge${demoMode ? ' admin-brand__badge--demo' : ''}`}>
              {demoMode ? 'Демо-режим (без сохранения в БД)' : 'Админ-панель'}
            </span>
          </div>

          <div className="admin-topbar__actions">
            {session?.user.email && <span className="admin-user-email">{session.user.email}</span>}
            <a className="admin-btn admin-btn--sm" href={siteHomeHref} target="_blank" rel="noopener noreferrer">
              Открыть сайт ↗
            </a>
            <button type="button" className="admin-btn admin-btn--sm" onClick={handleLogout}>
              {demoMode ? 'Выйти из демо' : 'Выйти'}
            </button>
          </div>
        </div>
      </header>

      <div className="admin-tabs-bar">
        <nav className="admin-tabs" role="tablist" aria-label="Разделы админ-панели">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              className="admin-tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      <main className="admin-main">
        {loadingContent ? (
          <div className="admin-card">Загружаем актуальные данные сайта…</div>
        ) : (
          <>
            {activeTab === 'services' && (
              <ServicesEditor
                value={content.services}
                saving={saving}
                onSave={(next) => handleSaveSection('services', next, 'Прайс-лист сохранён и обновлён на сайте.')}
              />
            )}
            {activeTab === 'gallery' && (
              <GalleryEditor
                value={content.gallery}
                demoMode={demoMode}
                saving={saving}
                onSave={(next) => handleSaveSection('gallery', next, 'Галерея сохранена и обновлена на сайте.')}
                onNotify={notify}
              />
            )}
            {activeTab === 'business' && (
              <BusinessEditor
                value={content.business}
                saving={saving}
                onSave={(next) => handleSaveSection('business', next, 'Контакты и мессенджеры обновлены.')}
              />
            )}
            {activeTab === 'hero' && (
              <HeroPromoEditor
                heroValue={content.hero}
                promoValue={content.promo}
                demoMode={demoMode}
                saving={saving}
                onSaveHero={(next) => handleSaveSection('hero', next, 'Первый экран обновлён.')}
                onSavePromo={(next) => handleSaveSection('promo', next, 'Баннер акций обновлён.')}
                onNotify={notify}
              />
            )}
            {activeTab === 'reviews' && (
              <ReviewsEditor
                value={content.reviews}
                saving={saving}
                onSave={(next) => handleSaveSection('reviews', next, 'Отзывы сохранены.')}
              />
            )}
          </>
        )}
      </main>

      {toast && (
        <div className={`admin-toast${toast.isError ? ' admin-toast--error' : ''}`} role="status" aria-live="polite">
          {toast.message}
        </div>
      )}
    </div>
  );
}
