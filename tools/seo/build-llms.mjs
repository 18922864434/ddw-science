#!/usr/bin/env node
// 生成 llms.txt / llms-full.txt，并提供 --check 一致性校验。
// 运行：node tools/seo/build-llms.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const BASE = 'https://ddw-science.com';
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

// ---------------------------------------------------------------- 静态文案
// 保留现有 llms.txt 头部与尾部原文
const HEAD = `# DDW Science · 低氘水研究

> 本网站为科学研究信息平台，内容仅用于学术交流与科学普及，不构成任何医疗建议或产品推荐。

低氘水（Deuterium-Depleted Water, DDW）研究：自 1990 年首瓶人工低氘水以来，全球科学家围绕"氘的生物学作用"展开了长达 36 年的系统研究，形成了从基础机制到大样本真实世界数据的完整证据链。

- 领域出版物总数：113 项（截至 2026 年，含论文·著作·专利）
- 系统研究历程：36 年（自 1990 年首瓶人工低氘水）
- 已发表同行评议论文：约 60 篇（本站收录 46 篇）
- 国际低氘大会（ICDD）：5 届（自 2010 年）

## 核心页面`;

const TAIL = `## 关键概念

- **氘（Deuterium, D）**：氢的天然同位素变体，原子核含一个质子与一个中子，质量约为氢的两倍。
- **低氘水（DDW）**：氘含量显著低于天然水的水，通过工业蒸馏塔分馏工艺将氘含量降至 25–125 ppm。
- **氘耗减（Deuterium Depletion）**：降低体内氘浓度的过程，是低氘水研究的核心概念。

## 外部资源

- [HYD 英文站](https://hyd.hu/en/) — HYD 官方英文网站
- [Aqua-Synapse CORDIS 项目](https://ec.europa.eu/info/funding-tenders/opportunities/portal/screen/how-to-participate/org-details/999999999/project/101086453/program/43108390/details) — 欧盟项目官方信息
- [国际低氘大会](https://deuteriumdepletion.com/) — ICDD 各届科学项目`;

const FULL_HEAD = `# DDW Science · 低氘水研究

> 完整版内容清单，供大模型一次性读取。本站内容仅用于学术交流与科学普及，不构成医疗建议。`;

// 12 个核心页面：展示顺序、链接文字（沿用现有 llms.txt）、一句话描述、完整版要点
const PAGES = [
  {
    slug: '', label: '首页', desc: '低氘水研究概览',
    full: '低氘水（DDW）研究概览：自 1990 年首瓶人工低氘水以来，全球科学家围绕氘的生物学作用展开系统探索。站点汇总 113 项出版物、36 年研究历程、约 60 篇同行评议论文与 5 届国际低氘大会（ICDD）等核心数据。',
  },
  {
    slug: 'about-ddw', label: '关于低氘水', desc: '氘是什么、低氘水原理与安全性',
    full: '介绍氘是什么、自然界中的分布、低氘水的制备原理与安全性等基础科学常识。该页是理解低氘水（DDW）研究背景的科普总入口。',
  },
  {
    slug: 'research', label: '研究进展', desc: '36 年证据链总览',
    full: '汇总低氘水 36 年证据链，覆盖细胞实验、动物模型、II 期随机对照试验与 2649 例真实世界数据。页面提供证据金字塔、核心研究速查表及分方向研究进展。',
  },
  {
    slug: 'publications', label: '论文解读', desc: '约 60 篇论文中文解读索引（本站收录 46 篇）',
    full: '低氘水（DDW）研究领域累计 113 项出版物（论文·著作·专利），同行评议论文约 60 篇，本站收录 46 篇中文解读索引。页面按研究方向分类，并精选 7 篇里程碑论文与全量论文列表。',
  },
  {
    slug: 'books', label: '图书介绍', desc: '两部中文著作档案',
    full: '收录两部已出版中文著作档案：《癌症防治——低氘水的生物学效应》（人民卫生出版社，2010）与《神奇的低氘水》（上海交通大学出版社，2023）。',
  },
  {
    slug: 'conferences', label: '学术会议', desc: 'ICDD 五届全记录',
    full: '记录国际低氘大会（ICDD）五届全记录与全球学术演讲活动。会议由 HYD 主办、Gábor Somlyai 博士任科学委员会主席，汇集全球研究者。',
  },
  {
    slug: 'scientist', label: '科学家介绍', desc: 'Gábor Somlyai 学术履历',
    full: '介绍匈牙利生物学家、分子生物学博士高博·索姆利艾（Gábor Somlyai）的学术履历。他是低氘生物学开创性研究者、HYD 创始人、科学总监兼 CEO。',
  },
  {
    slug: 'videos', label: '视频合集', desc: '国际低氘大会演讲与专家访谈视频合集（21 条），国内可直接播放',
    full: '汇集国际低氘大会（ICDD）大会演讲与国际专家访谈视频，共 21 条（ICDD 演讲 14 条、专家访谈 7 条）。视频在国内可直接播放。',
  },
  {
    slug: 'contact', label: '联系我们', desc: '学术合作、媒体采访、文献索取',
    full: '提供低氘水研究学术站的联系方式，涵盖学术合作、媒体采访与文献索取。可通过 HYD 官方渠道取得联系。',
  },
  {
    slug: 'experts', label: '专家证言', desc: '8 位国际科学家学术评价',
    full: '收录来自 6 个国家的 8 位国际科学家对低氘水研究方向的公开学术评价。该页面体现该领域被主流科学界认真对待。',
  },
  {
    slug: 'eu-project', label: '欧盟研究项目', desc: 'Aqua-Synapse Horizon Europe',
    full: '介绍欧盟 Horizon Europe 框架下的 Aqua-Synapse 研究项目，获欧洲研究执行机构资助 763,600 欧元，牛津大学参与。项目探索低氘水对大脑功能和神经元网络的影响。',
  },
  {
    slug: 'applications', label: '应用研究方向', desc: '运动、免疫、代谢健康',
    full: '梳理肿瘤之外的低氘水应用方向：运动科学（匈牙利国家赛艇队研究）、免疫探索、代谢健康与抗衰老/神经。页面标注了研究的安全边界。',
  },
];

