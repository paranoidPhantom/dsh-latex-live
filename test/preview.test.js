import test from 'node:test';
import assert from 'node:assert/strict';
import { makePreview, splitMath } from '../src/preview.js';

const sum = String.raw`$\sum_1^k n^`;
test('previews the opening delimiter and dangling exponent without altering source', () => {
  assert.deepEqual(splitMath(sum), { body: sum.slice(1), closed: false });
  const preview = makePreview(sum, true);
  assert.equal(preview.source, sum);
  assert.equal(preview.pending, false);
  assert.match(preview.html, /<math\b/);
  assert.match(preview.html, /<munderover><mo>∑<\/mo>.*<\/munderover>/);
  assert.doesNotMatch(preview.html, /n\^|<mpadded|<mtext/);
  assert.equal(makePreview(sum, false).html, null);
});

test('preserves an unknown command verbatim until it is complete', () => {
  const source = String.raw`$\Su`;
  assert.deepEqual(makePreview(source, true), { html: null, source, pending: true });
  assert.deepEqual(makePreview(source + '$', false), { html: null, source: source + '$', pending: false });
  const complete = makePreview(String.raw`$\sum_1^k n^2$`, false);
  assert.match(complete.html, /<math\b/);
  assert.equal(complete.pending, false);
});

test('handles display delimiters and temporarily closes braces', () => {
  for (const s of ['$$x^2$$', String.raw`\[x^2\]`, String.raw`\(x^2\)`, 'x^2']) {
    assert.match(makePreview(s, false).html, /<math\b/);
  }
  assert.match(makePreview(String.raw`$$\frac{1}{x`, true).html, /<mfrac>/);
  assert.match(makePreview('$$x$', true).html, /<mi>x<\/mi>/);
  assert.equal(splitMath(String.raw`$x\$`).closed, false);
});

test('clear math becomes sharp before the outer delimiter or reply closes', () => {
  const preview = makePreview(String.raw`$\sum_1^k n^2`, true);
  assert.match(preview.html, /<msup>/);
  assert.doesNotMatch(preview.html, /dsh-streaming-latex__pending/);
  assert.equal(preview.pending, false);
});

test('keeps valid aligned rows without rendering invalid tail text', () => {
  const source = String.raw`\begin{aligned}x&=1\\y&=\Su<z>`;
  const preview = makePreview(source, true);
  assert.match(preview.html, /<mtable[\s\S]*?<mi>x<\/mi>/);
  assert.doesNotMatch(preview.html, /\\Su|<mtext|<mpadded/);
  assert.equal(preview.pending, false);
  assert.equal(preview.source, source);
});

test('keeps valid nested math without emitting the unfinished tail', () => {
  const source = String.raw`\dfrac{1}{\sum_1^k n^`;
  const preview = makePreview(source, true);
  assert.match(preview.html, /<mfrac[\s\S]*<mo>∑<\/mo>/);
  assert.doesNotMatch(preview.html, /n\^|<mpadded|<mtext/);
  assert.doesNotMatch(preview.html, /DshPendingMathFragment/);
  assert.equal(preview.pending, false);
});

test('temporarily closes nested left delimiters without blurring their valid contents', () => {
  const simple = makePreview(String.raw`x+\left(\sum_1^k n^`, true);
  assert.equal(simple.pending, false);
  assert.match(simple.html, /<mo>∑<\/mo>/);
  assert.doesNotMatch(simple.html, /n\^|<mpadded|<mtext/);
  const source = String.raw`\left\{\frac{1}{\left[\sum_1^k n^`;
  const preview = makePreview(source, true);
  assert.equal(preview.pending, false);
  assert.match(preview.html, /<mfrac[\s\S]*<mo>∑<\/mo>/);
  assert.doesNotMatch(preview.html, /n\^|<mpadded|<mtext/);
  assert.equal(makePreview(source, false).html, null);
  assert.match(makePreview(source + String.raw`2\right]}\right\}`, false).html, /<mfrac/);
});

test('keeps primed bases attached to an unfinished script', () => {
  for (const tail of ["n'^", "n''_", "n'^{"]) {
    const preview = makePreview(`x + ${tail}`, true);
    assert.equal(preview.pending, false);
    assert.ok(!preview.html.includes(tail));
    assert.doesNotMatch(preview.html, /<mi>n<\/mi>/);
  }
});

test('does not render empty layout before the first valid symbol', () => {
  for (const source of ['{', '{}', String.raw`{\NotACommand`, '% comment\n\\NotACommand']) {
    assert.equal(makePreview(source, true).html, null, source);
  }
});

test('does not allow trusted TeX markup', () => {
  assert.equal(makePreview(String.raw`\href{javascript:alert(1)}{x}`, false).html, null);
});
