import { useState } from 'react';

import { useQuery } from '@tanstack/react-query';
import { Repeat } from 'lucide-react';

import { characterInfoOptions } from '@hikka/api';

import PosterCard from '@/components/content-card/poster-card';
import { useParams } from '@/utils/navigation';

const CharacterCover = () => {
    const params = useParams();
    const [showOriginal, setShowOriginal] = useState(false);

    const { data: character } = useQuery(
        characterInfoOptions({ path: { slug: String(params.slug) } }),
    );

    if (!character) {
        return null;
    }

    // Poster uploaded on Hikka can be swapped with the one from MyAnimeList
    const canSwap = Boolean(character.custom_image && character.original_image);
    let image = character.image;

    if (canSwap && showOriginal) {
        image = character.original_image;
    }

    return (
        <div className="flex flex-col items-center px-16 md:px-48 lg:px-0">
            <PosterCard image={image} imagePreset="cardLg" />
            {canSwap && (
                <button
                    type="button"
                    data-poster-swap
                    onClick={() => setShowOriginal(!showOriginal)}
                    className="-mt-px flex h-6 items-center gap-1 rounded-b-md bg-muted px-2.5 text-muted-foreground text-xs transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                    <Repeat className="size-3" />
                    {showOriginal ? 'Постер Hikka' : 'Постер MyAnimeList'}
                </button>
            )}
        </div>
    );
};

export default CharacterCover;
