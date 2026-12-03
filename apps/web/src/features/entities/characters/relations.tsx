import { useQuery } from '@tanstack/react-query';

import { characterInfoOptions } from '@hikka/api';

import CharacterCard from '@/components/content-card/character-card';
import Block from '@/components/ui/block';
import { Header, HeaderContainer, HeaderTitle } from '@/components/ui/header';
import Stack from '@/components/ui/stack';
import { cn } from '@/utils/cn';
import { useParams } from '@/utils/navigation';

import { MOBILE_CARD_WIDTH } from './card-width';

const Relations = () => {
    const params = useParams();
    const { data: character } = useQuery(
        characterInfoOptions({ path: { slug: String(params.slug) } }),
    );

    if (!character || character.relations.length === 0) {
        return null;
    }

    return (
        <Block id="character-relations">
            <Header>
                <HeaderContainer>
                    <HeaderTitle>Звʼязки</HeaderTitle>
                </HeaderContainer>
            </Header>
            {/* Scrolls on mobile like the anime cards, wraps from md */}
            <Stack
                size={4}
                className={cn(
                    MOBILE_CARD_WIDTH,
                    'md:grid-flow-row md:overflow-x-visible lg:gap-4',
                )}
            >
                {character.relations.map((relation) => (
                    <CharacterCard
                        key={`${relation.character.slug}-${relation.related_role}-${relation.derived}`}
                        character={relation.character}
                        description={relation.related_role}
                        imageBlur={relation.spoiler}
                        titleBlur={relation.spoiler}
                    />
                ))}
            </Stack>
        </Block>
    );
};

export default Relations;
