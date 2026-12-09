import dedent from "dedent";

import * as releaseModel from "@/domains/release/model";
import { IMPORT_RELEASES } from "@/domains/release/schema";
import { settleSequentially } from "@/library/settle-sequentially";
import rawImportReleases from "@/services/datastore-service/fixtures/releases.json";

const releases = IMPORT_RELEASES.parse(rawImportReleases);
const results = await settleSequentially(releases, releaseModel.doImport);

const failures = results.flatMap((releaseResult, index) => {
	const release = releases[index];

	return releaseResult.status === "rejected"
		? [
				{
					label: `${release.edition} ${release.version}`,
					reason: releaseResult.reason
				}
			]
		: [];
});

if (failures.length > 0) {
	throw new AggregateError(
		failures.map(({ reason }) => reason),
		dedent`
			Failed to import releases:
			${failures.map(({ label }) => `- ${label}`).join("\n")}
		`.trim()
	);
}
