import {
    type MouseEvent,
    type RefObject,
    useEffect,
    useRef,
    useState,
} from 'react';

import { useRouter } from '@/utils/navigation';

import { clamp } from './format';

const reducedMotion = '(prefers-reduced-motion: reduce)';

// Firefox on iOS can resize even svh when its toolbars move. Keep one
// layout height for CSS, sticky eligibility and progress until rotation.
function storyHeight(main: HTMLElement | null) {
    return (
        Number.parseFloat(
            main?.style.getPropertyValue('--story-height') ?? '',
        ) || innerHeight
    );
}

// Small targets finish a little before their bottom reaches the viewport.
// Taller charts finish once their leading edge reaches the lower third.
export function revealProgress(top: number, height: number, viewport: number) {
    const distance = Math.min(viewport * 0.3, height + viewport * 0.1);
    return clamp((viewport - top) / distance);
}

// When a chapter is too tall to pin, time its reveal to the chart itself.
// Leave the top of long charts in view even when their captions wrap.
export function inlineProgress(top: number, height: number, viewport: number) {
    const start = viewport * 0.96;
    return clamp((start - top) / (start - inlineEnd(height, viewport)));
}

function scrollPadding() {
    return (
        Number.parseFloat(
            getComputedStyle(document.documentElement).scrollPaddingTop,
        ) || 0
    );
}

// The browser follows a hash before the chapters are measured. Repeat the
// jump unless the reader is already somewhere else, as after a reload.
export function useChapterHash() {
    useEffect(() => {
        const chapter = document.getElementById(location.hash.slice(1));
        const top = chapter?.getBoundingClientRect().top ?? Number.NaN;
        if (Math.abs(top - scrollPadding()) < 2) chapter?.scrollIntoView();
    }, []);
}

export function useChapterLinks() {
    const router = useRouter();
    const picked = useRef<HTMLElement>(null);
    function openChapter(event: MouseEvent, id: string) {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
            return;
        const chapter = document.getElementById(id);
        if (!chapter) return;
        event.preventDefault();
        picked.current = chapter;
        chapter.scrollIntoView();
        chapter.focus({ preventScroll: true });
        // Back should leave the recap even after several chapter jumps.
        router.replace('.', {
            search: true,
            hash: id,
            resetScroll: false,
            hashScrollIntoView: false,
        });
    }
    return {
        openChapter,
        onOpenChange(open: boolean) {
            if (open) picked.current = null;
        },
        finalFocus() {
            // Base UI would otherwise focus the chapter's first button.
            picked.current?.focus({ preventScroll: true });
            return !picked.current;
        },
    };
}

function inlineEnd(height: number, viewport: number) {
    return Math.max(viewport * 0.58, viewport * 0.88 - height);
}

// Keep a reading interval at the end of every pinned scene. Navigation and
// scroll use the same range so selecting a card cannot land on its neighbour.
export function storyRange(distance: number, viewport: number) {
    const start = -0.08 * viewport;
    const end = distance - Math.min(0.32 * distance, 0.44 * viewport);
    return { start, length: end - start };
}

type Place = { id: string; offset: number };

// Where the reader is, in units that survive a new layout: the share of the
// chapter already scrolled, or of the screen while its top is still in view.
export function chapterOffset(top: number, height: number, viewport: number) {
    if (top >= 0) return -top / viewport;
    return Math.min(1, -top / Math.max(1, height - viewport));
}

export function chapterTop(offset: number, height: number, viewport: number) {
    if (offset <= 0) return -offset * viewport;
    return -offset * Math.max(0, height - viewport);
}

