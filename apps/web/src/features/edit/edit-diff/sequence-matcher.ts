/** Parts of two sequences: they are either the same or replace each other. */
export type Opcode = {
    isEqual: boolean;
    oldStart: number;
    oldEnd: number;
    newStart: number;
    newEnd: number;
};

type Match = {
    oldStart: number;
    newStart: number;
    size: number;
};

type Range = {
    oldStart: number;
    oldEnd: number;
    newStart: number;
    newEnd: number;
};

/** Positions of every key. */
const getPositions = (keys: string[]) => {
    const positions = new Map<string, number[]>();

    keys.forEach((key, index) => {
        const known = positions.get(key);

        if (known) {
            known.push(index);
        } else {
            positions.set(key, [index]);
        }
    });

    return positions;
};

/** The longest run of the same keys, the earliest one if there are several. */
const findLongestMatch = (
    oldKeys: string[],
    newPositions: Map<string, number[]>,
    range: Range,
): Match => {
    const best = {
        oldStart: range.oldStart,
        newStart: range.newStart,
        size: 0,
    };
    // Length of the run which ends at the given position of the new sequence
    let lengths = new Map<number, number>();

    for (let i = range.oldStart; i < range.oldEnd; i++) {
        const nextLengths = new Map<number, number>();

        for (const j of newPositions.get(oldKeys[i]) ?? []) {
            if (j < range.newStart) continue;
            if (j >= range.newEnd) break;

            const size = (lengths.get(j - 1) ?? 0) + 1;
            nextLengths.set(j, size);

            if (size > best.size) {
                best.oldStart = i - size + 1;
                best.newStart = j - size + 1;
                best.size = size;
            }
        }

        lengths = nextLengths;
    }

    return best;
};

const getMatches = (oldKeys: string[], newKeys: string[]) => {
    const newPositions = getPositions(newKeys);
    const matches: Match[] = [];

    const queue: Range[] = [
        {
            oldStart: 0,
            oldEnd: oldKeys.length,
            newStart: 0,
            newEnd: newKeys.length,
        },
    ];

    for (let range = queue.pop(); range; range = queue.pop()) {
        const match = findLongestMatch(oldKeys, newPositions, range);

        if (match.size === 0) continue;

        matches.push(match);

        // Everything before and after the match is compared separately
        queue.push({
            ...range,
            oldEnd: match.oldStart,
            newEnd: match.newStart,
        });
        queue.push({
            ...range,
            oldStart: match.oldStart + match.size,
            newStart: match.newStart + match.size,
        });
    }

    return matches.sort((first, second) => first.oldStart - second.oldStart);
};

/**
 * Port of `SequenceMatcher.get_opcodes` from Python. The backend aligns blocks
 * with it when the edit gets accepted, so the result has to be the same.
 */
export const getOpcodes = (oldKeys: string[], newKeys: string[]): Opcode[] => {
    const opcodes: Opcode[] = [];
    let oldIndex = 0;
    let newIndex = 0;

    const addReplaced = (oldEnd: number, newEnd: number) => {
        if (oldIndex === oldEnd && newIndex === newEnd) return;

        opcodes.push({
            isEqual: false,
            oldStart: oldIndex,
            oldEnd,
            newStart: newIndex,
            newEnd,
        });
    };

    for (const { oldStart, newStart, size } of getMatches(oldKeys, newKeys)) {
        addReplaced(oldStart, newStart);

        oldIndex = oldStart + size;
        newIndex = newStart + size;

        opcodes.push({
            isEqual: true,
            oldStart,
            oldEnd: oldIndex,
            newStart,
            newEnd: newIndex,
        });
    }

    addReplaced(oldKeys.length, newKeys.length);

    return opcodes;
};
