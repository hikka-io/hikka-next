import { type ChangeEvent, useState } from 'react';

import { range } from '@antfu/utils';

import { POSITIVE_INTEGER_PATTERN } from '@hikka/core';

import AntDesignArrowLeftOutlined from '@/components/icons/ant-design/AntDesignArrowLeftOutlined';
import AntDesignArrowRightOutlined from '@/components/icons/ant-design/AntDesignArrowRightOutlined';
import { cn } from '@/utils/cn';

import { Button } from './button';
import Card from './card';
import { Input } from './input';
import { SELECTED_TINT, SELECTED_TINT_HOVER } from './selected-tint';

type Props = {
    page: number;
    pages: number;
    setPage: (page: number) => void;
};

type PaginationType = number | 'empty' | 'input';

const PAGE_CONTROL_SIZE = 'h-10 w-9 min-w-0 shrink sm:w-10';

// Keep both neighbours visible even when both ends of the list have gaps.
function paginationItems(page: number, pages: number): PaginationType[] {
    if (pages <= 7) return range(1, pages + 1);
    if (page <= 4) return [1, 2, 3, 4, 5, 'input', pages];
    if (page >= pages - 3) return [1, 'input', ...range(pages - 4, pages + 1)];

    return [1, 'empty', page - 1, page, page + 1, 'input', pages];
}

const PaginationInput = ({ setPage, pages }: Omit<Props, 'page'>) => {
    const [pageToMove, setPageToMove] = useState<string>('');

    const handleMoveToPage = (event: ChangeEvent<HTMLInputElement>) => {
        const value = event.target.value;

        if (!POSITIVE_INTEGER_PATTERN.test(value)) return setPageToMove('');

        if (parseInt(value, 10) > pages) return;

        setPageToMove(value);
    };

    return (
        <Input
            aria-label={`Перейти до сторінки від 1 до ${pages}`}
            inputMode="numeric"
            enterKeyHint="go"
            value={pageToMove}
            placeholder="..."
            onChange={handleMoveToPage}
            onKeyDown={(e) => {
                if (!pageToMove) return;

                if (e.key === 'Enter') {
                    e.preventDefault();
                    setPage(parseInt(pageToMove, 10));
                    setPageToMove('');
                }
            }}
            className={cn(
                PAGE_CONTROL_SIZE,
                'px-0.5 text-center',
                pageToMove && 'w-14 sm:w-16',
            )}
        />
    );
};

const Pagination = ({ page, pages, setPage }: Props) => {
    return (
        <nav
            aria-label="Сторінки"
            className="flex w-full items-center justify-center gap-0.5 sm:gap-2"
        >
            <Button
                aria-label="Попередня сторінка"
                size="icon-md"
                variant="ghost"
                onClick={() => setPage(page - 1)}
                disabled={page === 1}
                className={PAGE_CONTROL_SIZE}
            >
                <AntDesignArrowLeftOutlined />
            </Button>
            {paginationItems(page, pages).map((value) => {
                if (typeof value === 'number') {
                    return (
                        <Button
                            key={value}
                            size="icon-md"
                            variant="ghost"
                            aria-current={value === page ? 'page' : undefined}
                            onClick={() => setPage(value)}
                            className={cn(
                                PAGE_CONTROL_SIZE,
                                'tabular-nums max-sm:text-xs',
                                value === page &&
                                    cn(
                                        'border',
                                        SELECTED_TINT,
                                        SELECTED_TINT_HOVER,
                                    ),
                            )}
                        >
                            {value}
                        </Button>
                    );
                }

                if (value === 'empty') {
                    return (
                        <span
                            key={value}
                            aria-hidden
                            className={cn(
                                PAGE_CONTROL_SIZE,
                                'grid place-items-center text-muted-foreground',
                            )}
                        >
                            …
                        </span>
                    );
                }

                return (
                    <PaginationInput
                        key={`jump-${page}`}
                        setPage={setPage}
                        pages={pages}
                    />
                );
            })}
            <Button
                aria-label="Наступна сторінка"
                size="icon-md"
                variant="ghost"
                onClick={() => setPage(page + 1)}
                disabled={page === pages}
                className={PAGE_CONTROL_SIZE}
            >
                <AntDesignArrowRightOutlined />
            </Button>
        </nav>
    );
};

/**
 * Pagination wrapped in the sticky, blurred bottom card shared by the catalog,
 * collections and edit pages. Renders nothing for a single page.
 */
export const StickyPagination = ({ page, pages, setPage }: Props) => {
    if (pages < 2) {
        return null;
    }

    return (
        <div className="sticky bottom-[calc(var(--tab-bar-height)+1rem)] z-10 mx-auto flex w-fit max-w-full items-center">
            <Card
                variant="glass"
                className="min-w-0 flex-row px-1 py-2 sm:px-3"
            >
                <Pagination page={page} pages={pages} setPage={setPage} />
            </Card>
        </div>
    );
};

export default Pagination;
