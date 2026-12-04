const sectionIds = ['top', 'services', 'gallery', 'contacts', 'booking'];
const sectionLinks = Array.from(document.querySelectorAll<HTMLAnchorElement>('nav a[href^="#"], .header-book'))
  .filter((link) => sectionIds.includes(link.hash.slice(1)));
const sections = sectionIds
  .map((id) => document.getElementById(id))
  .filter((section): section is HTMLElement => section !== null);

let frame = 0;
let activeId = '';

function setCurrentSection(id: string) {
  if (id === activeId) return;
  activeId = id;
  for (const link of sectionLinks) {
    const current = link.hash === `#${id}`;
    link.classList.toggle('is-current', current);
    if (current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}

function updateCurrentSection() {
  frame = 0;
  let current = 'top';
  const readingLine = Math.min(window.innerHeight * .26, 200);
  for (const section of sections) {
    if (section.getBoundingClientRect().top <= readingLine) current = section.id;
  }
  setCurrentSection(current);
}

function scheduleCurrentSection() {
  if (!frame) frame = window.requestAnimationFrame(updateCurrentSection);
}

for (const link of sectionLinks) {
  link.addEventListener('click', () => setCurrentSection(link.hash.slice(1)));
}
if (sectionLinks.length) {
  updateCurrentSection();
  window.addEventListener('scroll', scheduleCurrentSection, { passive: true });
  window.addEventListener('resize', scheduleCurrentSection, { passive: true });
  window.addEventListener('hashchange', scheduleCurrentSection);
  window.addEventListener('pageshow', scheduleCurrentSection);
}
