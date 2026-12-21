import type { Descendant, TElement, TText } from 'platejs';

/** Mark of the changed text, rendered by `DiffMarkPlugin`. */
export const DIFF_MARK = 'diff_mark';

type Token = {
    text: string;
    /** Same for tokens which look the same: includes formatting and link. */
    key: string;
    isSpace: boolean;
    changed: boolean;
};

// Words, spaces and single punctuation marks
const TOKENS = /\s+|[\p{L}\p{M}\p{N}_'’ʼ-]+|./gsu;

/** Bigger parts are marked as a whole, comparing them would take too long. */
const MAX_CELLS = 1_000_000;

/** Blocks with less words in common have been rewritten, not corrected. */
const MIN_COMMON = 0.3;

const getMarks = ({ text, ...marks }: TText) =>
    Object.entries(marks)
        .filter(([, value]) => Boolean(value))
        .sort(([first], [second]) => first.localeCompare(second));

const getTokens = (node: Descendant, url: unknown = null): Token[] => {
    if ('children' in node) {
        const nextUrl = node.type === 'a' ? node.url : url;

        return (node.children as Descendant[]).flatMap((child) =>
            getTokens(child, nextUrl),
        );
    }

    const leaf = node as TText;
    const marks = getMarks(leaf);

    return (leaf.text.match(TOKENS) ?? []).map((text) => ({
        text,
        key: JSON.stringify([text, marks, url]),
        isSpace: text.trim() === '',
        changed: true,
    }));
};

const keep = (first: Token, second: Token) => {
    first.changed = false;
    second.changed = false;
};

/** Finds the longest common subsequence and marks it as unchanged. */
const matchTokens = (before: Token[], after: Token[]) => {
    if (before.length * after.length > MAX_CELLS) return;

    const width = after.length + 1;
    const lengths = new Uint32Array((before.length + 1) * width);

    for (let i = before.length - 1; i >= 0; i--) {
        for (let j = after.length - 1; j >= 0; j--) {
            lengths[i * width + j] =
                before[i].key === after[j].key
                    ? lengths[(i + 1) * width + j + 1] + 1
                    : Math.max(
                          lengths[(i + 1) * width + j],
                          lengths[i * width + j + 1],
                      );
        }
    }

    let i = 0;
    let j = 0;

    while (i < before.length && j < after.length) {
        if (before[i].key === after[j].key) {
            keep(before[i++], after[j++]);
        } else if (lengths[(i + 1) * width + j] >= lengths[i * width + j + 1]) {
            i++;
        } else {
            j++;
        }
    }
};

const compare = (before: Token[], after: Token[]) => {
    const limit = Math.min(before.length, after.length);
    let start = 0;
    let end = 0;

    while (start < limit && before[start].key === after[start].key) {
        keep(before[start], after[start]);
        start++;
    }

    while (
        end < limit - start &&
        before[before.length - 1 - end].key ===
            after[after.length - 1 - end].key
    ) {
        keep(before[before.length - 1 - end], after[after.length - 1 - end]);
        end++;
    }

    matchTokens(
        before.slice(start, before.length - end),
        after.slice(start, after.length - end),
    );
};

/** Spaces between two changed words belong to the same change. */
const joinChanges = (tokens: Token[]) => {
    tokens.forEach((token, index) => {
        if (
            token.isSpace &&
            tokens[index - 1]?.changed &&
            tokens[index + 1]?.changed
        ) {
            token.changed = true;
        }
    });
};

const isRewritten = (before: Token[], after: Token[]) => {
    const words = [...before, ...after].filter(({ isSpace }) => !isSpace);
    const common = words.filter(({ changed }) => !changed);

    return common.length < words.length * MIN_COMMON;
};

/** Copy of the node, its tokens are taken from the queue in the same order. */
const markNode = (node: Descendant, queue: Token[]): Descendant[] => {
    if ('children' in node) {
        const children = (node.children as Descendant[]).flatMap((child) =>
            markNode(child, queue),
        );

        return [{ ...node, children } as TElement];
    }

    const leaf = node as TText;
    const count = leaf.text.match(TOKENS)?.length ?? 0;
    const leaves: TText[] = [];
    let wasChanged: boolean | undefined;

    for (const { text, changed } of queue.splice(0, count)) {
        const last = leaves[leaves.length - 1];

        if (last && changed === wasChanged) {
            last.text += text;
        } else {
            leaves.push({
                ...leaf,
                text,
                ...(changed && { [DIFF_MARK]: true }),
            });
        }

        wasChanged = changed;
    }

    return leaves.length > 0 ? leaves : [leaf];
};

/**
 * Marks words which are different in two versions of the block. Blocks without
 * much in common are returned as they are: everything would be marked.
 */
export const highlightChanges = (
    before: TElement,
    after: TElement,
): [TElement, TElement] => {
    const beforeTokens = getTokens(before);
    const afterTokens = getTokens(after);

    compare(beforeTokens, afterTokens);

    if (isRewritten(beforeTokens, afterTokens)) return [before, after];

    joinChanges(beforeTokens);
    joinChanges(afterTokens);

    return [
        markNode(before, beforeTokens)[0] as TElement,
        markNode(after, afterTokens)[0] as TElement,
    ];
};
