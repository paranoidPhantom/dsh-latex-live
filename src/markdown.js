import { makePreview } from './preview.js';
import { prepareProse } from './prose.js';

// DSH 0.2.2-rc.5 exports MarkdownText as a shared memo component. Wrap its
// render function, not the chat node: the host keeps its hooks and Markdown UI.
export function installMarkdown(MarkdownText, React) {
  const original = MarkdownText?.type;
  if (typeof original !== 'function' || !Object.getOwnPropertyDescriptor(MarkdownText, 'type')?.writable) return;
  let active = true;
  const Formula = React.memo(function Formula({ source, display, partial }) {
    const { html } = makePreview(source, partial, display);
    if (!html) return source;
    return React.createElement('span', {
      className: display ? 'dsh-streaming-latex' : undefined,
      dangerouslySetInnerHTML: { __html: html },
    });
  });

  function substitute(node, formulas) {
    if (Array.isArray(node)) {
      const children = node.map(child => substitute(child, formulas));
      return children.some((child, i) => child !== node[i]) ? children : node;
    }
    if (!React.isValidElement(node)) return node;
    const children = node.props.children;
    const formula = node.type === 'code' && formulas.get(children);
    if (formula) return React.createElement(Formula, { key: node.key, source: formula.source,
      display: formula.display, partial: !formula.closed });
    const next = substitute(children, formulas);
    return next === children ? node : React.cloneElement(node, null, next);
  }

  function liveMarkdown(props) {
    // AssistantMarkdown supplies pathImages and streaming even on settled turns.
    // Other consumers (README pages, reasoning, compaction) keep their renderer.
    if (!active || !props.pathImages || typeof props.streaming !== 'boolean' || !/[\\$]/u.test(props.text)) return original(props);
    const frame = prepareProse(props.text, props.streaming);
    const tree = original({ ...props, text: frame.text });
    return frame.formulas.size ? substitute(tree, frame.formulas) : tree;
  }
  MarkdownText.type = liveMarkdown;
  return () => {
    active = false;
    if (MarkdownText.type === liveMarkdown) MarkdownText.type = original;
  };
}
