/** The title bar: draws in to a floating glass bar once the page has moved, takes the tone of the section under it,
 * and opens as a menu on a narrow screen. */
export function setupMasthead() {
  const header = document.querySelector<HTMLElement>('[data-masthead]');
  const bar = header?.querySelector<HTMLElement>('[data-bar]');
  const toggle = header?.querySelector<HTMLButtonElement>('[data-menu-toggle]');
  const nav = header?.querySelector<HTMLElement>('[data-nav]');
  if (!header || !bar || !toggle || !nav) return;

  const announce = document.querySelector<HTMLElement>('.announce');
  let open = false;
  let frame = 0;

  const update = () => {
    frame = 0;
    // How far down the page the reader is, for the line along the bar's foot.
    const travel = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.setProperty('--p', (travel > 0 ? Math.min(1, window.scrollY / travel) : 0).toFixed(4));
    // The bar floats once the announcement above it has left the screen.
    header.classList.toggle('scrolled', window.scrollY > (announce?.offsetHeight ?? 0) + 8);
    // The page layers under the bar decide its tone. Three points along it vote, so two dark panels side by side
    // with a light gutter between them still read as dark.
    const box = bar.getBoundingClientRect();
    const y = box.top + box.height / 2;
    const dark = [0.25, 0.5, 0.75].filter((share) => {
      const under = document.elementsFromPoint(box.left + box.width * share, y).find((node) => !header.contains(node));
      return under?.closest('[data-theme="dark"], .field-clove');
    }).length;
    bar.dataset.theme = dark >= 2 ? 'dark' : 'light';
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };

  const setOpen = (next: boolean) => {
    open = next;
    header.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };

  toggle.addEventListener('click', () => setOpen(!open));
  nav.addEventListener('click', (event) => {
    if ((event.target as Element).closest('a')) setOpen(false);
  });
  document.addEventListener('pointerdown', (event) => {
    if (open && !header.contains(event.target as Node)) setOpen(false);
  });
  document.addEventListener('keydown', (event) => {
    if (!open) return;
    if (event.key === 'Escape') {
      setOpen(false);
      toggle.focus();
      return;
    }
    if (event.key !== 'Tab') return;
    // Focus stays within the open menu and its toggle.
    const items = [toggle, ...nav.querySelectorAll<HTMLElement>('a')];
    const index = items.indexOf(document.activeElement as HTMLElement);
    const next = event.shiftKey ? index - 1 : index + 1;
    if (next < 0 || next >= items.length) {
      event.preventDefault();
      items[next < 0 ? items.length - 1 : 0].focus();
    }
  });
  window.matchMedia('(min-width: 861px)').addEventListener('change', () => setOpen(false));

  // Signal Orange marks one thing in a view. While a diagram's live node or another signal mark is on screen,
  // the progress line gives the colour up and draws in ink.
  if ('IntersectionObserver' in window) {
    const signals = new Set<Element>();
    const watch = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) signals.add(entry.target);
        else signals.delete(entry.target);
      }
      header.classList.toggle('signal-yield', signals.size > 0);
    });
    document.querySelectorAll('[data-signal]').forEach((node) => watch.observe(node));
  }

  update();
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('load', schedule);
}
