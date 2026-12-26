import {
    type MouseEvent,
    type ReactNode,
    type RefObject,
    useEffect,
    useRef,
} from 'react';

import { useQuery } from '@tanstack/react-query';
import { ArrowRight, List } from 'lucide-react';

import { type DigestContainerResponse, userProfileOptions } from '@hikka/api';
import { getReviewTotal } from '@hikka/core';

import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuLinkItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Toaster } from '@/components/ui/sonner';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { useSession } from '@/services/session';
import { Link, useRouter } from '@/utils/navigation';
import { markRecapOpened } from '@/utils/recap-opened';

import { Calendar, Hours, Rhythm, Year } from './activity';
import Cloth, { StitchField } from './cloth';
import { Community, Contribution } from './community';
import Discussion from './discussion';
import { ChapterContext, Dot, Folio, ProfileLink } from './elements';
import {
    completed,
    days,
    hasFeaturedComment,
    hours,
    monthly,
    sum,
    titles,
} from './format';
import Gems from './gems';
import { Franchises, Reading, Taste, Together } from './interests';
import PersonaChapter from './persona';
import { isRecapUnavailable } from './queries';
import { Scores } from './scores';
import Share from './share';
import type { Recap } from './types';
import { useChapterHash, useStoryScroll } from './use-progress';
import { useRecap } from './use-recap';
import { useMarkRecapSeen } from './use-recap-seen';
import Winner from './winner';
import './recap.css';

export default function RecapPage({
    username,
    comment,
}: {
    username: string;
    comment?: string;
}) {
    const { data, error } = useRecap(username);
    const { data: profile } = useQuery(
        userProfileOptions({ path: { username } }),
    );
    const { user, isLoading } = useSession();
    const ownerReference =
        user?.username.toLowerCase() === username.toLowerCase()
            ? user.reference
            : undefined;
    if (isLoading && data?.private) return null;
    if (
        isRecapUnavailable(error, !!data) ||
        !data?.summary.success ||
        (data.private !== false && !ownerReference)
    )
        return (
            <main className="p-12 text-center">
                Підсумки недоступні.{' '}
                <Link to={`/u/${username}`}>До профілю</Link>
            </main>
        );
    return (
        <Story
            data={data.summary.data}
            username={username}
            avatar={profile?.avatar}
            ownerReference={ownerReference}
            updated={data.updated}
            hiddenDigest={data.private !== false}
            container={data.container}
            comment={comment}
        />
    );
}

