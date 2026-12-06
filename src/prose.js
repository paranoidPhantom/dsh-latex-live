// Mask only the display copy. The host still parses one Markdown document,
// so a formula inside a list, link label, or emphasis stays in that context.
export function prepareProse(text, streaming) {
  let prefix = 'dsh-latex-live:';
  while (text.includes(prefix)) prefix += ':';
  const formulas = new Map();
  const pieces = [];
  let copied = 0;
  function replace(start, end, value) {
    pieces.push(text.slice(copied, start), value);
    copied = end;
  }
  let fence = null;
  for (let i = 0; i < text.length;) {
    if (i === 0 || text[i - 1] === '\n') {
      const newline = text.indexOf('\n', i);
      const end = newline < 0 ? text.length : newline;
      const line = text.slice(i, end);
      const marker = /^(?: {0,3}>[ \t]?)*[ \t]*(?:[-+*] |\d+[.)] )?(`{3,}|~{3,})(.*)$/u.exec(line);
      if (fence || marker) {
        if (!fence) fence = marker[1];
        else if (marker && marker[1].startsWith(fence) && !marker[2].trim()) fence = null;
        i = end + 1;
        continue;
      }
      if (/^(?: {4}|\t)/u.test(line)) { i = end + 1; continue; }
    }
    if (text[i] === '`') {
      let end = i + 1;
      while (text[end] === '`') end++;
      const run = text.slice(i, end);
      // A longer backtick run does not close a shorter inline-code span.
      let close = end;
      while ((close = text.indexOf('`', close)) >= 0) {
        let after = close + 1;
        while (text[after] === '`') after++;
        if (after - close === run.length) break;
        close = after;
      }
      const boundary = /\n[ \t]*\r?\n/u.exec(text.slice(end, close < 0 ? text.length : close));
      if (boundary) i = end + boundary.index + boundary[0].length;
      else i = close < 0 ? (streaming ? text.length : end) : close + run.length;
      continue;
    }
    // Link destinations and autolinks are addresses, not visible math.
    if (text.startsWith('](', i)) {
      let depth = 1;
      i += 2;
      while (i < text.length && depth) {
        const char = text[i++];
        if (char === '\\') i++;
        else if (char === '(') depth++;
        else if (char === ')') depth--;
      }
      continue;
    }
    if (text[i] === '<' && /^<(?:https?:|mailto:)/iu.test(text.slice(i, i + 8))) {
      const end = text.indexOf('>', i + 1);
      i = end < 0 ? text.length : end + 1;
      continue;
    }
    const open = text.startsWith('$$', i) ? '$$' : text[i] === '$' ? '$' : text.slice(i, i + 2);
    const close = open === '\\[' ? '\\]' : open === '\\(' ? '\\)' : open;
    if (!['$', '$$', '\\[', '\\('].includes(open)) { i += text[i] === '\\' ? 2 : 1; continue; }
    const start = i + open.length;
    if (open === '$' && /\s/u.test(text[start] ?? ' ')) { i++; continue; }
    let end = start;
    while (end < text.length) {
      if (text.startsWith(close, end)) break;
      if (text[end] === '\n' && (open === '$' || /^\n[ \t]*\n/u.test(text.slice(end, end + 64)))) break;
      if (text[end] === '`') break;
      end += text[end] === '\\' && end + 1 < text.length ? 2 : 1;
    }
    const closed = text.startsWith(close, end) && (open !== '$' ||
      (end > start && !/\s/u.test(text[end - 1]) && !/\d/u.test(text[end + 1] ?? '')));
    if (!closed && (end !== text.length || !streaming || (open === '$' && /\d/u.test(text[start] ?? '')))) {
      // Prevent the settled host parser from pairing two separate prices.
      if (open === '$' && !streaming) replace(i, start, '\\$');
      i = start;
      continue;
    }
    const stop = end + (closed ? close.length : 0);
    const key = prefix + i;
    formulas.set(key, { source: text.slice(i, stop), display: open === '$$' || open === '\\[', closed });
    replace(i, stop, '`' + key + '`');
    i = stop;
  }
  return { text: pieces.length ? pieces.join('') + text.slice(copied) : text, formulas };
}
