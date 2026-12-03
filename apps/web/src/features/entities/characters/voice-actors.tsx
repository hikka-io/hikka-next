import type { FC } from 'react';

import { useQuery } from '@tanstack/react-query';

import { characterInfoOptions, type PersonResponse } from '@hikka/api';

import PersonCard from '@/components/content-card/person-card';
import Block from '@/components/ui/block';
import {
    Header,
    HeaderContainer,
    HeaderNavButton,
    HeaderTitle,
} from '@/components/ui/header';
import {
    HorizontalCard,
    HorizontalCardContainer,
    HorizontalCardImage,
    HorizontalCardTitle,
} from '@/components/ui/horizontal-card';
import Stack from '@/components/ui/stack';
import { useTitle } from '@/features/auth/hooks/use-title';
import { cn } from '@/utils/cn';
import { useParams } from '@/utils/navigation';

import { MOBILE_CARD_WIDTH } from './card-width';

/** Other voice actors and languages are shown on the separate page. */
const MAX_VOICES = 4;
const LANGUAGE = 'ja';

const VoiceActor: FC<{ person: PersonResponse }> = ({ person }) => {
    const title = useTitle(person);
    const href = `/people/${person.slug}`;

    return (
        <HorizontalCard>
            <HorizontalCardImage image={person.image ?? ''} href={href} />
            <HorizontalCardContainer>
                <HorizontalCardTitle href={href}>{title}</HorizontalCardTitle>
            </HorizontalCardContainer>
        </HorizontalCard>
    );
};

const VoiceActors: FC<{ className?: string }> = ({ className }) => {
    const params = useParams();
    const { data: character } = useQuery(
        characterInfoOptions({ path: { slug: String(params.slug) } }),
    );

    const voices = (character?.voice_actors ?? []).filter(
        ({ language }) => language === LANGUAGE,
    );

    if (voices.length === 0) {
        return null;
    }

    const shownVoices = voices.slice(0, MAX_VOICES);

    return (
        <Block className={className}>
            <Header href={`/characters/${params.slug}/voices`}>
                <HeaderContainer>
                    <HeaderTitle>Сейю</HeaderTitle>
                </HeaderContainer>
                <HeaderNavButton />
            </Header>
            {/* Mobile: poster cards in a row, like the anime cards */}
            <Stack size={4} className={cn(MOBILE_CARD_WIDTH, 'lg:hidden')}>
                {shownVoices.map(({ person }) => (
                    <PersonCard key={person.slug} person={person} roles={[]} />
                ))}
            </Stack>
            {/* Desktop: list in the side column */}
            <div className="hidden flex-col gap-5 lg:flex">
                {shownVoices.map(({ person }) => (
                    <VoiceActor key={person.slug} person={person} />
                ))}
            </div>
        </Block>
    );
};

export default VoiceActors;
