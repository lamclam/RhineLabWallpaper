import fs from "node:fs/promises";
import {
  archiveExportPath,
  archiveLocales,
  archiveText,
  loadContent,
} from "./archive-content.mjs";

// Validate the entire input before writing any downloads.
const targets = await Promise.all(
  Object.entries(archiveLocales).map(
    async ([language, { exportSubdir, exportLabel }]) => ({
      language,
      exportSubdir,
      exportLabel,
      data: await loadContent(language),
    }),
  ),
);
const output = new URL("../public/", import.meta.url);
for (const { language, exportSubdir, exportLabel, data } of targets) {
  await fs.mkdir(new URL(`archives/${exportSubdir}`, output), {
    recursive: true,
  });
  for (const record of data.records) {
    await fs.writeFile(
      new URL(archiveExportPath(record.id, language), output),
      archiveText(record, language),
      "utf8",
    );
  }
  console.log(`Prepared ${data.records.length} ${exportLabel}.`);
}
