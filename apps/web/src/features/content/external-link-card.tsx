import type { FC } from 'react';

import { getPlatformIcon } from '@hikka/core';

import {
    HorizontalCard,
    HorizontalCardContainer,
    HorizontalCardImage,
    HorizontalCardTitle,
} from '@/components/horizontal-card';

type Props = {
    text: string;
    url: string;
};

const ExternalLinkCard: FC<Props> = ({ text, url }) => {
    const icon = getPlatformIcon(url);

    return (
        <HorizontalCard>
            <HorizontalCardImage
                imageRatio={1}
                className="w-10"
                image={
                    icon ? (
                        <img
                            src={icon}
                            alt={text}
                            className="size-full object-contain"
                        />
                    ) : (
                        <p>{text[0]}</p>
                    )
                }
                to={url}
            />
            <HorizontalCardContainer>
                <HorizontalCardTitle href={url} target="_blank">
                    {text}
                </HorizontalCardTitle>
            </HorizontalCardContainer>
        </HorizontalCard>
    );
};

export default ExternalLinkCard;
