import { MarkdownPlugin } from '@platejs/markdown';
import { createSlateEditor, type Value } from 'platejs';
import { createPlateEditor } from 'platejs/react';

import { ArticleKit } from './article-kit';
import { MarkdownKit } from './plugins/markdown-kit';
import { withoutTriggerPlugins } from './plugins/trigger-plugins';
import { StaticKit } from './static-kit';

/**
 * Document in the shape the article editor holds it. Comparing normalized
 * documents keeps untouched blocks from being reported as changed.
 */
export function normalizeDocument(value: Value): Value {
    const editor = createPlateEditor({
        plugins: [...withoutTriggerPlugins(ArticleKit)],
        value: structuredClone(value),
        nodeId: false,
        shouldNormalizeEditor: true,
    });

    return editor.children as Value;
}

export function markdownToDocument(markdown: string): Value {
    const editor = createSlateEditor({
        nodeId: false,
        // The static kit renders the document, the markdown kit parses it
        plugins: [...StaticKit, ...MarkdownKit],
    });

    return editor
        .getApi(MarkdownPlugin)
        .markdown.deserialize(markdown) as Value;
}