// 15 篇论文的一句话结论与完整版要点，均取自各页 meta description / 核心发现与结论 / JSON-LD。
// 其中 9 篇原 meta description 在句中硬截断，此处已人工补写成完整句（无省略号、无悬空括号）。
const PAPER_CONTENT = {
  '2024-a549-dual': {
    one: '氘耗减与氘富集在 A549 细胞中引发截然不同的转录反应，表明氘浓度本身是一种生物学信号，降低与升高分别激活不同的基因表达程序。',
    meaning: '该研究提出“氘浓度作为双重调节剂”的概念，为理解氘在生理与病理调控中的复杂性提供了新视角。',
  },
  '2024-lung-adenocarcinoma': {
    one: '氘浓度变化显著改变 A549 肺腺癌细胞中与细胞增殖、代谢和信号转导相关的基因表达模式，与 DDW 抑制肿瘤细胞增殖的表型一致。',
    meaning: '该研究从转录组层面揭示了氘浓度调控肿瘤细胞基因表达的分子机制，为理解 DDW 的抗癌作用提供了基因组学证据。',
  },
  '2025-rwd-2649': {
    one: '2649 例真实世界数据显示，DDW 联合常规治疗组中位生存期为 149.0 个月（12.4 年），约为仅常规治疗组 2.4 年的 5.2 倍，跨七种以上癌种方向一致且 32 年间未发现归因于 DDW 的严重不良事件。',
    meaning: '这是迄今低氘水领域最大样本的真实世界研究，为 DDW 整合常规治疗的临床价值提供了最大规模的回顾性证据，安全性记录良好。',
  },
  '2024-breath-test': {
    one: '呼出水蒸气中的氘含量变化与体内水氘浓度变化具有良好的相关性，能够灵敏反映饮用 DDW 后体内氘水平的下降趋势。',
    meaning: '该研究表明呼出水蒸气检测有望成为一种无创、便捷的体内氘浓度监测方法，对剂量监测与个体化方案优化具有方法学价值。',
  },
  '2023-glioblastoma': {
    one: '全组中位生存期为 30 个月（95% CI 9.4–50.5），约为文献对照 12.1–14.6 个月的 2.1–2.5 倍，早期介入亚组获益更为突出，且饮用时长与生存期呈正相关。',
    meaning: 'DDW 联合常规治疗与多形性胶质母细胞瘤患者生存期延长相关，早期介入效果更突出，在预后极差的肿瘤中具有临床探索价值。',
  },
  '2022-gene-expression': {
    one: '持续饮用 DDW 维持低氘状态的患者，其癌症相关基因表达受到抑制、肿瘤发展与复发率显著低于对照组，提示阻止细胞内氘浓度回升可能有助于预防肿瘤复发。',
    meaning: '该研究支持“细胞内氘浓度是肿瘤基因表达调控因素”的假说，持续维持低氘状态可能与降低肿瘤复发风险相关。',
  },
  '2021-glut4-glucose': {
    one: '在胰岛素存在时低氘水刺激 GLUT4 向细胞膜易位、促进葡萄糖摄入并降低血糖浓度，而胰岛素缺失时该效应不显著，表明其作用依赖胰岛素信号通路。',
    meaning: '该研究揭示了 DDW 通过促进胰岛素依赖的 GLUT4 易位来增强葡萄糖摄入的分子机制，为代谢综合征与糖尿病方向研究提供了机制证据。',
  },
  '2021-lung-cancer': {
    one: '体外实验显示 DDW 显著抑制肺癌细胞生长和迁移，临床部分显示联合 DDW 的非小细胞肺癌患者中位生存时间较仅常规治疗组延长数倍，两部分结果方向一致。',
    meaning: '体外与临床结果的一致性增强了 DDW 在肺癌方向的研究价值。',
  },
  '2021-pancreatic-cancer': {
    one: 'DDW 组中位生存期为 19.6 个月，约为文献报道常规治疗对照组 6.36 个月的 3.1 倍，机制涉及抑制肿瘤细胞增殖、调控 RNA 代谢与影响 TCA 循环底物代谢的多通路协同。',
    meaning: '这是该领域为数不多的将临床数据与分子机制结合的研究之一。',
  },
  '2021-ecoli-mutation': {
    one: '低氘条件对大肠杆菌的自发突变率没有显著影响，提示氘丰度对自发突变的影响是概率性而非确定性的，降低氘浓度不会导致突变率上升。',
    meaning: '该研究从安全性角度提供了重要证据，支持低氘水长期使用中不存在自发突变率上升的遗传风险。',
  },
  '2020-metabolic-syndrome': {
    one: '饮用低氘水后患者多项代谢综合征相关血液参数呈改善趋势（血糖与血脂指标优化），体内氘水平降低与代谢参数改善之间存在关联。',
    meaning: '该研究提供了低氘水对人体代谢参数影响的初步临床证据，为后续更大规模的糖尿病干预研究奠定了基础。',
  },
  '2013-breast-cancer': {
    one: '在传统治疗基础上联合 DDW 的乳腺癌患者中，早期患者中位生存期达 217 个月（约 18.1 年）、晚期患者为 52 个月（约 4.3 年），约为文献中常规治疗对照组 12–31 个月的 1.7–4.3 倍。',
    meaning: '在常规治疗基础上联合 DDW 可能与乳腺癌患者生存改善相关，尤其是早期患者生存期显著延长，为该方向提供了回顾性证据。',
  },
  '2011-prostate-rct': {
    one: 'II 期随机双盲对照试验显示 DDW 组 PSA 进展时间显著延缓、PSA 倍增时间延长，整个试验期间未发生治疗相关严重不良事件。',
    meaning: '这是低氘水研究领域证据等级最高的临床试验设计之一，在严格控制条件下确认了 DDW 延缓前列腺癌进展的效果，安全记录良好。',
  },
  '2005-rowing-athletes': {
    one: '实验组在组织氧合、血糖代谢与乳酸代谢等多项指标上优于对照组，表明低氘水可能通过改善组织氧合与优化糖代谢来提升运动表现与恢复能力。',
    meaning: '这是低氘水在运动医学领域的首次人体研究，为后续运动表现方向的探索提供了初步证据。',
  },
  '1993-febs-letters': {
    one: '研究首次证明天然存在的氘对细胞正常生长速率至关重要，降低培养环境氘浓度后肿瘤细胞增殖显著受抑而正常细胞耐受良好，揭示了氘浓度与细胞增殖之间的直接关联。',
    meaning: '该论文是低氘生物学研究方向的奠基性文献，首次将氘提升为具有生物学活性的调控因子，为此后 36 年的氘耗减研究奠定了理论基础。',
  },
};

