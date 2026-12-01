import type { Region } from "./types";

export type Finish = "lacquer" | "wood" | "paper";
export type Emblem = "ring" | "crest" | "leaf" | "x" | "wall" | "crane" | "peak";

export interface Third {
  name: "前段" | "中段" | "尾段";
  range: string;
  strength: string;
  text: string;
  tags: string[];
}

export interface Skin {
  id: string;
  brand: string;
  model: string;
  latin: string;
  sub: string;
  bandText: string;
  region: Region;
  capacity: number;
  finish: Finish;
  lightLid: boolean;
  lid: [string, string];
  ink: string;
  foil: string;
  seal: string;
  ribbon: string;
  wrapper: [string, string, string];
  band: [string, string, string];
  emblem: Emblem;
  defaultForBrand: boolean;
  aliases: { brand: string[]; model: string[] };
  official: boolean;
  thirds: [Third, Third, Third];
}

function third(
  name: Third["name"],
  range: string,
  strength: string,
  text: string,
  tags: string[],
): Third {
  return { name, range, strength, text, tags };
}

export const SKINS: Skin[] = [
  {
    id: "cohiba-robusto",
    brand: "高希霸",
    model: "罗布图",
    latin: "COHIBA",
    sub: "ROBUSTO",
    bandText: "COHIBA",
    region: "cuban",
    capacity: 25,
    finish: "lacquer",
    lightLid: true,
    lid: ["#f6d56a", "#e0ae32"],
    ink: "#1a1208",
    foil: "#f3e2b0",
    seal: "#8e1d2a",
    ribbon: "#8e1d2a",
    wrapper: ["#f0d2ae", "#c48955", "#8a5430"],
    band: ["#1a1208", "#d4b56a", "#f7f1e2"],
    emblem: "ring",
    defaultForBrand: true,
    aliases: { brand: ["高希霸", "高希", "科伊巴", "cohiba"], model: ["罗布图", "robusto"] },
    official: true,
    thirds: [
      third("前段", "0–33%", "中等偏上", "奶油与蜂蜜一起铺开，雪松和烤坚果随后到来。", ["奶油", "蜂蜜", "雪松", "坚果"]),
      third("中段", "33–66%", "中等偏上", "皮革和咖啡站稳，白胡椒轻轻顶上来，可可若隐若现。", ["皮革", "咖啡", "胡椒", "可可"]),
      third("尾段", "66–100%", "浓郁", "烘烤木、焦糖与香料收住，泥土气轻轻垫底。", ["烘烤", "雪松", "焦糖", "香料", "泥土"]),
    ],
  },
  {
    id: "monte-4",
    brand: "蒙特克里斯托",
    model: "4号",
    latin: "MONTECRISTO",
    sub: "No. 4",
    bandText: "MONTE",
    region: "cuban",
    capacity: 25,
    finish: "paper",
    lightLid: true,
    lid: ["#f3dc9a", "#d7b25e"],
    ink: "#7a1e22",
    foil: "#f8efd2",
    seal: "#7a1e22",
    ribbon: "#6d1c28",
    wrapper: ["#f3d7b4", "#d09a62", "#a86b3c"],
    band: ["#f4e7c4", "#8d1f28", "#e7d3a1"],
    emblem: "crest",
    defaultForBrand: true,
    aliases: { brand: ["蒙特克里斯托", "蒙特", "montecristo"], model: ["4号", "no.4", "no4", "四号"] },
    official: true,
    thirds: [
      third("前段", "0–33%", "中等", "咖啡、奶油和雪松同时出现，甜感很轻。", ["咖啡", "奶油", "雪松"]),
      third("中段", "33–66%", "中等", "烤坚果为主，香料只在边角露一下。", ["坚果", "香料"]),
      third("尾段", "66–100%", "中等偏上", "皮革、木质和胡椒把尾段收紧。", ["皮革", "雪松", "胡椒"]),
    ],
  },
  {
    id: "monte-edmundo",
    brand: "蒙特克里斯托",
    model: "爱德蒙",
    latin: "MONTECRISTO",
    sub: "EDMUNDO",
    bandText: "MONTE",
    region: "cuban",
    capacity: 25,
    finish: "wood",
    lightLid: false,
    lid: ["#c4a15a", "#8c6a32"],
    ink: "#f6edd8",
    foil: "#f3e6c8",
    seal: "#6d1c28",
    ribbon: "#6d1c28",
    wrapper: ["#e8c9a4", "#c99660", "#946838"],
    band: ["#f4e7c4", "#6d1c28", "#e7d3a1"],
    emblem: "crest",
    defaultForBrand: false,
    aliases: { brand: ["蒙特克里斯托", "蒙特", "montecristo"], model: ["爱德蒙", "edmundo"] },
    official: true,
    thirds: [
      third("前段", "0–33%", "中等偏上", "咖啡和奶油打底，坚果很快跟上。", ["咖啡", "奶油", "坚果"]),
      third("中段", "33–66%", "中等偏上", "雪松变清楚，香料开始绕着甜感走。", ["雪松", "香料", "蜂蜜"]),
      third("尾段", "66–100%", "浓郁", "皮革、烘烤和胡椒一起收尾。", ["皮革", "烘烤", "胡椒"]),
    ],
  },
  {
    id: "partagas-d4",
    brand: "帕特加斯",
    model: "Serie D No.4",
    latin: "PARTAGAS",
    sub: "SERIE D No.4",
    bandText: "PARTAGAS",
    region: "cuban",
    capacity: 25,
    finish: "lacquer",
    lightLid: false,
    lid: ["#8a1828", "#4c0c16"],
    ink: "#f6e7c1",
    foil: "#e6c878",
    seal: "#e6c878",
    ribbon: "#e6c878",
    wrapper: ["#ddb48a", "#b47d49", "#7a4a28"],
    band: ["#f3e6c4", "#e6c878", "#6e1220"],
    emblem: "ring",
    defaultForBrand: true,
    aliases: {
      brand: ["帕特加斯", "帕塔加斯", "partagas"],
      model: ["serie d no.4", "serie d", "seried", "d no.4", "d4", "系列d", "系列 d"],
    },
    official: true,
    thirds: [
      third("前段", "0–33%", "浓郁", "泥土、皮革和黑胡椒几乎同时开口。", ["泥土", "皮革", "胡椒"]),
      third("中段", "33–66%", "浓郁", "咖啡、可可和香料叠在一起，力量一直在。", ["咖啡", "可可", "香料"]),
      third("尾段", "66–100%", "浓郁", "烘烤木和焦糖把辛辣按住。", ["烘烤", "雪松", "焦糖"]),
    ],
  },
  {
    id: "romeo-wc",
    brand: "罗密欧与朱丽叶",
    model: "宽丘吉尔",
    latin: "ROMEO y JULIETA",
    sub: "WIDE CHURCHILL",
    bandText: "RyJ",
    region: "cuban",
    capacity: 10,
    finish: "wood",
    lightLid: false,
    lid: ["#6b2a33", "#3a141b"],
    ink: "#f4e4c4",
    foil: "#e8d7a8",
    seal: "#e8d7a8",
    ribbon: "#e8d7a8",
    wrapper: ["#edd0a8", "#c4925c", "#8d5a32"],
    band: ["#f8f1de", "#6e2430", "#e4c98a"],
    emblem: "crest",
    defaultForBrand: true,
    aliases: {
      brand: ["罗密欧与朱丽叶", "罗密欧", "romeo"],
      model: ["宽丘吉尔", "wide churchill"],
    },
    official: true,
    thirds: [
      third("前段", "0–33%", "中等", "花香、奶油和雪松，像刚打开的木盒。", ["花香", "奶油", "雪松"]),
      third("中段", "33–66%", "中等", "茶香、坚果和一点蜂蜜。", ["茶香", "坚果", "蜂蜜"]),
      third("尾段", "66–100%", "中等偏上", "木质、干草和细香料收住。", ["雪松", "干草", "香料"]),
    ],
  },
  {
    id: "upmann-m46",
    brand: "乌普曼",
    model: "玛瑙46",
    latin: "H. UPMANN",
    sub: "MAGNUM 46",
    bandText: "UPMANN",
    region: "cuban",
    capacity: 25,
    finish: "lacquer",
    lightLid: false,
    lid: ["#1c1e24", "#0c0d10"],
    ink: "#f0e2c0",
    foil: "#d7c08a",
    seal: "#d7c08a",
    ribbon: "#d7c08a",
    wrapper: ["#f3d7b6", "#d7a56e", "#a86d3e"],
    band: ["#1b1c20", "#d7c08a", "#f6efe0"],
    emblem: "crest",
    defaultForBrand: true,
    aliases: {
      brand: ["乌普曼", "upmann", "h. upmann"],
      model: ["玛瑙46", "玛瑙 46", "magnum 46", "magnum46"],
    },
    official: true,
    thirds: [
      third("前段", "0–33%", "中等", "蜂蜜、奶油和干草，入口很顺。", ["蜂蜜", "奶油", "干草"]),
      third("中段", "33–66%", "中等", "坚果和雪松，木味干净。", ["坚果", "雪松"]),
      third("尾段", "66–100%", "中等", "烘烤、茶香和很轻的香料。", ["烘烤", "茶香", "香料"]),
    ],
  },
  {
    id: "davidoff-wc",
    brand: "大卫杜夫",
    model: "温斯顿丘吉尔",
    latin: "DAVIDOFF",
    sub: "WINSTON CHURCHILL",
    bandText: "DAVIDOFF",
    region: "non-cuban",
    capacity: 20,
    finish: "lacquer",
    lightLid: true,
    lid: ["#f7f4ee", "#e4ddd0"],
    ink: "#1c1a17",
    foil: "#b89b5e",
    seal: "#b89b5e",
    ribbon: "#b89b5e",
    wrapper: ["#f6dcc0", "#e2b98a", "#c48b58"],
    band: ["#fbfaf7", "#c6a86a", "#1c1a17"],
    emblem: "leaf",
    defaultForBrand: true,
    aliases: { brand: ["大卫杜夫", "大卫·杜夫", "davidoff"], model: ["温斯顿丘吉尔", "温斯顿", "winston"] },
    official: true,
    thirds: [
      third("前段", "0–33%", "中等", "奶油、雪松和香草，质地很细。", ["奶油", "雪松", "香草"]),
      third("中段", "33–66%", "中等偏上", "咖啡、坚果和皮革慢慢显出来。", ["咖啡", "坚果", "皮革"]),
      third("尾段", "66–100%", "中等偏上", "胡椒、可可和木质一起收束。", ["胡椒", "可可", "雪松"]),
    ],
  },
  {
    id: "padron-1964",
    brand: "帕德龙",
    model: "1964周年",
    latin: "PADRON",
    sub: "1964 ANNIVERSARY",
    bandText: "PADRON",
    region: "non-cuban",
    capacity: 20,
    finish: "wood",
    lightLid: false,
    lid: ["#8d5e36", "#5c3a20"],
    ink: "#f6edd8",
    foil: "#e6d3a1",
    seal: "#1a120c",
    ribbon: "#1a120c",
    wrapper: ["#6b3a24", "#4a2416", "#2c140e"],
    band: ["#1a120c", "#c4a46a", "#f4ead7"],
    emblem: "ring",
    defaultForBrand: true,
    aliases: { brand: ["帕德龙", "帕德隆", "padron"], model: ["1964", "周年"] },
    official: true,
    thirds: [
      third("前段", "0–33%", "浓郁", "可可、咖啡和蜂蜜甜香一起压上来。", ["可可", "咖啡", "蜂蜜"]),
      third("中段", "33–66%", "浓郁", "皮革、黑胡椒和烤坚果。", ["皮革", "胡椒", "坚果"]),
      third("尾段", "66–100%", "饱满", "浓可可、焦糖和泥土，尾韵很长。", ["可可", "焦糖", "泥土"]),
    ],
  },
  {
    id: "opus-x",
    brand: "富恩特",
    model: "OpusX",
    latin: "OPUS X",
    sub: "FUENTE FUENTE",
    bandText: "OPUS X",
    region: "non-cuban",
    capacity: 20,
    finish: "lacquer",
    lightLid: false,
    lid: ["#161210", "#070605"],
    ink: "#f0d48a",
    foil: "#e8c27a",
    seal: "#8f1d24",
    ribbon: "#8f1d24",
    wrapper: ["#d09068", "#9a5a38", "#6a3824"],
    band: ["#140e0c", "#a3262e", "#f0d48a"],
    emblem: "x",
    defaultForBrand: true,
    aliases: { brand: ["富恩特", "fuente", "opus"], model: ["opusx", "opus x", "巨著"] },
    official: true,
    thirds: [
      third("前段", "0–33%", "浓郁", "胡椒、雪松和甜香料一起冲出来。", ["胡椒", "雪松", "香料"]),
      third("中段", "33–66%", "饱满", "咖啡、可可和皮革占据中段。", ["咖啡", "可可", "皮革"]),
      third("尾段", "66–100%", "饱满", "烘烤木、焦糖，香料再抬一次。", ["烘烤", "焦糖", "香料"]),
    ],
  },
  {
    id: "greatwall-132",
    brand: "长城",
    model: "132奇迹",
    latin: "长城",
    sub: "132 奇迹",
    bandText: "长城",
    region: "chinese",
    capacity: 10,
    finish: "lacquer",
    lightLid: false,
    lid: ["#9a2428", "#5c1016"],
    ink: "#f8e7c2",
    foil: "#f0d48a",
    seal: "#f0d48a",
    ribbon: "#f0d48a",
    wrapper: ["#e6c39a", "#c48a52", "#8d5a30"],
    band: ["#f8efd8", "#a32028", "#e6c56a"],
    emblem: "wall",
    defaultForBrand: true,
    aliases: { brand: ["长城"], model: ["132", "奇迹"] },
    official: true,
    thirds: [
      third("前段", "0–33%", "中等", "豆香、烘烤和坚果，很干净。", ["豆香", "烘烤", "坚果"]),
      third("中段", "33–66%", "中等", "咖啡、木质和一点蜂蜜。", ["咖啡", "雪松", "蜂蜜"]),
      third("尾段", "66–100%", "中等偏上", "焦香、香料和干果。", ["烘烤", "香料", "果香"]),
    ],
  },
  {
    id: "yellowcrane-snow",
    brand: "黄鹤楼",
    model: "雪之梦",
    latin: "黄鹤楼",
    sub: "雪之梦",
    bandText: "黄鹤楼",
    region: "chinese",
    capacity: 10,
    finish: "paper",
    lightLid: true,
    lid: ["#f4f7fb", "#d5dde8"],
    ink: "#1e3a5f",
    foil: "#d9c27a",
    seal: "#d9c27a",
    ribbon: "#c9d3e2",
    wrapper: ["#f3d4ad", "#d7a56a", "#b07d45"],
    band: ["#f7f5ef", "#d9c27a", "#1e3a5f"],
    emblem: "crane",
    defaultForBrand: true,
    aliases: { brand: ["黄鹤楼"], model: ["雪之梦"] },
    official: true,
    thirds: [
      third("前段", "0–33%", "清淡", "清甜、花香和奶油，烟气很轻。", ["蜂蜜", "花香", "奶油"]),
      third("中段", "33–66%", "中等", "坚果、茶香和雪松。", ["坚果", "茶香", "雪松"]),
      third("尾段", "66–100%", "中等", "木质、烘烤和柔和香料。", ["雪松", "烘烤", "香料"]),
    ],
  },
  {
    id: "taishan-foguang",
    brand: "泰山",
    model: "佛光",
    latin: "泰山",
    sub: "佛光",
    bandText: "泰山",
    region: "chinese",
    capacity: 10,
    finish: "lacquer",
    lightLid: false,
    lid: ["#1e4030", "#0e2218"],
    ink: "#f3e6c4",
    foil: "#e6c878",
    seal: "#e6c878",
    ribbon: "#c6a15a",
    wrapper: ["#e0c09a", "#b88850", "#7e522c"],
    band: ["#143024", "#e6c878", "#f6edd4"],
    emblem: "peak",
    defaultForBrand: true,
    aliases: { brand: ["泰山"], model: ["佛光"] },
    official: true,
    thirds: [
      third("前段", "0–33%", "中等", "烘烤、坚果和蜂蜜甜香。", ["烘烤", "坚果", "蜂蜜"]),
      third("中段", "33–66%", "中等", "咖啡、木质和豆香。", ["咖啡", "雪松", "豆香"]),
      third("尾段", "66–100%", "中等偏上", "香料、焦糖，泥土气垫在最后。", ["香料", "焦糖", "泥土"]),
    ],
  },
];

