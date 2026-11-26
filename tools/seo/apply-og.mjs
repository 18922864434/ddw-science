// 把 tools/seo/og-meta.json 中的 27 条元数据写入对应 HTML。
// 用法: node tools/seo/apply-og.mjs [--check]
//   --check  只校验四个必备标签是否各出现 1 次, 不写文件
// 默认模式写入并输出 新增/替换/跳过 统计。
//
// 设计要点: 按文件自身行尾拼接 (CRLF/LF 混用), canonical 行后插入,
// 已有 og:meta 块整块替换, 仅处理 json 列出的文件。

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..', '..');
const META_FILE = resolve(HERE, 'og-meta.json');
const IMAGE_URL = 'https://ddw-science.com/assets/img/og-default.png';
const START = '<!-- og:meta:start -->';
const END = '<!-- og:meta:end -->';
const FORBIDDEN = new Set(['404.html', 'googleeeb894935fed1c56.html']);
const CHECK_MODE = process.argv.includes('--check');

const REQUIRED = [
  ['og:title', /<meta\s+property="og:title"\s+content="/g],
  ['og:image', /<meta\s+property="og:image"\s+content="/g],
  ['og:description', /<meta\s+property="og:description"\s+content="/g],
  ['twitter:card', /<meta\s+name="twitter:card"\s+content="/g],
];

function escapeAttr(value) {
  // 顺序很重要: 先 & 后 ", 否则 &amp; 会被二次转义
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
}

function detectEol(text) {
  const i = text.indexOf('\n');
  return i > 0 && text[i - 1] === '\r' ? '\r\n' : '\n';
}

function htmlPath(rel) {
  if (typeof rel !== 'string' || !rel || rel.startsWith('/') || rel.includes('\\')) {
    throw new Error(`非法 file 路径: ${JSON.stringify(rel)}`);
  }
  const normalized = rel.replaceAll('\\', '/');
  if (FORBIDDEN.has(normalized)) {
    throw new Error(`禁止处理的文件: ${rel}`);
  }
  const abs = resolve(ROOT, rel);
  if (abs !== ROOT && !abs.startsWith(ROOT + sep)) {
    throw new Error(`file 越出仓库根: ${rel}`);
  }
  return abs;
}

function loadRecords() {
  let records;
  try {
    records = JSON.parse(readFileSync(META_FILE, 'utf8'));
  } catch (error) {
    throw new Error(`读取 ${META_FILE} 失败: ${error.message}`);
  }
  if (!Array.isArray(records) || records.length !== 27) {
    throw new Error(`og-meta.json 必须恰好 27 条记录, 实际 ${Array.isArray(records) ? records.length : '非数组'}`);
  }
  for (const [i, r] of records.entries()) {
    const at = `第 ${i + 1} 条`;
    if (!r || typeof r !== 'object') throw new Error(`${at}: 非法记录`);
    for (const key of ['file', 'url', 'ogTitle', 'ogDescription']) {
      if (typeof r[key] !== 'string' || !r[key]) throw new Error(`${at}: ${key} 必须是非空字符串`);
    }
    if (r.ogType !== 'website' && r.ogType !== 'article') {
      throw new Error(`${at}: ogType 必须是 website 或 article`);
    }
    if (r.publishedTime !== null && typeof r.publishedTime !== 'string') {
      throw new Error(`${at}: publishedTime 必须是 null 或字符串`);
    }
    // 提前拦截禁止文件, 避免任何写入路径碰到它们
    htmlPath(r.file);
  }
  return records;
}

function prepare(record) {
  const abs = htmlPath(record.file);
  if (!existsSync(abs)) throw new Error(`文件不存在: ${record.file}`);
  const text = readFileSync(abs, 'utf8');
  const eol = detectEol(text);
  const lines = text.split(eol);

  const canonicalHits = [];
  for (const [i, line] of lines.entries()) {
    const m = line.trim().match(/^<link\s+rel="canonical"\s+href="([^"]+)"\s*\/?>$/i);
    if (m) canonicalHits.push({ index: i, url: m[1] });
  }
  if (canonicalHits.length !== 1) {
    throw new Error(`${record.file}: 期望 1 行 canonical, 实际 ${canonicalHits.length} 行`);
  }
  if (canonicalHits[0].url !== record.url) {
    throw new Error(`${record.file}: canonical (${canonicalHits[0].url}) 与 json url (${record.url}) 不一致`);
  }
  return { abs, text, eol, lines, canonicalIndex: canonicalHits[0].index };
}

function buildBlock(record, eol) {
  const title = escapeAttr(record.ogTitle);
  const desc = escapeAttr(record.ogDescription);
  const lines = [
    `  ${START}`,
    `  <meta property="og:type" content="${record.ogType}">`,
  ];
  if (record.publishedTime !== null && record.publishedTime !== undefined) {
    lines.push(`  <meta property="article:published_time" content="${record.publishedTime}">`);
  }
  lines.push(
    `  <meta property="og:site_name" content="DDW Science 低氘水研究">`,
    `  <meta property="og:locale" content="zh_CN">`,
    `  <meta property="og:title" content="${title}">`,
    `  <meta property="og:description" content="${desc}">`,
    `  <meta property="og:url" content="${record.url}">`,
    `  <meta property="og:image" content="${IMAGE_URL}">`,
    `  <meta property="og:image:type" content="image/png">`,
    `  <meta property="og:image:width" content="1200">`,
    `  <meta property="og:image:height" content="630">`,
    `  <meta property="og:image:alt" content="${title}">`,
    `  <meta name="twitter:card" content="summary_large_image">`,
    `  <meta name="twitter:title" content="${title}">`,
    `  <meta name="twitter:description" content="${desc}">`,
    `  <meta name="twitter:image" content="${IMAGE_URL}">`,
    `  ${END}`,
  );
  return lines.join(eol);
}

function countCr(text) {
  return (text.match(/\r/g) || []).length;
}

function applyRecord(record) {
  const { abs, text, eol, lines, canonicalIndex } = prepare(record);
  const block = buildBlock(record, eol);
  const blockLines = block.split(eol);

  const startIndex = lines.findIndex((line) => line.includes(START));
  const endIndex = lines.findIndex((line) => line.includes(END));

  if (startIndex !== -1 || endIndex !== -1) {
    if (startIndex === -1 || endIndex === -1 || endIndex <= startIndex) {
      throw new Error(`${record.file}: og:meta 标记残缺或顺序错误`);
    }
    const removed = endIndex - startIndex + 1;
    if (lines.slice(startIndex, endIndex + 1).join(eol) === block) {
      return 'skipped';
    }
    lines.splice(startIndex, removed, ...blockLines);
    const next = lines.join(eol);
    if (countCr(next) !== countCr(text) + (eol === '\r\n' ? blockLines.length - removed : 0)) {
      throw new Error(`${record.file}: 替换后行尾混杂, 已中止写入`);
    }
    writeFileSync(abs, next, 'utf8');
    return 'replaced';
  }

  lines.splice(canonicalIndex + 1, 0, ...blockLines);
  const next = lines.join(eol);
  if (countCr(next) !== countCr(text) + (eol === '\r\n' ? blockLines.length : 0)) {
    throw new Error(`${record.file}: 插入后行尾混杂, 已中止写入`);
  }
  writeFileSync(abs, next, 'utf8');
  return 'added';
}

function checkRecords(records) {
  const failures = [];
  for (const record of records) {
    const { text } = prepare(record);
    const bad = [];
    for (const [label, regex] of REQUIRED) {
      const count = (text.match(regex) || []).length;
      if (count !== 1) bad.push(`${label}=${count}`);
    }
    if (bad.length) failures.push(`${record.file}: ${bad.join(', ')}`);
  }
  if (failures.length) {
    console.error(`元数据检查失败 ${failures.length}/${records.length}:`);
    for (const line of failures) console.error(`  ${line}`);
    process.exitCode = 1;
  } else {
    console.log(`${records.length}/${records.length} OK`);
  }
}

function main() {
  const records = loadRecords();
  if (CHECK_MODE) {
    checkRecords(records);
    return;
  }
  const stats = { added: 0, replaced: 0, skipped: 0 };
  for (const record of records) {
    stats[applyRecord(record)] += 1;
  }
  console.log(`处理完成: 新增 ${stats.added} / 替换 ${stats.replaced} / 跳过 ${stats.skipped} (共 ${records.length} 页)`);
}

try {
  main();
} catch (error) {
  console.error(`错误: ${error.message}`);
  process.exitCode = 1;
}
