import { useMemo, useState } from "react";
import { draftFromBox, draftFromParsed, filterBoxes, formatCny, REGION_LABEL, totals } from "../model";
import { useVault, VaultProvider } from "../store";
import type { Draft, OutReason, Region } from "../types";
import { Analytics } from "./Analytics";
import { BrandList, CabinetShelves, groupBoxes } from "./Cabinet";
import { Diary } from "./Diary";
import { BoxForm, OcrPicker } from "./Inbound";
import { Ritual } from "./Ritual";
import { Session } from "./Session";
import { VoiceSheet } from "./Voice";
import { parseUtterance } from "../model";

type Tab = "cabinet" | "inbound" | "diary" | "analytics";

export function App() {
  return (
    <VaultProvider>
      <Shell />
    </VaultProvider>
  );
}

function Shell() {
  const { state, dispatch } = useVault();
  const [tab, setTab] = useState<Tab>("cabinet");
  const [browse, setBrowse] = useState<"shelf" | "brand">("shelf");
  const [query, setQuery] = useState("");
  const [region, setRegion] = useState<Region | "all">("all");
  const [ritual, setRitual] = useState<{ id: string; auto: boolean } | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [outId, setOutId] = useState<string | null>(null);
  const [voice, setVoice] = useState<null | "in" | "smoke">(null);
  const [prefill, setPrefill] = useState<{ draft: Draft; image?: string; raw?: string; note?: string; token: number } | null>(null);
  const [climateOpen, setClimateOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<null | { title: string; body: string; ok: string; run: () => void }>(null);

  const shown = filterBoxes(state.boxes, { query, region, hideEmpty: state.hideEmpty });
  const groups = groupBoxes(shown);
  const head = totals(state.boxes);
  const editBox = state.boxes.find((box) => box.id === editId) ?? null;
  const editDraft = useMemo(() => (editBox ? draftFromBox(editBox) : undefined), [editBox]);

  function ping(message: string) {
    setToast(message);
    window.setTimeout(() => setToast((current) => (current === message ? null : current)), 3200);
  }

  function openInbound(draft: Draft, note?: string, image?: string, raw?: string) {
    setPrefill({ draft, note, image, raw, token: Date.now() });
    setTab("inbound");
    setVoice(null);
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="wordmark">
          <img src="/icon.png" alt="" />
          <div>
            <h1>
              雪茄<em>g</em>
            </h1>
            <p>私人电子雪茄柜</p>
          </div>
        </div>
        {tab === "cabinet" ? (
          <label className="search">
            <span className="sr">搜索</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="品牌、型号、年份、来源"
              data-testid="search"
            />
          </label>
        ) : null}
      </header>

      {tab === "cabinet" ? (
        <main>
          {!state.hintDismissed ? (
            <div className="banner">
              <p>柜里先放了一套示例。可以开盒品吸、编辑出库，也可以清空后只记你自己的雪茄。</p>
              <button type="button" onClick={() => dispatch({ type: "dismiss-hint" })}>
                知道了
              </button>
            </div>
          ) : null}
          <section className="cabinet" data-testid="cabinet">
            <div className="crown">
              <button type="button" className="dials" onClick={() => setClimateOpen(true)} data-testid="climate">
                <span className="dial" data-testid="dial-rh">
                  <em>{state.climate.rh.toFixed(1)}%</em>
                  <small>RH</small>
                </span>
                <span className="dial" data-testid="dial-temp">
                  <em>{state.climate.temp.toFixed(1)}°C</em>
                  <small>温度</small>
                </span>
              </button>
              <div className="stats">
                <strong data-testid="stat-count">在库 {head.sticks} 支</strong>
                <span data-testid="stat-value">估值 {formatCny(head.value)}</span>
              </div>
            </div>
            <div className="toolrow">
              <div className="segment">
                <button type="button" className={browse === "shelf" ? "on" : ""} onClick={() => setBrowse("shelf")}>
                  柜架
                </button>
                <button type="button" className={browse === "brand" ? "on" : ""} onClick={() => setBrowse("brand")} data-testid="brand-view">
                  品牌
                </button>
              </div>
              <div className="chips">
                {(["all", "cuban", "non-cuban", "chinese"] as const).map((item) => (
                  <button type="button" key={item} className={region === item ? "on" : ""} onClick={() => setRegion(item)} data-testid={`region-${item}`}>
                    {item === "all" ? "全部" : REGION_LABEL[item]}
                  </button>
                ))}
              </div>
              <label className="check">
                <input
                  type="checkbox"
                  checked={state.hideEmpty}
                  data-testid="hide-empty"
                  onChange={(event) => dispatch({ type: "hide-empty", value: event.target.checked })}
                />
                隐藏空盒
              </label>
            </div>
            <div className="cabinet-body">
              {browse === "shelf" ? (
                <CabinetShelves groups={groups} onOpen={(id) => setRitual({ id, auto: false })} />
              ) : (
                <BrandList groups={groups} onOpen={(id) => setRitual({ id, auto: false })} />
              )}
            </div>
          </section>
        </main>
      ) : null}

      {tab === "inbound" ? (
        <main className="page">
          <div className="entry-row">
            <button type="button" className="gold" onClick={() => setVoice("in")} data-testid="open-voice-in">
              语音入库
            </button>
            <OcrPicker
              onResult={({ text, image, error }) => {
                const parsed = parseUtterance(text);
                openInbound(
                  draftFromParsed(parsed),
                  error ? "截图没读出来，请对照图片填写。" : parsed.price == null ? "已打开截图。能识别的字段已填上，请核对。" : "请核对识别结果后再入库。",
                  image,
                  text,
                );
              }}
            />
          </div>
          <h2>手动入库</h2>
          <BoxForm
            key={prefill?.token ?? "blank"}
            mode="create"
            initial={prefill?.draft}
            image={prefill?.image}
            ocrRaw={prefill?.raw}
            note={prefill?.note}
            submitLabel="放入雪茄柜"
            onSubmit={(draft) => {
              dispatch({ type: "add-box", draft });
              setPrefill(null);
              ping(`已入库 ${draft.brand} ${draft.model}`);
              setTab("cabinet");
            }}
          />
        </main>
      ) : null}

      {tab === "diary" ? (
        <main className="page">
          <h2>品吸日记</h2>
          <Diary />
        </main>
      ) : null}

      {tab === "analytics" ? (
        <main className="page">
          <h2>消费与养护</h2>
          <Analytics
            onResetSeed={() =>
              setConfirm({
                title: "恢复示例柜？",
                body: "当前库存、日记和进出记录会被示例数据替换。",
                ok: "恢复",
                run: () => dispatch({ type: "reset-seed" }),
              })
            }
            onResetEmpty={() =>
              setConfirm({
                title: "清空全部？",
                body: "盒子、品吸日记和消费记录都会从这台浏览器删除。",
                ok: "清空",
                run: () => dispatch({ type: "reset-empty" }),
              })
            }
          />
        </main>
      ) : null}

      <nav className="tabbar">
        {(
          [
            ["cabinet", "雪茄柜"],
            ["inbound", "入库"],
            ["diary", "日记"],
            ["analytics", "分析"],
          ] as const
        ).map(([id, label]) => (
          <button type="button" key={id} className={tab === id ? "on" : ""} onClick={() => setTab(id)} data-testid={`tab-${id}`}>
            {label}
          </button>
        ))}
        <button type="button" onClick={() => setVoice("smoke")} data-testid="open-voice-smoke">
          语音
        </button>
      </nav>

      {ritual ? (
        <Ritual
          boxId={ritual.id}
          autoTake={ritual.auto}
          onClose={() => setRitual(null)}
          onStart={() => {
            const id = ritual.id;
            setRitual(null);
            setSessionId(id);
          }}
          onEdit={() => {
            setEditId(ritual.id);
          }}
          onOutbound={() => setOutId(ritual.id)}
        />
      ) : null}
      {sessionId ? <Session boxId={sessionId} onClose={() => setSessionId(null)} /> : null}
      {voice ? (
        <VoiceSheet
          mode={voice}
          boxes={state.boxes}
          onClose={() => setVoice(null)}
          onInbound={(draft, note) => openInbound(draft, note)}
          onSmoke={(id) => {
            setVoice(null);
            setTab("cabinet");
            setRitual({ id, auto: true });
          }}
          onMiss={(message) => ping(message)}
        />
      ) : null}
      {editBox && editDraft ? (
        <div className="modal" role="dialog">
          <div className="modal-card">
            <h3>编辑雪茄盒</h3>
            <BoxForm
              key={editBox.id}
              mode="edit"
              initial={editDraft}
              basis={editBox.lotQuantity}
              submitLabel="保存资料"
              onCancel={() => setEditId(null)}
              onSubmit={(draft) => {
                dispatch({ type: "update-box", id: editBox.id, draft });
                setEditId(null);
                ping("资料已更新");
              }}
            />
            <button
              type="button"
              className="danger"
              onClick={() =>
                setConfirm({
                  title: "删除这盒？",
                  body: "可以只删盒子并保留已经发生的购入和品吸，或连记录一起删掉。",
                  ok: "只删盒子",
                  run: () => {
                    dispatch({ type: "delete", id: editBox.id, purge: false });
                    setEditId(null);
                    setRitual(null);
                  },
                })
              }
            >
              删除此盒
            </button>
          </div>
        </div>
      ) : null}
      {outId ? <Outbound boxId={outId} onClose={() => setOutId(null)} onDone={(message) => ping(message)} /> : null}
      {climateOpen ? (
        <Climate
          temp={state.climate.temp}
          rh={state.climate.rh}
          onClose={() => setClimateOpen(false)}
          onSave={(temp, rh) => {
            dispatch({ type: "climate", temp, rh });
            setClimateOpen(false);
          }}
        />
      ) : null}
      {confirm ? (
        <div className="modal" role="alertdialog">
          <div>
            <h3>{confirm.title}</h3>
            <p>{confirm.body}</p>
            <div className="inline-actions">
              <button type="button" onClick={() => setConfirm(null)}>
                取消
              </button>
              <button
                type="button"
                className="gold"
                onClick={() => {
                  confirm.run();
                  setConfirm(null);
                }}
              >
                {confirm.ok}
              </button>
            </div>
          </div>
        </div>
      ) : null}
      {toast ? (
        <div className="toast" role="status">
          {toast}
        </div>
      ) : null}
    </div>
  );
}

function Outbound({ boxId, onClose, onDone }: { boxId: string; onClose: () => void; onDone: (message: string) => void }) {
  const { state, dispatch } = useVault();
  const box = state.boxes.find((item) => item.id === boxId);
  const [quantity, setQuantity] = useState(1);
  const [reason, setReason] = useState<OutReason>("smoke");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  if (!box) return null;
  return (
    <div className="modal" role="dialog">
      <form
        className="modal-card"
        data-testid="outbound"
        onSubmit={(event) => {
          event.preventDefault();
          if (!Number.isInteger(quantity) || quantity < 1 || quantity > box.quantity) {
            setError(`数量需要在 1 到 ${box.quantity} 之间`);
            return;
          }
          dispatch({ type: "outbound", id: box.id, quantity, reason, notes });
          onDone(reason === "smoke" ? "已记入品吸日记" : "已出库");
          onClose();
        }}
      >
        <h3>
          出库 · {box.brand} {box.model}
        </h3>
        <label>
          数量
          <input type="number" min={1} max={box.quantity} value={quantity} onChange={(event) => setQuantity(Number(event.target.value))} />
        </label>
        <label>
          去向
          <select value={reason} onChange={(event) => setReason(event.target.value as OutReason)} data-testid="outbound-reason">
            <option value="smoke">直接品吸并计入日记</option>
            <option value="gift">赠友分享</option>
            <option value="transfer">转让出让</option>
            <option value="loss">养护损耗</option>
          </select>
        </label>
        {reason === "smoke" ? (
          <label>
            风味笔记
            <textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="可留空" />
          </label>
        ) : null}
        {error ? <p className="error">{error}</p> : null}
        <div className="inline-actions">
          <button type="button" onClick={onClose}>
            取消
          </button>
          <button type="submit" className="gold" data-testid="outbound-submit">
            确认出库
          </button>
        </div>
      </form>
    </div>
  );
}

function Climate({
  temp,
  rh,
  onClose,
  onSave,
}: {
  temp: number;
  rh: number;
  onClose: () => void;
  onSave: (temp: number, rh: number) => void;
}) {
  const [nextTemp, setNextTemp] = useState(temp);
  const [nextRh, setNextRh] = useState(rh);
  return (
    <div className="modal" role="dialog">
      <form
        className="modal-card"
        onSubmit={(event) => {
          event.preventDefault();
          onSave(nextTemp, nextRh);
        }}
      >
        <h3>柜内温湿度</h3>
        <label>
          温度 °C
          <input type="number" step="0.1" min={10} max={25} value={nextTemp} onChange={(event) => setNextTemp(Number(event.target.value))} data-testid="temp-input" />
        </label>
        <label>
          相对湿度 %
          <input type="number" step="0.1" min={50} max={80} value={nextRh} onChange={(event) => setNextRh(Number(event.target.value))} data-testid="rh-input" />
        </label>
        <div className="inline-actions">
          <button type="button" onClick={onClose}>
            取消
          </button>
          <button type="submit" className="gold" data-testid="save-climate">
            保存
          </button>
        </div>
      </form>
    </div>
  );
}
