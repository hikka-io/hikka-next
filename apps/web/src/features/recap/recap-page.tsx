import { type ReactNode, type RefObject, useRef } from 'react';

import { useQuery } from '@tanstack/react-query';
import { ArrowRight, List } from 'lucide-react';

import { type DigestResponse, userProfileOptions } from '@hikka/api';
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
import { Link } from '@/utils/navigation';

import { Calendar, Hours, Rhythm, Year } from './activity';
import Cloth, { StitchField } from './cloth';
import { Community, Contribution } from './community';
import { ChapterContext, Dot, Folio, ProfileLink } from './elements';
import { completed, days, hours, monthly, sum, titles } from './format';
import Gems from './gems';
import { Franchises, Reading, Taste, Together } from './interests';
import PersonaChapter from './persona';
import { recapOptions } from './queries';
import { Scores } from './scores';
import Share from './share';
import { type Recap, recapSchema } from './types';
import { useStoryScroll } from './use-progress';
import Winner from './winner';
import './recap.css';

function selectRecap(digest: DigestResponse) {
    return {
        updated: digest.updated,
        private: digest.private,
        summary: recapSchema.safeParse(digest.data),
    };
}

export default function RecapPage({ username }: { username: string }) {
    const { data } = useQuery({
        ...recapOptions(username),
        select: selectRecap,
    });
    const { data: profile } = useQuery(
        userProfileOptions({ path: { username } }),
    );
    const { user } = useSession();
    if (!data?.summary.success)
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
            owner={user?.username.toLowerCase() === username.toLowerCase()}
            updated={data.updated}
            hiddenDigest={data.private}
        />
    );
}

function Story({
    data,
    username,
    avatar,
    updated,
    owner,
    hiddenDigest,
}: {
    data: Recap;
    username: string;
    avatar?: string | null;
    updated: number;
    owner: boolean;
    hiddenDigest: boolean;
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
        add('taste', 'Жанри й студії', <Taste taste={taste} hikka={hikka} />);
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
    const featured =
        community?.comment &&
        community.comment.votes >= 3 &&
        (community.partners?.length ||
            (community.follows?.new ?? 0) >= 3 ||
            (community.votes?.given ?? 0) >= 10 ||
            (community.votes?.received ?? 0) >= 5);
    if (community && featured)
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
            comment={!!featured}
        />,
    );
    const main = useRef<HTMLElement>(null);
    return (
        <div className="recap dark">
            <StitchField />
            <Navigation main={main} sections={sections} username={username} />
            <Toaster theme="dark" position="bottom-right" richColors />
            <main data-immersive ref={main}>
                {sections.map(({ id, body }, i) => (
                    <div key={id} id={id}>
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
}: {
    main: RefObject<HTMLElement | null>;
    sections: { id: string; label: string }[];
    username: string;
}) {
    const current = useStoryScroll(
        main,
        sections.map((section) => section.id).join(','),
    );
    return (
        <>
            <header className="hd">
                <Link to="/">
                    <img src="/logo-dark.svg" alt="Hikka" />
                </Link>
                <span className="top-t">Підсумки 2026</span>
                <Link className="top-u" to={`/u/${username}`}>
                    @{username}
                </Link>
                <DropdownMenu>
                    <DropdownMenuTrigger
                        aria-label="Перейти до розділу"
                        render={
                            <Button
                                variant="outline"
                                size="md"
                                className="ml-auto min-[1100px]:hidden"
                            />
                        }
                    >
                        <span>{sections[current]?.label}</span>
                        <List aria-hidden />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56">
                        {sections.map(({ id, label }, i) => (
                            <DropdownMenuLinkItem
                                key={id}
                                href={`#${id}`}
                                aria-current={
                                    i === current ? 'location' : undefined
                                }
                                className="min-h-10 aria-[current=location]:bg-primary aria-[current=location]:text-primary-foreground"
                            >
                                <span className="w-5 text-muted-foreground text-xs tabular-nums">
                                    {id === 'share' ? '' : i || ''}
                                </span>
                                {label}
                            </DropdownMenuLinkItem>
                        ))}
                    </DropdownMenuContent>
                </DropdownMenu>
            </header>
            <nav className="rail" aria-label="Розділи">
                {sections.map(({ id, label }, i) => (
                    <Tooltip key={id}>
                        <TooltipTrigger
                            render={<a href={`#${id}`} aria-label={label} />}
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