function Story({
    data,
    username,
    avatar,
    updated,
    ownerReference,
    hiddenDigest,
    container,
    comment,
}: {
    data: Recap;
    username: string;
    avatar?: string | null;
    updated: number;
    ownerReference?: string;
    hiddenDigest: boolean;
    container: DigestContainerResponse | null;
    comment?: string;
}) {
    const {
        activity,
        taste,
        time,
        reading,
        gems,
        hikka,
        community,
        contrib,
        scores,
        reviews,
        persona,
        title_of_year: winner,
    } = data;
    const owner = Boolean(ownerReference);
    useEffect(() => markRecapOpened(username), [username]);
    useChapterHash();
    const minutes = sum(monthly(data));
    const since = data.user?.since;
    const sections: { id: string; label: string; body: ReactNode }[] = [];
    const add = (id: string, label: string, body: ReactNode) => {
        sections.push({ id, label, body });
    };
    add(
        'start',
        'Початок',
        <section className="hero">
            <Cloth hero />
            <div className="w hero-t">
                <ProfileLink
                    className="hero-id"
                    username={username}
                    avatar={avatar}
                >
                    {since && (
                        <small>
                            на Hikka з{' '}
                            {new Date(since * 1000).toLocaleDateString(
                                'uk-UA',
                                { timeZone: 'Europe/Kyiv' },
                            )}
                        </small>
                    )}
                </ProfileLink>
                <h1>{owner ? 'Твій ' : ''}2026-й, вишитий хрестиком</h1>
                <div className="hero-b">
                    <p className="hero-n n">
                        {[
                            activity?.active_days && days(activity.active_days),
                            titles(completed(data)),
                            minutes && hours(minutes),
                        ]
                            .filter(Boolean)
                            .map((value, i) => (
                                <span
                                    key={value || i}
                                    className="inline-flex items-center gap-3"
                                >
                                    {i > 0 && <Dot />}
                                    <span>
                                        <b>{String(value).split(' ')[0]}</b>{' '}
                                        {String(value)
                                            .split(' ')
                                            .slice(1)
                                            .join(' ')}
                                    </span>
                                </span>
                            ))}
                    </p>
                    <span className="cue" aria-hidden />
                </div>
            </div>
        </section>,
    );
    if (activity?.days)
        add('year', 'Полотно', <Year activity={activity} updated={updated} />);
    if (time && minutes)
        add(
            'hours',
            minutes < 60 ? 'Хвилини' : 'Години',
            <Hours data={data} />,
        );
    if (reading?.titles.length)
        add(
            'reading',
            'Читання',
            <Reading
                reading={reading}
                chapters={data.chapters_total}
                volumes={data.volumes_total}
            />,
        );
    if (activity?.heatmap && activity.night_share != null)
        add(
            'rhythm',
            'Ритм',
            <Rhythm heatmap={activity.heatmap} night={activity.night_share} />,
        );
    if (
        taste &&
        (taste.genres.length ||
            taste.years.length ||
            taste.studios.length ||
            Object.keys(taste.sources).length)
    )
        add(
            'taste',
            'Жанри й студії',
            <Taste
                taste={taste}
                hikka={hikka}
                completedAnime={data.status.anime?.completed}
            />,
        );
    if (taste?.franchises?.list.length)
        add('franchises', 'Франшизи', <Franchises data={taste.franchises} />);
    if (gems?.titles.length && hikka?.list_users)
        add(
            'gems',
            'Перлини',
            <Gems
                gems={gems}
                users={hikka.list_users}
                popular={activity?.notes?.popular}
            />,
        );
    if (hikka?.top.length)
        add('hikka', 'Hikka', <Together data={data} hikka={hikka} />);
    if (community && hasFeaturedComment(community))
        add('community', 'Спільнота', <Community data={community} />);
    if (contrib && contrib.edits.accepted >= 3)
        add('contribution', 'Внесок', <Contribution data={contrib} />);
    if (
        scores?.points.length ||
        (scores?.changed.length ?? 0) >= 2 ||
        getReviewTotal(reviews) >= 2
    )
        add('scores', 'Оцінки', <Scores scores={scores} reviews={reviews} />);
    if (winner)
        add(
            'winner',
            'Тайтл року',
            <Winner winner={winner} points={scores?.points ?? []} />,
        );
    if (persona?.traits.length)
        add('persona', 'Тип року', <PersonaChapter data={persona} />);
    const planned = Object.entries(data.planned)
        .filter(([, n]) => n > 0)
        .sort((a, b) => b[1] - a[1]);
    add(
        'next',
        '2027',
        <section className="nx">
            <div className="w">
                <div className="nx-t">
                    <Folio>2027</Folio>
                    <h2 className="h">Нове полотно на 2027 рік</h2>
                    <p className="lead">
                        {!!planned.length && (
                            <>
                                У списку «Заплановано» вже{' '}
                                <b>
                                    {titles(sum(Object.values(data.planned)))}
                                </b>
                                .{' '}
                            </>
                        )}
                        {owner
                            ? 'Перше оновлення списку додасть хрестик на полотно.'
                            : 'Попереду 365 днів для нових відкриттів.'}
                    </p>
                    {planned[0] && (
                        <Button
                            className="planned-link"
                            render={
                                <Link
                                    to={`/u/${username}/list/${planned[0][0]}`}
                                    search={{ status: 'planned' }}
                                />
                            }
                        >
                            Відкрити «Заплановано» <ArrowRight aria-hidden />
                        </Button>
                    )}
                </div>
                <Calendar />
            </div>
        </section>,
    );
    add(
        'share',
        'Поділитися',
        <Share
            data={data}
            username={username}
            owner={owner}
            hiddenDigest={hiddenDigest}
            updated={updated}
        />,
    );
    // A private recap has nobody to talk to, but older threads must stay reachable.
    if (container && (!hiddenDigest || comment || container.comments_count > 0))
        add(
            'discussion',
            'Обговорення',
            <Discussion
                slug={container.slug}
                username={username}
                comment={comment}
            />,
        );
    const main = useRef<HTMLElement>(null);
    return (
        <div className="recap dark">
            <StitchField />
            <Navigation
                main={main}
                sections={sections}
                username={username}
                ownerReference={ownerReference}
            />
            <Toaster theme="dark" position="bottom-right" richColors />
            <main data-immersive ref={main}>
                {sections.map(({ id, body }, i) => (
                    <div
                        key={id}
                        id={id}
                        tabIndex={-1}
                        className="outline-none"
                    >
                        <ChapterContext.Provider value={i}>
                            {body}
                        </ChapterContext.Provider>
                    </div>
                ))}
            </main>
            <footer className="ft">
                <div className="w ft-in">
                    <div className="ft-a">
                        <p className="ft-say">До зустрічі на новому полотні</p>
                        <Button render={<Link to="/" />}>
                            Повернутися на Hikka <ArrowRight aria-hidden />
                        </Button>
                    </div>
                    <nav className="ft-nav" aria-label="Hikka">
                        <div>
                            <h4>Каталог</h4>
                            <Link to="/anime">Аніме</Link>
                            <Link to="/manga">Манґа</Link>
                            <Link to="/novel">Ранобе</Link>
                        </div>
                        <div>
                            <h4>Спільнота</h4>
                            <Link to="/articles">Статті</Link>
                            <Link to="/collections">Колекції</Link>
                        </div>
                        <div>
                            <h4>Профіль</h4>
                            <Link to={`/u/${username}`}>@{username}</Link>
                        </div>
                    </nav>
                </div>
                <Cloth />
            </footer>
        </div>
    );
}

