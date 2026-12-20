import { type FC, useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';

import type { MainContentTypeEnum } from '@hikka/api';
import { extractFollowingStatusDates, type FollowingSort } from '@hikka/core';

import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

import { contentFollowingHistoryOptions } from '../queries';

const SORT_OPTIONS: readonly { value: FollowingSort; label: string }[] = [
    { value: 'score', label: 'За оцінкою' },
    { value: 'date', label: 'За датою' },
    { value: 'status', label: 'За статусом' },
];

type Props = {
    value: FollowingSort;
    onValueChange: (value: FollowingSort) => void;
    className?: string;
};

export const FollowingSortTabs: FC<Props> = ({
    value,
    onValueChange,
    className,
}) => (
    <Tabs
        value={value}
        onValueChange={(next) => onValueChange(next as FollowingSort)}
        className={className}
    >
        <TabsList
            size="sm"
            aria-label="Сортування відстежень"
            className="no-scrollbar w-full justify-start overflow-x-auto"
        >
            {SORT_OPTIONS.map((option) => (
                <TabsTrigger
                    key={option.value}
                    value={option.value}
                    className="group-data-[size=sm]/tabs-list:px-2"
                >
                    {option.label}
                </TabsTrigger>
            ))}
        </TabsList>
    </Tabs>
);

export function useFollowingStatusDates(
    contentType: MainContentTypeEnum,
    slug: string,
): ReadonlyMap<string, number> {
    const { data } = useQuery(contentFollowingHistoryOptions());

    return useMemo(
        () => extractFollowingStatusDates(data?.list, contentType, slug),
        [data?.list, contentType, slug],
    );
}
