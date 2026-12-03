import { useQuery } from '@tanstack/react-query';
import type { Value } from 'platejs';

import { characterInfoOptions } from '@hikka/api';

import DescriptionBlock from '@/components/description-block';
import { StaticViewer } from '@/components/plate/editor/static-viewer';
import TextExpand from '@/components/text-expand';
import Block from '@/components/ui/block';
import { Header, HeaderContainer, HeaderTitle } from '@/components/ui/header';
import { useParams } from '@/utils/navigation';

const Description = () => {
    const params = useParams();
    const { data: character } = useQuery(
        characterInfoOptions({ path: { slug: String(params.slug) } }),
    );

    if (!character) {
        return null;
    }

    if (character.article) {
        return (
            <Block>
                <Header>
                    <HeaderContainer>
                        <HeaderTitle>Опис</HeaderTitle>
                    </HeaderContainer>
                </Header>
                <TextExpand>
                    <StaticViewer value={character.article as Value} />
                </TextExpand>
            </Block>
        );
    }

    return <DescriptionBlock options={[{ text: character.description_ua }]} />;
};

export default Description;
