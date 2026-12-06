import katex from 'katex';

// KaTeX takes bare TeX. Treat an optional outer delimiter as closed in the
// display copy only; do not append anything to the Markdown or chat history.
export function splitMath(source) {
  const text = source.trim();
  for (const [open, close] of [['$$', '$$'], ['\\[', '\\]'], ['\\(', '\\)'], ['$', '$']]) {
    if (!text.startsWith(open)) continue;
    const rest = text.slice(open.length);
    const closed = rest.endsWith(close) && (rest.slice(0, -close.length).match(/\\*$/u)[0].length % 2 === 0);
    const body = closed ? rest.slice(0, -close.length) : rest;
    // In a double-dollar pair the final closing token may itself be half-streamed.
    const halfClose = !closed && open === '$$' && /(?<![\\$])\$$/u.test(body);
    return { body: (halfClose ? body.slice(0, -1) : body).trim(), closed };
  }
  return { body: text, closed: true };
}

function render(tex, displayMode) {
  if (!tex || tex.length > 12_000) return null;
  try {
    let blocked = false;
    const html = katex.renderToString(tex, {
      displayMode,
      output: 'mathml',
      throwOnError: true,
      strict: 'ignore',
      // KaTeX may emit a colored command placeholder even with throwOnError.
      trust: () => { blocked = true; return false; },
      maxExpand: 200,
      maxSize: 20,
    });
    // Empty groups/comments produce only layout nodes. They have no ink
    // and must not mount a preview on their own.
    return blocked || !/<(?:mi|mn|mo|mtext|ms|mfrac|msqrt|mroot|menclose|mspace)\b/u.test(html) ? null : html;
  } catch (error) {
    if (error instanceof katex.ParseError || error instanceof RangeError) return null;
    throw error;
  }
}

// Keep the longest renderable prefix, without putting any unfinished source
// or placeholder node into the MathML (including its TeX annotation).
function renderFragments(body, displayMode) {
  const tokens = [...body.matchAll(/\\(?:begin|end)\{[A-Za-z*]+\}|\\(?:[A-Za-z]+|[\s\S])|%[^\n]*|[^\s]/gu)];
  const candidates = [];
  const open = [];
  for (let i = 0; i < tokens.length; i++) {
    const { 0: token, index } = tokens[i];
    let end = index + token.length;
    if (token === '\\left' || token === '\\right' || token === '\\middle') {
      // The delimiter is part of the command, not an independent cut point.
      do { i++; } while (tokens[i]?.[0].startsWith('%'));
      const delimiter = tokens[i];
      if (!delimiter) break;
      end = delimiter.index + delimiter[0].length;
      // An invisible closing delimiter preserves the open side without
      // guessing whether the author will close it with `)`, `]`, or `.`.
      if (token === '\\left') open.push('\\right.');
      if (token === '\\right' && open.pop() !== '\\right.') break;
    } else {
      if (token === '{') open.push('}');
      if (token === '}' && open.pop() !== '}') break;
      if (token.startsWith('\\begin{')) open.push(`\\end{${token.slice(7, -1)}}`);
      if (token.startsWith('\\end{') && open.pop() !== token) break;
    }
    if (open.length > 16) continue;
    const next = tokens[i + 1]?.[0];
    // Keep prime runs attached to their base and any incomplete script.
    const previous = tokens[i - 1]?.[0];
    if (next === '^' || next === '_' || next === "'" || token === '^' || token === '_') continue;
    if (token === '{' && (previous === '^' || previous === '_') && !next) continue;
    // For a nested tail, provisionally close the innermost constructs first.
    candidates.push({ end, close: open.slice().reverse().join('') });
  }

  // Bound retry work while the model emits an invalid or incomplete suffix.
  for (const { end, close } of candidates.slice(-20).reverse()) {
    const prefix = body.slice(0, end);
    // A newline also ends a trailing TeX comment before synthetic closers.
    const html = render(close ? `${prefix}\n${close}` : prefix, displayMode);
    if (html) return html;
  }
  return null;
}

export function makePreview(source, streaming, displayMode = true) {
  const { body, closed } = splitMath(source);
  const html = closed || streaming ? render(body, displayMode) : null;
  if (html) return { html, source, pending: false };
  if (streaming && body && body.length <= 12_000) {
    const fragments = renderFragments(body, displayMode);
    if (fragments) return { html: fragments, source, pending: false };
  }
  return { html: null, source, pending: streaming };
}
