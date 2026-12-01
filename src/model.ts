import { genericSkin, matchSkin, resolveSkin, type Skin } from "./catalog";
import type {
  Box,
  Currency,
  Draft,
  FlavorMatch,
  Movement,
  Pace,
  PricingMode,
  RateSource,
  Region,
  Tasting,
  VaultState,
} from "./types";

export const REGION_LABEL: Record<Region, string> = {
  cuban: "古巴",
  "non-cuban": "非古",
  chinese: "国产",
};

export const MOVE_LABEL: Record<Movement["type"], string> = {
  in: "购入",
  smoke: "品吸",
  gift: "赠友",
  transfer: "转让",
  loss: "损耗",
};

export const PACE_LABEL: Record<Pace, string> = {
  slow: "慢品",
  medium: "适中",
  fast: "偏快",
};

export const FALLBACK_RATES: Record<Currency, number> = {
  CNY: 1,
  USD: 7.15,
  EUR: 7.75,
  CHF: 8.1,
  GBP: 9.05,
  HKD: 0.92,
};

const TZ = "Asia/Shanghai";

export function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

function roundRate(value: number): number {
  return Math.round(value * 10000) / 10000;
}

export function shanghaiYmd(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function noonIso(ymd: string): string {
  return `${ymd}T04:00:00.000Z`;
}

export function formatCnDate(iso: string): string {
  const ymd = iso.length > 10 ? shanghaiYmd(new Date(iso)) : iso.slice(0, 10);
  const [year, month, day] = ymd.split("-");
  return `${year}年${Number(month)}月${Number(day)}日`;
}

export function formatCny(value: number): string {
  return `¥${value.toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function landedCost(input: {
  pricingMode: PricingMode;
  currency: Currency;
  originalPrice: number;
  exchangeRate: number;
  tariffRate: number;
  quantity: number;
}): { totalCny: number; unitCostCny: number; exchangeRate: number; tariffRate: number } {
  const domestic = input.pricingMode === "domestic" || input.currency === "CNY";
  const exchangeRate = domestic ? 1 : input.exchangeRate;
  const tariffRate = domestic ? 0 : input.tariffRate;
  const totalCny = roundMoney(input.originalPrice * exchangeRate * (1 + tariffRate));
  const unitCostCny = input.quantity > 0 ? roundMoney(totalCny / input.quantity) : 0;
  return { totalCny, unitCostCny, exchangeRate, tariffRate };
}

export function priceBreakdown(box: Box): string {
  if (box.pricingMode === "domestic" || box.currency === "CNY") {
    return `国内直购 ${formatCny(box.totalCny)}，不经汇率与关税。单支 ${formatCny(box.unitCostCny)}。`;
  }
  const percent = Math.round(box.tariffRate * 1000) / 10;
  return `${box.currency} ${box.originalPrice.toLocaleString("zh-CN")} × 汇率 ${box.exchangeRate} × (1+${percent}% 关税) = ${formatCny(box.totalCny)}。单支 ${formatCny(box.unitCostCny)}。原始外币、汇率和关税会一直留在这盒上。`;
}

export function agingLabel(purchaseDate: string, now = new Date()): string {
  const today = shanghaiYmd(now);
  if (purchaseDate >= today) return "今日入库";
  const [y1, m1, d1] = purchaseDate.split("-").map(Number);
  const [y2, m2, d2] = today.split("-").map(Number);
  let months = (y2 - y1) * 12 + (m2 - m1);
  if (d2 < d1) months -= 1;
  if (months <= 0) {
    const days = Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
    return `已入库 ${Math.max(days, 1)} 天`;
  }
  if (months < 12) return `已养护 ${months} 个月`;
  const years = Math.floor(months / 12);
  const rest = months % 12;
  return rest ? `已陈年 ${years} 年 ${rest} 个月` : `已陈年 ${years} 年`;
}

export function ageDays(purchaseDate: string, now = new Date()): number {
  const today = shanghaiYmd(now);
  const [y1, m1, d1] = purchaseDate.split("-").map(Number);
  const [y2, m2, d2] = today.split("-").map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
}

export async function fetchRate(
  currency: Currency,
  date: string,
  signal?: AbortSignal,
): Promise<{ rate: number; source: RateSource; note: string }> {
  if (currency === "CNY") return { rate: 1, source: "live", note: "人民币" };
  const fallback = {
    rate: FALLBACK_RATES[currency],
    source: "fallback" as const,
    note: "离线参考汇率",
  };
  try {
    const latest = await readRate(currency, null, signal);
    if (!latest) return fallback;
    if (date >= latest.date) {
      return {
        rate: latest.rate,
        source: "live",
        note: date === latest.date ? "购买日汇率" : `最近公布 ${latest.date}`,
      };
    }
    const historical = await readRate(currency, date, signal);
    if (historical) {
      return {
        rate: historical.rate,
        source: "live",
        note: historical.date === date ? "购买日汇率" : `最近交易日 ${historical.date}`,
      };
    }
    return { rate: latest.rate, source: "live", note: `最近公布 ${latest.date}` };
  } catch (error) {
    if (signal?.aborted) throw error;
    return fallback;
  }
}

async function readRate(currency: Currency, date: string | null, signal?: AbortSignal): Promise<{ rate: number; date: string } | null> {
  const code = currency.toLowerCase();
  const url = date
    ? `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@${date}/v1/currencies/${code}.min.json`
    : `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/${code}.min.json`;
  const response = await fetch(url, { signal });
  if (!response.ok) return null;
  const data = (await response.json()) as { date?: string; [key: string]: unknown };
  const table = data[code];
  const rate = table && typeof table === "object" ? (table as { cny?: unknown }).cny : undefined;
  if (typeof rate !== "number") return null;
  return { rate: roundRate(rate), date: typeof data.date === "string" ? data.date : "" };
}

const FLAVOR_GROUPS: { id: string; words: string[] }[] = [
  { id: "奶油", words: ["奶油", "奶香", "乳香", "牛奶"] },
  { id: "咖啡", words: ["咖啡", "浓缩", "咖啡豆"] },
  { id: "可可", words: ["可可", "巧克力"] },
  { id: "雪松", words: ["雪松", "杉木", "木香", "木质", "木头", "木材", "烘烤木"] },
  { id: "胡椒", words: ["胡椒", "黑胡椒", "白胡椒", "辛香"] },
  { id: "香料", words: ["香料", "香辛", "肉豆蔻", "肉桂"] },
  { id: "皮革", words: ["皮革", "皮草"] },
  { id: "坚果", words: ["坚果", "烤坚果", "杏仁", "榛子", "核桃"] },
  { id: "蜂蜜", words: ["蜂蜜", "蜜甜", "蜜香", "甜感", "清甜", "甜"] },
  { id: "焦糖", words: ["焦糖"] },
  { id: "泥土", words: ["泥土", "土壤", "土味", "大地"] },
  { id: "花香", words: ["花香", "鲜花", "花"] },
  { id: "茶香", words: ["茶香", "茶叶", "茶味", "茶"] },
  { id: "豆香", words: ["豆香", "豆子", "谷物"] },
  { id: "烘烤", words: ["烘烤", "烤香", "烘焙", "焦香"] },
  { id: "干草", words: ["干草", "草本"] },
  { id: "香草", words: ["香草"] },
  { id: "果香", words: ["果香", "干果", "果干", "柑橘"] },
];

function stripStopwords(token: string): string {
  const words = [...STOPWORDS].sort((a, b) => b.length - a.length);
  let current = token;
  let changed = true;
  while (changed && current) {
    changed = false;
    for (const word of words) {
      if (current.startsWith(word)) {
        current = current.slice(word.length);
        changed = true;
      } else if (current.endsWith(word)) {
        current = current.slice(0, current.length - word.length);
        changed = true;
      }
    }
  }
  return current.trim();
}

const STOPWORDS = new Set([
  "今天", "感觉", "有点", "一点", "一些", "比较", "非常", "这次", "抽到", "味道", "风味", "口感",
  "然后", "就是", "还是", "一个", "这个", "有些", "觉得", "还带", "带着", "以及", "并且", "但是",
  "不过", "真的", "特别", "稍微", "微微", "入口", "回甘", "尾韵", "前段", "中段", "尾段", "还有",
  "很重", "明显", "清楚", "随后", "带有", "这支", "本次", "抽完", "品吸", "雪茄", "官方", "个人",
  "不重", "不多", "很轻", "一起", "出来", "上来", "下来",
]);

function boundaryOk(text: string, index: number, length: number): boolean {
  const prev = text[index - 1] ?? "";
  const next = text[index + length] ?? "";
  const alias = text.slice(index, index + length);
  if (/\d/.test(alias[0] ?? "") && /\d/.test(prev)) return false;
  if (/[a-z]/i.test(alias[0] ?? "") && /[a-z]/i.test(prev)) return false;
  if (/[a-z]/i.test(alias[alias.length - 1] ?? "") && /[a-z]/i.test(next)) return false;
  if (length === 1 && /[\u4e00-\u9fff]/.test(alias) && (/[\u4e00-\u9fff]/.test(prev) || /[\u4e00-\u9fff]/.test(next))) {
    return false;
  }
  return true;
}

export function extractFlavors(text: string): { ids: string[]; spans: { start: number; end: number }[] } {
  const source = text.toLowerCase();
  const items = FLAVOR_GROUPS.flatMap((group) => group.words.map((word) => ({ word: word.toLowerCase(), id: group.id })));
  items.sort((a, b) => b.word.length - a.word.length);
  const spans: { start: number; end: number; id: string }[] = [];
  for (const item of items) {
    let from = 0;
    while (from < source.length) {
      const index = source.indexOf(item.word, from);
      if (index < 0) break;
      const end = index + item.word.length;
      const overlap = spans.some((span) => !(end <= span.start || index >= span.end));
      if (!overlap && boundaryOk(source, index, item.word.length)) spans.push({ start: index, end, id: item.id });
      from = index + Math.max(1, item.word.length);
    }
  }
  return { ids: [...new Set(spans.map((span) => span.id))], spans };
}

export function compareFlavors(notes: string, skin: Skin, progress: number | null): FlavorMatch {
  const reached = progress == null || progress >= 0.99 ? 2 : progress < 0.33 ? 0 : progress < 0.66 ? 1 : 2;
  const thirds = skin.thirds.filter((_, index) => index <= reached);
  const official = [...new Set(thirds.flatMap((item) => item.tags))];
  const extracted = extractFlavors(notes);
  const user = extracted.ids;
  const resonance = user.filter((id) => official.includes(id));
  const uniqueFlavors = user.filter((id) => !official.includes(id));
  let masked = notes;
  const ordered = [...extracted.spans].sort((a, b) => b.start - a.start);
  for (const span of ordered) masked = `${masked.slice(0, span.start)} ${masked.slice(span.end)}`;
  const extras = masked
    .split(/[，。,.、\s！!？?；;：:]+/)
    .map((token) => stripStopwords(token.trim()))
    .filter((token) => token.length >= 2 && token.length <= 8 && !STOPWORDS.has(token) && !/^\d+$/.test(token));
  const unique = [...new Set([...uniqueFlavors, ...extras])];
  const missed = official.filter((id) => !user.includes(id));
  const covered = progress == null || progress >= 0.99 ? "全程" : reached === 0 ? "至前段" : reached === 1 ? "至中段" : "至尾段";
  if (!notes.trim() || user.length + extras.length === 0) {
    return {
      percent: 0,
      verdict: "还没有足够的风味描述",
      resonance: [],
      unique: [],
      missed: official,
      official: skin.official,
      covered,
    };
  }
  const recall = official.length ? resonance.length / official.length : 0;
  const precision = user.length ? resonance.length / user.length : 0;
  const percent = Math.round((0.35 * recall + 0.65 * precision) * 100);
  const verdict = percent >= 75 ? "高度一致" : percent >= 45 ? "较为一致" : "偏差较大";
  return { percent, verdict, resonance, unique, missed, official: skin.official, covered };
}

export interface ParsedUtterance {
  intent: "inbound" | "smoke";
  brand: string;
  model: string;
  skinId: string | null;
  region: Region | null;
  year: number | null;
  quantity: number | null;
  quantityInferred: boolean;
  capacity: number | null;
  currency: Currency | null;
  price: number | null;
  source: string;
  tariffPercent: number | null;
  pricingMode: PricingMode | null;
  raw: string;
}

const CURRENCY_PATTERNS: { currency: Currency; pattern: RegExp }[] = [
  { currency: "USD", pattern: /(\d+(?:\.\d+)?)\s*(?:美元|美金|USD|US\$)/i },
  { currency: "USD", pattern: /(?:\$|＄)\s*(\d+(?:\.\d+)?)/ },
  { currency: "EUR", pattern: /(\d+(?:\.\d+)?)\s*(?:欧元|EUR)/i },
  { currency: "CHF", pattern: /(\d+(?:\.\d+)?)\s*(?:瑞士法郎|瑞郎|CHF)/i },
  { currency: "GBP", pattern: /(\d+(?:\.\d+)?)\s*(?:英镑|GBP)/i },
  { currency: "HKD", pattern: /(\d+(?:\.\d+)?)\s*(?:港币|港元|HKD)/i },
  { currency: "CNY", pattern: /(\d+(?:\.\d+)?)\s*(?:人民币|元|块钱|块|CNY|RMB)/i },
];

function normalizeUtterance(raw: string): string {
  return raw
    .replace(/[０-９]/g, (char) => String.fromCharCode(char.charCodeAt(0) - 0xfee0))
    .replace(/，/g, ",")
    .replace(/(?<=\d),(?=\d{3}\b)/g, "")
    .replace(/(\d+(?:\.\d+)?)\s*万/g, (_, amount: string) => String(Math.round(Number(amount) * 10000)))
    .replace(/([\u4e00-\u9fff])[ \t\u3000]+(?=[\u4e00-\u9fff])/g, "$1");
}

export function parseUtterance(raw: string): ParsedUtterance {
  const text = normalizeUtterance(raw).trim();
  const smokeCue = /抽一支|品吸一支|来一支|点一支|开一支|今天抽|想抽|要抽|来抽|抽一枝/.test(text);
  const stockCue = /新进|入库|海淘|下单/.test(text);
  const intent: ParsedUtterance["intent"] = smokeCue && !stockCue ? "smoke" : "inbound";
  const hit = matchSkin(text);
  const yearMatch = text.match(/(?:^|[^\d])(\d{2}|\d{4})\s*年/);
  let year: number | null = null;
  if (yearMatch) {
    const value = Number(yearMatch[1]);
    year = value < 100 ? (value <= 40 ? 2000 + value : 1900 + value) : value;
  }
  const quantityMatch = text.match(/(\d+)\s*支/);
  let quantity = quantityMatch ? Number(quantityMatch[1]) : null;
  if (quantity == null && !/关税/.test(text)) {
    const misread = text.match(/(?:^|[^\d])(\d{1,2})\s*%/);
    if (misread) {
      const value = Number(misread[1]);
      if (value >= 1 && value <= 50) quantity = value;
    }
  }
  let currency: Currency | null = null;
  let price: number | null = null;
  for (const item of CURRENCY_PATTERNS) {
    const found = text.match(item.pattern);
    if (found) {
      currency = item.currency;
      price = Number(found[1]);
      break;
    }
  }
  const sourceMatch = text.match(/(?:在|从)([^,。\n]{2,30}?)(?:买的|购买|买下|买了|入手|入的|买)/);
  let source = sourceMatch ? sourceMatch[1].trim() : "";
  if (!source && /LCDH/i.test(text)) {
    const place = text.match(/([\u4e00-\u9fff]{2,8})\s*LCDH/i);
    source = place ? `${place[1]} LCDH` : "LCDH";
  }
  if (!source && /海淘/.test(text)) source = "海淘";
  const tariffMatch = text.match(/关税\s*(\d+(?:\.\d+)?)\s*%/);
  const region: Region | null = hit
    ? hit.skin.region
    : /国产|中式/.test(text)
      ? "chinese"
      : /非古|多米尼加|尼加拉瓜|洪都拉斯/.test(text)
        ? "non-cuban"
        : /古巴/.test(text)
          ? "cuban"
          : null;
  const pricingMode: PricingMode | null =
    currency && currency !== "CNY" ? "import" : currency === "CNY" ? "domestic" : /海淘|关税/.test(text) ? "import" : null;
  const inferred = intent === "inbound" && quantity == null && /一盒|1盒/.test(text) && !!hit;
  return {
    intent,
    brand: hit?.skin.brand ?? "",
    model: hit ? (hit.modelHit ? hit.skin.model : hit.skin.defaultForBrand ? hit.skin.model : "") : "",
    skinId: hit?.skin.id ?? null,
    region,
    year,
    quantity: quantity ?? (inferred ? hit!.skin.capacity : null),
    quantityInferred: inferred,
    capacity: hit?.skin.capacity ?? null,
    currency,
    price,
    source,
    tariffPercent: tariffMatch ? Number(tariffMatch[1]) : null,
    pricingMode,
    raw: text,
  };
}

export function matchStock(boxes: Box[], parsed: ParsedUtterance): Box | null {
  let best: { box: Box; score: number } | null = null;
  for (const box of boxes) {
    if (box.quantity <= 0) continue;
    let score = 0;
    if (parsed.brand && (box.brand.includes(parsed.brand) || parsed.brand.includes(box.brand))) score += 4;
    if (parsed.model && (box.model.includes(parsed.model) || parsed.model.includes(box.model))) score += 5;
    if (parsed.year && box.year === parsed.year) score += 1;
    if (!parsed.brand && parsed.skinId && box.skinId === parsed.skinId) score += 4;
    if (score < 4) continue;
    if (!best || score > best.score || (score === best.score && box.quantity > best.box.quantity)) {
      best = { box, score };
    }
  }
  return best?.box ?? null;
}

export function emptyDraft(now = new Date()): Draft {
  return {
    brand: "",
    model: "",
    region: "cuban",
    year: "",
    quantity: "25",
    capacity: "25",
    purchaseDate: shanghaiYmd(now),
    source: "",
    pricingMode: "domestic",
    currency: "CNY",
    originalPrice: "",
    exchangeRate: String(FALLBACK_RATES.USD),
    rateSource: "fallback",
    rateNote: "离线参考汇率",
    tariffPercent: "50",
  };
}

export function draftFromBox(box: Box): Draft {
  return {
    brand: box.brand,
    model: box.model,
    region: box.region,
    year: box.year ? String(box.year) : "",
    quantity: String(box.quantity),
    capacity: String(box.capacity),
    purchaseDate: box.purchaseDate,
    source: box.source,
    pricingMode: box.pricingMode,
    currency: box.currency,
    originalPrice: String(box.originalPrice),
    exchangeRate: String(box.exchangeRate),
    rateSource: box.rateSource,
    rateNote: box.rateNote,
    tariffPercent: String(Math.round(box.tariffRate * 1000) / 10),
  };
}

export function draftFromParsed(parsed: ParsedUtterance, now = new Date()): Draft {
  const draft = emptyDraft(now);
  if (parsed.brand) draft.brand = parsed.brand;
  if (parsed.model) draft.model = parsed.model;
  if (parsed.region) draft.region = parsed.region;
  if (parsed.year) draft.year = String(parsed.year);
  if (parsed.capacity) draft.capacity = String(parsed.capacity);
  if (parsed.quantity) draft.quantity = String(parsed.quantity);
  if (parsed.source) draft.source = parsed.source;
  if (parsed.pricingMode) draft.pricingMode = parsed.pricingMode;
  if (parsed.currency) draft.currency = parsed.currency;
  if (parsed.price != null) draft.originalPrice = String(parsed.price);
  if (parsed.tariffPercent != null) draft.tariffPercent = String(parsed.tariffPercent);
  if (parsed.pricingMode === "import" && parsed.currency && parsed.currency !== "CNY") {
    draft.exchangeRate = String(FALLBACK_RATES[parsed.currency]);
    draft.rateSource = "fallback";
    draft.rateNote = "离线参考汇率";
  }
  return draft;
}

export function validateDraft(draft: Draft, mode: "create" | "edit"): string | null {
  if (!draft.brand.trim()) return "请填写品牌";
  if (!draft.model.trim()) return "请填写型号";
  if (draft.year.trim()) {
    const year = Number(draft.year);
    if (!Number.isInteger(year) || year < 1900 || year > 2100) return "年份看起来不对";
  }
  const price = Number(draft.originalPrice);
  if (!Number.isFinite(price) || price < 0) return "请填写总价";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.purchaseDate)) return "请选择购买日期";
  if (mode === "create") {
    const quantity = Number(draft.quantity);
    const capacity = Number(draft.capacity);
    if (!Number.isInteger(quantity) || quantity <= 0) return "数量需要是正整数";
    if (!Number.isInteger(capacity) || capacity <= 0) return "盒规需要是正整数";
    if (quantity > capacity) return "支数不能超过盒规";
    if (capacity > 50) return "单盒最多按 50 支排列";
  }
  if (draft.pricingMode === "import") {
    const rate = Number(draft.exchangeRate);
    const tariff = Number(draft.tariffPercent);
    if (!Number.isFinite(rate) || rate <= 0) return "请填写汇率";
    if (!Number.isFinite(tariff) || tariff < 0 || tariff > 300) return "关税率不合理";
  }
  return null;
}

export function skinForDraft(draft: Draft): Skin {
  const hit = matchSkin(`${draft.brand} ${draft.model}`);
  if (hit && (hit.skin.brand === draft.brand.trim() || hit.modelHit)) return hit.skin;
  return genericSkin(draft.region, draft.brand.trim(), draft.model.trim());
}

export function filterBoxes(
  boxes: Box[],
  options: { query: string; region: Region | "all"; hideEmpty: boolean },
): Box[] {
  const query = options.query.trim().toLowerCase();
  return boxes.filter((box) => {
    if (options.hideEmpty && box.quantity <= 0) return false;
    if (options.region !== "all" && box.region !== options.region) return false;
    if (!query) return true;
    const blob = `${box.brand} ${box.model} ${box.year ?? ""} ${box.source} ${REGION_LABEL[box.region]}`.toLowerCase();
    return blob.includes(query);
  });
}

export function totals(boxes: Box[]): { sticks: number; value: number } {
  return boxes.reduce(
    (sum, box) => ({
      sticks: sum.sticks + box.quantity,
      value: roundMoney(sum.value + box.quantity * box.unitCostCny),
    }),
    { sticks: 0, value: 0 },
  );
}

export type Grain = "day" | "week" | "month" | "year";

export interface Bucket {
  key: string;
  label: string;
  bought: number;
  boughtQty: number;
  smoked: number;
  smokedQty: number;
}

function mondayOf(ymd: string): string {
  const [year, month, day] = ymd.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  const weekday = date.getUTCDay();
  const diff = weekday === 0 ? 6 : weekday - 1;
  date.setUTCDate(date.getUTCDate() - diff);
  return date.toISOString().slice(0, 10);
}

function shiftYmd(ymd: string, days: number): string {
  const [year, month, day] = ymd.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return date.toISOString().slice(0, 10);
}

function shiftMonth(ymd: string, months: number): string {
  const [year, month] = ymd.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1 + months, 1));
  return date.toISOString().slice(0, 7);
}

export function bucketKey(iso: string, grain: Grain): string {
  const ymd = iso.length > 10 ? shanghaiYmd(new Date(iso)) : iso.slice(0, 10);
  if (grain === "day") return ymd;
  if (grain === "week") return mondayOf(ymd);
  if (grain === "month") return ymd.slice(0, 7);
  return ymd.slice(0, 4);
}

export function buildAnalytics(movements: Movement[], grain: Grain, now = new Date()): Bucket[] {
  const today = shanghaiYmd(now);
  const buckets: Bucket[] = [];
  if (grain === "day") {
    for (let i = 13; i >= 0; i -= 1) {
      const key = shiftYmd(today, -i);
      buckets.push({ key, label: `${Number(key.slice(5, 7))}/${Number(key.slice(8))}`, bought: 0, boughtQty: 0, smoked: 0, smokedQty: 0 });
    }
  } else if (grain === "week") {
    const start = mondayOf(today);
    for (let i = 11; i >= 0; i -= 1) {
      const key = shiftYmd(start, -7 * i);
      buckets.push({ key, label: `${Number(key.slice(5, 7))}/${Number(key.slice(8))}`, bought: 0, boughtQty: 0, smoked: 0, smokedQty: 0 });
    }
  } else if (grain === "month") {
    for (let i = 11; i >= 0; i -= 1) {
      const key = shiftMonth(today, -i);
      buckets.push({ key, label: key.replace("-", "."), bought: 0, boughtQty: 0, smoked: 0, smokedQty: 0 });
    }
  } else {
    const year = Number(today.slice(0, 4));
    for (let i = 4; i >= 0; i -= 1) {
      const key = String(year - i);
      buckets.push({ key, label: key, bought: 0, boughtQty: 0, smoked: 0, smokedQty: 0 });
    }
  }
  const index = new Map(buckets.map((bucket) => [bucket.key, bucket]));
  for (const movement of movements) {
    const bucket = index.get(bucketKey(movement.date, grain));
    if (!bucket) continue;
    if (movement.type === "in") {
      bucket.bought = roundMoney(bucket.bought + movement.amountCny);
      bucket.boughtQty += movement.quantity;
    } else if (movement.type === "smoke") {
      bucket.smoked = roundMoney(bucket.smoked + movement.amountCny);
      bucket.smokedQty += movement.quantity;
    }
  }
  return buckets;
}

export function periodTotals(buckets: Bucket[]): { bought: number; boughtQty: number; smoked: number; smokedQty: number } {
  return buckets.reduce(
    (sum, bucket) => ({
      bought: roundMoney(sum.bought + bucket.bought),
      boughtQty: sum.boughtQty + bucket.boughtQty,
      smoked: roundMoney(sum.smoked + bucket.smoked),
      smokedQty: sum.smokedQty + bucket.smokedQty,
    }),
    { bought: 0, boughtQty: 0, smoked: 0, smokedQty: 0 },
  );
}

function uid(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

interface SeedBox {
  id: string;
  skinId: string;
  year: number;
  lot: number;
  capacity: number;
  date: string;
  source: string;
  mode: PricingMode;
  currency: Currency;
  price: number;
  rate: number;
  smokes: { date: string; notes: string; rating: number }[];
}

const SEED_BOXES: SeedBox[] = [
  {
    id: "seed-cohiba",
    skinId: "cohiba-robusto",
    year: 2022,
    lot: 25,
    capacity: 25,
    date: "2026-06-12",
    source: "日内瓦 LCDH",
    mode: "import",
    currency: "CHF",
    price: 2680,
    rate: 8.1,
    smokes: [
      { date: "2026-11-02", notes: "奶油、雪松、皮革，中段咖啡和胡椒", rating: 5 },
      { date: "2026-12-01", notes: "奶油很明显，尾段有烘烤和香料", rating: 4 },
    ],
  },
  {
    id: "seed-monte",
    skinId: "monte-4",
    year: 2023,
    lot: 25,
    capacity: 25,
    date: "2026-11-13",
    source: "香港 LCDH",
    mode: "import",
    currency: "USD",
    price: 320,
    rate: 7.15,
    smokes: [{ date: "2026-11-28", notes: "咖啡和奶油，木质收尾", rating: 4 }],
  },
  {
    id: "seed-partagas",
    skinId: "partagas-d4",
    year: 2021,
    lot: 25,
    capacity: 25,
    date: "2025-08-01",
    source: "伦敦 LCDH",
    mode: "import",
    currency: "USD",
    price: 410,
    rate: 7.15,
    smokes: [
      { date: "2026-08-16", notes: "泥土、皮革、黑胡椒，和印象里一样", rating: 5 },
      { date: "2026-10-05", notes: "花香很重，还有薄荷糖", rating: 2 },
      { date: "2026-11-20", notes: "咖啡、可可、香料", rating: 4 },
    ],
  },
  {
    id: "seed-romeo",
    skinId: "romeo-wc",
    year: 2022,
    lot: 10,
    capacity: 10,
    date: "2026-09-01",
    source: "马德里 LCDH",
    mode: "import",
    currency: "EUR",
    price: 190,
    rate: 7.75,
    smokes: [
      { date: "2026-09-18", notes: "花香、奶油、雪松", rating: 5 },
      { date: "2026-11-11", notes: "茶香和坚果，尾段木质", rating: 4 },
    ],
  },
  {
    id: "seed-upmann",
    skinId: "upmann-m46",
    year: 2024,
    lot: 25,
    capacity: 25,
    date: "2026-01-15",
    source: "日内瓦 LCDH",
    mode: "import",
    currency: "GBP",
    price: 260,
    rate: 9.05,
    smokes: [],
  },
  {
    id: "seed-davidoff",
    skinId: "davidoff-wc",
    year: 2020,
    lot: 20,
    capacity: 20,
    date: "2024-11-01",
    source: "巴塞尔专柜",
    mode: "import",
    currency: "CHF",
    price: 1240,
    rate: 8.1,
    smokes: [
      { date: "2025-12-20", notes: "奶油、香草、雪松", rating: 5 },
      { date: "2026-07-08", notes: "咖啡和皮革，胡椒不多", rating: 4 },
    ],
  },
  {
    id: "seed-padron",
    skinId: "padron-1964",
    year: 2019,
    lot: 20,
    capacity: 20,
    date: "2026-03-18",
    source: "迈阿密零售商",
    mode: "import",
    currency: "USD",
    price: 620,
    rate: 7.15,
    smokes: [{ date: "2026-05-02", notes: "可可、咖啡、甜香料，很浓", rating: 5 }],
  },
  {
    id: "seed-opus",
    skinId: "opus-x",
    year: 2023,
    lot: 20,
    capacity: 20,
    date: "2025-12-01",
    source: "纽约烟店",
    mode: "import",
    currency: "USD",
    price: 980,
    rate: 7.15,
    smokes: [{ date: "2026-04-12", notes: "胡椒和雪松开场，中段可可", rating: 5 }],
  },
  {
    id: "seed-wall",
    skinId: "greatwall-132",
    year: 2024,
    lot: 10,
    capacity: 10,
    date: "2026-10-01",
    source: "上海烟草专柜",
    mode: "domestic",
    currency: "CNY",
    price: 1280,
    rate: 1,
    smokes: [
      { date: "2026-10-21", notes: "豆香、烘烤、坚果", rating: 4 },
      { date: "2026-11-25", notes: "咖啡和木质", rating: 4 },
    ],
  },
  {
    id: "seed-crane",
    skinId: "yellowcrane-snow",
    year: 2025,
    lot: 10,
    capacity: 10,
    date: "2026-12-01",
    source: "武汉专卖",
    mode: "domestic",
    currency: "CNY",
    price: 1680,
    rate: 1,
    smokes: [],
  },
  {
    id: "seed-taishan",
    skinId: "taishan-foguang",
    year: 2024,
    lot: 10,
    capacity: 10,
    date: "2026-07-20",
    source: "济南专柜",
    mode: "domestic",
    currency: "CNY",
    price: 760,
    rate: 1,
    smokes: [{ date: "2026-09-09", notes: "烘烤、坚果，尾段香料", rating: 4 }],
  },
  {
    id: "seed-edmundo",
    skinId: "monte-edmundo",
    year: 2022,
    lot: 4,
    capacity: 10,
    date: "2025-05-01",
    source: "海淘",
    mode: "import",
    currency: "USD",
    price: 180,
    rate: 7.15,
    smokes: [
      { date: "2025-06-02", notes: "咖啡、奶油、坚果", rating: 4 },
      { date: "2025-08-19", notes: "雪松和香料更清楚", rating: 4 },
      { date: "2026-01-08", notes: "皮革、烘烤、胡椒", rating: 5 },
      { date: "2026-02-14", notes: "尾段胡椒偏重", rating: 3 },
    ],
  },
];

export function createSeed(): VaultState {
  const boxes: Box[] = [];
  const movements: Movement[] = [];
  const tastings: Tasting[] = [];
  for (const spec of SEED_BOXES) {
    const skin = resolveSkin(spec.skinId, "cuban", "", "");
    const cost = landedCost({
      pricingMode: spec.mode,
      currency: spec.currency,
      originalPrice: spec.price,
      exchangeRate: spec.rate,
      tariffRate: spec.mode === "import" ? 0.5 : 0,
      quantity: spec.lot,
    });
    const box: Box = {
      id: spec.id,
      brand: skin.brand,
      model: skin.model,
      region: skin.region,
      year: spec.year,
      quantity: spec.lot,
      capacity: spec.capacity,
      lotQuantity: spec.lot,
      purchaseDate: spec.date,
      source: spec.source,
      pricingMode: spec.mode,
      currency: spec.currency,
      originalPrice: spec.price,
      exchangeRate: cost.exchangeRate,
      tariffRate: cost.tariffRate,
      rateSource: spec.mode === "import" ? "fallback" : "manual",
      rateNote: spec.mode === "import" ? "离线参考汇率" : "人民币标价",
      totalCny: cost.totalCny,
      unitCostCny: cost.unitCostCny,
      skinId: skin.id,
      createdAt: noonIso(spec.date),
    };
    boxes.push(box);
    movements.push({
      id: `${spec.id}-in`,
      type: "in",
      boxId: box.id,
      brand: box.brand,
      model: box.model,
      quantity: spec.lot,
      amountCny: cost.totalCny,
      date: noonIso(spec.date),
      origin: true,
    });
    for (const smoke of spec.smokes) {
      box.quantity -= 1;
      const amount = box.unitCostCny;
      movements.push({
        id: uid("smoke"),
        type: "smoke",
        boxId: box.id,
        brand: box.brand,
        model: box.model,
        quantity: 1,
        amountCny: amount,
        date: noonIso(smoke.date),
      });
      tastings.push({
        id: uid("taste"),
        boxId: box.id,
        brand: box.brand,
        model: box.model,
        region: box.region,
        smokedAt: noonIso(smoke.date),
        quantity: 1,
        unitCostCny: amount,
        amountCny: amount,
        rating: smoke.rating,
        notes: smoke.notes,
        durationMin: null,
        pace: null,
        progress: 1,
        match: compareFlavors(smoke.notes, skin, 1),
        via: "session",
      });
    }
  }
  return {
    boxes,
    movements,
    tastings: tastings.sort((a, b) => b.smokedAt.localeCompare(a.smokedAt)),
    climate: { temp: 19, rh: 69 },
    hideEmpty: false,
    hintDismissed: false,
  };
}

export function boxFromDraft(draft: Draft, id: string, previous?: Box): Box {
  const quantity = previous ? previous.lotQuantity : Number(draft.quantity);
  const capacity = previous ? Math.max(previous.capacity, previous.quantity) : Number(draft.capacity);
  const cost = landedCost({
    pricingMode: draft.pricingMode,
    currency: draft.pricingMode === "domestic" ? "CNY" : draft.currency,
    originalPrice: Number(draft.originalPrice),
    exchangeRate: Number(draft.exchangeRate),
    tariffRate: Number(draft.tariffPercent) / 100,
    quantity,
  });
  const skin = skinForDraft(draft);
  return {
    id,
    brand: draft.brand.trim(),
    model: draft.model.trim(),
    region: draft.region,
    year: draft.year.trim() ? Number(draft.year) : null,
    quantity: previous ? previous.quantity : Number(draft.quantity),
    capacity: previous ? previous.capacity : capacity,
    lotQuantity: quantity,
    purchaseDate: draft.purchaseDate,
    source: draft.source.trim(),
    pricingMode: draft.pricingMode,
    currency: draft.pricingMode === "domestic" ? "CNY" : draft.currency,
    originalPrice: Number(draft.originalPrice),
    exchangeRate: cost.exchangeRate,
    tariffRate: cost.tariffRate,
    rateSource: draft.pricingMode === "domestic" ? "manual" : draft.rateSource,
    rateNote: draft.pricingMode === "domestic" ? "人民币标价" : draft.rateNote,
    totalCny: cost.totalCny,
    unitCostCny: cost.unitCostCny,
    skinId: skin.id,
    createdAt: previous?.createdAt ?? new Date().toISOString(),
  };
}
