import type { FC, ReactNode } from 'react';

import { useQuery } from '@tanstack/react-query';

import type { MainContentTypeEnum } from '@hikka/api';

import JsonLd from '@/components/json-ld';
import { CommentList } from '@/features/comments';
import { contentInfoOptions } from '@/utils/api/content-queries';
import { contentJsonLd } from '@/utils/json-ld';

import ContentActions from './actions';
import ContentArticles from './articles';
import ContentCharacters from './characters';
import ContentCollections from './collections';
import ContentStats from './content-stats';
import ContentDescription from './description';
import ContentCover from './detail-header/cover';
import ContentHero from './detail-header/hero';
import ContentHeroPoster from './detail-header/hero-poster';
import ContentDetails from './details';
import Followings from './followings/followings';
import FranchiseCard from './franchise/franchise-card';
import ContentLinks from './links';
import ContentScores from './scores';
import ContentStaff from './staff';
import ContentUserActivity from './user-activity';

type Props = {
    contentType: MainContentTypeEnum;
    slug: string;
    afterDescription?: ReactNode;
    afterStaff?: ReactNode;
};

const ContentDetailPage: FC<Props> = ({
    contentType,
    slug,
    afterDescription,
    afterStaff,
}) => {
    const { data: content } = useQuery(contentInfoOptions(contentType, slug));

    return (
        <div
            key={slug}
            className="grid grid-cols-1 gap-x-10 gap-y-8 lg:grid-cols-4 lg:grid-rows-[auto_1fr]"
        >
            {content && (
                <JsonLd data={contentJsonLd({ content, contentType })} />
            )}
            <div
                className="flex flex-col gap-4 md:flex-row md:items-start md:gap-6 lg:contents"
                id="content-header-mobile"
            >
                <ContentHeroPoster
                    content_type={contentType}
                    className="mx-auto md:mx-0 md:w-64 lg:hidden"
                />
                <div className="flex min-w-0 flex-col gap-4 md:flex-1 lg:contents">
                    <ContentHero
                        className="lg:col-span-2 lg:col-start-2 lg:row-start-1"
                        content_type={contentType}
                    />
                    <ContentScores
                        className="lg:hidden"
                        content_type={contentType}
                    />
                    <ContentActions
                        className="lg:hidden"
                        content_type={contentType}
                    />
                </div>
            </div>
            <div
                className="hidden flex-col gap-8 lg:col-span-1 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:flex"
                id="content-left-side"
            >
                <div className="flex flex-col gap-4">
                    <ContentCover content_type={contentType} />
                    <ContentActions content_type={contentType} />
                </div>
                <Followings content_type={contentType} />
                <ContentUserActivity content_type={contentType} />
                <ContentArticles content_type={contentType} />
                <ContentCollections content_type={contentType} />
            </div>
            <div
                className="contents lg:col-span-2 lg:col-start-2 lg:row-start-2 lg:flex lg:flex-col lg:gap-8"
                id="content-center"
            >
                <ContentDescription content_type={contentType} />
                {afterDescription}

                <ContentDetails
                    className="lg:hidden"
                    content_type={contentType}
                />
                <FranchiseCard
                    className="lg:hidden"
                    content_type={contentType}
                    slug={slug}
                />
                <ContentCharacters content_type={contentType} />
                <ContentStaff content_type={contentType} />
                {afterStaff}
                <div className="order-last lg:order-0">
                    <CommentList
                        preview
                        slug={slug}
                        content_type={contentType}
                    />
                </div>
            </div>

            <div
                className="flex flex-col gap-8 lg:col-span-1 lg:col-start-4 lg:row-span-2 lg:row-start-1"
                id="content-right-side"
            >
                <ContentScores
                    className="hidden lg:flex"
                    content_type={contentType}
                />
                <ContentDetails
                    className="hidden lg:flex"
                    content_type={contentType}
                />
                <FranchiseCard
                    className="hidden lg:flex"
                    content_type={contentType}
                    slug={slug}
                />
                <ContentStats content_type={contentType} />
                <div className="contents lg:hidden">
                    <Followings content_type={contentType} />
                    <ContentUserActivity content_type={contentType} />
                    <ContentCollections content_type={contentType} />
                    <ContentArticles content_type={contentType} />
                </div>
                <ContentLinks content_type={contentType} />
            </div>
        </div>
    );
};

export default ContentDetailPage;
