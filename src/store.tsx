import { createContext, useContext, useEffect, useReducer, type Dispatch, type ReactNode } from "react";
import { resolveSkin } from "./catalog";
import { boxFromDraft, compareFlavors, createSeed } from "./model";
import type { Draft, OutReason, Pace, Tasting, VaultState } from "./types";

const KEY = "cigar-g.v1";

type TastePayload = {
  boxId: string;
  quantity: number;
  notes: string;
  rating: number | null;
  durationMin: number | null;
  pace: Pace | null;
  progress: number | null;
  via: Tasting["via"];
};

type Action =
  | { type: "add-box"; draft: Draft }
  | { type: "update-box"; id: string; draft: Draft }
  | { type: "adjust"; id: string; delta: 1 | -1 }
  | { type: "outbound"; id: string; quantity: number; reason: OutReason; notes: string }
  | { type: "taste"; payload: TastePayload }
  | { type: "delete"; id: string; purge: boolean }
  | { type: "climate"; temp: number; rh: number }
  | { type: "hide-empty"; value: boolean }
  | { type: "dismiss-hint" }
  | { type: "reset-seed" }
  | { type: "reset-empty" };

function uid(): string {
  return crypto.randomUUID();
}

function load(): VaultState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return createSeed();
    const parsed = JSON.parse(raw) as Partial<VaultState>;
    if (!Array.isArray(parsed.boxes) || !Array.isArray(parsed.movements) || !Array.isArray(parsed.tastings)) return createSeed();
    return {
      boxes: parsed.boxes,
      movements: parsed.movements,
      tastings: parsed.tastings,
      climate: parsed.climate ?? { temp: 19, rh: 69 },
      hideEmpty: Boolean(parsed.hideEmpty),
      hintDismissed: Boolean(parsed.hintDismissed),
    };
  } catch {
    return createSeed();
  }
}

function consume(state: VaultState, payload: TastePayload, smokedAt: string): VaultState {
  const box = state.boxes.find((item) => item.id === payload.boxId);
  if (!box || payload.quantity < 1 || payload.quantity > box.quantity) return state;
  const skin = resolveSkin(box.skinId, box.region, box.brand, box.model);
  const amount = Math.round(box.unitCostCny * payload.quantity * 100) / 100;
  const tasting: Tasting = {
    id: uid(),
    boxId: box.id,
    brand: box.brand,
    model: box.model,
    region: box.region,
    smokedAt,
    quantity: payload.quantity,
    unitCostCny: box.unitCostCny,
    amountCny: amount,
    rating: payload.rating,
    notes: payload.notes.trim(),
    durationMin: payload.durationMin,
    pace: payload.pace,
    progress: payload.progress,
    match: compareFlavors(payload.notes, skin, payload.progress),
    via: payload.via,
  };
  return {
    ...state,
    boxes: state.boxes.map((item) => (item.id === box.id ? { ...item, quantity: item.quantity - payload.quantity } : item)),
    movements: [
      {
        id: uid(),
        type: "smoke",
        boxId: box.id,
        brand: box.brand,
        model: box.model,
        quantity: payload.quantity,
        amountCny: amount,
        date: smokedAt,
      },
      ...state.movements,
    ],
    tastings: [tasting, ...state.tastings],
  };
}

function reducer(state: VaultState, action: Action): VaultState {
  switch (action.type) {
    case "add-box": {
      const box = boxFromDraft(action.draft, uid());
      return {
        ...state,
        boxes: [box, ...state.boxes],
        movements: [
          {
            id: uid(),
            type: "in",
            boxId: box.id,
            brand: box.brand,
            model: box.model,
            quantity: box.lotQuantity,
            amountCny: box.totalCny,
            date: `${box.purchaseDate}T04:00:00.000Z`,
            origin: true,
          },
          ...state.movements,
        ],
      };
    }
    case "update-box": {
      const current = state.boxes.find((item) => item.id === action.id);
      if (!current) return state;
      const next = boxFromDraft(action.draft, current.id, current);
      return {
        ...state,
        boxes: state.boxes.map((item) => (item.id === current.id ? next : item)),
        movements: state.movements.map((item) =>
          item.origin && item.boxId === current.id
            ? {
                ...item,
                brand: next.brand,
                model: next.model,
                quantity: next.lotQuantity,
                amountCny: next.totalCny,
                date: `${next.purchaseDate}T04:00:00.000Z`,
              }
            : item,
        ),
      };
    }
    case "adjust": {
      return {
        ...state,
        boxes: state.boxes.map((box) => {
          if (box.id !== action.id) return box;
          const quantity = box.quantity + action.delta;
          if (quantity < 0 || quantity > 50) return box;
          return { ...box, quantity, capacity: Math.max(box.capacity, quantity) };
        }),
      };
    }
    case "outbound": {
      if (action.reason === "smoke") {
        return consume(
          state,
          {
            boxId: action.id,
            quantity: action.quantity,
            notes: action.notes,
            rating: null,
            durationMin: null,
            pace: null,
            progress: null,
            via: "manual",
          },
          new Date().toISOString(),
        );
      }
      const box = state.boxes.find((item) => item.id === action.id);
      if (!box || action.quantity < 1 || action.quantity > box.quantity) return state;
      const amount = Math.round(box.unitCostCny * action.quantity * 100) / 100;
      return {
        ...state,
        boxes: state.boxes.map((item) => (item.id === box.id ? { ...item, quantity: item.quantity - action.quantity } : item)),
        movements: [
          {
            id: uid(),
            type: action.reason,
            boxId: box.id,
            brand: box.brand,
            model: box.model,
            quantity: action.quantity,
            amountCny: amount,
            date: new Date().toISOString(),
          },
          ...state.movements,
        ],
      };
    }
    case "taste":
      return consume(state, action.payload, new Date().toISOString());
    case "delete":
      return {
        ...state,
        boxes: state.boxes.filter((box) => box.id !== action.id),
        movements: action.purge ? state.movements.filter((item) => item.boxId !== action.id) : state.movements,
        tastings: action.purge ? state.tastings.filter((item) => item.boxId !== action.id) : state.tastings,
      };
    case "climate":
      return {
        ...state,
        climate: {
          temp: Math.min(25, Math.max(10, Math.round(action.temp * 10) / 10)),
          rh: Math.min(80, Math.max(50, Math.round(action.rh * 10) / 10)),
        },
      };
    case "hide-empty":
      return { ...state, hideEmpty: action.value };
    case "dismiss-hint":
      return { ...state, hintDismissed: true };
    case "reset-seed":
      return { ...createSeed(), climate: state.climate };
    case "reset-empty":
      return { boxes: [], movements: [], tastings: [], climate: state.climate, hideEmpty: false, hintDismissed: true };
    default:
      return state;
  }
}

const VaultContext = createContext<{ state: VaultState; dispatch: Dispatch<Action> } | null>(null);

export function VaultProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, load);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* the cabinet still works for this visit */
    }
  }, [state]);
  return <VaultContext.Provider value={{ state, dispatch }}>{children}</VaultContext.Provider>;
}

export function useVault() {
  const value = useContext(VaultContext);
  if (!value) throw new Error("VaultProvider missing");
  return value;
}