function Navigation({
    main,
    sections,
    username,
    ownerReference,
}: {
    main: RefObject<HTMLElement | null>;
    sections: { id: string; label: string }[];
    username: string;
    ownerReference?: string;
}) {
    const current = useStoryScroll(
        main,
        sections.map((section) => section.id).join(','),
    );
    useMarkRecapSeen(ownerReference, sections[current]?.id);
    const router = useRouter();
    const picked = useRef<HTMLElement>(null);
    // Chapters replace the history entry, so Back leaves the recap at once.
    function openChapter(event: MouseEvent, id: string) {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
            return;
        event.preventDefault();
        const chapter = document.getElementById(id);
        picked.current = chapter;
        chapter?.scrollIntoView();
        chapter?.focus({ preventScroll: true });
        router.replace('.', {
            search: true,
            hash: id,
            resetScroll: false,
            hashScrollIntoView: false,
        });
    }
    return (
        <>
            <header className="hd pt-[env(safe-area-inset-top)]">
                <div className="relative mx-auto flex min-h-14 w-full max-w-350 items-center gap-4 pr-2 pl-4 md:min-h-16 md:pr-4">
                    <div className="hd-bar flex min-w-0 flex-1 items-center gap-4">
                        <Link
                            to="/"
                            className="logo-full h-6 w-20 shrink-0"
                            aria-label="Hikka"
                        />
                        <span className="top-t">Підсумки 2026</span>
                        <Link className="top-u" to={`/u/${username}`}>
                            @{username}
                        </Link>
                    </div>
                    <DropdownMenu
                        modal={false}
                        onOpenChange={(open) => {
                            if (open) picked.current = null;
                        }}
                    >
                        <DropdownMenuTrigger
                            aria-label="Перейти до розділу"
                            render={
                                <Button
                                    variant="outline"
                                    size="md"
                                    className="hd-menu gap-0 min-[1100px]:hidden dark:bg-background dark:hover:bg-accent"
                                />
                            }
                        >
                            <span className="hd-label truncate">
                                {sections[current]?.label}
                            </span>
                            <List aria-hidden />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                            align="end"
                            className="w-56"
                            finalFocus={() => {
                                // Returned, the chapter would pass focus to its first link.
                                picked.current?.focus({ preventScroll: true });
                                return !picked.current;
                            }}
                        >
                            {sections.map(({ id, label }, i) => (
                                <DropdownMenuLinkItem
                                    key={id}
                                    href={`#${id}`}
                                    closeOnClick
                                    onClick={(event) => openChapter(event, id)}
                                    aria-current={
                                        i === current ? 'location' : undefined
                                    }
                                    className="min-h-10 aria-[current=location]:bg-primary aria-[current=location]:text-primary-foreground"
                                >
                                    <span className="w-5 text-muted-foreground text-xs tabular-nums">
                                        {id === 'share' || id === 'discussion'
                                            ? ''
                                            : i || ''}
                                    </span>
                                    {label}
                                </DropdownMenuLinkItem>
                            ))}
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </header>
            <nav className="rail" aria-label="Розділи">
                {sections.map(({ id, label }, i) => (
                    <Tooltip key={id}>
                        <TooltipTrigger
                            render={<a href={`#${id}`} aria-label={label} />}
                            onClick={(event) => openChapter(event, id)}
                            aria-current={
                                current === i ? 'location' : undefined
                            }
                            className={
                                current === i
                                    ? 'cur'
                                    : i < current
                                      ? 'done'
                                      : ''
                            }
                        >
                            <i />
                        </TooltipTrigger>
                        <TooltipContent
                            role="tooltip"
                            side="right"
                            sideOffset={8}
                        >
                            {label}
                        </TooltipContent>
                    </Tooltip>
                ))}
            </nav>
        </>
    );
}
