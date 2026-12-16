import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import {
  loadContent,
  validateContent,
  archiveText,
} from "./archive-content.mjs";
import { escapeHtml } from "../src/html.ts";

const content = await loadContent();
const english = await loadContent("en-US");
const traditional = await loadContent("zh-HK");

async function assertDownloadsMatch(dataset, language, subdir) {
  for (const record of dataset.records) {
    const formatted = archiveText(record, language);
    const text = (
      await readFile(
        new URL(
          `../public/archives/${subdir}RHINE-LAB-${record.id}.txt`,
          import.meta.url,
        ),
        "utf8",
      )
    ).replace(/\r\n/g, "\n");
    assert.ok(text.startsWith("\uFEFF"), `${record.id} missing UTF-8 BOM`);
    assert.equal(text, formatted);
  }
}

test("all forty downloads match the shared content, including the UTF-8 BOM", async () => {
  await assertDownloadsMatch(content, "zh-CN", "");
});
test("all forty English downloads match the shared content, including the UTF-8 BOM", async () => {
  await assertDownloadsMatch(english, "en-US", "en/");
});
test("all forty Traditional Chinese downloads match the shared content, including the UTF-8 BOM", async () => {
  for (const record of traditional.records) {
    const formatted = archiveText(record, "zh-HK");
    for (const heading of [
      "\uFEFFRHINE LAB · INTERNAL DATABASE",
      `科室：${record.department}`,
      `編目範圍：${record.date}`,
      `相關人物：${record.lead}`,
      `訪問範圍：${record.clearance}`,
      "\n研究記錄\n",
      `設定參考：${record.source}`,
      "本文為基於公開設定的檔案式改寫，非遊戲原文。",
    ]) {
      assert.ok(formatted.includes(heading), `${record.id} missing heading ${heading}`);
    }
  }
  await assertDownloadsMatch(traditional, "zh-HK", "zh-hk/");
});

const invalidCases = [
  [
    "missing title",
    (c) => {
      delete c.records[0].title;
    },
    /records\[0\].title/,
  ],
  [
    "blank abstract",
    (c) => {
      c.records[0].abstract = "  ";
    },
    /abstract/,
  ],
  [
    "duplicate ID",
    (c) => {
      c.records[1].id = "X-001";
    },
    /重复编号/,
  ],
  [
    "reordered ID",
    (c) => {
      [c.records[0], c.records[1]] = [c.records[1], c.records[0]];
    },
    /X-001/,
  ],
  [
    "unknown category",
    (c) => {
      c.records[0].category = "未知";
    },
    /未知分类/,
  ],
  [
    "unbalanced columns",
    (c) => {
      c.records[0].category = c.columns[0];
    },
    /八份档案/,
  ],
  [
    "missing record",
    (c) => {
      c.records.pop();
    },
    /四十份档案/,
  ],
  [
    "null record",
    (c) => {
      c.records[0] = null;
    },
    /必须是档案对象/,
  ],
  [
    "empty findings",
    (c) => {
      c.records[0].findings = [];
    },
    /findings/,
  ],
  [
    "non-text findings",
    (c) => {
      c.records[0].findings = [42];
    },
    /findings/,
  ],
  [
    "unsafe URL",
    (c) => {
      c.records[0].source = "javascript:alert(1)";
    },
    /HTTPS/,
  ],
  [
    "invalid URL",
    (c) => {
      c.records[0].source = "example.com";
    },
    /HTTPS/,
  ],
  [
    "duplicate categories",
    (c) => {
      c.categories[1] = c.categories[0];
    },
    /不能重复/,
  ],
  [
    "reserved category (zh-CN)",
    (c) => {
      c.categories[0] = "全部档案";
    },
    /全部档案/,
  ],
  [
    "reserved category (zh-HK)",
    (c) => {
      c.categories[0] = "全部檔案";
    },
    /全部檔案/,
  ],
  [
    "reserved category (en-US)",
    (c) => {
      c.categories[0] = "All archives";
    },
    /All archives/,
  ],
  [
    "mismatched columns",
    (c) => {
      c.columns[0] = "其他";
    },
    /相同的五个分类/,
  ],
];
for (const [name, mutate, error] of invalidCases) {
  test(`rejects ${name}`, () => {
    const invalid = structuredClone(content);
    mutate(invalid);
    assert.throws(() => validateContent(invalid), error);
  });
}
test("accepts independent filter and column order", () => {
  const edited = structuredClone(content);
  edited.categories.reverse();
  assert.equal(validateContent(edited), edited);
});
test("plain-text punctuation stays literal in HTML and downloadable text", () => {
  const title = `<玻璃> & "实验" 'A'`;
  const edited = structuredClone(content);
  edited.records[0].title = title;
  validateContent(edited);
  assert.equal(
    escapeHtml(title),
    "&lt;玻璃&gt; &amp; &quot;实验&quot; &#39;A&#39;",
  );
  assert.ok(archiveText(edited.records[0]).includes(title));
});
