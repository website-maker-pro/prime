import { fetchLiveSiteContent, sanitizeHref, type EditableBranch, type HeroContent } from '../lib/site-content';

function setText(el: Element | null, text: string) {
  if (el && el.textContent !== text) {
    el.textContent = text;
  }
}

function applyHero(hero: HeroContent) {
  const image = document.querySelector<HTMLImageElement>('[data-live-hero-image]');
  const safeImage = sanitizeHref(hero.imageUrl);
  if (image && safeImage && image.getAttribute('src') !== safeImage) {
    image.src = safeImage;
  }

  setText(document.querySelector('[data-live-hero-kicker]'), hero.kicker);

  const titleEl = document.querySelector('[data-live-hero-title]');
  if (titleEl) {
    titleEl.textContent = '';
    titleEl.append(document.createTextNode(hero.titleLine1));
    if (hero.titleLine2.trim()) {
      titleEl.append(document.createTextNode(' '));
      titleEl.append(document.createElement('br'));
      titleEl.append(document.createTextNode(hero.titleLine2));
    }
  }

  setText(document.querySelector('[data-live-hero-subtitle]'), hero.subtitle);
  setText(document.querySelector('[data-live-hero-line]'), hero.line);
}

function applyBranches(branches: EditableBranch[]) {
  const branchById = new Map(branches.map((branch) => [branch.id, branch]));

  document.querySelectorAll<HTMLElement>('[data-branch-id]').forEach((node) => {
    const branch = branchById.get(node.dataset.branchId || '');
    if (!branch) return;

    setText(node.querySelector('[data-live-branch-address]'), branch.addressShort);
    setText(node.querySelector('[data-live-branch-full-address]'), branch.address);

    const landmark = node.querySelector('[data-live-branch-landmark]');
    if (landmark) {
      landmark.textContent = '';
      landmark.append(document.createTextNode(branch.landmark));
      if (branch.parking.trim()) {
        const span = document.createElement('span');
        span.className = 'contacts-branch-qualifier';
        span.textContent = branch.parking;
        landmark.append(span);
      }
    }

    const phoneLink = node.querySelector<HTMLAnchorElement>('[data-live-branch-phone]');
    if (phoneLink) {
      phoneLink.textContent = branch.phoneDisplay;
      if (branch.phoneHref) phoneLink.href = branch.phoneHref;
    }

    const bookingLink = node.querySelector<HTMLAnchorElement>('[data-live-branch-booking]');
    if (bookingLink && branch.bookingUrl) {
      bookingLink.href = branch.bookingUrl;
      if (bookingLink.dataset.liveBookingFormat === 'provider') {
        bookingLink.textContent = `Онлайн-запись в ${branch.bookingProvider} ↗`;
      }
    }
  });

  document.querySelectorAll<HTMLAnchorElement>('[data-branch-booking-id]').forEach((option) => {
    const branch = branchById.get(option.dataset.branchBookingId || '');
    if (!branch) return;
    if (branch.bookingUrl) option.href = branch.bookingUrl;
    setText(option.querySelector('[data-live-branch-address]'), branch.addressShort);
    setText(option.querySelector('[data-live-branch-provider]'), `Онлайн-запись · ${branch.bookingProvider}`);
  });

  const hoursList = branches.map((b) => b.hours.trim()).filter(Boolean);
  const allSame = hoursList.length > 0 && hoursList.every((h) => h === hoursList[0]);
  const sharedText = allSame ? hoursList[0] : branches.map((b) => `${b.addressShort}: ${b.hours}`).join(' · ');

  setText(document.querySelector('[data-live-shared-hours]'), sharedText);
  setText(document.querySelector('[data-live-shared-hours-footer]'), allSame ? `${hoursList[0]} · оба филиала` : sharedText);
}

fetchLiveSiteContent()
  .then((content) => {
    applyHero(content.hero);
    applyBranches(content.business.branches);
  })
  .catch(() => {
    // Keep static fallback content intact
  });
