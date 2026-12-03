import type { Descendant, TElement } from 'platejs';

import { getOpcodes, type Opcode } from './sequence-matcher';
import { type BlockDiff, DiffStatus } from './types';

// Keep this file in sync with `app/edit/character/merge.py` of the backend: it
// shows the moderator what is going to be saved when the edit gets accepted.

type Document = TElement[] | null | undefined;

const isEmptyParagraph = (block: TElement) =>
    block.type === 'p' && block.children.every((child) => child.text === '');

/** Document without empty paragraphs the editor adds to its end. */
const trimDocument = (document: Document): TElement[] => {
    const result = [...(document ?? [])];

    while (result.length > 0 && isEmptyParagraph(result[result.length - 1])) {
        result.pop();
    }

    return result;
};

/** Value with sorted keys, so the same objects turn into the same string. */
const sortKeys = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(sortKeys);
    if (value === null || typeof value !== 'object') return value;

    return Object.fromEntries(
        Object.entries(value)
            .sort(([first], [second]) => (first < second ? -1 : 1))
            .map(([key, item]) => [key, sortKeys(item)]),
    );
};

/** Node without everything what doesn't affect how it looks like. */
const cleanNode = (node: Descendant): Record<string, unknown> => {
    const result: Record<string, unknown> = {};

    for (const [key, value] of Object.entries(node)) {
        if (key === 'id' || value === null || value === false) continue;

        result[key] =
            key === 'children'
                ? (value as Descendant[]).map(cleanNode)
                : sortKeys(value);
    }

    return result;
};

/** String which is the same for blocks with the same content. */
const getBlockKey = (block: TElement) =>
    JSON.stringify(sortKeys(cleanNode(block)));

const getBlockOpcodes = (before: TElement[], after: TElement[]): Opcode[] =>
    getOpcodes(before.map(getBlockKey), after.map(getBlockKey));

/** Compares two documents block by block. */
export const diffDocuments = (
    before: Document,
    after: Document,
): BlockDiff[] => {
    const oldBlocks = trimDocument(before);
    const newBlocks = trimDocument(after);
    const rows: BlockDiff[] = [];

    for (const opcode of getBlockOpcodes(oldBlocks, newBlocks)) {
        const removed = oldBlocks.slice(opcode.oldStart, opcode.oldEnd);
        const added = newBlocks.slice(opcode.newStart, opcode.newEnd);
        const paired = Math.min(removed.length, added.length);

        const status = opcode.isEqual
            ? DiffStatus.UNCHANGED
            : DiffStatus.CHANGED;

        for (let index = 0; index < paired; index++) {
            rows.push({
                status,
                current: removed[index],
                proposed: added[index],
            });
        }

        for (const block of removed.slice(paired)) {
            rows.push({
                status: DiffStatus.REMOVED,
                current: block,
                proposed: null,
            });
        }

        for (const block of added.slice(paired)) {
            rows.push({
                status: DiffStatus.ADDED,
                current: null,
                proposed: block,
            });
        }
    }

    return rows;
};

export const hasChanges = (rows: BlockDiff[]) =>
    rows.some(({ status }) => status !== DiffStatus.UNCHANGED);

/** Where each block of the base is located in the current document. */
const mapBlocks = (base: TElement[], current: TElement[]) => {
    const positions = new Map<number, number>();

    for (const opcode of getBlockOpcodes(base, current)) {
        const paired = Math.min(
            opcode.oldEnd - opcode.oldStart,
            opcode.newEnd - opcode.newStart,
        );

        for (let offset = 0; offset < paired; offset++) {
            positions.set(opcode.oldStart + offset, opcode.newStart + offset);
        }
    }

    return positions;
};

/** Position after the nearest block which is still present. */
const findInsertPosition = (
    baseIndex: number,
    positions: Map<number, number>,
    currentLength: number,
) => {
    const known = new Set(positions.values());
    let position = 0;

    for (let index = baseIndex; index >= 0; index--) {
        const found = positions.get(index);

        if (found !== undefined) {
            position = found + 1;
            break;
        }
    }

    // Blocks which were added here by someone else go first
    while (position < currentLength && !known.has(position)) {
        position++;
    }

    return position;
};

/** Applies changes from the rows to the current document. */
export const mergeDocuments = (
    rows: BlockDiff[],
    currentDocument: Document,
): TElement[] => {
    const base = rows.flatMap((row) => (row.current ? [row.current] : []));
    const current = trimDocument(currentDocument);
    const positions = mapBlocks(base, current);
    const known = new Set(positions.values());
    const baseKeys = new Set(base.map(getBlockKey));

    // Blocks someone else has already added
    const addedKeys = new Set(
        current.filter((_, index) => !known.has(index)).map(getBlockKey),
    );

    const replaced = new Map<number, TElement>();
    const inserted = new Map<number, TElement[]>();
    const removed = new Set<number>();
    let baseIndex = -1;

    for (const { status, current: baseBlock, proposed: block } of rows) {
        if (baseBlock) baseIndex++;
        if (status === DiffStatus.UNCHANGED) continue;

        const currentIndex = positions.get(baseIndex);

        if (!block) {
            if (currentIndex !== undefined) removed.add(currentIndex);
            continue;
        }

        if (status === DiffStatus.CHANGED && currentIndex !== undefined) {
            replaced.set(currentIndex, block);
            continue;
        }

        const key = getBlockKey(block);

        // Block is completely new, but someone else has already added it
        if (addedKeys.has(key) && !baseKeys.has(key)) continue;

        const position = findInsertPosition(
            baseIndex,
            positions,
            current.length,
        );

        inserted.set(position, [...(inserted.get(position) ?? []), block]);
    }

    const result = current.flatMap((block, index) => {
        const blocks = inserted.get(index) ?? [];

        if (removed.has(index)) return blocks;

        return [...blocks, replaced.get(index) ?? block];
    });

    return [...result, ...(inserted.get(current.length) ?? [])];
};
