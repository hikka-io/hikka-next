import { createSlatePlugin } from 'platejs';
import { SlateLeaf, type SlateLeafProps } from 'platejs/static';

import { DIFF_MARK } from './highlight-changes';

const DiffMark = (props: SlateLeafProps) => (
    <SlateLeaf
        {...props}
        as="mark"
        className="rounded-xs bg-info-foreground/35 box-decoration-clone text-inherit"
    />
);

export const DiffMarkPlugin = createSlatePlugin({
    key: DIFF_MARK,
    node: { isLeaf: true },
}).withComponent(DiffMark);
