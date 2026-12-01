import { resolveSkin } from "../catalog";
import { agingLabel, REGION_LABEL } from "../model";
import type { Box, Region } from "../types";
import { ShelfBox } from "./art";

export function CabinetShelves({
  groups,
  onOpen,
}: {
  groups: { region: Region; boxes: Box[] }[];
  onOpen: (id: string) => void;
}) {
  if (!groups.length) {
    return <p className="empty-copy">这层柜子是空的。换个筛选，或去入库放进第一盒。</p>;
  }
  return (
    <div className="shelves" data-testid="shelves">
      {groups.map((group) => (
        <section className="shelf" key={group.region} data-region={group.region}>
          <header>
            <span>{REGION_LABEL[group.region]}</span>
            <em>
              {group.boxes.reduce((sum, box) => sum + box.quantity, 0)} 支 · {group.boxes.length} 盒
            </em>
          </header>
          <div className="shelf-row">
            {group.boxes.map((box) => (
              <ShelfBox key={box.id} box={box} skin={resolveSkin(box.skinId, box.region, box.brand, box.model)} onOpen={() => onOpen(box.id)} />
            ))}
          </div>
          <i className="ledge" />
        </section>
      ))}
    </div>
  );
}

export function BrandList({
  groups,
  onOpen,
}: {
  groups: { region: Region; boxes: Box[] }[];
  onOpen: (id: string) => void;
}) {
  if (!groups.length) return <p className="empty-copy">没有符合的品牌。</p>;
  return (
    <div className="brand-list" data-testid="brands">
      {groups.map((group) => (
        <section key={group.region}>
          <h3>{REGION_LABEL[group.region]}</h3>
          {brandBuckets(group.boxes).map((bucket) => (
            <div className="brand-block" key={bucket.brand}>
              <strong>{bucket.brand}</strong>
              {bucket.boxes.map((box) => {
                const skin = resolveSkin(box.skinId, box.region, box.brand, box.model);
                return (
                  <button type="button" key={box.id} onClick={() => onOpen(box.id)} data-testid={`brand-${box.id}`}>
                    <i className="swatch" style={{ background: `linear-gradient(135deg, ${skin.lid[0]}, ${skin.lid[1]})` }} />
                    <span>
                      <b>
                        {box.model}
                        {box.year ? ` · ${box.year}` : ""}
                      </b>
                      <small>
                        {box.quantity}/{box.capacity} 支 · {agingLabel(box.purchaseDate)} · {box.source || "来源未记"}
                      </small>
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}

function brandBuckets(boxes: Box[]): { brand: string; boxes: Box[] }[] {
  const map = new Map<string, Box[]>();
  for (const box of boxes) {
    const list = map.get(box.brand) ?? [];
    list.push(box);
    map.set(box.brand, list);
  }
  return [...map.entries()].map(([brand, list]) => ({ brand, boxes: list }));
}

export function groupBoxes(boxes: Box[]): { region: Region; boxes: Box[] }[] {
  const order: Region[] = ["cuban", "non-cuban", "chinese"];
  return order
    .map((region) => ({
      region,
      boxes: boxes
        .filter((box) => box.region === region)
        .sort((a, b) => a.brand.localeCompare(b.brand, "zh") || a.model.localeCompare(b.model, "zh")),
    }))
    .filter((group) => group.boxes.length > 0);
}
