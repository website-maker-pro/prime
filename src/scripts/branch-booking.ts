import { BOOKING_TRIGGER_SELECTOR } from '../lib/booking';

const dialog = document.querySelector<HTMLDialogElement>('#branch-booking-dialog');

if (dialog && typeof dialog.showModal === 'function') {
  const serviceLabel = dialog.querySelector<HTMLElement>('[data-branch-picker-service]');
  let selectedService = '';
  let opener: HTMLElement | null = null;
  let previousOverflow = '';
  let previousGutter = '';
  let pointerStartedOnBackdrop = false;

  window.addEventListener('prime:service-selected', (event: Event) => {
    selectedService = (event as CustomEvent<{ service?: string }>).detail?.service?.trim() ?? '';
  });

  document.addEventListener('click', (event: MouseEvent) => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    const trigger = target.closest<HTMLAnchorElement>(BOOKING_TRIGGER_SELECTOR);
    if (!trigger || dialog.open) return;

    const service = trigger.dataset.bookingService?.trim() || selectedService;
    if (serviceLabel) {
      serviceLabel.textContent = service ? `Вы выбрали: ${service}` : '';
      serviceLabel.hidden = !service;
    }
    opener = trigger;
    // If modal initialization fails, retain the native anchor fallback.
    try {
      dialog.showModal();
    } catch {
      opener = null;
      return;
    }
    event.preventDefault();
    previousOverflow = document.documentElement.style.overflow;
    previousGutter = document.documentElement.style.scrollbarGutter;
    document.documentElement.style.scrollbarGutter = 'stable';
    document.documentElement.style.overflow = 'hidden';
  });

  dialog.querySelector('[data-branch-picker-close]')?.addEventListener('click', () => dialog.close());

  dialog.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab') return;
    const controls = Array.from(dialog.querySelectorAll<HTMLElement>('button:not([disabled]), a[href]'))
      .filter((control) => control.getClientRects().length > 0);
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  const isBackdrop = (event: PointerEvent) => {
    if (event.target !== dialog) return false;
    const box = dialog.getBoundingClientRect();
    return event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom;
  };
  dialog.addEventListener('pointerdown', (event) => { pointerStartedOnBackdrop = isBackdrop(event); });
  dialog.addEventListener('pointerup', (event) => {
    if (pointerStartedOnBackdrop && isBackdrop(event)) dialog.close();
    pointerStartedOnBackdrop = false;
  });
  dialog.addEventListener('pointercancel', () => { pointerStartedOnBackdrop = false; });

  // Native dialog provides Escape handling, focus containment and inert background.
  dialog.addEventListener('close', () => {
    document.documentElement.style.overflow = previousOverflow;
    document.documentElement.style.scrollbarGutter = previousGutter;
    pointerStartedOnBackdrop = false;
    if (opener?.isConnected && opener.getClientRects().length > 0) {
      opener.focus({ preventScroll: true });
    } else if (opener?.closest('#mobile-nav')) {
      document.querySelector<HTMLButtonElement>('.menu-toggle')?.focus({ preventScroll: true });
    }
    opener = null;
  });
}
