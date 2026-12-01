import { useEffect, useRef, useState } from "react";
import { gridShape, resolveSkin } from "../catalog";
import { agingLabel, formatCny, priceBreakdown, REGION_LABEL } from "../model";
import { useVault } from "../store";
import { CigarStick, LidFace } from "./art";

export function Ritual({
  boxId,
  autoTake,
  onClose,
  onStart,
  onEdit,
  onOutbound,
}: {
  boxId: string;
  autoTake: boolean;
  onClose: () => void;
  onStart: () => void;
  onEdit: () => void;
  onOutbound: () => void;
}) {
  const { state, dispatch } = useVault();
  const box = state.boxes.find((item) => item.id === boxId);
  const [opened, setOpened] = useState(false);
  const [held, setHeld] = useState<number | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [armed, setArmed] = useState(autoTake);
  const startRef = useRef(onStart);
  startRef.current = onStart;

  useEffect(() => {
    const timer = window.setTimeout(() => setOpened(true), 560);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!opened || !armed || !box || box.quantity < 1) return;
    setHeld(0);
    const timer = window.setTimeout(() => startRef.current(), 1400);
    return () => window.clearTimeout(timer);
  }, [opened, armed, box]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (!box) return null;
  const skin = resolveSkin(box.skinId, box.region, box.brand, box.model);
  const [cols] = gridShape(box.capacity);
  const slots = Array.from({ length: box.capacity }, (_, index) => index < box.quantity);

  function putBack() {
    setArmed(false);
    setHeld(null);
    setLeaving(true);
    window.setTimeout(onClose, 900);
  }

  return (
    <div className={`ritual ${leaving ? "is-leaving" : ""}`} role="dialog" aria-modal="true" aria-label="开盒" data-testid="ritual">
      <header className="ritual-bar">
        <button type="button" onClick={putBack}>
          关闭
        </button>
        <div>
          <h2>
            {box.brand} {box.model}
          </h2>
          <p>
            {REGION_LABEL[box.region]}
            {box.year ? ` · ${box.year}` : ""} · {agingLabel(box.purchaseDate)} · 余 {box.quantity}/{box.capacity}
          </p>
        </div>
      </header>
      <div className="scene" data-testid="box-scene">
        <div className={`box3d ${opened && !leaving ? "is-open" : ""}`}>
          <div className="lid3d">
            <LidFace skin={skin} />
            <div className="lid-cedar">西班牙雪松</div>
          </div>
          <div className="base3d">
            <i className="hinge left" />
            <i className="hinge right" />
            <i className="ribbon" style={{ background: skin.ribbon }} />
            <div className="cavity" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }} data-count={box.quantity}>
              {slots.map((filled, index) =>
                filled ? (
                  <button
                    key={index}
                    type="button"
                    className="slot"
                    onClick={() => setHeld(index)}
                    aria-label={`取出第 ${index + 1} 支`}
                    data-testid="cigar-slot"
                  >
                    <CigarStick skin={skin} lifted={held === index} />
                  </button>
                ) : (
                  <span key={index} className="slot ghost" />
                ),
              )}
            </div>
          </div>
        </div>
      </div>
      {held != null ? (
        <div className="hero" data-testid="hero-cigar">
          <CigarStick skin={skin} />
          <p>已从盒中取出。可以放回去，或开始品吸。</p>
        </div>
      ) : (
        <p className="hint center">{box.quantity > 0 ? "点一支雪茄，把它从雪松盒里取出。" : "这盒已经空了。"}</p>
      )}
      {armed && held != null ? <p className="hint center">语音已匹配到这盒，即将进入品吸。</p> : null}
      <div className="ritual-actions">
        <button type="button" className="ghost" onClick={putBack} data-testid="put-back">
          放回盒子
        </button>
        <button type="button" className="gold" disabled={held == null || box.quantity < 1} onClick={onStart} data-testid="start-session">
          开始品吸
        </button>
      </div>
      <div className="ritual-meta">
        <p>{priceBreakdown(box)}</p>
        <p className="rate-note">
          {box.rateNote} · 剩余估值 {formatCny(Math.round(box.quantity * box.unitCostCny * 100) / 100)}
        </p>
        <div className="inline-actions">
          <button type="button" onClick={() => dispatch({ type: "adjust", id: box.id, delta: -1 })} disabled={box.quantity <= 0}>
            -1
          </button>
          <span>数量修正</span>
          <button type="button" onClick={() => dispatch({ type: "adjust", id: box.id, delta: 1 })} disabled={box.quantity >= 50}>
            +1
          </button>
          <button type="button" onClick={onOutbound}>
            出库
          </button>
          <button type="button" onClick={onEdit}>
            编辑
          </button>
        </div>
        <p className="hint">数量修正只改库存，不记入购买或品吸。实际拿走请走出库。</p>
      </div>
    </div>
  );
}