// The rail and the small, reversible effects all read layout together.
// Only visible targets need a CSS update. No React renders per stitch.
export function useStoryScroll(
    main: RefObject<HTMLElement | null>,
    chapters: string,
) {
    const [current, setCurrent] = useState(0);
    useEffect(() => {
        const root = main.current;
        if (!root) return;
        const pages = chapters
            .split(',')
            .map((id) => root.querySelector(`#${id}`));
        const backdrop =
            root.parentElement?.querySelector<HTMLElement>('.story-field');
        const targets = Array.from(
            root.querySelectorAll<HTMLElement>('[data-scrub]'),
        );
        const visible = new Set<HTMLElement>();
        const motion = matchMedia(reducedMotion);
        const touch = matchMedia('(pointer: coarse)');
        let width = 0;
        function sizeStory() {
            if (!root || (touch.matches && width === innerWidth)) return;
            if (width) keepPlace();
            width = innerWidth;
            root.style.setProperty('--story-height', `${innerHeight}px`);
            root.toggleAttribute(
                'data-short',
                width < 900 && innerHeight <= 740,
            );
            root.toggleAttribute(
                'data-short-wide',
                width >= 900 && innerHeight <= 800,
            );
        }
        let place: Place | undefined;
        let restored = 0;
        let restoring = 0;
        // Pins are measured a frame after the resize, so wait for them.
        function keepPlace() {
            cancelAnimationFrame(restoring);
            restoring = requestAnimationFrame(() => {
                restoring = requestAnimationFrame(() => {
                    restoring = 0;
                    const page = place && document.getElementById(place.id);
                    if (!place || !page) return;
                    const rect = page.getBoundingClientRect();
                    const top = chapterTop(
                        place.offset,
                        rect.height,
                        innerHeight,
                    );
                    window.scrollTo({
                        top: scrollY + rect.top - top,
                        behavior: 'instant',
                    });
                    restored = scrollY;
                });
            });
        }
        let anchor = 0;
        let hidden = false;
        let frame = 0;
        function update() {
            frame = 0;
            const height = innerHeight;
            // Ignore rubber-band scrolling and measure from the last turn so
            // slow deliberate scrolling counts, but tiny reversals don't.
            const y = Math.max(
                0,
                Math.min(
                    scrollY,
                    document.documentElement.scrollHeight - height,
                ),
            );
            if (y <= 24 || anchor - y >= 12) hidden = false;
            else if (y > 64 && y - anchor >= 16) hidden = true;
            anchor = hidden ? Math.max(anchor, y) : Math.min(anchor, y);
            const index = pages.reduce(
                (current, page, i) =>
                    page && page.getBoundingClientRect().top <= height * 0.48
                        ? i
                        : current,
                0,
            );
            const values = Array.from(visible, (el) => {
                const rect = el.getBoundingClientRect();
                return [
                    el,
                    motion.matches
                        ? 1
                        : revealProgress(rect.top, rect.height, height),
                ] as const;
            });
            setCurrent(Math.max(0, index));
            const page = pages[index];
            if (page && !restoring && Math.abs(scrollY - restored) > 2) {
                const rect = page.getBoundingClientRect();
                place = {
                    id: page.id,
                    offset: chapterOffset(rect.top, rect.height, height),
                };
            }
            root?.parentElement?.classList.toggle('scrolled', y > 24);
            root?.parentElement?.classList.toggle('header-hidden', hidden);
            if (backdrop && !motion.matches)
                backdrop.style.setProperty('--scroll', String(scrollY));
            for (const [el, k] of values) {
                const value = k.toFixed(3);
                if (el.style.getPropertyValue('--k') !== value)
                    el.style.setProperty('--k', value);
            }
        }
        function schedule() {
            if (!frame) frame = requestAnimationFrame(update);
        }
        const observer = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    const target = entry.target as HTMLElement;
                    if (entry.isIntersecting) visible.add(target);
                    else {
                        visible.delete(target);
                        target.style.setProperty(
                            '--k',
                            entry.boundingClientRect.top < 0 ? '1' : '0',
                        );
                    }
                }
                schedule();
            },
            { rootMargin: '96px 0px' },
        );
        for (const el of targets) observer.observe(el);
        sizeStory();
        const resize = new ResizeObserver(schedule);
        resize.observe(root);
        update();
        window.addEventListener('scroll', schedule, { passive: true });
        window.addEventListener('resize', sizeStory, true);
        window.addEventListener('resize', schedule);
        motion.addEventListener('change', schedule);
        motion.addEventListener('change', keepPlace);
        return () => {
            observer.disconnect();
            resize.disconnect();
            motion.removeEventListener('change', keepPlace);
            cancelAnimationFrame(restoring);
            window.removeEventListener('scroll', schedule);
            window.removeEventListener('resize', sizeStory, true);
            window.removeEventListener('resize', schedule);
            motion.removeEventListener('change', schedule);
            cancelAnimationFrame(frame);
        };
    }, [main, chapters]);
    return current;
}

