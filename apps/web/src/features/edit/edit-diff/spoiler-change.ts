import { isEqual, omit } from 'lodash-es';
import type { Descendant, TElement, TText } from 'platejs';

import { type BlockDiff, DiffStatus } from './types';

/** What happened to the spoiler when nothing else was changed. */
export type SpoilerChange = 'added' | 'removed' | 'changed';

type Item = {
    spoiler?: boolean;
};

/** Change of the detail, media or relation. */
export const getItemSpoilerChange = (
    current?: Item | null,
    proposed?: Item | null,
): SpoilerChange | undefined => {
    if (!current || !proposed) return;
    if (Boolean(current.spoiler) === Boolean(proposed.spoiler)) return;
    if (!isEqual(omit(current, 'spoiler'), omit(proposed, 'spoiler'))) return;

    return proposed.spoiler ? 'added' : 'removed';
};

const SPOILERS = ['spoiler', 'spoiler_inline'];
const VOIDS = ['image', 'video'];

const isElement = (node: Descendant): node is TElement => 'children' in node;

const isSpoiler = (node: Descendant) =>
    isElement(node) && SPOILERS.includes(node.type);

const isEmptyParagraph = (node: Descendant) =>
    isElement(node) &&
    node.type === 'p' &&
    node.children.every((child) => !isElement(child) && child.text === '');

/** Properties which affect how the node looks like. */
const cleanProps = (node: Descendant) =>
    Object.fromEntries(
        Object.entries(node).filter(
            ([key, value]) =>
                key !== 'id' &&
                key !== 'children' &&
                value !== null &&
                value !== undefined &&
                value !== false,
        ),
    );

/** Texts are split by inline spoilers, so they have to be joined back. */
const joinTexts = (nodes: Descendant[]): Descendant[] => {
    const result: Descendant[] = [];

    for (const node of nodes) {
        const last = result[result.length - 1];

        if (isElement(node) || !last || isElement(last)) {
            result.push(node);
            continue;
        }

        if (isEqual(omit(node, 'text'), omit(last, 'text'))) {
            result[result.length - 1] = {
                ...last,
                text: `${last.text}${node.text}`,
            };
            continue;
        }

        result.push(node);
    }

    return result;
};

const isEmptyText = (node: Descendant) => !isElement(node) && node.text === '';

/** Copy of the nodes without any spoilers. */
const stripSpoilers = (nodes: Descendant[]): Descendant[] => {
    const stripped = nodes.flatMap((node): Descendant[] => {
        if (!isElement(node)) return [cleanProps(node) as TText];

        // Editor adds empty paragraphs to be able to leave the spoiler
        if (isSpoiler(node)) {
            return stripSpoilers(
                node.children.filter((child) => !isEmptyParagraph(child)),
            );
        }

        return [
            {
                ...cleanProps(node),
                children: stripSpoilers(node.children),
            } as TElement,
        ];
    });

    const filled = stripped.filter((node) => !isEmptyText(node));

    return joinTexts(filled);
};

/** Flag for every character and image: whether it's hidden. */
const getCoverage = (nodes: Descendant[], hidden = false): string =>
    nodes
        .map((node) => {
            const flag = hidden ? '1' : '0';

            if (!isElement(node))
                return flag.repeat((node as TText).text.length);
            if (VOIDS.includes(node.type)) return flag;

            return getCoverage(node.children, hidden || isSpoiler(node));
        })
        .join('');

const getCoverageChange = (before: TElement[], after: TElement[]) => {
    const current = getCoverage(before);
    const proposed = getCoverage(after);

    const flags = [...current].map((flag, index) => flag + proposed[index]);
    const isAdded = flags.includes('01');
    const isRemoved = flags.includes('10');

    if (isAdded && !isRemoved) return 'added';
    if (isRemoved && !isAdded) return 'removed';

    return 'changed';
};

export type BlockGroup = {
    status: DiffStatus;
    current: TElement[];
    proposed: TElement[];
    spoilerChange?: SpoilerChange;
};

const toBlocks = (block: TElement | null) => (block ? [block] : []);

const { CHANGED, UNCHANGED } = DiffStatus;

/** Number of rows, starting from the first one, where only spoilers differ. */
const findSpoilerRows = (rows: BlockDiff[]) => {
    const before: Descendant[] = [];
    const after: Descendant[] = [];

    for (const [index, row] of rows.entries()) {
        if (row.status === UNCHANGED) return 0;

        before.push(...stripSpoilers(toBlocks(row.current)));
        after.push(...stripSpoilers(toBlocks(row.proposed)));

        if (before.length > 0 && isEqual(before, after)) return index + 1;
    }

    return 0;
};

/**
 * Rows of the description. Several blocks put under one spoiler come as one
 * changed and many removed rows, they are joined when only spoilers differ.
 */
export const groupBlocks = (rows: BlockDiff[]): BlockGroup[] => {
    const groups: BlockGroup[] = [];
    let index = 0;

    while (index < rows.length) {
        const count = findSpoilerRows(rows.slice(index));
        const part = rows.slice(index, index + Math.max(count, 1));
        const current = part.flatMap((row) => toBlocks(row.current));
        const proposed = part.flatMap((row) => toBlocks(row.proposed));

        groups.push(
            count > 0
                ? {
                      status: CHANGED,
                      current,
                      proposed,
                      spoilerChange: getCoverageChange(current, proposed),
                  }
                : { status: part[0].status, current, proposed },
        );

        index += part.length;
    }

    return groups;
};
