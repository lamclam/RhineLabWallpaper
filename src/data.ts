import content from "../content/archives.json" with { type: "json" };
import traditional from "../content/archives.zh-HK.json" with { type: "json" };
import english from "../content/archives.en.json" with { type: "json" };
import { language, localeEvent, type Language } from "./i18n";

export interface ArchiveRecord {
  id: string;
  title: string;
  en: string;
  department: string;
  category: string;
  date: string;
  lead: string;
  clearance: string;
  abstract: string;
  findings: string[];
  source: string;
}

const datasets: Record<Language, typeof content> = {
  "zh-CN": content,
  "zh-HK": traditional,
  "en-US": english,
};

const categorySets: Record<Language, string[]> = {
  "zh-CN": ["全部档案", ...content.categories],
  "zh-HK": ["全部檔案", ...traditional.categories],
  "en-US": ["All archives", ...english.categories],
};

const exportSubdirs: Record<Language, string> = {
  "zh-CN": "",
  "zh-HK": "zh-hk/",
  "en-US": "en/",
};

const localized = () => datasets[language()];

export const archiveExportPath = (id: string, lang: Language = language()) =>
  `archives/${exportSubdirs[lang]}RHINE-LAB-${id}.txt`;

// Preserve record object identities and array indices used by the live scene.
// Navigation always uses the canonical source; translated labels are display data.
export const records: ArchiveRecord[] = content.records.map((record, index) =>
  Object.defineProperties({}, Object.fromEntries(Object.keys(record).map(key => [key, {
    enumerable: true,
    get: () => localized().records[index][key as keyof ArchiveRecord],
  }]))) as ArchiveRecord,
);
export const categories = [...categorySets["zh-CN"]];
export const archiveColumns = [...content.columns];
export const categoryIndex = (value: string) =>
  Math.max(...Object.values(categorySets).map(set => set.indexOf(value)));
window.addEventListener(localeEvent, () => {
  categories.splice(0, categories.length, ...categorySets[language()]);
  archiveColumns.splice(0, archiveColumns.length, ...localized().columns);
});

export function columnFiles(lane: number) {
  return content.records
    .map((record, index) => ({ record, index }))
    .filter(({ record }) => record.category === content.columns[lane])
    .map(({ index }) => index);
}
export function fileLocation(index: number) {
  const lane = content.columns.indexOf(content.records[index].category);
  const row = 12 + columnFiles(lane).indexOf(index);
  return { lane, row, slot: lane * 32 + row };
}
export function fileAtSlot(slot: number) {
  const files = columnFiles(Math.floor(slot / 32));
  return files[Math.max(0, Math.min(files.length - 1, (slot % 32) - 12))];
}