const GENERIC_THIRDS: Record<Region, [Third, Third, Third]> = {
  cuban: [
    third("前段", "0–33%", "中等", "奶油、雪松和轻甜，是古巴茄常见的开头。", ["奶油", "雪松", "蜂蜜"]),
    third("中段", "33–66%", "中等偏上", "坚果、咖啡和木质。", ["坚果", "咖啡", "雪松"]),
    third("尾段", "66–100%", "中等偏上", "香料、烘烤和皮革。", ["香料", "烘烤", "皮革"]),
  ],
  "non-cuban": [
    third("前段", "0–33%", "中等偏上", "可可、咖啡和甜香料。", ["可可", "咖啡", "香料"]),
    third("中段", "33–66%", "浓郁", "皮革、坚果和胡椒。", ["皮革", "坚果", "胡椒"]),
    third("尾段", "66–100%", "浓郁", "烘烤、焦糖和泥土。", ["烘烤", "焦糖", "泥土"]),
  ],
  chinese: [
    third("前段", "0–33%", "中等", "豆香、烘烤和坚果。", ["豆香", "烘烤", "坚果"]),
    third("中段", "33–66%", "中等", "咖啡、木质和甜感。", ["咖啡", "雪松", "蜂蜜"]),
    third("尾段", "66–100%", "中等偏上", "焦香、香料和干果。", ["烘烤", "香料", "果香"]),
  ],
};

