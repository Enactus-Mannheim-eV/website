import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { axe } from "jest-axe";
import { ConstructionScene } from "@/components/sections/ConstructionScene";

const pct = (value: string) => Number.parseFloat(value);

// The tower tiles are direct children of the scene box; the hoisted tile sits
// inside the sway wrapper, so its parent is not the root.
function sceneParts(container: HTMLElement) {
  const root = container.firstElementChild as HTMLElement;
  const tiles = [...root.querySelectorAll("img")].map((img) => {
    const box = img.closest("span") as HTMLElement;
    return {
      src: img.getAttribute("src") ?? "",
      inTower: box.parentElement === root,
      left: pct(box.style.left),
      top: pct(box.style.top),
      height: pct(box.style.height),
    };
  });
  const sway = [...root.children].find((child) => child.tagName === "DIV") as HTMLElement;
  return { root, tiles, sway };
}

describe("ConstructionScene", () => {
  it("is decorative: hidden from assistive tech, no alt text, nothing focusable", async () => {
    const { container } = render(<ConstructionScene />);
    const { root, tiles } = sceneParts(container);
    expect(root).toHaveAttribute("aria-hidden", "true");
    expect(tiles.length).toBeGreaterThan(0);
    for (const img of root.querySelectorAll("img")) expect(img).toHaveAttribute("alt", "");
    expect(root.querySelectorAll("a, button, input, [tabindex]")).toHaveLength(0);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("stacks eight SDG tiles into a half-finished tower and hoists a ninth", () => {
    const { container } = render(<ConstructionScene />);
    const { tiles } = sceneParts(container);
    expect(tiles.filter((tile) => tile.inTower)).toHaveLength(8);
    expect(tiles.filter((tile) => !tile.inTower)).toHaveLength(1);
    // Real UN icons, one each, never repeated.
    const sources = tiles.map((tile) => decodeURIComponent(tile.src));
    expect(new Set(sources).size).toBe(sources.length);
    for (const source of sources) expect(source).toMatch(/sdg-\d{2}\.jpg/);
  });

  it("stands everything on the ground: the bottom row ends at the box's bottom edge and each tile above rests on one", () => {
    const { container } = render(<ConstructionScene />);
    const tower = sceneParts(container).tiles.filter((tile) => tile.inTower);
    const bottomRow = tower.filter((tile) => tile.top + tile.height > 99.9);
    expect(bottomRow).toHaveLength(3);
    for (const tile of tower) {
      expect(tile.top + tile.height, "no tile below the ground").toBeLessThanOrEqual(100.001);
      if (tile.top + tile.height > 99.9) continue;
      const support = tower.find(
        (other) => Math.abs(other.left - tile.left) < 0.01 && other.top > tile.top && other.top - (tile.top + tile.height) < 2,
      );
      expect(support, `a tile under the one at ${tile.left}%/${tile.top}%`).toBeDefined();
    }
  });

  it("holds the hoisted tile above the tower's open slot, clear of the tiles beneath it", () => {
    const { container } = render(<ConstructionScene />);
    const { tiles, sway } = sceneParts(container);
    const tower = tiles.filter((tile) => tile.inTower);
    const towerTop = Math.min(...tower.map((tile) => tile.top));
    const hangingBottom = pct(sway.style.top) + pct(sway.style.height);
    expect(hangingBottom, "the load hangs above the top row").toBeLessThan(towerTop);

    const topRow = tower.filter((tile) => Math.abs(tile.top - towerTop) < 0.01);
    const lastTopRowTile = Math.max(...topRow.map((tile) => tile.left));
    const hangingCentre = pct(sway.style.left) + pct(sway.style.width) / 2;
    expect(hangingCentre, "the load is over the slot at the end of the unfinished row").toBeGreaterThan(lastTopRowTile);
  });

  it("animates only the hanging load, and only through the shared sway class", () => {
    const { container } = render(<ConstructionScene />);
    const { root, sway } = sceneParts(container);
    expect(sway.className).toContain("animate-crane-sway");
    expect(root.querySelectorAll(".animate-crane-sway")).toHaveLength(1);
  });
});
