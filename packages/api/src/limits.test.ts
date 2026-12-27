import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import * as gen from './gen/zod.gen';
import { API_LIMITS } from './limits';

type Bound = 'min' | 'max';
type Range = Partial<Record<Bound, number>>;

const field = (ref: string) => {
    const [schemaName, key] = ref.split('.');
    const schema = (gen as Record<string, unknown>)[schemaName];
    const carrier =
        schema instanceof z.ZodObject
            ? (schema.shape as Record<string, z.ZodType>)[key]
            : undefined;

    if (!carrier) {
        throw new Error(`${ref} is not in zod.gen.ts`);
    }

    let schemaField: z.core.$ZodType = carrier;
    while (
        schemaField instanceof z.ZodOptional ||
        schemaField instanceof z.ZodNullable ||
        schemaField instanceof z.ZodDefault
    ) {
        schemaField = schemaField.unwrap();
    }

    return z.toJSONSchema(schemaField);
};

const limitAt = (path: string): Range =>
    path
        .split('.')
        .reduce<unknown>(
            (node, key) => (node as Record<string, unknown>)[key],
            API_LIMITS,
        ) as Range;

const leafPaths = (node: object, prefix = ''): string[] =>
    Object.entries(node).flatMap(([key, value]) =>
        typeof value === 'object'
            ? leafPaths(value, `${prefix}${key}.`)
            : [`${prefix}${key}`],
    );

const PAGE_SIZE_FIELDS = Object.entries(gen)
    .filter(
        ([name, schema]) =>
            name.endsWith('Query') &&
            schema instanceof z.ZodObject &&
            'size' in schema.shape,
    )
    .map(([name]) => `${name}.size`);

const RANGE_PINS: Record<string, string[]> = {
    password: [
        'zConfirmResetArgs.password',
        'zEmailLoginArgs.password',
        'zPasswordArgs.password',
        'zSignupArgs.password',
        'zUsernameLoginArgs.password',
    ],
    clientName: ['zClientCreate.name', 'zClientUpdate.name'],
    clientDescription: [
        'zClientCreate.description',
        'zClientUpdate.description',
    ],
    profileDescription: [
        'zDescriptionArgs.description',
        'zUpdateUserBody.description',
    ],
    userLinks: ['zUserLinkArgs.links'],
    userLinkText: ['zUserLink.text'],
    userLinkUrl: ['zUserLink.url'],
    listNote: [
        'zReadArgs.note',
        'zWatchArgs.note',
        'zReadResponse.note',
        'zReadResponseBase.note',
        'zWatchResponse.note',
        'zWatchResponseBase.note',
    ],
    listProgress: [
        'zReadArgs.chapters',
        'zReadArgs.volumes',
        'zWatchArgs.episodes',
        'zImportReadArgs.my_read_chapters',
        'zImportReadArgs.my_read_volumes',
        'zImportWatchArgs.my_watched_episodes',
    ],
    listRepeats: ['zReadArgs.rereads', 'zWatchArgs.rewatches'],
    listScore: [
        'zReadArgs.score',
        'zWatchArgs.score',
        'zImportReadArgs.my_score',
        'zImportWatchArgs.my_score',
    ],
    commentText: ['zCommentArgs.text', 'zCommentTextArgs.text'],
    articleTitle: ['zArticleArgs.title'],
    collectionTitle: ['zCollectionArgs.title'],
    collectionDescription: ['zCollectionArgs.description'],
    collectionComment: [
        'zCollectionContentArgs.comment',
        'zCollectionContentAddArgs.comment',
    ],
    tags: [
        'zArticleArgs.tags',
        'zArticlesListArgs.tags',
        'zCollectionArgs.tags',
        'zCollectionsListArgs.tags',
    ],
    searchQuery: [
        'zAnimeSearchArgs.query',
        'zAnimeTodoArgs.query',
        'zCharacterTodoArgs.query',
        'zCompaniesListArgs.query',
        'zMangaSearchArgs.query',
        'zMangaTodoArgs.query',
        'zNovelSearchArgs.query',
        'zNovelTodoArgs.query',
        'zPersonTodoArgs.query',
        'zQuerySearchArgs.query',
    ],
    userSearchQuery: ['zQuerySearchRequiredArgs.query'],
    pageSize: PAGE_SIZE_FIELDS,
    'oklch.l': ['zOklchColor.l'],
    'oklch.c': ['zOklchColor.c'],
    'oklch.h': ['zOklchColor.h'],
};

const PATTERN_PINS: Record<string, string[]> = {
    username: [
        'zSignupArgs.username',
        'zUsernameArgs.username',
        'zUsernameLoginArgs.username',
    ],
};

const rangeRows = Object.entries(RANGE_PINS).flatMap(([path, refs]) =>
    Object.entries(limitAt(path)).flatMap(([bound, expected]) =>
        refs.map((ref) => ({
            leaf: `${path}.${bound}`,
            ref,
            bound: bound as Bound,
            expected,
        })),
    ),
);

const patternRows = Object.entries(PATTERN_PINS).flatMap(([path, refs]) =>
    refs.map((ref) => ({ path, ref })),
);

describe('API_LIMITS', () => {
    it.each(rangeRows)('$leaf equals $ref', ({ ref, bound, expected }) => {
        const schema = field(ref);
        const limit =
            bound === 'min'
                ? (schema.minimum ?? schema.minLength ?? schema.minItems)
                : (schema.maximum ?? schema.maxLength ?? schema.maxItems);
        expect(limit).toBe(expected);
    });

    it.each(patternRows)('$path equals the $ref pattern', ({ path, ref }) => {
        const { min, max } = limitAt(path) as Required<Range>;

        expect(field(ref).pattern).toBe(
            `^[A-Za-z0-9][A-Za-z0-9_]{${min - 1},${max - 1}}$`,
        );
    });

    it('pins the page size against every paginated query', () => {
        expect(PAGE_SIZE_FIELDS.length).toBeGreaterThan(1);
        expect(PAGE_SIZE_FIELDS).toContain('zThreadQuery.size');
    });

    it('pins every leaf', () => {
        const pinned = new Set([
            ...rangeRows.map((row) => row.leaf),
            ...Object.keys(PATTERN_PINS).flatMap((path) =>
                Object.keys(limitAt(path)).map((bound) => `${path}.${bound}`),
            ),
        ]);

        expect([...pinned].sort()).toEqual(leafPaths(API_LIMITS).sort());
    });
});
