import type { FC } from 'react';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

import PosterCard from '@/components/content-card/poster-card';
import VideoBadge from '@/components/content-card/video-badge';
import MaterialSymbolsDragIndicator from '@/components/icons/material-symbols/MaterialSymbolsDragIndicator';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getMediaImage, getYouTubeUrl } from '@/utils/youtube';

import type { CharacterMediaArgs } from '../../types';
import { INLINE_FIELD } from './inline-field';
import ItemActions from './item-actions';

type Props = {
    item: CharacterMediaArgs;
    onChange: (changes: Partial<CharacterMediaArgs>) => void;
    onRemove: () => void;
};

const GalleryItem: FC<Props> = ({ item, onChange, onRemove }) => {
    const { attributes, listeners, setNodeRef, transform, transition } =
        useSortable({ id: item.url });

    const spoiler = Boolean(item.spoiler);
    const isVideo = getYouTubeUrl(item.url) !== null;
    const label = item.title || (isVideo ? 'відео' : 'зображення');
    const titleLabel = isVideo ? 'Назва відео' : 'Назва зображення';

    return (
        <div
            ref={setNodeRef}
            data-editor-block={`${isVideo ? 'video' : 'image'}-${item.url}`}
            style={{ transform: CSS.Translate.toString(transform), transition }}
            className="flex min-w-0 flex-col gap-1"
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
                    {...attributes}
                    {...listeners}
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
