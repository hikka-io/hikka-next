import type { FC, ReactNode } from 'react';

import type { Draggable } from '@dnd-kit/dom';
import {
    DragDropProvider,
    type DragEndEvent,
    KeyboardSensor,
    PointerSensor,
} from '@dnd-kit/react';
import { isSortable } from '@dnd-kit/react/sortable';

type Props = {
    items: string[];
    onMove: (from: number, to: number) => void;
    children: ReactNode;
};

/** The handles are buttons, and dnd-kit refuses to start a drag from a button. */
const isInsideHandle = (event: PointerEvent, source: Draggable) => {
    const handle = source.handle;

    if (!handle) {
        return false;
    }

    if (!(event.target instanceof Node)) {
        return false;
    }

    return handle.contains(event.target);
};

const SENSORS = [
    PointerSensor.configure({
        preventActivation: (event, source) => {
            if (isInsideHandle(event, source)) {
                return false;
            }

            const preventDefault = PointerSensor.defaults.preventActivation;

            if (!preventDefault) {
                return false;
            }

            return preventDefault(event, source);
        },
    }),
    KeyboardSensor,
];

/**
 * List of the items with `useSortable`. The items are moved in the DOM while
 * dragging, the new order is passed to `onMove` once the item is dropped.
 */
const SortableList: FC<Props> = ({ items, onMove, children }) => {
    const handleDragEnd = (event: DragEndEvent) => {
        if (event.canceled) {
            return;
        }

        const { source } = event.operation;

        if (!isSortable(source)) {
            return;
        }

        const from = source.initialIndex;
        const to = source.index;

        if (from === to) {
            return;
        }

        if (from < 0 || from >= items.length) {
            return;
        }

        onMove(from, to);
    };

    return (
        <DragDropProvider sensors={SENSORS} onDragEnd={handleDragEnd}>
            {children}
        </DragDropProvider>
    );
};

export default SortableList;
