import parser, { SearchParserResult } from "search-query-parser";
import { z } from "zod/v4";

export type Keywords = readonly [string, ...Array<string>];

export type Ranges = Readonly<Array<string>>;

type RawQuery<
	TKeywords extends Keywords = Keywords,
	TRanges extends Ranges = Ranges
> = SearchParserResult & {
	text?: string[];
} & Partial<Record<TKeywords[number], Array<string>>> &
	Partial<
		Record<
			TRanges[number],
			{
				from: string;
				to?: string | undefined;
			}
		>
	>;

export type Include = {
	text?: Array<string>;
	[key: string]: unknown;
};

export const DEFAULT_QUERY = "";

export const DEFAULT_OFFSET = 0;

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 50;

export const DEFAULT_EXPAND_VERSIONS = false;

export const DEFAULT_VIEW = "list";

export const RAW_SEARCH_QUERY = z.object({
	q: z.string().optional().default(DEFAULT_QUERY).catch(DEFAULT_QUERY),
	o: z.coerce
		.number()
		.nonnegative()
		.int()
		.optional()
		.default(DEFAULT_OFFSET)
		.catch(DEFAULT_OFFSET),
	l: z.coerce
		.number()
		.nonnegative()
		.int()
		.max(MAX_PAGE_SIZE)
		.optional()
		.default(DEFAULT_PAGE_SIZE)
		.catch(DEFAULT_PAGE_SIZE),
	e: z.coerce
		.boolean()
		.optional()
		.default(DEFAULT_EXPAND_VERSIONS)
		.catch(DEFAULT_EXPAND_VERSIONS),
	v: z
		.enum(["list", "table"])
		.optional()
		.default(DEFAULT_VIEW)
		.catch(DEFAULT_VIEW)
});

export type RawSearchQuery = z.infer<typeof RAW_SEARCH_QUERY>;

export const SEARCH_QUERY = <
	TKeywords extends Keywords = Keywords,
	TRanges extends Ranges = Ranges,
	TInclude extends Include = Include
>(
	keywords: TKeywords,
	ranges: TRanges,
	extractInclude: (rawQuery: RawQuery<TKeywords, TRanges>) => TInclude
) =>
	RAW_SEARCH_QUERY.transform(({ q, o, l, e, v }) => {
		const query = parser.parse(q, {
			offsets: true,
			tokenize: true,
			keywords: [...keywords],
			ranges: [...ranges],
			alwaysArray: true
		}) as RawQuery<TKeywords, TRanges>;

		return {
			keywords: [...keywords],
			ranges: [...ranges],
			query: q,
			offsets: query.offsets as NonNullable<typeof query.offsets>,
			conditions: {
				include: extractInclude(query),
				exclude: query.exclude ?? {}
			},
			expand: e,
			view: v,
			pagination: {
				offset: o,
				limit: l
			}
		};
	});

export type Query<
	TKeywords extends Keywords = Keywords,
	TRanges extends Ranges = Ranges,
	TInclude extends Include = Include
> = z.infer<ReturnType<typeof SEARCH_QUERY<TKeywords, TRanges, TInclude>>>;