// A pinned chapter cannot be read if its stage is taller than the screen.
// On shorter screens, run the same reveal as its chart enters the
// viewport. Carousels without such a target use their manual controls.
export function useProgress(staticProgress = 1) {
    const ref = useRef<HTMLElement>(null);
    // Pinned reveals start empty even before hydration or a hash jump.
    const [progress, setProgress] = useState(0);
    function seek(fraction: number) {
        const section = ref.current;
        const stage = section?.firstElementChild;
        if (!section || !stage) return;
        const distance = section.offsetHeight - stage.clientHeight;
        if (distance <= 0 || getComputedStyle(stage).position !== 'sticky') {
            setProgress(clamp(fraction));
            return;
        }
        const { start, length } = storyRange(
            distance,
            storyHeight(section.closest('main')),
        );
        window.scrollTo({
            top:
                scrollY +
                section.getBoundingClientRect().top +
                start +
                clamp(fraction) * length,
            behavior: 'smooth',
        });
    }
    useEffect(() => {
        const section = ref.current;
        const stage = section?.firstElementChild;
        if (!section || !stage) return;
        const motion = matchMedia(reducedMotion);
        const target = stage.querySelector('[data-inline]');
        const main = section.closest('main');
        let frame = 0;
        let pinned: boolean | undefined;
        let width = innerWidth;
        let height = storyHeight(main);
        let distance = 0;
        // A link to the chapter lands where its reveal is complete, so it never
        // opens on empty charts and zeros. Carousels start at their first card.
        function setLanding(section: HTMLElement, target: Element | null) {
            const chapter = section.closest<HTMLElement>('main > [id]');
            if (!chapter || !staticProgress) return;
            const top = section.getBoundingClientRect().top;
            let offset = 0;
            if (pinned) {
                const { start, length } = storyRange(distance, height);
                offset = Math.ceil(start + length + scrollPadding());
            } else if (target && !motion.matches) {
                const rect = target.getBoundingClientRect();
                offset = Math.ceil(
                    rect.top - top - inlineEnd(rect.height, innerHeight),
                );
            }
            chapter.style.scrollMarginTop = `${-Math.max(0, offset)}px`;
        }
        function update() {
            frame = 0;
            if (!section) return;
            if (!pinned) {
                if (target && !motion.matches) {
                    const rect = target.getBoundingClientRect();
                    setProgress(
                        inlineProgress(rect.top, rect.height, innerHeight),
                    );
                }
                return;
            }
            const { start, length } = storyRange(distance, height);
            setProgress(
                clamp((-section.getBoundingClientRect().top - start) / length),
            );
        }
        function schedule() {
            if (!frame) frame = requestAnimationFrame(update);
        }
        function measure() {
            if (!section || !stage) return;
            const viewport = storyHeight(main);
            if (width !== innerWidth || height !== viewport) {
                width = innerWidth;
                height = viewport;
                section.removeAttribute('data-unpinned');
            }
            if (stage.clientHeight > height + 1)
                section.setAttribute('data-unpinned', '');
            distance = section.offsetHeight - stage.clientHeight;
            const canPin =
                !motion.matches &&
                distance > 0 &&
                getComputedStyle(stage).position === 'sticky';
            // An unpinned carousel keeps its manual selection across resizes.
            if (!canPin && (target ? motion.matches : pinned !== false))
                setProgress(staticProgress);
            pinned = canPin;
            setLanding(section, target);
            update();
        }
        const observer = new IntersectionObserver(
            (entries) => {
                window.removeEventListener('scroll', schedule);
                if (entries.at(-1)?.isIntersecting)
                    window.addEventListener('scroll', schedule, {
                        passive: true,
                    });
                schedule();
            },
            { rootMargin: '160px 0px' },
        );
        const resize = new ResizeObserver(measure);
        observer.observe(section);
        resize.observe(section);
        resize.observe(stage);
        window.addEventListener('resize', measure);
        motion.addEventListener('change', measure);
        measure();
        return () => {
            observer.disconnect();
            resize.disconnect();
            window.removeEventListener('scroll', schedule);
            window.removeEventListener('resize', measure);
            motion.removeEventListener('change', measure);
            cancelAnimationFrame(frame);
        };
    }, [staticProgress]);
    return { ref, progress, seek };
}
