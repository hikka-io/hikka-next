import { ElementApi, KEYS, NodeApi, type TElement, type Value } from 'platejs';

import {
    API_LIMITS,
    type ArticleArgs,
    type ArticleContentEnum,
} from '@hikka/api';
import { isValidTitleLength, parseUrl } from '@hikka/core';

import {
    ELEMENT_IMAGE,
    HEADING_TYPES,
} from '@/components/plate/editor/plate-types';
import { getArticleDocument } from '@/components/plate/editor/value/submit-value';
import { hasPendingUploads } from '@/components/plate/editor/value/upload-placeholders';

import type { ArticleState } from './article-store';

export type ArticleContentBody = Omit<ArticleArgs, 'draft'>;

/** Mirrors `validate_document_length` in the backend `app/articles/schemas.py`. */
export const ARTICLE_TEXT_MAX = 65_536;

export type DocumentFacts = {
    /** The document a save sends: upload placeholders and blank blocks dropped. */
    submitted: Value;
    /** Code points of every text node, as the backend counts them. */
    characters: number;
    words: number;
    pendingUploads: boolean;
    /** The backend rejects a document that uses one image twice. */
    duplicateImages: boolean;
    linkError?: string;
};

const EMPTY_DOCUMENT: Value = [];
const LINK_URL_MAX = 2083;
const LINK_PROTOCOLS = new Set(['http:', 'https:', 'mailto:']);

// Every edit makes a new document, so one analysis per document serves all the selectors reading it.
const factsCache = new WeakMap<Value, DocumentFacts>();

// The backend accepts absolute HTTP(S) and mailto links outside headings.
const inspectElements = (document: Value) => {
    const root = { children: document } as TElement;
    const urls: string[] = [];
    let linkError: string | undefined;

    for (const [node, path] of NodeApi.elements(root)) {
        if (node.type === ELEMENT_IMAGE) {
            urls.push(String(node.url ?? ''));
        }
        if (linkError || node.type !== KEYS.link) continue;

        const inHeading = [...NodeApi.ancestors(root, path)].some(
            ([parent]) =>
                ElementApi.isElement(parent) && HEADING_TYPES.has(parent.type),
        );
        const label = NodeApi.string(node).slice(0, 40);
        const url = String(node.url ?? '');
        if (inHeading) {
            linkError = `Перенесіть посилання «${label}» із заголовка в абзац або приберіть посилання.`;
        } else if (url.length > LINK_URL_MAX) {
            linkError = `Скоротіть адресу посилання «${label}» до ${LINK_URL_MAX} символів.`;
        } else if (!LINK_PROTOCOLS.has(parseUrl(url)?.protocol ?? '')) {
            linkError = `Для посилання «${label}» вкажіть повну адресу HTTP, HTTPS або mailto.`;
        }
    }

    return { duplicateImages: new Set(urls).size !== urls.length, linkError };
};

export function documentFacts(document = EMPTY_DOCUMENT): DocumentFacts {
    const cached = factsCache.get(document);
    if (cached) return cached;

    const submitted = getArticleDocument(document);
    const texts = submitted.map((node) => NodeApi.string(node));

    const facts: DocumentFacts = {
        submitted,
        characters: texts.reduce((sum, text) => sum + [...text].length, 0),
        words: texts.join(' ').split(/\s+/).filter(Boolean).length,
        pendingUploads: hasPendingUploads(document),
        ...inspectElements(submitted),
    };

    factsCache.set(document, facts);
    return facts;
}

export function canSaveArticle(state: ArticleState): boolean {
    const facts = documentFacts(state.document);

    return (
        isValidTitleLength(state.title, API_LIMITS.articleTitle) &&
        !facts.pendingUploads &&
        facts.submitted.length > 0 &&
        facts.characters <= ARTICLE_TEXT_MAX &&
        !facts.duplicateImages &&
        !facts.linkError
    );
}

export function buildArticleContent(state: ArticleState): ArticleContentBody {
    return {
        title: state.title?.trim() ?? '',
        document: documentFacts(state.document).submitted,
        tags: state.tags,
        category: state.category,
        content: state.content
            ? {
                  slug: state.content.slug,
                  content_type: state.content.data_type as ArticleContentEnum,
              }
            : undefined,
    };
}
