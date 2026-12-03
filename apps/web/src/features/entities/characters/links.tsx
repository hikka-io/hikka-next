import type { FC } from 'react';

import { useQuery } from '@tanstack/react-query';

import { characterInfoOptions } from '@hikka/api';

import Block from '@/components/ui/block';
import { Header, HeaderContainer, HeaderTitle } from '@/components/ui/header';
import ExternalLinkCard from '@/features/content/external-link-card';
import { useParams } from '@/utils/navigation';

const Links: FC<{ className?: string }> = ({ className }) => {
    const params = useParams();
    const { data: character } = useQuery(
        characterInfoOptions({ path: { slug: String(params.slug) } }),
    );

    if (!character || character.external.length === 0) {
        return null;
    }

    return (
        <Block className={className}>
            <Header>
                <HeaderContainer>
                    <HeaderTitle>Примітки</HeaderTitle>
                </HeaderContainer>
            </Header>
            {character.external.map((link) => (
                <ExternalLinkCard
                    key={link.url}
                    text={link.text}
                    url={link.url}
                />
            ))}
        </Block>
    );
};

export default Links;
