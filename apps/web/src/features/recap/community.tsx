import { type CSSProperties, useMemo } from 'react';

import { ArrowBigUp, MessageCircle } from 'lucide-react';

import { getDeclensionWord, REPLY_FORMS, truncateText } from '@hikka/core';

import { Badge } from '@/components/ui/badge';
import { StatItemGroup, statItemVariants } from '@/components/ui/stat-item';
import { cn } from '@/utils/cn';

import { Bars } from './activity';
import {
    ChapterHead,
    Counted,
    Dot,
    Folio,
    Poster,
    ProfileLink,
    TitleLink,
} from './elements';
import { clamp, day, percent, quantity, uk } from './format';
import type { Recap } from './types';
import { useProgress } from './use-progress';

type CommunityData = NonNullable<Recap['community']>;

function Comment({
    comment,
}: {
    comment: NonNullable<CommunityData['comment']>;
}) {
    const { ref, progress } = useProgress();
    const words = useMemo(
        () => Array.from(comment.text.matchAll(/\S+\s*/g)),
        [comment.text],
    );
    const through = clamp((progress - 0.02) / 0.56) * words.length;
    const count = clamp((progress - 0.56) / 0.22);
    const votes = Math.round(comment.votes * count);
    const replies = Math.round(comment.replies * count);
    return (
        <article
            ref={ref}
            className="vo-sc"
            data-long={comment.text.length > 200 || undefined}
        >
            <div className="stage vo-stage">
                <div className="w">
                    <Folio>Спільнота</Folio>
                    <figure>
                        <figcaption className="qt-on">
                            {comment.content?.image && (
                                <Poster item={comment.content} />
                            )}
                            <div>
                                <h2 className="qt-k">Коментар року</h2>
                                {comment.content && (
                                    <b>
                                        <TitleLink item={comment.content} />
                                    </b>
                                )}
                            </div>
                        </figcaption>
                        <blockquote className="qt-t" data-inline="">
                            {words.map(({ 0: word, index }, i) => (
                                <span
                                    key={index}
                                    className={i < through ? 'on' : ''}
                                >
                                    {word}
                                </span>
                            ))}
                        </blockquote>
                        <StatItemGroup
                            size="sm"
                            className="qt-m flex-wrap tabular-nums max-sm:gap-2"
                            style={{ opacity: 0.35 + 0.65 * count }}
                        >
                            <span
                                className={cn(
                                    statItemVariants({ size: 'sm' }),
                                    'text-success-foreground',
                                )}
                            >
                                <ArrowBigUp
                                    aria-hidden
                                    className="size-5! fill-current"
                                />
                                <span className="sr-only">Баланс голосів </span>
                                <b className="font-semibold text-xl">
                                    <Counted result={uk(comment.votes)}>
                                        {uk(votes)}
                                    </Counted>
                                </b>
                            </span>
                            {comment.replies > 0 && (
                                <>
                                    <Dot />
                                    <span
                                        className={cn(
                                            statItemVariants({ size: 'sm' }),
                                            'text-sm',
                                        )}
                                    >
                                        <MessageCircle
                                            aria-hidden
                                            className="size-4!"
                                        />
                                        <Counted
                                            result={quantity(
                                                comment.replies,
                                                ...REPLY_FORMS,
                                            )}
                                        >
                                            {quantity(replies, ...REPLY_FORMS)}
                                        </Counted>
                                    </span>
                                </>
                            )}
                            <Dot />
                            <time className="text-muted-foreground text-sm">
                                {day(comment.created)}
                            </time>
                        </StatItemGroup>
                    </figure>
                </div>
            </div>
        </article>
    );
}

export function Community({ data }: { data: CommunityData }) {
    const { comment, votes, follows, partners } = data;
    return (
        <section className="sv">
            {comment && <Comment comment={comment} />}
            <div className="w sv-g">
                {(votes || follows) && (
                    <article className="vt">
                        {votes && (
                            <>
                                <h3 className="sv-h">Голоси за рік</h3>
                                <div className="vt-n n">
                                    <div>
                                        <b>
                                            {votes.received > 0 ? '+' : ''}
                                            {uk(votes.received)}
                                        </b>
                                        <span>
                                            баланс голосів під коментарями
                                        </span>
                                    </div>
                                    <div>
                                        <b>{uk(votes.given)}</b>
                                        <span>
                                            віддано за коментарі, статті й
                                            колекції
                                        </span>
                                    </div>
                                </div>
                                <figure className="vt-c">
                                    <figcaption className="how">
                                        Голоси «за» мінус голоси «проти» за
                                        кожен місяць
                                    </figcaption>
                                    <Bars values={votes.received_by_month} />
                                </figure>
                            </>
                        )}
                        {follows && (
                            <p className="vt-f">
                                <b>{uk(follows.new)}</b>{' '}
                                {getDeclensionWord(follows.new, [
                                    'новий підписник',
                                    'нові підписники',
                                    'нових підписників',
                                ])}
                                , з них <b>{uk(follows.mutual)}</b>{' '}
                                {getDeclensionWord(follows.mutual, [
                                    'взаємний',
                                    'взаємні',
                                    'взаємних',
                                ])}
                                .
                            </p>
                        )}
                    </article>
                )}
                {!!partners?.length && (
                    <article className="pl">
                        <h3 className="sv-h">Найчастіші співрозмовники</h3>
                        <ol className="pl-l">
                            {partners.map((p) => (
                                <li
                                    key={p.username}
                                    data-scrub=""
                                    className="reveal-row"
                                >
                                    <div className="pl-person">
                                        <ProfileLink
                                            className="pl-profile"
                                            username={p.username}
                                            avatar={p.avatar}
                                        />
                                        {p.content && (
                                            <small>
                                                <TitleLink item={p.content} />
                                            </small>
                                        )}
                                    </div>
                                    <div className="pl-n">
                                        <b>{uk(p.replies)}</b>
                                        {getDeclensionWord(
                                            p.replies,
                                            REPLY_FORMS,
                                        )}
                                    </div>
                                </li>
                            ))}
                        </ol>
                    </article>
                )}
            </div>
        </section>
    );
}

