import fs from "node:fs/promises";
import { loadContent, archiveText } from "./archive-content.mjs";

// Validate the entire input before writing any downloads.
const targets = [
  { language: "zh-CN", subdir: "", label: "downloadable archive records", data: await loadContent() },
  { language: "zh-HK", subdir: "zh-hk/", label: "Traditional Chinese archive downloads", data: await loadContent("zh-HK") },
  { language: "en-US", subdir: "en/", label: "English archive downloads", data: await loadContent("en-US") },
];
const output = new URL("../public/archives/", import.meta.url);
for (const { language, subdir, label, data } of targets) {
  const dir = subdir ? new URL(subdir, output) : output;
  await fs.mkdir(dir, { recursive: true });
  for (const record of data.records) {
    await fs.writeFile(
      new URL(`RHINE-LAB-${record.id}.txt`, dir),
      archiveText(record, language),
      "utf8",
    );
  }
  console.log(`Prepared ${data.records.length} ${label}.`);
}
