/** Footage: a clip plays muted and looped while it is on screen, and holds on its still with motion reduced.
 * The footage fades in over the still once a frame has drawn, so nothing pops. Each clip has its own pause control,
 * which wins over everything else. */
export function setupClips() {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  for (const clip of document.querySelectorAll<HTMLElement>('[data-clip]')) {
    const video = clip.querySelector('video');
    const still = clip.querySelector<HTMLImageElement>('.still');
    const button = clip.querySelector<HTMLButtonElement>('[data-clip-toggle]');
    if (!video || !button) continue;

    // The still fades up once it has decoded. A failed decode must not leave the frame dark.
    const light = () => clip.classList.add('lit');
    if (still && clip.classList.contains('lead')) {
      const decoded = still.complete ? still.decode() : new Promise<void>((resolve) => still.addEventListener('load', () => resolve(), { once: true }));
      void decoded.catch(() => {}).then(light);
      setTimeout(light, 1500);
    } else light();

    let visible = false;
    let reduced = motion.matches;
    /** What the visitor last asked for with the control, if anything. */
    let asked: 'play' | 'pause' | null = null;

    // The footage shows once it has a frame on screen, not when play was asked for.
    const started = () => clip.classList.add('started');
    video.addEventListener('playing', () => {
      if ('requestVideoFrameCallback' in video) video.requestVideoFrameCallback(started);
      else started();
    });

    const wants = () => (asked ? asked === 'play' : !reduced) && visible;
    const sync = () => {
      const playing = asked ? asked === 'play' : !reduced;
      button.textContent = playing ? 'Pause' : 'Play';
      button.setAttribute('aria-label', playing ? 'Pause footage' : 'Play footage');
      if (wants()) {
        video.autoplay = true;
        // A browser may refuse to play (data saver, no decoder): the still stays, which is the right fallback.
        video.play().catch(() => {});
      } else {
        video.autoplay = false;
        video.pause();
      }
    };

    button.hidden = false;
    button.addEventListener('click', () => {
      const playing = asked ? asked === 'play' : !reduced;
      asked = playing ? 'pause' : 'play';
      sync();
    });
    motion.addEventListener('change', (event) => {
      reduced = event.matches;
      // Reduced motion shows the still again, not a frozen frame.
      if (reduced && asked !== 'play') {
        clip.classList.remove('started');
        video.load();
      }
      sync();
    });
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }).observe(clip);
    sync();
  }
}
