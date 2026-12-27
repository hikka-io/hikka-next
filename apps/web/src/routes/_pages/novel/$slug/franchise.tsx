import { createFileRoute } from '@tanstack/react-router';

import { ContentTypeEnum } from '@hikka/api';
import { franchiseSearchSchema } from '@hikka/core';

import { FranchisePage } from '@/features/content';
import { loadContentTab } from '@/features/content/detail-route';
import { generateHeadMeta } from '@/utils/metadata';

export const Route = createFileRoute('/_pages/novel/$slug/franchise')({
    validateSearch: franchiseSearchSchema,
    loader: ({ params, context }) =>
        loadContentTab(
            ContentTypeEnum.NOVEL,
            'franchise',
            params.slug,
            context,
        ),
    head: () =>
        generateHeadMeta({ title: 'Франшиза', robots: { index: false } }),
    component: NovelFranchiseRoute,
});

function NovelFranchiseRoute() {
    const { slug } = Route.useParams();
    const { view, order, types } = Route.useSearch();

    return (
        <FranchisePage
            content_type={ContentTypeEnum.NOVEL}
            slug={slug}
            view={view}
            order={order}
            types={types}
        />
    );
}
