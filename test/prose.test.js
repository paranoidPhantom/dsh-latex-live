import test from 'node:test';
import assert from 'node:assert/strict';
import { prepareProse } from '../src/prose.js';
import { makePreview } from '../src/preview.js';

const newton = String.raw`\[
\underbrace{x^2-2}_{\text{невязка}}
=\underbrace{(x-r)}_{\text{ошибка по }x}\,(x+r).
\]

For \(r=\sqrt{2}\) and \(x\ne-r\), this gives
\[
\underbrace{x-r}_{\text{ошибка по }x}
=\frac{\overbrace{x^2-2}^{\text{невязка}}}{x+r}.
\]

Near \(r\), the denominator approaches \(2r\), so
\[
x-r\approx\frac{x^2-2}{2\sqrt{2}}.
\]

The same factorization explains why Newton’s method converges so quickly here. For \(x_n>0\),
\[
\begin{aligned}
x_{n+1}
&=x_n-\underbrace{\frac{x_n^2-2}{2x_n}}_{\text{поправка Ньютона}}, \\[6pt]
\underbrace{x_{n+1}-r}_{\text{новая ошибка}}
&=\frac{\overbrace{(x_n-r)^2}^{\text{квадрат предыдущей ошибки}}}{2x_n}.
\end{aligned}
\]`;

test('each Newton formula renders before its closing delimiter and remains valid when settled', () => {
  const seen = new Set();
  for (let end = 1; end <= newton.length; end++) {
    const frame = prepareProse(newton.slice(0, end), true);
    for (const [key, f] of frame.formulas) {
      if (!f.closed && makePreview(f.source, true, f.display).html) seen.add(key);
    }
  }
  const settled = prepareProse(newton, false);
  assert.equal(settled.formulas.size, 9);
  for (const [key, f] of settled.formulas) {
    assert.ok(seen.has(key));
    assert.ok(f.closed);
    const html = makePreview(f.source, false, f.display).html;
    assert.match(html, /<math\b/u);
    assert.equal(html.includes('display="block"'), f.display);
  }
});

test('keeps prices literal, including the digit-leading prefix of a real formula', () => {
  for (const streaming of [true, false]) {
    for (const text of ['$2', '$5 and $10', '$2x', String.raw`\$x`]) {
      assert.equal(prepareProse(text, streaming).formulas.size, 0);
    }
    const { formulas } = prepareProse('$5 for $2x$ and $10', streaming);
    assert.deepEqual([...formulas.values()].map(f => f.source), ['$2x$']);
  }
});

test('single and double dollars select inline and display math in the same paragraph', () => {
  for (const [text, display] of [['$x', false], ['$$x', true]]) {
    for (const [streaming, source] of [[true, text], [false, text + (display ? '$$' : '$')]]) {
      const frame = prepareProse('Before ' + source + (streaming ? '' : ' after.'), streaming);
      assert.deepEqual([...frame.formulas.values()], [{ source, display, closed: !streaming }]);
    }
  }
});

test('leaves code and link destinations untouched', () => {
  for (const source of ['``a `$x$` b``', '`$x', '```js\n$x$\n```', '~~~math\n$x$\n~~~',
    '> ```\n> $x$\n> ```', '    $x$', '[link](https://example.org/$x$)']) {
    const frame = prepareProse(source, true);
    assert.equal(frame.text, source);
    assert.equal(frame.formulas.size, 0);
  }
});
