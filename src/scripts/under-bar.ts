/** A caption or control that sits at the foot of a panel fades out before it slides under the floating title bar,
 * and back in on the way down. Marked with data-under-bar. */
export function setupUnderBar() {
  const bar = document.querySelector<HTMLElement>('[data-bar]');
  const nodes = [...document.querySelectorAll<HTMLElement>('[data-under-bar]')];
  if (!bar || !nodes.length || !('IntersectionObserver' in window)) return;
  const near = new Set<HTMLElement>();
  let frame = 0;
  const update = () => {
    frame = 0;
    const floor = bar.getBoundingClientRect().bottom;
    for (const node of near) {
      const share = Math.min(1, Math.max(0, (node.getBoundingClientRect().top - floor - 12) / 44));
      node.style.opacity = share === 1 ? '' : String(share);
      node.style.visibility = share === 0 ? 'hidden' : '';
    }
  };
  const schedule = () => {
    if (near.size && !frame) frame = requestAnimationFrame(update);
  };
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const node = entry.target as HTMLElement;
      if (entry.isIntersecting) near.add(node);
      else near.delete(node);
    }
    schedule();
  });
  nodes.forEach((node) => io.observe(node));
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
}
