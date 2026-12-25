import temml from 'temml';
import type { Root } from 'mdast';
import type { InlineMath, Math } from 'mdast-util-math';
import { visit } from 'unist-util-visit';

/**
 * Turns the math nodes from remark-math into MathML, which browsers lay out
 * themselves: no math webfonts, and no stylesheet that has to match the
 * markup's version.
 *
 * Temml rather than KaTeX's `output: 'mathml'`, because KaTeX marks bold and
 * blackboard letters with `mathvariant`, which Chrome ignores, so \mathbb{S}
 * came out as a plain S. Temml writes the Unicode letters themselves.
 *
 * The result is an html node, so this must run after remark-math and needs
 * rehype-raw to parse it. LaTeX that does not parse fails the build.
 */
export default function remarkMathml() {
    return (tree: Root) => {
        visit(tree, ['math', 'inlineMath'], (node, index, parent) => {
            if (!parent || index === undefined) return;
            const { type, value } = node as Math | InlineMath;
            parent.children[index] = { type: 'html', value: wrap(render(value, type === 'math'), type === 'math') };
        });
    };
}

/** Characters past which a formula inside a sentence can outgrow a phone screen. */
const LONG_INLINE = 24;

/** Wrappers that prose.css lets scroll when the math is wider than the page. */
function wrap(mathml: string, display: boolean): string {
    if (display) return `<div class="math-display">${mathml}</div>`;
    const characters = mathml.replace(/<[^>]*>/g, '').length;
    return characters > LONG_INLINE ? `<span class="math-long">${mathml}</span>` : mathml;
}

function render(tex: string, displayMode: boolean): string {
    try {
        // `wrap` lets formulas inside a sentence break after = or +. Safari ignores it.
        return temml.renderToString(tex, { displayMode, throwOnError: true, wrap: 'tex' });
    } catch (error) {
        throw new Error(`Could not render the math "${tex}": ${error instanceof Error ? error.message : error}`);
    }
}
