import { useEffect, useState } from "react";
import { SKINS } from "../catalog";
import { emptyDraft, fetchRate, formatCny, landedCost, skinForDraft, validateDraft } from "../model";
import type { Currency, Draft, PricingMode, Region } from "../types";
import { LidFace } from "./art";
import { prepareImage, recognizeImage } from "../ocr";

const CURRENCIES: { id: Currency; label: string }[] = [
  { id: "USD", label: "美元 USD" },
  { id: "EUR", label: "欧元 EUR" },
  { id: "CHF", label: "瑞士法郎 CHF" },
  { id: "GBP", label: "英镑 GBP" },
  { id: "HKD", label: "港币 HKD" },
];

export function BoxForm({
  initial,
  mode,
  image,
  ocrRaw,
  note,
  basis,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial?: Draft;
  mode: "create" | "edit";
  image?: string;
  ocrRaw?: string;
  note?: string;
  basis?: number;
  submitLabel: string;
  onSubmit: (draft: Draft) => void;
  onCancel?: () => void;
}) {
  const [draft, setDraft] = useState<Draft>(initial ?? emptyDraft());
  const [rateTouched, setRateTouched] = useState(mode === "edit");
  const [error, setError] = useState<string | null>(null);
  const [showRaw, setShowRaw] = useState(false);

  useEffect(() => {
    if (draft.pricingMode !== "import" || rateTouched) return;
    const controller = new AbortController();
    void fetchRate(draft.currency, draft.purchaseDate, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setDraft((current) => ({ ...current, exchangeRate: String(result.rate), rateSource: result.source, rateNote: result.note }));
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [draft.pricingMode, draft.currency, draft.purchaseDate, rateTouched]);

  const price = Number(draft.originalPrice);
  const lotQuantity = basis && basis > 0 ? basis : Number(draft.quantity);
  const preview =
    Number.isFinite(price) && price >= 0 && lotQuantity > 0
      ? landedCost({
          pricingMode: draft.pricingMode,
          currency: draft.pricingMode === "domestic" ? "CNY" : draft.currency,
          originalPrice: price,
          exchangeRate: Number(draft.exchangeRate) || 0,
          tariffRate: Number(draft.tariffPercent) / 100 || 0,
          quantity: lotQuantity,
        })
      : null;
  const skin = skinForDraft(draft);

  function patch(partial: Partial<Draft>) {
    setDraft((current) => ({ ...current, ...partial }));
  }

  return (
    <form
      className="box-form"
      data-testid="box-form"
      onSubmit={(event) => {
        event.preventDefault();
        const message = validateDraft(draft, mode);
        if (message) {
          setError(message);
          return;
        }
        setError(null);
        onSubmit(draft);
      }}
    >
      {image ? <img className="ocr-preview" src={image} alt="订单截图" /> : null}
      {note ? <p className="hint">{note}</p> : null}
      <div className="form-hero">
        <LidFace skin={skin} />
        <p className="hint">{skin.official ? "已按品牌型号匹配盒面与官方风味。" : "未匹配到已知盒面，先用木盒，风味按产区参考。"}</p>
      </div>
      <label>
        品牌
        <input list="brand-list" value={draft.brand} onChange={(event) => patch({ brand: event.target.value })} data-testid="field-brand" />
      </label>
      <datalist id="brand-list">
        {[...new Set(SKINS.map((item) => item.brand))].map((brand) => (
          <option key={brand} value={brand} />
        ))}
      </datalist>
      <label>
        型号
        <input value={draft.model} onChange={(event) => patch({ model: event.target.value })} data-testid="field-model" />
      </label>
      <label>
        分区
        <select value={draft.region} onChange={(event) => patch({ region: event.target.value as Region })}>
          <option value="cuban">古巴</option>
          <option value="non-cuban">非古</option>
          <option value="chinese">国产</option>
        </select>
      </label>
      <label>
        年份
        <input inputMode="numeric" value={draft.year} onChange={(event) => patch({ year: event.target.value })} placeholder="例如 2022" />
      </label>
      {mode === "create" ? (
        <>
          <label>
            数量（支）
            <input inputMode="numeric" value={draft.quantity} onChange={(event) => patch({ quantity: event.target.value })} data-testid="field-qty" />
          </label>
          <label>
            盒规
            <input inputMode="numeric" value={draft.capacity} onChange={(event) => patch({ capacity: event.target.value })} data-testid="field-capacity" />
          </label>
          <div className="chips">
            {[10, 12, 20, 25, 50].map((value) => (
              <button type="button" key={value} className={draft.capacity === String(value) ? "on" : ""} onClick={() => patch({ capacity: String(value) })}>
                {value} 支
              </button>
            ))}
          </div>
        </>
      ) : (
        <p className="hint">当前库存用盒上的 +1 / -1 和出库调整。这里改的是购入资料；改价只影响盒内剩余的单支成本，已记过的品吸保持原成本。</p>
      )}
      <label>
        购买日期
        <input type="date" value={draft.purchaseDate} onChange={(event) => patch({ purchaseDate: event.target.value })} />
      </label>
      <label>
        购买来源
        <input value={draft.source} onChange={(event) => patch({ source: event.target.value })} placeholder="日内瓦 LCDH、专柜、朋友" data-testid="field-source" />
      </label>
      <label>
        计价模式
        <select
          value={draft.pricingMode}
          data-testid="field-mode"
          onChange={(event) => {
            const pricingMode = event.target.value as PricingMode;
            patch({
              pricingMode,
              currency: pricingMode === "domestic" ? "CNY" : draft.currency === "CNY" ? "USD" : draft.currency,
            });
            setRateTouched(false);
          }}
        >
          <option value="domestic">国内直购（人民币）</option>
          <option value="import">海淘外币（含关税）</option>
        </select>
      </label>
      {draft.pricingMode === "import" ? (
        <>
          <label>
            币种
            <select
              value={draft.currency}
              data-testid="field-currency"
              onChange={(event) => {
                patch({ currency: event.target.value as Currency });
                setRateTouched(false);
              }}
            >
              {CURRENCIES.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            外币总价
            <input inputMode="decimal" value={draft.originalPrice} onChange={(event) => patch({ originalPrice: event.target.value })} data-testid="field-price" />
          </label>
          <label>
            购买时汇率（兑人民币）
            <input
              inputMode="decimal"
              value={draft.exchangeRate}
              data-testid="field-rate"
              onChange={(event) => {
                setRateTouched(true);
                patch({ exchangeRate: event.target.value, rateSource: "manual", rateNote: "手动汇率" });
              }}
            />
          </label>
          <button
            type="button"
            onClick={() => {
              setRateTouched(false);
            }}
          >
            按购买日重新获取
          </button>
          <p className="hint">
            {draft.rateNote}。最终人民币 = 外币总价 × 汇率 × (1 + 关税率)。
          </p>
          <label>
            关税率 %
            <input
              inputMode="decimal"
              value={draft.tariffPercent}
              data-testid="field-tariff"
              onChange={(event) => patch({ tariffPercent: event.target.value })}
            />
          </label>
        </>
      ) : (
        <label>
          人民币总价
          <input inputMode="decimal" value={draft.originalPrice} onChange={(event) => patch({ originalPrice: event.target.value })} data-testid="field-price" />
        </label>
      )}
      <div className="invoice" data-testid="invoice">
        {preview ? (
          <>
            <strong>{formatCny(preview.totalCny)}</strong>
            <span>单支 {formatCny(preview.unitCostCny)}</span>
            {draft.pricingMode === "import" ? (
              <small>
                {draft.currency} {draft.originalPrice || 0} × {draft.exchangeRate || "—"} × (1+{draft.tariffPercent || 0}%)
              </small>
            ) : (
              <small>国内直购，不走汇率和关税。</small>
            )}
          </>
        ) : (
          <span>填好价格后这里会算出人民币总价和单支成本。</span>
        )}
      </div>
      {ocrRaw ? (
        <button type="button" className="textish" onClick={() => setShowRaw((value) => !value)}>
          {showRaw ? "收起识别原文" : "查看识别原文"}
        </button>
      ) : null}
      {showRaw ? <pre className="raw">{ocrRaw}</pre> : null}
      {error ? <p className="error">{error}</p> : null}
      <div className="ritual-actions">
        {onCancel ? (
          <button type="button" className="ghost" onClick={onCancel}>
            取消
          </button>
        ) : null}
        <button type="submit" className="gold" data-testid="submit-box">
          {submitLabel}
        </button>
      </div>
    </form>
  );
}

export function OcrPicker({
  onResult,
}: {
  onResult: (result: { text: string; image: string; error?: string }) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <label className="ocr-btn">
      {busy ? "正在识别截图…" : "订单截图识别"}
      <input
        type="file"
        accept="image/*"
        data-testid="ocr-input"
        disabled={busy}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) return;
          setBusy(true);
          setError(null);
          void (async () => {
            try {
              const image = await prepareImage(file);
              const text = await recognizeImage(image.blob);
              onResult({ text, image: image.url });
            } catch (caught) {
              const imageUrl = URL.createObjectURL(file);
              const message = caught instanceof Error ? caught.message : "识别失败";
              setError(`${message}。截图已打开，请对照手动填写。`);
              onResult({ text: "", image: imageUrl, error: message });
            } finally {
              setBusy(false);
            }
          })();
        }}
      />
      {error ? <small>{error}</small> : null}
    </label>
  );
}
