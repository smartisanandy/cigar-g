import { useMemo, useState } from "react";
import { agingLabel, ageDays, buildAnalytics, formatCnDate, formatCny, MOVE_LABEL, periodTotals, type Grain } from "../model";
import { useVault } from "../store";

const GRAINS: { id: Grain; label: string }[] = [
  { id: "day", label: "日" },
  { id: "week", label: "周" },
  { id: "month", label: "月" },
  { id: "year", label: "年" },
];

export function Analytics({
  onResetSeed,
  onResetEmpty,
}: {
  onResetSeed: () => void;
  onResetEmpty: () => void;
}) {
  const { state } = useVault();
  const [grain, setGrain] = useState<Grain>("month");
  const buckets = useMemo(() => buildAnalytics(state.movements, grain), [state.movements, grain]);
  const totals = periodTotals(buckets);
  const max = Math.max(1, ...buckets.map((bucket) => Math.max(bucket.bought, bucket.smoked)));
  const aging = state.boxes
    .filter((box) => box.quantity > 0)
    .map((box) => ({ box, days: ageDays(box.purchaseDate), label: agingLabel(box.purchaseDate) }))
    .sort((a, b) => b.days - a.days);
  const recent = [...state.movements].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);

  return (
    <div className="analytics" data-testid="analytics">
      <div className="segment" role="tablist" aria-label="时间维度">
        {GRAINS.map((item) => (
          <button type="button" key={item.id} role="tab" aria-selected={grain === item.id} className={grain === item.id ? "on" : ""} onClick={() => setGrain(item.id)}>
            {item.label}
          </button>
        ))}
      </div>
      <div className="stat-grid">
        <article>
          <span>买了多少钱</span>
          <strong>{formatCny(totals.bought)}</strong>
          <em>{totals.boughtQty} 支入库</em>
        </article>
        <article>
          <span>抽了多少钱</span>
          <strong>{formatCny(totals.smoked)}</strong>
          <em>{totals.smokedQty} 支品吸</em>
        </article>
      </div>
      <div className="chart" data-testid="chart">
        <div className="legend">
          <i className="buy" /> 购入
          <i className="burn" /> 品吸
        </div>
        <div className="bars">
          {buckets.map((bucket) => (
            <div className="bar-col" key={bucket.key}>
              <div className="bar-pair">
                <span className="bar buy" style={{ height: `${Math.max(bucket.bought ? 4 : 0, (bucket.bought / max) * 100)}%` }} />
                <span className="bar burn" style={{ height: `${Math.max(bucket.smoked ? 4 : 0, (bucket.smoked / max) * 100)}%` }} />
              </div>
              <small>{bucket.label}</small>
            </div>
          ))}
        </div>
      </div>
      <section>
        <h3>养护清单</h3>
        {aging.length === 0 ? <p className="empty-copy">在库的盒子会出现在这里，按陈年从长到短排。</p> : null}
        <ul className="aging" data-testid="aging">
          {aging.map(({ box, label }) => (
            <li key={box.id}>
              <span>
                <strong>
                  {box.brand} {box.model}
                </strong>
                <small>
                  {box.quantity} 支 · 单支 {formatCny(box.unitCostCny)}
                </small>
              </span>
              <em>{label}</em>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h3>最近进出</h3>
        <ul className="ledger">
          {recent.map((item) => (
            <li key={item.id}>
              <span>
                {MOVE_LABEL[item.type]} · {item.brand} {item.model} · {item.quantity} 支
              </span>
              <em>
                {formatCny(item.amountCny)} · {formatCnDate(item.date)}
              </em>
            </li>
          ))}
        </ul>
      </section>
      <section className="danger-zone">
        <h3>柜子数据</h3>
        <p className="hint">库存、日记和分析都保存在这台浏览器里。恢复示例会覆盖当前柜子。</p>
        <div className="inline-actions">
          <button type="button" onClick={onResetSeed}>
            恢复示例柜
          </button>
          <button type="button" onClick={onResetEmpty}>
            清空全部
          </button>
        </div>
      </section>
    </div>
  );
}
