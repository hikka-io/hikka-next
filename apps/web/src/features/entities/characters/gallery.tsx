import { type FC, useState } from 'react';

import { useQuery } from '@tanstack/react-query';
import { PhotoProvider, PhotoView } from 'react-photo-view';
import 'react-photo-view/dist/react-photo-view.css';

import {
    type CharacterInfoMediaResponse,
    characterInfoOptions,
    MediaTypeEnum,
} from '@hikka/api';

import PosterCard from '@/components/content-card/poster-card';
import VideoBadge from '@/components/content-card/video-badge';
import Block from '@/components/ui/block';
import { Header, HeaderContainer, HeaderTitle } from '@/components/ui/header';
import { cn } from '@/utils/cn';
import { getImageUrl } from '@/utils/imgproxy';
import { useParams } from '@/utils/navigation';
import { extractYouTubeVideoId, getMediaImage } from '@/utils/youtube';

const VIDEO_SIZE = { width: 1280, height: 720 };

// Two columns wide, about as tall as the posters next to it
const VIDEO_CARD = {
    containerRatio: 1.48,
    imageProps: {
        width: 640,
        height: 432,
        sizes: '(min-width: 640px) 330px, 66vw',
    },
};

const GalleryItem: FC<{ item: CharacterInfoMediaResponse }> = ({ item }) => {
    const [revealed, setRevealed] = useState(!item.spoiler);
    const isVideo = item.type === MediaTypeEnum.YOUTUBE;
    const image = getMediaImage(item.url);

    if (!revealed) {
        return (
            <button
                type="button"
                aria-label="Показати спойлер"
                className={cn(
                    'cursor-pointer text-left',
                    isVideo && 'col-span-2',
                )}
                onClickCapture={(event) => {
                    event.stopPropagation();
                    setRevealed(true);
                }}
            >
                <div aria-hidden className="pointer-events-none">
                    <PosterCard
                        image={image}
                        title={item.title}
                        imagePreset="cardSm"
                        {...(isVideo && VIDEO_CARD)}
                        titleClassName="blur-sm select-none"
                        imageBlur
                    >
                        {isVideo && <VideoBadge />}
                    </PosterCard>
                </div>
            </button>
        );
    }

    if (isVideo) {
        return (
            <PhotoView
                {...VIDEO_SIZE}
                render={({ attrs }) => (
                    <div {...attrs}>
                        <iframe
                            title={item.title}
                            src={`https://www.youtube.com/embed/${extractYouTubeVideoId(item.url)}`}
                            className="size-full"
                            allow="encrypted-media; picture-in-picture"
                            allowFullScreen
                        />
                    </div>
                )}
            >
                <button
                    type="button"
                    className="col-span-2 cursor-pointer text-left"
                >
                    <PosterCard
                        image={image}
                        title={item.title}
                        imagePreset="cardSm"
                        {...VIDEO_CARD}
                    >
                        <VideoBadge />
                    </PosterCard>
                </button>
            </PhotoView>
        );
    }

    return (
        <PhotoView src={getImageUrl(item.url)}>
            <button type="button" className="cursor-zoom-in text-left">
                <PosterCard
                    image={image}
                    title={item.title}
                    imagePreset="cardSm"
                />
            </button>
        </PhotoView>
    );
};

const Gallery = () => {
    const params = useParams();
    const { data: character } = useQuery(
        characterInfoOptions({ path: { slug: String(params.slug) } }),
    );

    if (!character || character.media.length === 0) {
        return null;
    }

    return (
        <Block id="character-gallery">
            <Header>
                <HeaderContainer>
                    <HeaderTitle>Повʼязані медіа</HeaderTitle>
                </HeaderContainer>
            </Header>
            <PhotoProvider>
                <div className="grid grid-cols-3 items-start gap-4 sm:grid-cols-4">
                    {character.media.map((item) => (
                        <GalleryItem key={item.url} item={item} />
                    ))}
                </div>
            </PhotoProvider>
        </Block>
    );
};

export default Gallery;
