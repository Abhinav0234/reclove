/** Runs the home page's closed loop from the page's own scroll. The section is tall and its content pins; how far the
 * reader has scrolled through it picks one of six beats. In each beat the Setpoint square travels to a node, the edge
 * it rides draws behind it, and the sentence for that node shows. Scrolling back runs it in reverse.
 * With motion reduced the section stays as it was built: finished diagram, every sentence. */

type Point = [number, number];
interface Plan {
  w: number;
  h: number;
  at: Record<string, Point>;
  edges: Point[][];
}

const BEATS = 6;
/** The share of a beat the square spends moving; it rests on its node for the remainder. */
const TRAVEL = 0.62;

const length = (points: Point[]) => points.slice(1).reduce((sum, [x, y], i) => sum + Math.abs(x - points[i][0]) + Math.abs(y - points[i][1]), 0);
/** The point a distance along a path of straight, axis-aligned segments. */
function along(points: Point[], distance: number): Point {
  let left = distance;
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1];
    const [bx, by] = points[i];
    const step = Math.abs(bx - ax) + Math.abs(by - ay);
    if (left <= step || i === points.length - 1) {
      const share = step ? Math.min(1, left / step) : 0;
      return [ax + (bx - ax) * share, ay + (by - ay) * share];
    }
    left -= step;
  }
  return points[0];
}
const clamp = (value: number) => Math.min(1, Math.max(0, value));
/** Ease in and out, so the square leaves a node gently and settles on the next. */
const ease = (t: number) => t * t * (3 - 2 * t);

function drawing(svg: SVGSVGElement) {
  const plan = JSON.parse(svg.dataset.plan!) as Plan;
  const centre = (key: string): Point => [plan.at[key][0] + plan.w / 2, plan.at[key][1] + plan.h / 2];
  const [see, act, again, finish] = ['see', 'act', 'again', 'finish'].map(centre);
  // The square's road in each moving beat, node centre to node centre. The way back to "see" turns one corner.
  const back: Point[] = [again, [see[0], again[1]], see];
  const routes: Point[][] = [[see, act], [act, again], back, [see, act, again, finish]];
  const edges = [...svg.querySelectorAll<SVGPathElement>('[data-edge]')];
  const heads = [...svg.querySelectorAll<SVGPathElement>('[data-head]')];
  const notes = [...svg.querySelectorAll<SVGTextElement>('[data-note]')];
  const nodes = [...svg.querySelectorAll<SVGGElement>('[data-node]')];
  const token = svg.querySelector<SVGRectElement>('[data-token]')!;
  const lengths = plan.edges.map(length);
  edges.forEach((edge, i) => (edge.style.strokeDasharray = String(lengths[i])));
  // Where along its road the square reaches the start of the edge it draws: [edge, road, distance].
  const manhattan = (a: Point, b: Point) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
  const starts = [
    manhattan(see, plan.edges[0][0]),
    manhattan(act, plan.edges[1][0]),
    manhattan(again, plan.edges[2][0]),
    length([see, act, again]) + manhattan(again, plan.edges[3][0]),
  ];

  /** The finished diagram, as the page was built: every edge drawn, "see again" live, no square in transit. */
  const rest = () => {
    token.style.opacity = '';
    for (const node of nodes) node.classList.toggle('live', node.dataset.node === 'again');
    for (const item of [...edges, ...heads, ...notes]) {
      item.style.opacity = '';
      item.style.strokeDashoffset = '';
    }
  };
  /** `leaving`: the pin has let go and the section is scrolling away, so the signal passes on to what comes next. */
  const set = (beat: number, t: number, leaving = false) => {
    // Beats 0 and 1 hold still. Beats 2 to 5 each ride one road.
    const road = beat >= 2 ? routes[beat - 2] : null;
    const distance = road ? length(road) * t : 0;
    const [x, y] = road ? along(road, distance) : see;
    token.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
    let live = '';
    if (beat >= 1 && !leaving) {
      for (const key of Object.keys(plan.at)) {
        const [nx, ny] = plan.at[key];
        if (x >= nx && x <= nx + plan.w && y >= ny && y <= ny + plan.h) live = key;
      }
    }
    for (const node of nodes) node.classList.toggle('live', node.dataset.node === live);
    // On a node the node itself turns signal, so the square hands its colour over and only shows in transit.
    token.style.opacity = beat >= 1 && !live && !leaving ? '1' : '0';
    edges.forEach((edge, i) => {
      // An edge is done once its beat has passed, and grows behind the square during its own beat.
      const own = i + 2;
      const share = beat > own ? 1 : beat < own ? 0 : clamp((distance - starts[i]) / lengths[i]);
      edge.style.strokeDashoffset = String(lengths[i] * (1 - share));
      edge.style.opacity = share > 0 ? '1' : '0';
      heads[i].style.opacity = share > 0.985 ? '1' : '0';
      // The edge's caption ("No · correct", "Yes") arrives with its edge.
      const note = notes[i - 2];
      if (note) note.style.opacity = share > 0.3 ? '1' : '0';
    });
  };
  return { set, rest };
}

export function setupRun() {
  const section = document.querySelector<HTMLElement>('[data-run]');
  if (!section || !('IntersectionObserver' in window)) return;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const draws = [...section.querySelectorAll<SVGSVGElement>('svg[data-plan]')].map(drawing);
  const beats = [...section.querySelectorAll<HTMLElement>('[data-beat]')];
  let near = false;
  let frame = 0;
  let shown = -1;

  const update = () => {
    frame = 0;
    if (motion.matches) return;
    const box = section.getBoundingClientRect();
    const travel = box.height - window.innerHeight;
    const progress = travel > 0 ? clamp(-box.top / travel) : 0;
    const beat = Math.min(BEATS - 1, Math.floor(progress * BEATS));
    const t = ease(clamp((progress * BEATS - beat) / TRAVEL));
    for (const draw of draws) draw.set(beat, t, -box.top > travel);
    // The sentence changes once the square is most of the way to its node. The first one waits for the section itself.
    const sentence = box.top > window.innerHeight * 0.7 ? -1 : beat >= 2 && t < 0.55 ? beat - 1 : beat;
    if (sentence === shown) return;
    shown = sentence;
    for (const node of beats) {
      const on = Number(node.dataset.beat) === sentence;
      node.classList.toggle('on', on);
      node.querySelector('.words')?.classList.toggle('in', on);
    }
  };
  const schedule = () => {
    if (near && !frame) frame = requestAnimationFrame(update);
  };
  new IntersectionObserver(([entry]) => {
    near = entry.isIntersecting;
    schedule();
  }).observe(section);
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  // With motion reduced the section rests: no pin, the finished diagram, every sentence.
  const mode = () => {
    section.classList.toggle('live', !motion.matches);
    shown = -2;
    if (!motion.matches) return update();
    for (const draw of draws) draw.rest();
    for (const node of beats) {
      node.classList.add('on');
      node.querySelector('.words')?.classList.add('in');
    }
  };
  motion.addEventListener('change', mode);
  mode();
}
