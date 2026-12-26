import wordmark from '/public/logo-dark.svg?raw';
import { clamp } from './format';
import { drawCloth } from './og-cloth';
import { threads } from './stitch-pattern';

function cross(size: number, color: string) {
    return (
        <svg
            key={color}
            aria-hidden
            width={size}
            height={size}
            viewBox="0 0 10 10"
            stroke={color}
            strokeWidth="2.5"
            strokeLinecap="round"
        >
            <path d="M2 8L8 2" opacity=".62" />
            <path d="M2 2L8 8" />
        </svg>
    );
}

export function renderRecapOgBackground() {
    return (
        <div tw="relative flex w-full h-full bg-black">
            <img src={drawCloth()} alt="" width={1200} height={630} />
            <img
                tw="absolute left-[60px] top-[42px]"
                src={`data:image/svg+xml;base64,${btoa(wordmark)}`}
                alt=""
                width={161}
                height={(161 * 35) / 117}
            />
            <div tw="absolute right-[60px] top-[43px] text-[41px] font-semibold leading-none tracking-[-0.045em] text-white">
                Підсумки року
            </div>
        </div>
    );
}

export function renderRecapOgCard(
    username: string,
    stats: string[],
    background: string,
) {
    const handle = `@${username}`;
    const handleSize = clamp(780 / handle.length, 32, 56);
    const statsSize = Math.min(36, 1050 / stats.join('').length);
    return (
        <div tw="relative flex w-full h-full text-white leading-none">
            <img src={background} alt="" width={1200} height={630} />
            <div
                tw="absolute left-0 top-[425px] w-[1140px] h-[56px] flex items-center tracking-[-0.035em]"
                style={{
                    fontSize: statsSize,
                    fontWeight: 550,
                    gap: statsSize / 2,
                }}
            >
                <div
                    tw="flex-1 min-w-0 ml-[59px] mb-[8px] mr-[12px] break-all line-clamp-1 text-ellipsis font-semibold tracking-[-0.045em]"
                    style={{ fontSize: handleSize }}
                >
                    {handle}
                </div>
                {stats.flatMap((stat, i) => [
                    i > 0 &&
                        cross(
                            statsSize * 0.62,
                            i === 1 ? threads.p : threads.v,
                        ),
                    <div tw="shrink-0" key={stat}>
                        {stat}
                    </div>,
                ])}
            </div>
        </div>
    );
}
