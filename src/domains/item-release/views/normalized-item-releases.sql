-- One row per item identity (identifier/variant).
--
-- Item details (color, rarity, stack size, translation key) are merged per
-- edition and taken from the latest item release for that identity in each
-- edition. Release details are merged per edition: added is the earliest
-- version the identity appears in, removed is the first version after its last
-- production appearance when it is not present in the edition's latest
-- production release. Identities that only appear in upcoming releases have
-- not been removed.
CREATE VIEW public.normalized_item_releases AS
WITH
	fir AS (
		SELECT DISTINCT
			ON (f.item_identity_id, f.edition, f.release_id) f.id,
			f.release_id,
			f.item_id,
			f.item_identity_id,
			f.identifier,
			f.variant,
			f.is_variant,
			f.color,
			f.rarity,
			f.stack_size,
			f.translation_key,
			f.edition,
			f.cycle_name,
			f.version,
			f.first_production_released_on,
			f.is_available_for_tools,
			nr.is_latest
		FROM
			public.flattened_item_releases AS f
			INNER JOIN public.normalized_releases AS nr ON nr.id = f.release_id
		ORDER BY
			f.item_identity_id ASC,
			f.edition ASC,
			f.release_id ASC,
			f.id DESC
	),
	ranked AS (
		SELECT
			fir.*,
			row_number() OVER (
				PARTITION BY
					item_identity_id,
					edition
				ORDER BY
					first_production_released_on DESC NULLS LAST,
					id DESC
			) AS latest_rank,
			row_number() OVER (
				PARTITION BY
					item_identity_id,
					edition
				ORDER BY
					first_production_released_on ASC NULLS LAST,
					id ASC
			) AS earliest_rank,
			row_number() OVER (
				PARTITION BY
					item_identity_id,
					edition
				ORDER BY
					first_production_released_on DESC NULLS LAST,
					id DESC
			) AS last_present_rank
		FROM
			fir
	),
	edition_latest AS (
		SELECT
			edition,
			id AS latest_release_id
		FROM
			public.normalized_releases
		WHERE
			is_latest = TRUE
	),
	last_present AS (
		SELECT
			item_identity_id,
			edition,
			release_id,
			version,
			first_production_released_on
		FROM
			ranked
		WHERE
			last_present_rank = 1
	),
	removed AS (
		SELECT
			lp.item_identity_id,
			lp.edition,
			CASE
				WHEN fl.id IS NULL
				AND lp.first_production_released_on IS NOT NULL THEN (
					SELECT
						nr2.version
					FROM
						public.normalized_releases AS nr2
					WHERE
						nr2.edition = lp.edition
						AND (
							nr2.first_production_released_on > lp.first_production_released_on
							OR (
								nr2.first_production_released_on = lp.first_production_released_on
								AND nr2.id > lp.release_id
							)
						)
					ORDER BY
						nr2.first_production_released_on ASC NULLS LAST,
						nr2.id ASC
					LIMIT
						1
				)
			END AS removed_version
		FROM
			last_present AS lp
			INNER JOIN edition_latest AS el ON el.edition = lp.edition
			LEFT JOIN fir AS fl ON fl.item_identity_id = lp.item_identity_id
			AND fl.edition = lp.edition
			AND fl.release_id = el.latest_release_id
	),
	removed_per_identity AS (
		SELECT
			item_identity_id,
			nullif(
				jsonb_strip_nulls(
					CASE
						WHEN count(DISTINCT removed_version) = 1
						AND count(DISTINCT edition) > 1
						AND count(removed_version) = count(DISTINCT edition) THEN jsonb_object_agg('both', removed_version)
						ELSE jsonb_object_agg(edition, removed_version)
					END
				),
				'{}'::JSONB
			) AS removed_versions
		FROM
			removed
		GROUP BY
			item_identity_id
	)
