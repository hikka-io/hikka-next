import type { FC } from 'react';

import { useQuery } from '@tanstack/react-query';

import {
    type CharacterInfoAppearanceResponse,
    characterInfoOptions,
} from '@hikka/api';
import { CONTENT_TYPES } from '@hikka/core';

import {
    HorizontalCard,
    HorizontalCardContainer,
    HorizontalCardDescription,
    HorizontalCardImage,
    HorizontalCardTitle,
} from '@/components/horizontal-card';
import Block from '@/components/ui/block';
import { Header, HeaderTitle } from '@/components/ui/header';
import { useParams } from '@/utils/navigation';

const FirstTitle: FC<{ title: CharacterInfoAppearanceResponse }> = ({
    title,
}) => {
    const href = `/${title.data_type}/${title.slug}`;

    return (
        <HorizontalCard>
            <HorizontalCardImage image={title.image ?? ''} href={href} />
            <HorizontalCardContainer>
                <HorizontalCardTitle href={href}>
                    {title.title_ua || title.title_en || title.title_original}
                </HorizontalCardTitle>
                <HorizontalCardDescription>
                    {
                        CONTENT_TYPES[
                            title.data_type as keyof typeof CONTENT_TYPES
                        ].title_ua
                    }
                </HorizontalCardDescription>
                {title.appearance_note && (
                    <p className="break-words text-muted-foreground text-xs">
                        {title.appearance_note}
                    </p>
                )}
            </HorizontalCardContainer>
        </HorizontalCard>
    );
};

const FirstAppearance: FC<{ className?: string }> = ({ className }) => {
    const params = useParams();
    const { data: character } = useQuery(
        characterInfoOptions({ path: { slug: String(params.slug) } }),
    );

    const titles = [
        character?.first_anime_appearance,
        character?.first_manga_appearance,
        character?.first_novel_appearance,
    ].filter((title): title is CharacterInfoAppearanceResponse =>
        Boolean(title),
    );

    if (titles.length === 0) {
        return null;
    }

    return (
        <Block className={className}>
            <Header>
                <HeaderTitle>Перша поява</HeaderTitle>
            </Header>
            {titles.map((title) => (
                <FirstTitle key={title.data_type} title={title} />
            ))}
        </Block>
    );
};

export default FirstAppearance;
