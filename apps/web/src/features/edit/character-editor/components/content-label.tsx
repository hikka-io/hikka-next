import type { FC, ReactNode } from 'react';

import {
    HorizontalCard,
    HorizontalCardContainer,
    HorizontalCardImage,
    HorizontalCardTitle,
} from '@/components/ui/horizontal-card';

import {
    type LabelContentType,
    useContentLabel,
} from '../hooks/use-content-label';

type Props = {
    slug: string;
    content_type: LabelContentType;
    className?: string;
    children?: ReactNode;
};

/** Card of the content known only by its slug. */
const ContentLabel: FC<Props> = ({
    slug,
    content_type,
    className,
    children,
}) => {
    const { image, title, href } = useContentLabel(slug, content_type);

    return (
        <HorizontalCard className={className}>
            <HorizontalCardImage image={image} className="w-10" href={href} />
            <HorizontalCardContainer className="gap-1">
                <HorizontalCardTitle href={href} target="_blank">
                    {title}
                </HorizontalCardTitle>
                {children}
            </HorizontalCardContainer>
        </HorizontalCard>
    );
};

export default ContentLabel;
