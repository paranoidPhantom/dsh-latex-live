import { makePreview } from './preview.js';
import { revealMath } from './reveal.js';
import { installMarkdown } from './markdown.js';

const slot = 'conversation.chat.markdown.fence';
const css = `
.dsh-streaming-latex {
  display: block;
  overflow-x: auto;
  padding: .35em .2em;
  text-align: center;
  color: var(--dsw-alias-label-primary, currentColor);
}
.dsh-streaming-latex__stage {
  display: inline-block;
  vertical-align: top;
  text-align: start;
}
.dsh-streaming-latex__content { display: block; }
.dsh-streaming-latex__content[data-revealing] {
  overflow: hidden;
}
.dsh-streaming-latex__formula {
  display: block;
  width: max-content;
}
`;

window.__ModuleLoader__.load({
  id: 'dsh-latex-live',
  factory(require) {
    const { createElement: h, memo, useLayoutEffect, useMemo, useRef } = require('react');
    const MathFence = memo(function MathFence({ code, streaming }) {
      const preview = useMemo(() => makePreview(code, streaming), [code, streaming]);
      const root = useRef(null);
      const motion = useRef({});
      const visibleHtml = preview.html;
      useLayoutEffect(() => {
        if (visibleHtml === null) {
          motion.current = { streaming };
          return;
        }
        const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
        const render = () => revealMath(root.current, visibleHtml, streaming, motion.current, preference.matches);
        let cancel = render();
        const onChange = () => { cancel(); cancel = render(); };
        preference.addEventListener('change', onChange);
        return () => { preference.removeEventListener('change', onChange); cancel(); };
      }, [visibleHtml, streaming]);
      if (visibleHtml === null) return null;
      return h('div', { className: 'dsh-streaming-latex' },
        h('div', { className: 'dsh-streaming-latex__stage' },
          h('div', { className: 'dsh-streaming-latex__content' },
            h('div', { ref: root, className: 'dsh-streaming-latex__formula' }),
          ),
        ),
      );
    });
    return {
      inject: ['slots'],
      apply(ctx) {
        ctx.effect(() => installMarkdown(require('@deepseek-ai/dsh-client-ui-primitives').MarkdownText, require('react')));
        ctx.effect(() => {
          const style = document.createElement('style');
          style.textContent = css;
          document.head.append(style);
          return () => style.remove();
        });
        ctx.slots.inject(slot, () => ['math', 'latex'].map(key => ctx.slots.register({
          name: slot, key, id: 'streaming-latex/fixed-size-reveal', order: -100,
        }, MathFence)));
      },
    };
  },
});