export function genericSkin(region: Region, brand: string, model: string): Skin {
  const base = region === "chinese" ? SKINS[9] : region === "non-cuban" ? SKINS[6] : SKINS[3];
  return {
    ...base,
    id: `generic-${region}`,
    brand: brand || "未命名",
    model: model || "散支",
    latin: brand || "CIGAR",
    sub: model || "",
    bandText: (brand || "茄").slice(0, 4),
    region,
    finish: "wood",
    lightLid: false,
    lid: ["#7a5232", "#4a301c"],
    ink: "#f6edd8",
    foil: "#e6d3a1",
    emblem: "leaf",
    defaultForBrand: false,
    aliases: { brand: [], model: [] },
    official: false,
    thirds: GENERIC_THIRDS[region],
    capacity: base.capacity,
  };
}

function aliasHit(text: string, alias: string): boolean {
  const source = text.toLowerCase();
  const needle = alias.toLowerCase();
  if (!needle) return false;
  let from = 0;
  while (from < source.length) {
    const index = source.indexOf(needle, from);
    if (index < 0) return false;
    const prev = source[index - 1] ?? "";
    const next = source[index + needle.length] ?? "";
    const digitEdge = /\d/.test(needle[0]) && /\d/.test(prev);
    const latinEdge = /[a-z]/i.test(needle[0]) && /[a-z]/i.test(prev);
    const latinEnd = /[a-z]/i.test(needle[needle.length - 1]) && /[a-z]/i.test(next);
    const shortCjk =
      needle.length === 1 &&
      /[\u4e00-\u9fff]/.test(needle) &&
      (/[\u4e00-\u9fff]/.test(prev) || /[\u4e00-\u9fff]/.test(next));
    if (!digitEdge && !latinEdge && !latinEnd && !shortCjk) return true;
    from = index + 1;
  }
  return false;
}

