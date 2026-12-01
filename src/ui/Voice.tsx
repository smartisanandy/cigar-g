import { useRef, useState } from "react";
import { draftFromParsed, parseUtterance } from "../model";
import type { Draft } from "../types";
import type { Box } from "../types";
import { matchStock } from "../model";

const EXAMPLES = [
  "新进一盒 22 年高希霸罗布图，25 支，16800 元，在日内瓦 LCDH 买的",
  "海淘一盒花了 1450 美元",
  "今天抽一支高希霸罗布图",
];

export function VoiceSheet({
  mode,
  boxes,
  onClose,
  onInbound,
  onSmoke,
  onMiss,
}: {
  mode: "in" | "smoke";
  boxes: Box[];
  onClose: () => void;
  onInbound: (draft: Draft, note: string) => void;
  onSmoke: (boxId: string) => void;
  onMiss: (message: string) => void;
}) {
  const [text, setText] = useState("");
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recRef = useRef<SpeechRec | null>(null);
  const supported = typeof window !== "undefined" && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  function stop() {
    recRef.current?.stop();
    setListening(false);
  }

  function listen() {
    const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Ctor) {
      setError("这台浏览器没有中文语音识别，直接把那句话打在下面，解析规则相同。");
      return;
    }
    const rec = new Ctor();
    recRef.current = rec;
    rec.lang = "zh-CN";
    rec.interimResults = true;
    rec.continuous = false;
    rec.onresult = (event) => {
      let next = "";
      for (let i = 0; i < event.results.length; i += 1) next += event.results[i][0]?.transcript ?? "";
      setText(next);
    };
    rec.onerror = () => {
      setListening(false);
      setError("语音识别没有完成，可以直接改下面的文字再解析。");
    };
    rec.onend = () => setListening(false);
    setError(null);
    setListening(true);
    rec.start();
  }

  function parse() {
    const parsed = parseUtterance(text);
    if (!text.trim()) {
      setError("先说一句，或贴上转写。");
      return;
    }
    if (parsed.intent === "smoke" || mode === "smoke") {
      const box = matchStock(boxes, parsed.intent === "smoke" ? parsed : { ...parsed, intent: "smoke" });
      if (!box) {
        onMiss(parsed.brand ? `柜里没有可抽的${parsed.brand}${parsed.model}` : "没有听出要抽的型号，或库存已经是空的。");
        return;
      }
      onSmoke(box.id);
      return;
    }
    const note = [
      parsed.quantityInferred ? "数量按这款常见盒规估的，请核对。" : "",
      parsed.pricingMode === "import" ? "海淘价会按汇率和 50% 关税换算，汇率可改。" : "",
    ]
      .filter(Boolean)
      .join("");
    onInbound(draftFromParsed(parsed), note);
  }

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-label="语音" onClick={(event) => event.stopPropagation()} data-testid="voice-sheet">
        <header>
          <h3>{mode === "smoke" ? "语音品吸" : "语音入库"}</h3>
          <button type="button" onClick={onClose}>
            关闭
          </button>
        </header>
        <button type="button" className={`mic ${listening ? "on" : ""}`} onClick={listening ? stop : listen} data-testid="mic" disabled={!supported && false}>
          {listening ? "听写中，点此结束" : supported ? "开始说" : "此浏览器无语音识别"}
        </button>
        <textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={mode === "smoke" ? "例如：今天抽一支高希霸罗布图" : "例如：新进一盒 22 年高希霸罗布图，25 支，16800 元，在日内瓦 LCDH 买的"}
          data-testid="voice-text"
        />
        <div className="chips">
          {EXAMPLES.map((example) => (
            <button type="button" key={example} onClick={() => setText(example)} data-testid="voice-example">
              {example}
            </button>
          ))}
        </div>
        {error ? <p className="error">{error}</p> : null}
        <button type="button" className="gold" onClick={parse} data-testid="parse-voice">
          解析这句话
        </button>
      </div>
    </div>
  );
}

interface SpeechRec {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}
