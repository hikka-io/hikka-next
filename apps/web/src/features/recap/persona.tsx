import {
    type CSSProperties,
    memo,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';

import HikkaLogoGradient from '@/components/icons/custom/HikkaLogoGradient';
import { badgeVariants } from '@/components/ui/badge';
import { cn } from '@/utils/cn';

import { Dot, Folio } from './elements';
import { clamp } from './format';
import { RecapHint } from './hints';
import {
    drawOrnament,
    logoSize,
    ornament,
    rankExplanation,
    rankLabel,
    rarityLabel,
    traitDescription,
    traitExplanation,
    traitName,
    traits,
    traitValue,
} from './ornament';
import type { Persona } from './types';
import { useProgress } from './use-progress';

function Pattern({
    model,
    fraction = 1,
    size = 240,
}: {
    model: ReturnType<typeof ornament>;
    fraction?: number;
    size?: number;
}) {
    const canvas = useRef<HTMLCanvasElement>(null);
    useEffect(() => {
        const el = canvas.current;
        const ctx = el?.getContext('2d');
        if (!el || !ctx) return;
        ctx.clearRect(0, 0, el.width, el.height);
        drawOrnament(ctx, model, el.width, fraction);
    }, [model, fraction]);
    return (
        <div className="pattern" aria-hidden>
            <canvas ref={canvas} width={size} height={size} />
            <HikkaLogoGradient
                style={{ width: `${(logoSize / model.side) * 100}%` }}
            />
        </div>
    );
}

const traitKeys = Object.keys(traits) as (keyof typeof traits)[];
const inSentence = (label: string) =>
    label.charAt(0).toLowerCase() + label.slice(1);

const TraitRow = memo(function TraitRow({
    row,
    visible,
}: {
    row: Persona['traits'][number];
    visible: boolean;
}) {
    const { color, label } = traits[row.key];
    const labelRef = useRef<HTMLElement>(null);
    return (
        <li
            className={visible ? 'on' : ''}
            style={
                {
                    '--c': color,
                    '--p': `${row.percentile * 100}%`,
                } as CSSProperties
            }
        >
            <RecapHint
                anchor={labelRef}
                visible={visible}
                description={traitExplanation(row)}
                detail={rankExplanation(row)}
            >
                <i className="stitch" aria-hidden />
                <b className="justify-self-start" ref={labelRef}>
                    {label}
                </b>
                <span className="br" aria-hidden>
                    <i />
                </span>
                <span>{traitValue(row)}</span>
                <em>{rankLabel(row.percentile)}</em>
            </RecapHint>
        </li>
    );
});

const Awards = memo(function Awards({
    data,
    visible,
}: {
    data: Persona;
    visible: boolean;
}) {
    return (
        <div className="ty-bd">
            <span>{data.badges.length === 1 ? 'Відзнака' : 'Відзнаки'}</span>
            <ul
                className="flex flex-wrap gap-2"
                aria-label="Додаткові відзнаки"
            >
                {data.badges.map((key) => {
                    const row = data.traits.find((t) => t.key === key);
                    const { color, label, description } = traits[key];
                    return (
                        <li key={key} style={{ '--c': color } as CSSProperties}>
                            <RecapHint
                                className={badgeVariants({
                                    variant: 'outline',
                                })}
                                visible={visible}
                                description={
                                    row
                                        ? `За показником «${label}» результат входить у ${rankLabel(row.percentile)} серед учасників із цією рисою.`
                                        : description
                                }
                                detail="Відзнаку даємо за місце в топ 15%, якщо риса не увійшла до назви типу року."
                            >
                                {traitName(data, key)}
                                {row && (
                                    <>
                                        <Dot /> {rankLabel(row.percentile)}
                                    </>
                                )}
                            </RecapHint>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
});

function TypeGuide({ data }: { data: Persona }) {
    const [open, setOpen] = useState(false);
    return (
        <div className="w ty-how">
            <details onToggle={(event) => setOpen(event.currentTarget.open)}>
                <summary>Як визначаємо тип року й відзнаки</summary>
                <p>
                    Найсильніша риса визначає форму візерунка й першу частину
                    назви, якщо входить до топ 25%. Інакше тип року називається
                    «Власний ритм», а візерунок має форму ромба.
                </p>
                <p>
                    Другу за силою рису додаємо до назви через «×», якщо вона
                    входить до топ 30%. За кожну іншу рису в топ 15% даємо
                    окрему відзнаку. Відзнаки не впливають на рідкісність типу.
                </p>
                <p>
                    Кожна риса має свій колір. Що ближче до центру й що довша
                    смужка, то сильніша риса. Топ 10% означає, що результат
                    вищий, ніж приблизно у 90% учасників із цією рисою. Риска
                    означає місце за межами топ 40%.
                </p>
                <p>
                    Порівнюємо учасників, які завершили хоча б один тайтл і
                    оновлювали списки щонайменше у три різні дні. Рідкісність
                    показує, яка частка з них має такий самий тип року.
                </p>
                {open && (
                    <ul aria-label="Сім форм візерунка">
                        {traitKeys.map((key) => {
                            const trait = traits[key];
                            const row = data.traits.find((t) => t.key === key);
                            const role =
                                key === data.type
                                    ? 'Основна риса'
                                    : key === data.suffix
                                      ? 'Друга риса'
                                      : data.badges.includes(key)
                                        ? 'Відзнака'
                                        : null;
                            const model = ornament({
                                type: key,
                                traits: Array.from({ length: 5 }, () => ({
                                    key,
                                    percentile: 1,
                                })),
                            });
                            return (
                                <li key={key}>
                                    <Pattern model={model} />
                                    <div>
                                        <b style={{ color: trait.color }}>
                                            {traitName(data, key)}
                                            {role && (
                                                <span className="ml-2 text-muted-foreground text-xs">
                                                    {role}
                                                </span>
                                            )}
                                        </b>
                                        {trait.description}
                                        {row && (
                                            <p className="mt-2 text-foreground">
                                                {traitDescription(row)}
                                            </p>
                                        )}
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </details>
        </div>
    );
}

export default function PersonaChapter({ data }: { data: Persona }) {
    const { ref, progress } = useProgress();
    const model = useMemo(() => ornament(data), [data]);
    const { rings } = model;
    const fraction = clamp((progress - 0.065) / 0.735);
    const count = fraction * rings.length;
    const primary = data.type && traits[data.type];
    const secondary = data.suffix && traits[data.suffix];
    return (
        <>
            <section
                ref={ref}
                className={cn('ty', {
                    s1: count >= 1,
                    s2: count >= 2,
                    s3: count >= 3,
                    sall: fraction === 1,
                })}
            >
                <div className="stage ty-stage">
                    <div className="w ty-in">
                        <div className="ty-t">
                            <Folio>Тип року</Folio>
                            <div className="ty-intro">
                                <p aria-hidden className="ty-prompt">
                                    Прокрути далі, щоб побачити візерунок року
                                </p>
                                <div>
                                    <h2 className="ty-n">
                                        <span style={{ color: primary?.color }}>
                                            {traitName(data, data.type)}
                                        </span>
                                        {secondary && (
                                            <em
                                                style={{
                                                    color: secondary.color,
                                                }}
                                            >
                                                × {traitName(data, data.suffix)}
                                            </em>
                                        )}
                                    </h2>
                                    <p className="ty-k">
                                        {primary && secondary ? (
                                            <>
                                                Назву визначили{' '}
                                                <b>
                                                    {inSentence(primary.label)}
                                                </b>{' '}
                                                та{' '}
                                                <b>
                                                    {inSentence(
                                                        secondary.label,
                                                    )}
                                                </b>
                                                .
                                            </>
                                        ) : primary ? (
                                            <>
                                                Тип року визначила риса «
                                                <b>{primary.label}</b>».
                                            </>
                                        ) : (
                                            'Цього року жодна риса не переважає. Разом вони утворюють ромб.'
                                        )}
                                    </p>
                                </div>
                            </div>
                            {data.badges.length > 0 && (
                                <Awards data={data} visible={count >= 3} />
                            )}
                            <ol
                                className="ty-ax"
                                aria-label="Риси від найсильнішої"
                            >
                                {rings.map(({ row }, i) => (
                                    <TraitRow
                                        key={row.key}
                                        row={row}
                                        visible={i + 0.04 <= count}
                                    />
                                ))}
                            </ol>
                            <p className="ty-r">
                                {data.suffix ? 'Таке поєднання' : 'Такий тип'}{' '}
                                мають <b>{rarityLabel(data.rarity)}</b>{' '}
                                учасників.
                            </p>
                        </div>
                        <figure className="ty-f" data-inline="" aria-hidden>
                            <Pattern
                                model={model}
                                fraction={fraction}
                                size={1200}
                            />
                        </figure>
                    </div>
                </div>
            </section>
            <TypeGuide data={data} />
        </>
    );
}
