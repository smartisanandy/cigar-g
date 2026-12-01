import { agingLabel, compareFlavors, createSeed, landedCost, parseUtterance } from "../src/model.ts";
import { resolveSkin } from "../src/catalog.ts";

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

const domestic = landedCost({
  pricingMode: "domestic",
  currency: "CNY",
  originalPrice: 16800,
  exchangeRate: 7.2,
  tariffRate: 0.5,
  quantity: 25,
});
assert(domestic.totalCny === 16800, `domestic total ${domestic.totalCny}`);
assert(domestic.unitCostCny === 672, `domestic unit ${domestic.unitCostCny}`);
assert(domestic.tariffRate === 0, "domestic ignores tariff");

const imported = landedCost({
  pricingMode: "import",
  currency: "USD",
  originalPrice: 1450,
  exchangeRate: 7.2,
  tariffRate: 0.5,
  quantity: 25,
});
assert(imported.totalCny === 15660, `import total ${imported.totalCny}`);
assert(imported.exchangeRate === 7.2, "keeps rate");

const now = new Date("2026-12-01T12:00:00+08:00");
assert(agingLabel("2026-12-01", now) === "今日入库", agingLabel("2026-12-01", now));
assert(agingLabel("2026-11-13", now) === "已入库 18 天", agingLabel("2026-11-13", now));
assert(agingLabel("2026-07-20", now) === "已养护 4 个月", agingLabel("2026-07-20", now));
assert(agingLabel("2025-08-01", now) === "已陈年 1 年 4 个月", agingLabel("2025-08-01", now));
assert(agingLabel("2025-12-01", now) === "已陈年 1 年", agingLabel("2025-12-01", now));

const inbound = parseUtterance("新进一盒 22 年高希霸罗布图，25 支，16800 元，在日内瓦 LCDH 买的");
assert(inbound.intent === "inbound", inbound.intent);
assert(inbound.brand === "高希霸" && inbound.model === "罗布图", `${inbound.brand} ${inbound.model}`);
assert(inbound.year === 2022, String(inbound.year));
assert(inbound.quantity === 25 && inbound.quantityInferred === false, "qty");
assert(inbound.currency === "CNY" && inbound.price === 16800, "price");
assert(inbound.pricingMode === "domestic", "mode");
assert(inbound.source === "日内瓦 LCDH", inbound.source);

const haul = parseUtterance("海淘一盒花了 1450 美元");
assert(haul.intent === "inbound", "haul intent");
assert(haul.currency === "USD" && haul.price === 1450, "haul price");
assert(haul.pricingMode === "import", "haul mode");
assert(haul.source === "海淘", haul.source);
assert(haul.quantity == null, "haul qty should be confirmed");

const ocr = parseUtterance("高 希 柑 罗布 图\n25%\n\n16800 元\n\n日 内 瓦 LCDH");
assert(ocr.brand === "高希霸" && ocr.model === "罗布图", `${ocr.brand} ${ocr.model}`);
assert(ocr.quantity === 25 && ocr.price === 16800 && ocr.currency === "CNY", "ocr fields");
assert(ocr.source === "日内瓦 LCDH", ocr.source);

const smoke = parseUtterance("今天抽一支高希霸罗布图");
assert(smoke.intent === "smoke", smoke.intent);
assert(smoke.brand === "高希霸" && smoke.model === "罗布图", "smoke target");

const cohiba = resolveSkin("cohiba-robusto", "cuban", "高希霸", "罗布图");
const aligned = compareFlavors("奶油、雪松、皮革，中段咖啡和胡椒", cohiba, 1);
assert(aligned.verdict === "高度一致", aligned.verdict + aligned.percent);
assert(aligned.resonance.includes("奶油") && aligned.resonance.includes("胡椒"), aligned.resonance.join(","));

const partagas = resolveSkin("partagas-d4", "cuban", "帕特加斯", "Serie D No.4");
const off = compareFlavors("花香很重，还有薄荷糖", partagas, 1);
assert(off.verdict === "偏差较大", off.verdict);
assert(off.unique.includes("花香") && off.unique.includes("薄荷糖"), off.unique.join(","));

const early = compareFlavors("奶油和雪松", cohiba, 0.2);
assert(early.covered === "至前段", early.covered);
assert(!early.missed.includes("胡椒"), "later flavors should not count as missed");

const vault = createSeed();
assert(vault.boxes.length === 12, "seed boxes");
assert(vault.boxes.some((box) => box.quantity === 0), "empty box");
assert(vault.climate.temp === 19 && vault.climate.rh === 69, "climate");
for (const box of vault.boxes) {
  const inboundQty = vault.movements.filter((item) => item.boxId === box.id && item.type === "in").reduce((sum, item) => sum + item.quantity, 0);
  const outQty = vault.movements.filter((item) => item.boxId === box.id && item.type !== "in").reduce((sum, item) => sum + item.quantity, 0);
  assert(box.quantity === inboundQty - outQty, `${box.id} stock`);
  assert(box.quantity <= box.capacity, `${box.id} capacity`);
}
const smoked = vault.movements.filter((item) => item.type === "smoke").reduce((sum, item) => sum + item.quantity, 0);
const journal = vault.tastings.reduce((sum, item) => sum + item.quantity, 0);
assert(smoked === journal && smoked > 0, "journal matches consumption");

console.log("check ok", { sticks: vault.boxes.reduce((sum, box) => sum + box.quantity, 0), tastings: vault.tastings.length });
