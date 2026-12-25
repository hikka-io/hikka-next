import { useQuery } from '@tanstack/react-query';

import { getCollectionOptions } from '@hikka/api';

import { FollowButton } from '@/components/action-buttons';
import AuthorAvatar from '@/components/author-avatar';
import {
    HorizontalCard,
    HorizontalCardContainer,
    HorizontalCardDescription,
    HorizontalCardTitle,
} from '@/components/horizontal-card';
import RelativeTime from '@/components/relative-time';
import Card from '@/components/ui/card';
import { useIsDesktop } from '@/services/hooks/use-media-query';
import { useParams } from '@/utils/navigation';

const CollectionViewAuthor = () => {
    const params = useParams();
    const isDesktop = useIsDesktop();

    const { data: collection } = useQuery(
        getCollectionOptions({ path: { reference: String(params.reference) } }),
    );

    return (
        <Card>
            <HorizontalCard>
                <AuthorAvatar user={collection?.author} />
                <HorizontalCardContainer className="gap-1">
                    <HorizontalCardTitle
                        href={`/u/${collection?.author.username}`}
                    >
                        {collection?.author.username}
                    </HorizontalCardTitle>
                    <HorizontalCardDescription>
                        <RelativeTime value={collection!.updated} />
                    </HorizontalCardDescription>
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