// Scrub each excerpt as it comes into view, even if the previous text
// takes up an entire phone screen. Keep the highlights inline when it wraps.
function EditExcerpt({
    text,
    before = false,
}: {
    text: string;
    before?: boolean;
}) {
    const Tag = before ? 'del' : 'ins';
    const excerpt = truncateText(text, before ? 220 : 280, true) ?? '';
    const words = Array.from(excerpt.matchAll(/\S+\s*/g));
    return (
        <Tag data-scrub="">
            {words.map(({ 0: word, index }, i) => (
                <span
                    key={index}
                    className="df-word"
                    style={
                        { '--at': (i / words.length) * 0.8 } as CSSProperties
                    }
                >
                    {word}
                </span>
            ))}
        </Tag>
    );
}

export function Contribution({
    data,
}: {
    data: NonNullable<Recap['contrib']>;
}) {
    const { edits, featured_edit: edit } = data;
    const units = Math.max(1, Math.ceil(edits.total / 600));
    const count = Math.ceil(edits.total / units);
    const columns = Math.ceil(Math.sqrt(count * 1.8));
    return (
        <section className="ch">
            <div className="w">
                <ChapterHead
                    label="Внесок"
                    description={
                        <>
                            Прийнято{' '}
                            <b>
                                {uk(edits.accepted)} із {uk(edits.total)}
                            </b>
                            .{' '}
                            {edits.translations > 0 && (
                                <>
                                    Серед них{' '}
                                    {quantity(
                                        edits.translations,
                                        'переклад',
                                        'переклади',
                                        'перекладів',
                                    )}{' '}
                                    українською.
                                </>
                            )}
                        </>
                    }
                >
                    {quantity(edits.total, 'правка', 'правки', 'правок')} на{' '}
                    {quantity(
                        edits.pages,
                        'сторінці',
                        'сторінках',
                        'сторінках',
                    )}{' '}
                    Hikka
                </ChapterHead>
                <div className="ct-g">
                    {edit && (
                        <figure className="df">
                            <figcaption className="df-h">
                                {edit.content.image && (
                                    <Poster item={edit.content} />
                                )}
                                <div>
                                    <b>
                                        <TitleLink item={edit.content} />
                                    </b>
                                    <small className="flex flex-wrap items-center gap-x-2">
                                        {edit.field.endsWith('_en')
                                            ? 'Опис англійською'
                                            : 'Опис українською'}
                                        {edit.created && (
                                            <>
                                                <Dot />
                                                {day(edit.created)}
                                            </>
                                        )}
                                    </small>
                                </div>
                                <Badge variant="success">Прийнято</Badge>
                            </figcaption>
                            <div className="df-t">
                                {edit.before && (
                                    <EditExcerpt text={edit.before} before />
                                )}
                                <EditExcerpt text={edit.after} />
                            </div>
                        </figure>
                    )}
                    <figure className="qu" data-scrub="">
                        <div
                            className="quilt"
                            aria-hidden
                            style={{ '--columns': columns } as CSSProperties}
                        >
                            {Array.from(
                                { length: count },
                                (_, i) => i * units,
                            ).map((from) => (
                                <i
                                    key={from}
                                    className={
                                        from < edits.translations
                                            ? 'stitch translated'
                                            : from < edits.accepted
                                              ? 'stitch accepted'
                                              : 'stitch other'
                                    }
                                    style={
                                        {
                                            '--at': from / edits.total,
                                        } as CSSProperties
                                    }
                                />
                            ))}
                        </div>
                        <figcaption className="qu-l">
                            <span>
                                <b>
                                    {percent(
                                        edits.accepted /
                                            Math.max(1, edits.total),
                                    )}
                                </b>{' '}
                                прийнято
                            </span>
                            {edits.translations > 0 && (
                                <span className="translated">
                                    <i className="stitch" aria-hidden />{' '}
                                    переклад
                                </span>
                            )}
                            {edits.accepted < edits.total && (
                                <span>
                                    <i className="stitch half" aria-hidden />{' '}
                                    інші правки
                                </span>
                            )}
                            {units > 1 && (
                                <span>
                                    1 стібок ≈{' '}
                                    {quantity(
                                        units,
                                        'правка',
                                        'правки',
                                        'правок',
                                    )}
                                </span>
                            )}
                        </figcaption>
                    </figure>
                </div>
            </div>
        </section>
    );
}
