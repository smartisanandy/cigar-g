import { useState } from "react";
import { formatCnDate, formatCny, PACE_LABEL, REGION_LABEL } from "../model";
import { useVault } from "../store";

export function Diary() {
  const { state } = useVault();
  const [openId, setOpenId] = useState<string | null>(state.tastings[0]?.id ?? null);
  if (!state.tastings.length) {
    return <p className="empty-copy">还没有品吸日记。抽完一支，评价会留在这里。</p>;
  }
  return (
    <div className="diary" data-testid="diary">
      {state.tastings.map((tasting) => {
        const open = openId === tasting.id;
        return (
          <article key={tasting.id} className={open ? "open" : ""}>
            <button type="button" onClick={() => setOpenId(open ? null : tasting.id)}>
              <span>
                <strong>
                  {tasting.brand} {tasting.model}
                </strong>
                <small>
                  {formatCnDate(tasting.smokedAt)} · {REGION_LABEL[tasting.region]} · {tasting.quantity} 支 · {formatCny(tasting.amountCny)}
                </small>
              </span>
              <em>{tasting.rating ? "★".repeat(tasting.rating) + "☆".repeat(5 - tasting.rating) : "未评分"}</em>
            </button>
            {open ? (
              <div className="diary-body">
                <p>{tasting.notes || "这次没有写下风味。"}</p>
                <p className="hint">
                  {tasting.via === "session" ? "品吸模拟" : "手动出库"}
                  {tasting.durationMin ? ` · 预计 ${tasting.durationMin} 分钟` : ""}
                  {tasting.pace ? ` · ${PACE_LABEL[tasting.pace]}` : ""}
                  {tasting.progress != null ? ` · 燃烧 ${Math.round(tasting.progress * 100)}%` : ""}
                </p>
                {tasting.match ? <MatchCard match={tasting.match} /> : null}
              </div>
            ) : null}
          </article>
        );
      })}
    </div>
  );
}

export function MatchCard({
  match,
}: {
  match: {
    percent: number;
    verdict: string;
    resonance: string[];
    unique: string[];
    missed: string[];
    official: boolean;
    covered: string;
  };
}) {
  return (
    <div className="match" data-testid="match-card">
      <header>
        <strong>{match.verdict}</strong>
        <em>{match.percent}%</em>
      </header>
      <p className="hint">
        {match.official ? "对照官方前、中、尾段" : "这款还没有官方分段档案，对照的是产区常见风味"} · 燃烧{match.covered}
        {match.covered !== "全程" ? "，还没烧到的段落不记入未感知" : ""}
      </p>
      <MatchRow title="共鸣风味" items={match.resonance} empty="这次没有和档案重合的风味" />
      <MatchRow title="个人独特感受" items={match.unique} empty="没有档案之外的感受" />
      <MatchRow title={match.official ? "官方提及未感知" : "参考风味未感知"} items={match.missed} empty="档案里的风味都尝到了" />
    </div>
  );
}

function MatchRow({ title, items, empty }: { title: string; items: string[]; empty: string }) {
  return (
    <p>
      <b>{title}</b>
      {items.length ? items.map((item) => <span key={item}>{item}</span>) : <i>{empty}</i>}
    </p>
  );
}
