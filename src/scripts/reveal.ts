/** Entrances: an element with the class "reveal" or "words" gets "in" when it comes on screen, and loses it when it
 * drops back below the screen, so it comes in again on the way back. An element marked data-manual is left to the
 * script that owns it. With motion reduced the stylesheet shows everything, so this has nothing left to do. */
export function setupReveal() {
  const nodes = [...document.querySelectorAll<HTMLElement>('.reveal, .words')].filter((node) => !node.hasAttribute('data-manual'));
  const show = (node: Element) => node.classList.add('in');
  if (!('IntersectionObserver' in window)) {
    nodes.forEach(show);
    return;
  }
  const enter = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) if (entry.isIntersecting) show(entry.target);
    },
    { rootMargin: '0px 0px -10% 0px' },
  );
  const leave = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting && entry.boundingClientRect.top >= (entry.rootBounds?.height ?? window.innerHeight)) entry.target.classList.remove('in');
    }
  });
  // A heading must not come in set in the fallback face, so the first entrances wait for the fonts, but not for long.
  const fonts = 'fonts' in document ? document.fonts.ready : Promise.resolve();
  const soon = new Promise((resolve) => setTimeout(resolve, 700));
  void Promise.race([fonts, soon]).then(() => {
    for (const node of nodes) {
      // What is on screen at load comes in at once: it must never wait on the observer and sit invisible.
      const box = node.getBoundingClientRect();
      if (box.top < window.innerHeight && box.bottom > 0) requestAnimationFrame(() => show(node));
      enter.observe(node);
      leave.observe(node);
    }
  });
}
