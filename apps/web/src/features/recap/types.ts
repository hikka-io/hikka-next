import { decode } from 'html-entities';
import { z } from 'zod';

import { ContentTypeEnum } from '@hikka/api';
import { parseTextFromMarkDown } from '@hikka/core';

// The API validates the digest envelope. Its data is versioned separately,
// and the generator omits whole sections when there is no relevant history.
const number = z.number();
const text = z.string().nullish();
// The editor encodes significant spaces (e.g. &#x20;) in Markdown.
// Decode once, as plain text, on both server and client.
const excerpt = z
    .string()
    .transform((raw) =>
        decode(parseTextFromMarkDown(raw), { scope: 'strict' })
            .replace(/\s+/g, ' ')
            .trim(),
    );
const counts = z.record(z.string(), number);
const months = z.array(number).length(12);
const content = z.object({
    content_type: z.nativeEnum(ContentTypeEnum).nullish().catch(undefined),
    slug: text,
    image: text,
    title: text,
    title_ua: text,
    title_ja: text,
    title_original: text,
    title_en: text,
    name_ua: text,
    name_en: text,
    name_native: text,
    name_ja: text,
});
const title = content.extend({
    slug: z.string(),
    content_type: z.enum(['anime', 'manga', 'novel']),
    year: number.nullish(),
});
const completion = z.object({
    title,
    score: number.nullish(),
    completed_at: number,
});
const card = z.object({
    title,
    user: number,
    community: number.nullable(),
    native: z.boolean(),
    completed_at: number,
});
// Early December previews contained just [user, community].
const point = z.union([
    card,
    z.tuple([number, number.nullable()]).transform(([user, community]) => ({
        user,
        community,
        title: undefined,
        native: undefined,
        completed_at: undefined,
    })),
]);
const franchise = z.object({
    name: title,
    done: number,
    total: number,
    parts: z.array(
        z.object({
            title,
            state: z.string(),
            year: number.nullish(),
            score: number.nullish(),
        }),
    ),
});
const trait = z.enum([
    'maker',
    'voice',
    'marathon',
    'night',
    'breadth',
    'critic',
    'gems',
]);
const optional = <T extends z.ZodTypeAny>(schema: T) =>
    schema.optional().catch(undefined);

export const recapCoverSchema = z.object({
    version: z.literal(2),
    user: optional(z.object({ since: number.nullish() })),
    status: z.record(z.string(), z.object({ completed: number })),
    planned: counts.default({}),
    chapters_total: number.default(0),
    volumes_total: number.default(0),
    activity: optional(
        z.object({
            days: z.array(number).length(365).optional(),
            active_days: number.optional(),
            heatmap: z.array(z.array(number).length(24)).length(7).optional(),
            night_share: number.optional(),
            streak: z
                .object({ length: number, start: number, end: number })
                .optional(),
            notes: z
                .object({
                    first: completion,
                    last: completion,
                    first_reading: completion.optional(),
                    popular: z.object({ title, list_count: number }).nullish(),
                })
                .optional(),
        }),
    ),
    time: optional(
        z.object({
            episodes: number.optional(),
            anime_by_month: months.optional(),
            reading_by_month: z.record(z.string(), months).optional(),
            chapters: counts.optional(),
        }),
    ),
});

export const recapSchema = recapCoverSchema.extend({
    most_watched: optional(
        z.object({ title, episodes: number, minutes: number.optional() }),
    ),
    reading: optional(
        z.object({
            count: counts,
            titles: z.array(
                z.object({
                    title,
                    chapters: number,
                    volumes: number,
                    score: number.nullish(),
                }),
            ),
            author: optional(
                z.object({
                    person: content,
                    title: title.optional(),
                    chapters: number,
                    roles: z.array(z.string()),
                }),
            ),
            crossovers: optional(
                z.array(
                    z.object({
                        anime: title,
                        source: title,
                        source_chapters: number.optional(),
                        anime_at: number,
                        source_at: number,
                    }),
                ),
            ),
        }),
    ),
    taste: optional(
        z.object({
            genres: z
                .array(
                    z.object({
                        slug: z.string(),
                        name_ua: text,
                        name_en: text,
                        share: number,
                        count: number,
                    }),
                )
                .default([]),
            years: z.array(number).default([]),
            oldest: title.nullish(),
            sources: counts.default({}),
            studios: z
                .array(z.object({ name: z.string(), count: number }))
                .default([]),
            franchises: optional(
                z.object({
                    total: number,
                    new: number,
                    list: z.array(franchise),
                    largest: z.object({
                        name: title,
                        done: number,
                        parts: number,
                    }),
                }),
            ),
        }),
    ),
    gems: optional(
        z.object({
            count: number,
            titles: z.array(
                z.object({ title, score: number, list_count: number }),
            ),
        }),
    ),
    hikka: optional(
        z.object({
            users: number,
            list_users: number,
            titles_median: number,
            titles_percentile: number.nullish(),
            genres: counts,
            sources: counts,
            top: z.array(
                z.object({
                    title,
                    completions: number,
                    user_completed: z.boolean(),
                }),
            ),
        }),
    ),
    community: optional(
        z.object({
            votes: z
                .object({
                    given: number,
                    received: number,
                    received_by_month: months,
                })
                .optional(),
            follows: z.object({ new: number, mutual: number }).optional(),
            comment: optional(
                z.object({
                    content: content.nullish(),
                    text: excerpt.pipe(z.string().min(1)),
                    votes: number,
                    replies: number,
                    created: number,
                }),
            ),
            partners: optional(
                z.array(
                    z.object({
                        username: z.string(),
                        avatar: text,
                        replies: number,
                        content: content.nullish(),
                    }),
                ),
            ),
        }),
    ),
    contrib: optional(
        z.object({
            edits: z.object({
                total: number,
                accepted: number,
                pages: number,
                translations: number,
            }),
            featured_edit: optional(
                z.object({
                    content,
                    field: z.string(),
                    before: excerpt.nullish(),
                    after: excerpt.pipe(z.string().min(1)),
                    created: number.optional(),
                }),
            ),
        }),
    ),
    scores: optional(
        z.object({
            points: z.array(point).default([]),
            compared: number.optional(),
            below: number.optional(),
            mean_gap: number.optional(),
            strictest: z.array(card).optional(),
            generous: z.array(card).optional(),
            changed: z
                .array(
                    z.object({ title, old: number, new: number, at: number }),
                )
                .default([]),
            changed_count: number.optional(),
            changed_up: number.optional(),
            changed_down: number.optional(),
        }),
    ),
    reviews: optional(
        z.object({
            yes: number,
            no: number,
            maybe: number,
            odd: z.object({ title, score: number, was: number }).optional(),
        }),
    ),
    title_of_year: optional(
        completion.extend({
            score: number,
            native: z.boolean(),
            community: number.nullable(),
            tens: number,
            opening: optional(z.object({ title: text, spotify: text })),
        }),
    ),
    persona: optional(
        z.object({
            type: trait.nullable(),
            suffix: trait.nullable(),
            badges: z.array(trait),
            rarity: number,
            traits: z.array(
                z.object({
                    key: trait,
                    percentile: number,
                    value: number,
                    edits: number.optional(),
                    favourites: number.optional(),
                }),
            ),
        }),
    ),
});

export type Recap = z.infer<typeof recapSchema>;
export type Content = z.infer<typeof content>;
export type Title = z.infer<typeof title>;
export type Point = z.infer<typeof point>;
export type Persona = NonNullable<Recap['persona']>;
