import { useInView } from 'react-intersection-observer';

import { ContentTypeEnum } from '@hikka/api';
import { recapPath } from '@hikka/core';

import { Button } from '@/components/ui/button';
import { CommentList } from '@/features/comments';
import { Link } from '@/utils/navigation';

type Props = {
    slug: string;
    username: string;
    /** Shows this comment's thread instead of the whole discussion. */
    comment?: string;
};

export default function Discussion({ slug, username, comment }: Props) {
    const { ref, inView } = useInView({
        rootMargin: '600px',
        triggerOnce: true,
    });
    return (
        <section className="cm ch" ref={ref}>
            <div className="w">
                <div className="cm-in">
                    <div className="cm-head">
                        <h2 className="h">Обговорення</h2>
                        {comment && (
                            <Button
                                variant="outline"
                                size="md"
                                render={
                                    <Link
                                        to={recapPath(username)}
                                        hash="discussion"
                                        resetScroll={false}
                                    />
                                }
                            >
                                Усі коментарі
                            </Button>
                        )}
                    </div>
                    {inView && (
                        <CommentList
                            key={comment}
                            hideTitle
                            sectionId="discussion"
                            slug={slug}
                            content_type={ContentTypeEnum.CONTAINER}
                            contentTitle={`Підсумки 2026 · @${username}`}
                            comment_reference={comment}
                        />
                    )}
                </div>
            </div>
        </section>
    );
}
