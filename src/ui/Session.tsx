import { useEffect, useRef, useState } from "react";
import { resolveSkin } from "../catalog";
import { compareFlavors, formatCny, PACE_LABEL } from "../model";
import { useVault } from "../store";
import type { FlavorMatch, Pace } from "../types";
import { LidFace } from "./art";
import { MatchCard } from "./Diary";
import { createSim, draw, knockAsh, step, type Sim } from "./smoke";

const SPEEDS = [1, 2, 4, 8, 30] as const;

export function Session({ boxId, onClose }: { boxId: string; onClose: () => void }) {
  const { state, dispatch } = useVault();
  const box = state.boxes.find((item) => item.id === boxId);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<Sim>(createSim());
  const pausedRef = useRef(false);
  const speedRef = useRef(1);
  const durationRef = useRef(45);
  const paceRef = useRef<Pace>("medium");
  const litRef = useRef(false);
  const doneRef = useRef(false);
  const openingQty = useRef(box?.quantity ?? 0);
  const [phase, setPhase] = useState<"setup" | "burning" | "ceremony" | "saved">("setup");
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const [duration, setDuration] = useState(45);
  const [pace, setPace] = useState<Pace>("medium");
  const [progress, setProgress] = useState(0);
  const [confirm, setConfirm] = useState<"abort" | "end" | null>(null);
  const [rating, setRating] = useState(0);
  const [notes, setNotes] = useState("");
  const [listening, setListening] = useState(false);
  const [saved, setSaved] = useState<FlavorMatch | null>(null);
  const speechRef = useRef<SpeechRec | null>(null);

  useEffect(() => {
    pausedRef.current = paused;
    speedRef.current = speed;
    durationRef.current = duration;
    paceRef.current = pace;
  }, [paused, speed, duration, pace]);

  useEffect(() => {
    if (phase === "ceremony" || phase === "saved") return;
    const canvas = canvasRef.current;
    if (!canvas || !box) return;
    const skin = resolveSkin(box.skinId, box.region, box.brand, box.model);
    const look = { wrapper: skin.wrapper, band: skin.band, bandText: skin.bandText };
    let frame = 0;
    let last = performance.now();
    let lastUi = 0;
    const loop = (now: number) => {
      const ctx = canvas.getContext("2d");
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const width = Math.max(1, Math.floor(rect.width * dpr));
      const height = Math.max(1, Math.floor(rect.height * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      if (ctx && rect.width > 0) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const dt = Math.min(50, now - last);
        const finished = step(
          simRef.current,
          dt,
          now,
          rect.width,
          rect.height,
          durationRef.current,
          paceRef.current,
          speedRef.current,
          pausedRef.current || !litRef.current,
        );
        last = now;
        draw(ctx, rect.width, rect.height, simRef.current, look, now);
        if (now - lastUi > 180) {
          lastUi = now;
          setProgress(simRef.current.progress);
        }
        if (finished && !doneRef.current) {
          doneRef.current = true;
          setProgress(1);
          setPhase("ceremony");
        }
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [phase, box]);

  useEffect(() => {
    if (phase !== "burning") return;
    let released = false;
    let sentinel: WakeLockSentinel | null = null;
    const acquire = async () => {
      try {
        sentinel = await navigator.wakeLock.request("screen");
      } catch {
        sentinel = null;
      }
    };
    void acquire();
    const onVisible = () => {
      if (document.visibilityState === "visible") void acquire();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      released = true;
      document.removeEventListener("visibilitychange", onVisible);
      if (!released) void sentinel?.release();
      void sentinel?.release();
    };
  }, [phase]);

  useEffect(() => () => speechRef.current?.stop(), []);

  if (!box) return null;
  const skin = resolveSkin(box.skinId, box.region, box.brand, box.model);
  const thirdIndex = progress < 0.33 ? 0 : progress < 0.66 ? 1 : 2;
  const remainSec = Math.max(0, Math.round(((1 - progress) * duration * 60) / speed));
  const remain = `${Math.floor(remainSec / 60)}:${String(remainSec % 60).padStart(2, "0")}`;

  function light() {
    if (box && box.quantity < 1) return;
    simRef.current.lit = true;
    litRef.current = true;
    setPhase("burning");
  }

  function dictate() {
    const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Ctor) return;
    const rec = new Ctor();
    speechRef.current = rec;
    rec.lang = "zh-CN";
    rec.interimResults = true;
    rec.continuous = false;
    rec.onresult = (event) => {
      let text = "";
      for (let i = 0; i < event.results.length; i += 1) text += event.results[i][0]?.transcript ?? "";
      setNotes(text);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    setListening(true);
    rec.start();
  }

  function save() {
    if (!box || box.quantity < 1) return;
    const match = compareFlavors(notes, skin, simRef.current.progress || progress);
    dispatch({
      type: "taste",
      payload: {
        boxId: box.id,
        quantity: 1,
        notes,
        rating: rating || null,
        durationMin: duration,
        pace,
        progress: simRef.current.progress || progress,
        via: "session",
      },
    });
    setSaved(match);
    setPhase("saved");
  }

  return (
    <div className="session" data-testid="session">
      <header className="ritual-bar">
        <button type="button" onClick={() => (phase === "burning" ? setConfirm("abort") : onClose())}>
          {phase === "burning" ? "放弃" : "返回"}
        </button>
        <div>
          <h2>
            {box.brand} {box.model}
          </h2>
          <p>{phase === "burning" ? `${PACE_LABEL[pace]} · ${speed}× · 剩余 ${remain}` : "点火前先定好时长和节奏"}</p>
        </div>
      </header>
      {phase === "setup" || phase === "burning" ? (
        <>
          <div className="stage-wrap">
            <canvas
              ref={canvasRef}
              className="stage"
              data-testid="smoke-stage"
              aria-label="品吸中的雪茄与烟灰缸"
              onClick={() => {
                const canvas = canvasRef.current;
                if (!canvas) return;
                const rect = canvas.getBoundingClientRect();
                knockAsh(simRef.current, rect.width, rect.height);
              }}
            />
            {phase === "burning" ? (
              <div className="burn-read" data-testid="burn-progress">
                燃烧 {Math.round(progress * 100)}%
              </div>
            ) : null}
          </div>
          <div className="thirds" data-testid="thirds">
            <p className="hint">{skin.official ? "官方分段风味" : "暂无官方分段档案，下面是该产区常见风味，供对照。"}</p>
            {skin.thirds.map((third, index) => (
              <article key={third.name} className={phase === "burning" && index === thirdIndex ? "on" : ""}>
                <header>
                  <strong>
                    {third.name} · {third.range}
                  </strong>
                  <em>浓郁度 {third.strength}</em>
                </header>
                <p>{third.text}</p>
                <div className="tags">
                  {third.tags.map((tag) => (
                    <span key={tag}>{tag}</span>
                  ))}
                </div>
              </article>
            ))}
          </div>
          {phase === "setup" ? (
            <div className="session-controls">
              <label>
                预计品吸时长（分钟）
                <input
                  type="number"
                  min={10}
                  max={180}
                  value={duration}
                  data-testid="duration"
                  onChange={(event) => setDuration(Math.min(180, Math.max(10, Number(event.target.value) || 10)))}
                />
              </label>
              <div className="segment">
                {(Object.keys(PACE_LABEL) as Pace[]).map((item) => (
                  <button type="button" key={item} className={pace === item ? "on" : ""} onClick={() => setPace(item)}>
                    {PACE_LABEL[item]}
                  </button>
                ))}
              </div>
              <div className="segment">
                {SPEEDS.map((item) => (
                  <button type="button" key={item} className={speed === item ? "on" : ""} onClick={() => setSpeed(item)} data-testid={`speed-${item}`}>
                    {item === 30 ? "快进" : `${item}×`}
                  </button>
                ))}
              </div>
              <button type="button" className="gold" onClick={light} data-testid="light">
                点火
              </button>
            </div>
          ) : (
            <div className="session-controls">
              <div className="inline-actions">
                <button
                  type="button"
                  onClick={() => setPaused((value) => !value)}
                  data-testid="pause"
                >
                  {paused ? "继续" : "暂停"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const canvas = canvasRef.current;
                    if (!canvas) return;
                    const rect = canvas.getBoundingClientRect();
                    knockAsh(simRef.current, rect.width, rect.height);
                  }}
                  data-testid="ash"
                >
                  弹灰
                </button>
                <button type="button" onClick={() => setConfirm("end")} data-testid="end-session">
                  结束品吸
                </button>
              </div>
              <div className="segment">
                {SPEEDS.map((item) => (
                  <button type="button" key={item} className={speed === item ? "on" : ""} onClick={() => setSpeed(item)}>
                    {item === 30 ? "快进" : `${item}×`}
                  </button>
                ))}
              </div>
              <p className="hint">静置时炭头微光、青烟上浮；到点会自动抽一口。烟灰过长会自己落入缸中，也可以轻点雪茄或按弹灰。接近茄标时茄标会褪去。</p>
            </div>
          )}
        </>
      ) : null}
      {phase === "ceremony" || phase === "saved" ? (
        <div className="ceremony" data-testid="ceremony">
          <div className="ceremony-box">
            <LidFace skin={skin} />
            <strong className="stamp">-1 支</strong>
          </div>
          <p className="count-roll" data-testid="count-roll">
            <span>{openingQty.current}</span>
            <i>→</i>
            <b>{Math.max(0, openingQty.current - 1)}</b>
          </p>
          <p>本支成本 {formatCny(box.unitCostCny)}</p>
          {phase === "ceremony" ? (
            <div className="review">
              <div className="stars" role="group" aria-label="评分">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button type="button" key={value} className={value <= rating ? "on" : ""} onClick={() => setRating(value)} aria-label={`${value} 星`}>
                    ★
                  </button>
                ))}
              </div>
              <textarea
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="写下这次的风味，或直接说出来"
                data-testid="tasting-notes"
              />
              <button type="button" onClick={dictate} disabled={listening || !(window.SpeechRecognition || window.webkitSpeechRecognition)}>
                {listening ? "正在听…" : "语音口述"}
              </button>
              <div className="ritual-actions">
                <button type="button" className="ghost" onClick={onClose}>
                  仍放回盒子
                </button>
                <button type="button" className="gold" onClick={save} data-testid="save-tasting">
                  确认扣减并保存
                </button>
              </div>
            </div>
          ) : saved ? (
            <div className="review">
              <MatchCard match={saved} />
              <button type="button" className="gold" onClick={onClose} data-testid="close-session">
                回到雪茄柜
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
      {confirm ? (
        <div className="modal" role="alertdialog">
          <div>
            <h3>{confirm === "abort" ? "放弃这次品吸？" : "结束品吸并进入结算？"}</h3>
            <p>{confirm === "abort" ? "雪茄会放回盒子，库存不变。" : "接下来会盖下减支印章。确认保存后才真正扣减 1 支。"}</p>
            <div className="inline-actions">
              <button type="button" onClick={() => setConfirm(null)}>
                继续品吸
              </button>
              <button
                type="button"
                className="gold"
                data-testid="confirm-session"
                onClick={() => {
                  if (confirm === "abort") onClose();
                  else setPhase("ceremony");
                  setConfirm(null);
                }}
              >
                {confirm === "abort" ? "放弃" : "进入结算"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

interface SpeechRec extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRec;
    webkitSpeechRecognition?: new () => SpeechRec;
  }
}
