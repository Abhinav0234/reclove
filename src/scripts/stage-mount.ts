/** Puts the hidden-line stage in each [data-stage] box when the box comes near the screen, and wires its controls:
 * a pause button, and "stage:show" events from a model picker. Without WebGL the box says so and the page reads on. */
import type { Stage } from './stage';

function webglAvailable() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    // Let the test context go now rather than when it is collected: a page gets only so many.
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

async function mount(box: HTMLElement) {
  const canvas = box.querySelector<HTMLCanvasElement>('canvas')!;
  const status = box.querySelector<HTMLElement>('[data-stage-status]')!;
  const pause = box.querySelector<HTMLButtonElement>('[data-stage-pause]')!;
  const base = box.dataset.base!;
  let wanted = box.dataset.model!;
  let stage: Stage | null = null;
  // A picker may ask for a model before the stage exists.
  box.addEventListener('stage:show', (event) => {
    wanted = (event as CustomEvent<string>).detail;
    void show();
  });

  const fail = () => {
    box.classList.add('failed');
    status.hidden = false;
    status.textContent = 'This browser could not draw the model.';
  };

  /** Load the wanted model if it is new, saying how far along it is, then show it. */
  async function show() {
    if (!stage) return;
    const name = wanted;
    stage.setShot(name);
    status.hidden = false;
    try {
      await stage.load(name, (share) => {
        if (name === wanted) status.textContent = `Loading ${Math.round(share * 100)}%`;
      });
    } catch (error) {
      console.warn(error);
      if (name === wanted) fail();
      return;
    }
    if (name === wanted) status.hidden = true;
  }

  if (!webglAvailable()) {
    fail();
    return;
  }
  try {
    const { Stage } = await import('./stage');
    stage = new Stage(canvas, base, wanted);
  } catch (error) {
    console.warn(error);
    fail();
    return;
  }
  const live = stage;
  window.addEventListener('pagehide', (event) => {
    if (!event.persisted) live.dispose();
  });
  new IntersectionObserver(([entry]) => live.setVisible(entry.isIntersecting)).observe(box);

  let paused = false;
  // With motion reduced the system holds the model still: there is nothing to pause, so the control is not offered.
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  pause.hidden = reduced.matches;
  reduced.addEventListener('change', (event) => {
    pause.hidden = event.matches;
  });
  pause.addEventListener('click', () => {
    paused = !paused;
    live.setPaused(paused);
    pause.textContent = paused ? 'Play' : 'Pause';
    pause.setAttribute('aria-label', paused ? 'Play the model’s motion' : 'Pause the model’s motion');
  });

  live.start();
  await show();
  box.classList.add('ready');
}

export function setupStages() {
  for (const box of document.querySelectorAll<HTMLElement>('[data-stage]')) {
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        void mount(box);
      },
      { rootMargin: '60% 0px' },
    );
    near.observe(box);
  }
}
