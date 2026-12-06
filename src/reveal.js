const duration = 480;

export function revealProgress(elapsed) {
  const t = Math.max(0, Math.min(1, elapsed / duration));
  return 1 - (1 - t) ** 3;
}
const structural = new Set(['math', 'semantics', 'mrow', 'mtable', 'mtr', 'mtd', 'mstyle']);
const isLayout = node => structural.has(node.localName)
  || /^(?:mfrac|msup|msub|msubsup|munder|mover|munderover)$/u.test(node.localName);
const zeroSpace = node => node.localName === 'mspace' && /^0(?:[a-z]+)?$/u.test(node.getAttribute('width') ?? '');
const children = node => [...node.children].filter(child => child.localName !== 'annotation' && !zeroSpace(child));

// A structural node's children can grow without replaying the whole row.
// Keep the base of a script at the same path as its unadorned symbol, so
// adding an exponent doesn't replay the base.
function atoms(node, path = '', result = []) {
  if (!isLayout(node)) {
    result.push({ node, path, signature: node.outerHTML });
  } else {
    const script = /^(?:msup|msub|msubsup|munder|mover|munderover)$/u.test(node.localName);
    children(node).forEach((child, i) => atoms(child, script && i === 0 ? path : `${path}/${i}`, result));
  }
  return result;
}

function mathAtoms(root) {
  const math = root.querySelector('math');
  if (!math) return [];
  const top = math.querySelector('semantics')?.firstElementChild;
  if (!top) return [];
  // KaTeX adds a root mrow only for multi-atom expressions. Normalize it
  // so `x` -> `x+y` does not replay the existing `x`.
  return (top.localName === 'mrow' ? children(top) : [top])
    .flatMap((node, i) => atoms(node, String(i)));
}

export function revealMath(root, html, streaming, state, reduceMotion) {
  const previous = state.atoms ?? new Map();
  const now = performance.now();
  const canStart = streaming || state.streaming;
  state.streaming = streaming;
  root.innerHTML = html ?? '';
  const next = new Map();
  const active = [];
  for (const { node, path, signature } of mathAtoms(root)) {
    const old = previous.get(path);
    const start = old?.signature === signature ? old.start : canStart ? now : null;
    next.set(path, { signature, start });
    if (!reduceMotion && start !== null && now - start < duration) active.push({ node, start });
  }
  state.atoms = next;
  const viewport = root.parentElement;
  const first = !previous.size && active.length ? now : state.first;
  state.first = !reduceMotion && next.size && first != null && now - first < duration ? first : null;
  const whole = state.first !== null;
  // Only the HTML viewport changes width. Its child keeps the measured
  // natural width, and subsequent atoms are clipped in place so native
  // MathML layout, operator spacing, and stretch sizes stay untouched.
  const width = root.getBoundingClientRect().width;
  const lastWidth = state.naturalWidth ?? 0;
  const initialWidth = state.visibleWidth ?? lastWidth;
  state.naturalWidth = width;
  let growth = state.growth;
  if (reduceMotion || !canStart || width < lastWidth) growth = null;
  else if (whole || width > lastWidth) {
    if (growth?.to !== width) growth = { from: whole && !previous.size ? 0 : initialWidth, to: width, start: now };
  }
  if (growth && (growth.from >= width || now - growth.start >= duration)) growth = null;
  state.growth = growth;
  const stage = viewport.parentElement;
  if (growth) {
    viewport.setAttribute('data-revealing', '');
    stage.style.width = `${width}px`;
    root.style.width = `${width}px`;
  }
  // Atoms included in the first whole-formula fade must not fade out again
  // after the next update hands off to per-atom effects.
  if (whole) for (const entry of next.values()) entry.start = state.first;
  const effects = whole ? [{ node: root, start: state.first }] : active;
  let frame;
  function reset() {
    viewport.style.removeProperty('width');
    viewport.removeAttribute('data-revealing');
    stage.style.removeProperty('width');
    root.style.removeProperty('width');
    for (const { node } of effects) {
      node.style.removeProperty('clip-path');
      node.style.removeProperty('opacity');
      node.style.removeProperty('filter');
    }
  }
  function paint(time) {
    let running = false;
    state.visibleWidth = width;
    if (growth && time - growth.start < duration) {
      state.visibleWidth = growth.from + (growth.to - growth.from) * revealProgress(time - growth.start);
      viewport.style.width = `${state.visibleWidth}px`;
      running = true;
    } else if (growth && state.growth === growth) {
      viewport.style.removeProperty('width');
      viewport.removeAttribute('data-revealing');
      stage.style.removeProperty('width');
      root.style.removeProperty('width');
      state.growth = null;
    }
    for (const { node, start } of effects) {
      const elapsed = time - start;
      const eased = revealProgress(elapsed);
      if (elapsed >= duration) {
        node.style.removeProperty('clip-path');
        node.style.removeProperty('opacity');
        node.style.removeProperty('filter');
        continue;
      }
      if (node !== root) node.style.clipPath = `inset(-1em ${(1 - eased) * 100}% -1em 0)`;
      node.style.opacity = String(eased);
      node.style.filter = `blur(${(1 - eased) * 3}px)`;
      running = true;
    }
    if (running) frame = requestAnimationFrame(paint);
    else reset();
  }
  paint(now);
  return () => {
    if (frame !== undefined) cancelAnimationFrame(frame);
    reset();
  };
}
