import type { CSSProperties } from "react";
import type { Emblem, Skin } from "../catalog";
import type { Box } from "../types";

export function skinVars(skin: Skin): CSSProperties {
  return {
    "--lid-a": skin.lid[0],
    "--lid-b": skin.lid[1],
    "--ink": skin.ink,
    "--foil": skin.foil,
    "--seal": skin.seal,
    "--ribbon": skin.ribbon,
    "--w-hi": skin.wrapper[0],
    "--w-mid": skin.wrapper[1],
    "--w-lo": skin.wrapper[2],
    "--b1": skin.band[0],
    "--b2": skin.band[1],
    "--b3": skin.band[2],
  } as CSSProperties;
}

export function EmblemMark({ name }: { name: Emblem }) {
  if (name === "crane") {
    return (
      <svg className="emblem" viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="22" />
        <path d="M14 40c10-2 14-10 16-18 2 8 8 16 20 16-8 2-14 6-18 12-4-8-10-12-18-10z" />
      </svg>
    );
  }
  if (name === "wall") {
    return (
      <svg className="emblem" viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="22" />
        <path d="M12 38h40M16 38V28h6v10M26 38V24h6v14M36 38V28h6v10M18 24h28" />
      </svg>
    );
  }
  if (name === "peak") {
    return (
      <svg className="emblem" viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="22" />
        <path d="M12 44 L32 16 L52 44 Z" />
      </svg>
    );
  }
  if (name === "x") {
    return (
      <svg className="emblem" viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="22" />
        <path d="M22 20l20 24M42 20L22 44" />
      </svg>
    );
  }
  if (name === "leaf") {
    return (
      <svg className="emblem" viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="22" />
        <path d="M32 46c0-14 10-20 16-22-2 12-8 20-16 22zM32 46c0-14-10-20-16-22 2 12 8 20 16 22z" />
      </svg>
    );
  }
  if (name === "crest") {
    return (
      <svg className="emblem" viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="22" />
        <path d="M32 16l4 10h10l-8 6 3 10-9-6-9 6 3-10-8-6h10z" />
      </svg>
    );
  }
  return (
    <svg className="emblem" viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="22" />
      <circle cx="32" cy="32" r="8" />
    </svg>
  );
}

export function LidFace({ skin }: { skin: Skin }) {
  return (
    <div className={`lid-face ${skin.lightLid ? "light" : "dark"} is-${skin.finish}`} style={skinVars(skin)}>
      <i className="grain" />
      <i className="corners" />
      <i className="gloss" />
      <EmblemMark name={skin.emblem} />
      <strong className={`wm ${skin.latin.length > 12 ? "long" : ""}`}>{skin.latin}</strong>
      <span className="sub">{skin.sub}</span>
      <b className="seal" />
      <b className="clasp" />
    </div>
  );
}

export function ShelfBox({ box, skin, onOpen }: { box: Box; skin: Skin; onOpen: () => void }) {
  return (
    <button
      type="button"
      className={`hbox ${box.quantity === 0 ? "is-empty" : ""}`}
      onClick={onOpen}
      data-testid={`box-${box.id}`}
      data-qty={box.quantity}
      data-brand={box.brand}
    >
      <LidFace skin={skin} />
      {box.quantity === 0 ? <em className="empty-ribbon">已抽完</em> : null}
      <span className="hbox-cap">
        <strong>
          {box.brand} {box.model}
        </strong>
        <em>{box.quantity > 0 ? `${box.quantity} 支` : "空盒"}</em>
      </span>
    </button>
  );
}

export function CigarStick({ skin, lifted }: { skin: Skin; lifted?: boolean }) {
  return (
    <span className={`stick ${lifted ? "is-lifted" : ""}`} style={skinVars(skin)}>
      <i className="vein" />
      <i className="seam" />
      <i className="band">
        <b>{skin.bandText}</b>
      </i>
      <i className="cap" />
    </span>
  );
}