export function matchSkin(text: string): { skin: Skin; modelHit: boolean } | null {
  const hits = SKINS.map((skin) => {
    const brandHit = skin.aliases.brand.some((alias) => aliasHit(text, alias));
    const modelHit = skin.aliases.model.some((alias) => aliasHit(text, alias));
    let score = (brandHit ? 4 : 0) + (modelHit ? 5 : 0);
    if (brandHit && !modelHit && skin.defaultForBrand) score += 0.5;
    return { skin, brandHit, modelHit, score };
  }).filter((hit) => hit.score > 0);
  const branded = hits.filter((hit) => hit.brandHit);
  const pool = branded.length ? branded : hits.filter((hit) => hit.modelHit);
  if (!pool.length) return null;
  pool.sort((a, b) => b.score - a.score);
  const top = pool[0];
  if (!branded.length && pool.filter((hit) => hit.score === top.score).length > 1) return null;
  return { skin: top.skin, modelHit: top.modelHit };
}

export function resolveSkin(skinId: string, region: Region, brand: string, model: string): Skin {
  return SKINS.find((skin) => skin.id === skinId) ?? genericSkin(region, brand, model);
}

export function gridShape(capacity: number): [number, number] {
  const presets: Record<number, [number, number]> = {
    5: [5, 1],
    8: [4, 2],
    10: [5, 2],
    12: [6, 2],
    15: [5, 3],
    20: [5, 4],
    24: [8, 3],
    25: [5, 5],
    30: [6, 5],
    50: [10, 5],
  };
  if (presets[capacity]) return presets[capacity];
  const cols = Math.min(10, Math.max(3, Math.ceil(Math.sqrt(capacity * 1.5))));
  return [cols, Math.ceil(capacity / cols)];
}
