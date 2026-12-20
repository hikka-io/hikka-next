import { useQuery } from '@tanstack/react-query';

import { getCollectionOptions } from '@hikka/api';

import { FollowButton } from '@/components/action-buttons';
import {
    HorizontalCard,
    HorizontalCardContainer,
    HorizontalCardDescription,
    HorizontalCardImage,
    HorizontalCardTitle,
} from '@/components/horizontal-card';
import Card from '@/components/ui/card';
import { useIsDesktop } from '@/services/hooks/use-media-query';
import { useParams } from '@/utils/navigation';

import CollectionDates from '../collection-dates';

const CollectionViewAuthor = () => {
    const params = useParams();
    const isDesktop = useIsDesktop();

    const { data: collection } = useQuery(
        getCollectionOptions({ path: { reference: String(params.reference) } }),
    );

    return (
        <Card>
            <HorizontalCard>
                <HorizontalCardImage
                    image={collection?.author.avatar}
                    imageRatio={1}
                    to={`/u/${collection?.author.username}`}
                />
                <HorizontalCardContainer className="gap-1">
                    <HorizontalCardTitle
                        href={`/u/${collection?.author.username}`}
                    >
                        {collection?.author.username}
                    </HorizontalCardTitle>
                    {collection && (
                        <HorizontalCardDescription>
                            <CollectionDates
                                created={collection.created}
                                updated={collection.updated}
                            />
                        </HorizontalCardDescription>
                    )}
                </HorizontalCardContainer>
                <FollowButton
                    size={!isDesktop ? 'icon-md' : 'md'}
                    iconOnly={!isDesktop}
                    user={collection?.author}
                />
            </HorizontalCard>
        </Card>
    );
};

export default CollectionViewAuthor;
