import type { FC } from 'react';

import { useSortable } from '@dnd-kit/react/sortable';

import PosterCard from '@/components/content-card/poster-card';
import VideoBadge from '@/components/content-card/video-badge';
import MaterialSymbolsDragIndicator from '@/components/icons/material-symbols/MaterialSymbolsDragIndicator';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/utils/cn';
import { getMediaImage, getYouTubeUrl } from '@/utils/youtube';

import type { CharacterMediaArgs } from '../../types';
import { INLINE_FIELD } from './inline-field';
import ItemActions from './item-actions';

type Props = {
    item: CharacterMediaArgs;
    index: number;
    onChange: (changes: Partial<CharacterMediaArgs>) => void;
    onRemove: () => void;
};

const GalleryItem: FC<Props> = ({ item, index, onChange, onRemove }) => {
    const { ref, handleRef, isDragging } = useSortable({
        id: item.url,
        index,
        group: 'character-media',
    });

    const spoiler = Boolean(item.spoiler);
    const isVideo = getYouTubeUrl(item.url) !== null;
    const label = item.title || (isVideo ? 'відео' : 'зображення');
    const titleLabel = isVideo ? 'Назва відео' : 'Назва зображення';

    return (
        <div
            ref={ref}
            data-editor-block={`${isVideo ? 'video' : 'image'}-${item.url}`}
            className={cn(
                'flex min-w-0 flex-col gap-1',
                isDragging && 'opacity-50',
            )}
        >
            <PosterCard
                key={String(spoiler)}
                image={getMediaImage(item.url)}
                imagePreset="cardSm"
                imageBlur={spoiler}
            >
                {isVideo && <VideoBadge />}
            </PosterCard>
            <Input
                className={INLINE_FIELD}
                value={item.title}
                maxLength={255}
                placeholder={titleLabel}
                aria-label={titleLabel}
                aria-invalid={item.title.trim() === ''}
                onChange={(e) => onChange({ title: e.target.value })}
                onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
            />
            <div className="flex items-center justify-between">
                <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={`Перемістити: ${label}`}
                    className="touch-none text-muted-foreground"
                    ref={handleRef}
                >
                    <MaterialSymbolsDragIndicator className="size-4" />
                </Button>
                <ItemActions
                    label={label}
                    spoiler={spoiler}
                    onSpoilerChange={(next) => onChange({ spoiler: next })}
                    onRemove={onRemove}
                />
            </div>
        </div>
    );
};

export default GalleryItem;
