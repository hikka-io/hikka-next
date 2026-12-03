import type { FC, ReactNode } from 'react';

import {
    closestCenter,
    DndContext,
    type DragEndEvent,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
} from '@dnd-kit/core';
import {
    SortableContext,
    type SortingStrategy,
    sortableKeyboardCoordinates,
} from '@dnd-kit/sortable';

type Props = {
    id: string;
    items: string[];
    strategy: SortingStrategy;
    onMove: (from: number, to: number) => void;
    children: ReactNode;
};

const SortableList: FC<Props> = ({ id, items, strategy, onMove, children }) => {
    const sensors = useSensors(
        useSensor(PointerSensor),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        }),
    );

    const handleDragEnd = ({ active, over }: DragEndEvent) => {
        if (!over || active.id === over.id) return;

        onMove(
            items.indexOf(String(active.id)),
            items.indexOf(String(over.id)),
        );
    };

    return (
        <DndContext
            id={id}
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
        >
            <SortableContext items={items} strategy={strategy}>
                {children}
            </SortableContext>
        </DndContext>
    );
};

export default SortableList;
