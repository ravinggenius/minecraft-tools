import * as releaseModel from "@/domains/release/model";
import { IMPORT_RELEASES } from "@/domains/release/schema";
import { settleSequentially } from "@/library/settle-sequentially";
import rawImportReleases from "@/services/datastore-service/fixtures/releases.json";

const releases = IMPORT_RELEASES.parse(rawImportReleases);
const results = await settleSequentially(releases, releaseModel.doImport);

const failures = results.flatMap((result, index) =>
	result.status === "rejected"
		? [
				{
					label: `${releases[index].edition} ${releases[index].version}`,
					reason: result.reason
				}
			]
		: []
);

if (failures.length > 0) {
	throw new AggregateError(
		failures.map(({ reason }) => reason),
		`Failed to import releases:\n${failures
			.map(({ label }) => `- ${label}`)
			.join("\n")}`
	);
}