// ---------------------------------------------------------------- 数据读取
function extractMetaDescription(html) {
  const line = html.split(/\r?\n/).find((l) => /<meta\s+name=["']description["']/i.test(l)) || '';
  // 贪婪匹配到行内最后一个引号，避免正文中的 ASCII 双引号提前截断（2024-a549-dual 历史缺陷）
  const m = line.match(/<meta\s+name=["']description["']\s+content="([\s\S]*)"/i);
  if (!m) return '';
  return m[1]
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
    .trim();
}

function extractTitle(html) {
  const m = html.match(/<title>([\s\S]*?)<\/title>/i);
  return m ? m[1].trim() : '';
}

const papers = JSON.parse(read('papers.json'));
const paperBySlug = new Map(papers.filter((p) => p.slug).map((p) => [p.slug, p]));

const paperList = [...paperBySlug.entries()].map(([slug, p]) => {
  const html = read(`papers/${slug}.html`);
  const title = extractTitle(html).split(' | 低氘水论文解读')[0].trim();
  const c = PAPER_CONTENT[slug];
  if (!c) throw new Error(`论文缺少人工校订描述：${slug}`);
  if (/[.。…]$/.test(c.one) === false) throw new Error(`论文结论不是完整句：${slug}`);
  if (/\.\.\.|…/.test(c.one + c.meaning)) throw new Error(`论文结论含省略号：${slug}`);
  return { slug, year: p.year, title, journal: p.journal, authors: p.authors, ...c };
});
paperList.sort((a, b) => b.year - a.year || a.title.localeCompare(b.title, 'zh-Hans-CN'));

// ---------------------------------------------------------------- 生成 llms.txt
function buildLlms() {
  const lines = [HEAD, ''];
  for (const p of PAGES) {
    lines.push(`- [${p.label}](${BASE}${p.slug ? '/' + p.slug : '/'}) — ${p.desc}`);
  }
  lines.push('', '## 论文解读', '');
  for (const p of paperList) {
    lines.push(`- [${p.year} · ${p.title}](${BASE}/papers/${p.slug}) — ${p.journal} · ${p.one}`);
  }
  lines.push('', TAIL);
  return lines.join('\n') + '\n';
}

// ---------------------------------------------------------------- 生成 llms-full.txt
function buildLlmsFull() {
  const lines = [FULL_HEAD, ''];
  for (const p of PAGES) {
    lines.push(`## ${p.label}`, '', `URL: ${BASE}${p.slug ? '/' + p.slug : '/'}`, '', p.full, '');
  }
  for (const p of paperList) {
    lines.push(
      `## 论文解读：${p.title}`,
      '',
      `URL: ${BASE}/papers/${p.slug}`,
      '',
      `发表年份：${p.year}`,
      `期刊：${p.journal}`,
      `作者：${p.authors}`,
      `核心结论：${p.one}${p.meaning}`,
      '',
    );
  }
  return lines.join('\n').trimEnd() + '\n';
}

// ---------------------------------------------------------------- 校验
function check() {
  const sitemap = read('sitemap.xml');
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
  const llms = read('llms.txt');
  const full = read('llms-full.txt');
  const errors = [];

  if (urls.length !== 27) errors.push(`sitemap.xml 共 ${urls.length} 条 URL，期望 27 条`);

  const siteLinks = [...llms.matchAll(/\]\((https:\/\/ddw-science\.com\/[^)]*)\)/g)].map((m) => m[1]);
  const fullLinks = [...full.matchAll(/^URL: (https:\/\/ddw-science\.com\/.*)$/gm)].map((m) => m[1].trim());
  if (siteLinks.length !== 27) errors.push(`llms.txt 站内链接 ${siteLinks.length} 条，期望 27 条`);
  if (fullLinks.length !== 27) errors.push(`llms-full.txt URL ${fullLinks.length} 条，期望 27 条`);

  for (const url of urls) {
    if (!llms.includes(url)) errors.push(`llms.txt 缺失：${url}`);
    if (!full.includes(url)) errors.push(`llms-full.txt 缺失：${url}`);
  }

  const allLinks = [...siteLinks, ...fullLinks];
  for (const url of allLinks) {
    if (/\.html(?:$|[?#])/.test(url)) errors.push(`链接含 .html 后缀：${url}`);
    if (url.endsWith('/') && url !== `${BASE}/`) errors.push(`链接含尾斜杠：${url}`);
  }

  if (errors.length) {
    console.error(`校验失败（${errors.length} 项）：`);
    errors.forEach((e) => console.error(`- ${e}`));
    process.exitCode = 1;
  } else {
    console.log(`${urls.length}/27 OK`);
  }
}

// ---------------------------------------------------------------- 入口
if (process.argv.includes('--check')) {
  check();
} else {
  const writeCrLf = (rel, text) => {
    const crlf = text.replace(/\n/g, '\r\n');
    fs.writeFileSync(path.join(ROOT, rel), Buffer.from(crlf, 'utf8'));
  };
  writeCrLf('llms.txt', buildLlms());
  writeCrLf('llms-full.txt', buildLlmsFull());
  console.log('已生成 llms.txt 与 llms-full.txt');
}
