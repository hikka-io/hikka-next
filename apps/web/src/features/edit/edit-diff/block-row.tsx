import { type FC, useMemo } from 'react';

import type { TElement } from 'platejs';

import { StaticViewer } from '@/components/plate/editor/static-viewer';

import { DiffMarkPlugin } from './diff-mark-plugin';
import DiffRow from './diff-row';
import { highlightChanges } from './highlight-changes';
import type { BlockGroup } from './spoiler-change';
import { DiffStatus } from './types';

type Props = {
    group: BlockGroup;
};

const PLUGINS = [DiffMarkPlugin];

const BlockValue: FC<{ blocks: TElement[] }> = ({ blocks }) => {
    if (blocks.length === 0) return null;

    return <StaticViewer value={blocks} extraPlugins={PLUGINS} />;
};

const getBlocks = ({
    status,
    current,
    proposed,
    spoilerChange,
}: BlockGroup) => {
    if (status !== DiffStatus.CHANGED || spoilerChange) {
        return [current, proposed];
    }

    const [before, after] = highlightChanges(current[0], proposed[0]);

    return [[before], [after]];
};

/** Two versions of one or several blocks of the description. */
const BlockRow: FC<Props> = ({ group }) => {
    const [current, proposed] = useMemo(() => getBlocks(group), [group]);

    return (
        <DiffRow
            status={group.status}
            spoilerChange={group.spoilerChange}
            current={<BlockValue blocks={current} />}
            proposed={<BlockValue blocks={proposed} />}
        />
    );
};

export default BlockRow;
