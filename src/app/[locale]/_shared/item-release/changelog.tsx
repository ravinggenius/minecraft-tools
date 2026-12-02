import { FlattenedItemRelease } from "@/domains/item-release/schema";

import styles from "./changelog.module.scss";
import {
	buildDetailChangesText,
	buildEditionChangelog
} from "./changelog.utilities";
import { Translate } from "./translate";

export default function ItemReleaseChangelog({
	releases,
	t,
	tResults
}: {
	releases: ReadonlyArray<FlattenedItemRelease>;
	t: Translate;
	tResults: Translate;
}) {
	const sections = buildEditionChangelog(releases);

	return (
		<section className={styles.releases}>
			<h2>{t("releases-heading")}</h2>

			{sections.length === 0 ? (
				<p>{t("releases-empty")}</p>
			) : (
				sections.map(({ edition, changelog }) => (
					<section className={styles.cycle} key={edition}>
						<h3 className={styles.cycleHeading}>
							{t("changelog.edition-heading", { edition })}
						</h3>

						<div className={styles.tableWrap}>
							<table className={styles.changelogTable}>
								<thead>
									<tr>
										<th>{t("changelog.version")}</th>
										<th>{t("changelog.changes")}</th>
									</tr>
								</thead>
								<tbody>
									{changelog.map((entry) => (
										<tr
											key={`${edition}:${entry.fromVersion}:${entry.toVersion}`}
										>
											<td>{entry.fromVersion}</td>
											<td>
												{buildDetailChangesText(
													entry,
													t,
													tResults
												)}
											</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
					</section>
				))
			)}
		</section>
	);
}
