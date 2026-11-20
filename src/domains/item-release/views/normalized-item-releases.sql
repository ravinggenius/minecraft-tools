-- One row per abstract item (items.id).
--
-- Item details come from the item itself. Release data is aggregated across
-- all item releases for that item and shown as a range per edition.
CREATE VIEW public.normalized_item_releases AS
WITH
	releases AS (
		SELECT
			item_id,
			item_identity_id,
			identifier,
			variant,
			is_variant,
			color,
			rarity,
			stack_size,
			translation_key,
			edition,
			version,
			cycle_name,
			first_production_released_on,
			is_available_for_tools,
			row_number() OVER (
				PARTITION BY
					item_id,
					edition
				ORDER BY
					first_production_released_on ASC NULLS LAST,
					id ASC
			) AS first_rank,
			row_number() OVER (
				PARTITION BY
					item_id,
					edition
				ORDER BY
					first_production_released_on DESC NULLS LAST,
					id DESC
			) AS last_rank
		FROM
			public.flattened_item_releases
	),
	edition_ranges AS (
		SELECT
			item_id,
			edition,
			jsonb_build_object(
				'from',
				max(version) FILTER (
					WHERE
						first_rank = 1
				),
				'to',
				max(version) FILTER (
					WHERE
						last_rank = 1
				)
			) AS version_range,
			jsonb_build_object(
				'from',
				max(cycle_name) FILTER (
					WHERE
						first_rank = 1
				),
				'to',
				max(cycle_name) FILTER (
					WHERE
						last_rank = 1
				)
			) AS cycle_range
		FROM
			releases
		GROUP BY
			item_id,
			edition
	),
	per_item AS (
		SELECT
			item_id,
			item_identity_id,
			identifier,
			variant,
			is_variant,
			color,
			rarity,
			stack_size,
			translation_key,
			jsonb_agg(
				DISTINCT edition
				ORDER BY
					edition
			) AS editions,
			count(DISTINCT cycle_name)::INTEGER AS cycles_count,
			jsonb_agg(
				DISTINCT cycle_name
				ORDER BY
					cycle_name
			) FILTER (
				WHERE
					cycle_name IS NOT NULL
			) AS cycle_names,
			count(*)::INTEGER AS releases_count,
			jsonb_agg(
				DISTINCT version
				ORDER BY
					version
			) AS versions,
			min(first_production_released_on) AS first_production_released_on,
			coalesce(bool_or(is_available_for_tools), FALSE) AS is_available_for_tools
		FROM
			releases
		GROUP BY
			item_id,
			item_identity_id,
			identifier,
			variant,
			is_variant,
			color,
			rarity,
			stack_size,
			translation_key
	)
SELECT
	p.item_id AS id,
	p.item_id,
	p.identifier,
	p.variant,
	p.is_variant,
	p.color,
	p.rarity,
	p.stack_size,
	p.translation_key,
	p.editions,
	nullif(
		jsonb_strip_nulls(
			CASE
				WHEN count(DISTINCT er.version_range) = 1
				AND count(DISTINCT er.edition) > 1
				AND count(er.version_range) = count(DISTINCT er.edition) THEN jsonb_object_agg('both', er.version_range)
				ELSE jsonb_object_agg(er.edition, er.version_range)
			END
		),
		'{}'::JSONB
	) AS version_ranges,
	nullif(
		jsonb_strip_nulls(
			CASE
				WHEN count(DISTINCT er.cycle_range) = 1
				AND count(DISTINCT er.edition) > 1
				AND count(er.cycle_range) = count(DISTINCT er.edition) THEN jsonb_object_agg('both', er.cycle_range)
				ELSE jsonb_object_agg(er.edition, er.cycle_range)
			END
		),
		'{}'::JSONB
	) AS cycle_ranges,
	p.cycles_count,
	p.cycle_names,
	p.releases_count,
	p.versions,
	p.first_production_released_on,
	p.is_available_for_tools
FROM
	per_item AS p
	INNER JOIN edition_ranges AS er ON er.item_id = p.item_id
GROUP BY
	p.item_id,
	p.item_identity_id,
	p.identifier,
	p.variant,
	p.is_variant,
	p.color,
	p.rarity,
	p.stack_size,
	p.translation_key,
	p.editions,
	p.cycles_count,
	p.cycle_names,
	p.releases_count,
	p.versions,
	p.first_production_released_on,
	p.is_available_for_tools;
