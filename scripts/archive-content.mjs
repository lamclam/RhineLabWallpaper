import fs from "node:fs/promises";

const requiredFields = [
  "id",
  "title",
  "en",
  "department",
  "category",
  "date",
  "lead",
  "clearance",
  "abstract",
  "source",
];
const isText = (value) => typeof value === "string" && value.trim().length > 0;
const reservedCategories = new Set(["全部档案", "全部檔案", "All archives"]);
export const archiveLocales = {
  "zh-CN": {
    contentFile: "../content/archives.json",
    exportSubdir: "",
    exportLabel: "downloadable archive records",
    labels: {
      department: "科室：",
      collection: "编目范围：",
      related: "相关人物：",
      access: "访问范围：",
      notes: "研究记录",
      reference: "设定参考：",
      disclaimer: "本文为基于公开设定的档案式改写，非游戏原文。",
    },
  },
  "zh-HK": {
    contentFile: "../content/archives.zh-HK.json",
    exportSubdir: "zh-hk/",
    exportLabel: "Traditional Chinese archive downloads",
    labels: {
      department: "科室：",
      collection: "編目範圍：",
      related: "相關人物：",
      access: "訪問範圍：",
      notes: "研究記錄",
      reference: "設定參考：",
      disclaimer: "本文為基於公開設定的檔案式改寫，非遊戲原文。",
    },
  },
  "en-US": {
    contentFile: "../content/archives.en.json",
    exportSubdir: "en/",
    exportLabel: "English archive downloads",
    labels: {
      department: "Department: ",
      collection: "Collection: ",
      related: "Related: ",
      access: "Access: ",
      notes: "Research notes",
      reference: "Lore reference: ",
      disclaimer:
        "This is an archive-style adaptation based on public lore, not original game text.",
    },
  },
};

export function archiveExportPath(id, language = "zh-CN") {
  const { exportSubdir } = archiveLocales[language] ?? archiveLocales["zh-CN"];
  return `archives/${exportSubdir}RHINE-LAB-${id}.txt`;
}

export function validateContent(content) {
  const errors = [];
  if (!content || typeof content !== "object" || Array.isArray(content)) {
    throw new Error("档案数据必须是 JSON 对象。");
  }
  for (const key of ["categories", "columns"]) {
    const names = content[key];
    if (!Array.isArray(names) || names.length !== 5 || !names.every(isText)) {
      errors.push(`${key}：必须包含五个非空分类名称`);
    } else if (
      new Set(names).size !== 5 ||
      names.some((name) => reservedCategories.has(name))
    ) {
      errors.push(`${key}：分类名称不能重复，也不能使用“全部档案” / “全部檔案” / “All archives”`);
    }
  }
  const categories = Array.isArray(content.categories)
    ? content.categories
    : [];
  const columns = Array.isArray(content.columns) ? content.columns : [];
  if (
    categories.some((name) => !columns.includes(name)) ||
    columns.some((name) => !categories.includes(name))
  ) {
    errors.push("categories 与 columns 必须包含相同的五个分类（顺序可以不同）");
  }
  const records = Array.isArray(content.records) ? content.records : [];
  if (records.length !== 40) errors.push("records：当前阵列要求四十份档案");
  const ids = new Set();
  records.forEach((record, index) => {
    const label = `records[${index}]`;
    if (!record || typeof record !== "object" || Array.isArray(record)) {
      errors.push(`${label}：必须是档案对象`);
      return;
    }
    for (const key of requiredFields) {
      if (!isText(record[key])) errors.push(`${label}.${key}：必须是非空文本`);
    }
    const expectedId = `X-${String(index + 1).padStart(3, "0")}`;
    if (record.id !== expectedId)
      errors.push(`${label}.id：应为 ${expectedId}，编号须按顺序保持稳定`);
    if (ids.has(record.id)) errors.push(`${label}.id：重复编号 ${record.id}`);
    ids.add(record.id);
    if (!categories.includes(record.category))
      errors.push(`${label}.category：未知分类 ${record.category}`);
    if (
      !Array.isArray(record.findings) ||
      record.findings.length === 0 ||
      !record.findings.every(isText)
    ) {
      errors.push(`${label}.findings：必须包含至少一条非空研究记录`);
    }
    try {
      const url = new URL(record.source);
      if (!["https:", "http:"].includes(url.protocol)) throw new Error();
    } catch {
      errors.push(`${label}.source：必须是有效的 HTTP 或 HTTPS 链接`);
    }
  });
  for (const name of columns) {
    if (records.filter((record) => record?.category === name).length !== 8) {
      errors.push(`分类“${name}”：当前阵列要求八份档案`);
    }
  }
  if (errors.length)
    throw new Error(`档案数据校验失败：\n- ${errors.join("\n- ")}`);
  return content;
}

export async function loadContent(language = "zh-CN") {
  const { contentFile } = archiveLocales[language] ?? archiveLocales["zh-CN"];
  return validateContent(
    JSON.parse(await fs.readFile(new URL(contentFile, import.meta.url), "utf8")),
  );
}

export function archiveText(r, language = "zh-CN") {
  const { labels } = archiveLocales[language] ?? archiveLocales["zh-CN"];
  const findings = r.findings.map((f, i) => `${i + 1}. ${f}`).join("\n");
  return `\uFEFFRHINE LAB · INTERNAL DATABASE\nFILE ${r.id} / ${r.title}\n${r.en}\n\n${labels.department}${r.department}\n${labels.collection}${r.date}\n${labels.related}${r.lead}\n${labels.access}${r.clearance}\n\n${r.abstract}\n\n${labels.notes}\n${findings}\n\n${labels.reference}${r.source}\n${labels.disclaimer}\n`;
}