SELECT
	r.item_identity_id AS id,
	r.item_identity_id AS item_identity_id,
	r.identifier,
	r.variant,
	r.is_variant,
	nullif(
		jsonb_strip_nulls(
			CASE
				WHEN count(DISTINCT r.color) FILTER (
					WHERE
						r.latest_rank = 1
				) = 1
				AND count(DISTINCT r.edition) > 1
				AND count(r.color) FILTER (
					WHERE
						r.latest_rank = 1
				) = count(DISTINCT r.edition) THEN jsonb_object_agg('both', r.color) FILTER (
					WHERE
						r.latest_rank = 1
				)
				ELSE jsonb_object_agg(r.edition, r.color) FILTER (
					WHERE
						r.latest_rank = 1
				)
			END
		),
		'{}'::JSONB
	) AS colors,
	nullif(
		jsonb_strip_nulls(
			CASE
				WHEN count(DISTINCT r.rarity) FILTER (
					WHERE
						r.latest_rank = 1
				) = 1
				AND count(DISTINCT r.edition) > 1
				AND count(r.rarity) FILTER (
					WHERE
						r.latest_rank = 1
				) = count(DISTINCT r.edition) THEN jsonb_object_agg('both', r.rarity) FILTER (
					WHERE
						r.latest_rank = 1
				)
				ELSE jsonb_object_agg(r.edition, r.rarity) FILTER (
					WHERE
						r.latest_rank = 1
				)
			END
		),
		'{}'::JSONB
	) AS rarities,
	nullif(
		jsonb_strip_nulls(
			CASE
				WHEN count(DISTINCT r.stack_size) FILTER (
					WHERE
						r.latest_rank = 1
				) = 1
				AND count(DISTINCT r.edition) > 1
				AND count(r.stack_size) FILTER (
					WHERE
						r.latest_rank = 1
				) = count(DISTINCT r.edition) THEN jsonb_object_agg('both', r.stack_size) FILTER (
					WHERE
						r.latest_rank = 1
				)
				ELSE jsonb_object_agg(r.edition, r.stack_size) FILTER (
					WHERE
						r.latest_rank = 1
				)
			END
		),
		'{}'::JSONB
	) AS stack_sizes,
	nullif(
		jsonb_strip_nulls(
			CASE
				WHEN count(DISTINCT r.translation_key) FILTER (
					WHERE
						r.latest_rank = 1
				) = 1
				AND count(DISTINCT r.edition) > 1
				AND count(r.translation_key) FILTER (
					WHERE
						r.latest_rank = 1
				) = count(DISTINCT r.edition) THEN jsonb_object_agg('both', r.translation_key) FILTER (
					WHERE
						r.latest_rank = 1
				)
				ELSE jsonb_object_agg(r.edition, r.translation_key) FILTER (
					WHERE
						r.latest_rank = 1
				)
			END
		),
		'{}'::JSONB
	) AS translation_keys,
	nullif(
		jsonb_strip_nulls(
			CASE
				WHEN count(DISTINCT r.version) FILTER (
					WHERE
						r.earliest_rank = 1
				) = 1
				AND count(DISTINCT r.edition) > 1
				AND count(r.version) FILTER (
					WHERE
						r.earliest_rank = 1
				) = count(DISTINCT r.edition) THEN jsonb_object_agg('both', r.version) FILTER (
					WHERE
						r.earliest_rank = 1
				)
				ELSE jsonb_object_agg(r.edition, r.version) FILTER (
					WHERE
						r.earliest_rank = 1
				)
			END
		),
		'{}'::JSONB
	) AS added_versions,
	rpi.removed_versions,
	jsonb_agg(
		DISTINCT r.edition
		ORDER BY
			r.edition
	) AS editions,
	count(DISTINCT r.cycle_name)::INTEGER AS cycles_count,
	jsonb_agg(
		DISTINCT r.cycle_name
		ORDER BY
			r.cycle_name
	) FILTER (
		WHERE
			r.cycle_name IS NOT NULL
	) AS cycle_names,
	count(*)::INTEGER AS releases_count,
	jsonb_agg(
		DISTINCT r.version
		ORDER BY
			r.version
	) AS versions,
	min(r.first_production_released_on) AS first_production_released_on,
	coalesce(bool_or(r.is_available_for_tools), FALSE) AS is_available_for_tools
FROM
	ranked AS r
	LEFT JOIN removed_per_identity AS rpi ON rpi.item_identity_id = r.item_identity_id
GROUP BY
	r.item_identity_id,
	r.identifier,
	r.variant,
	r.is_variant,
	rpi.removed_versions;
