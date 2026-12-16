import Image from "next/image";
import { sdgIconSrc, type SdgGoal } from "@/content/sdg";
import { cn } from "@/lib/cn";

// The 404's building site: a half-finished tower of SDG tiles on the left, a
// tower crane on the right with its jib reaching over the tower and one more
// tile on the hook, a small barrier between them. The ground is the hazard
// tape the caller renders directly under this box, so every element's bottom
// edge is this box's bottom edge and nothing floats.
//
// One coordinate system for everything: a 500x260 plane, ground at y=260.
// The crane, foundation and barrier are an SVG on that plane; the tiles are
// HTML positioned in percent of the same plane, because they are real UN
// icons and have to go through next/image (an SVG <image> would ship each
// 60-80 KB JPG as is). The box keeps the plane's aspect ratio, so the two
// layers stay registered at every width and the whole scene just scales, which
// is also how it "simplifies" on a phone: smaller, same composition, never
// overlapping the text above it because it is its own block in the flow, not
// an overlay.
//
// The SDG tiles are used exactly as downloaded (content/sdg.ts: the UN's one
// condition is no recoloring, distortion or cropping), which is also why they
// are the only colors on the page that are not site tokens.
const PLANE_W = 500;
const PLANE_H = 260;
const TILE = 44;
const PITCH = TILE + 3;
const TOWER_X = 34;
const GROUND = PLANE_H;

// Bottom row first. The top row is one short on purpose: the gap at its right
// end is where the hoisted tile is about to go.
const TOWER_ROWS: SdgGoal[][] = [
  [1, 2, 3],
  [4, 5, 6],
  [7, 8],
];
const HOISTED_GOAL: SdgGoal = 17;

// The hook assembly's box, in plane units: centred on the trolley (x=150),
// hanging from the jib (y=43) to the hoisted tile's bottom edge. Its top
// centre is the pivot the sway rotates around.
const HOOK = { x: 120, y: 43, w: 60, h: 71 };

const pct = (value: number, of: number) => `${(value / of) * 100}%`;

function Tile({ goal, x, y, className }: { goal: SdgGoal; x: number; y: number; className?: string }) {
  return (
    <span
      className={cn("absolute block", className)}
      style={{
        left: pct(x, PLANE_W),
        top: pct(y, PLANE_H),
        width: pct(TILE, PLANE_W),
        height: pct(TILE, PLANE_H),
      }}
    >
      <Image src={sdgIconSrc(goal)} alt="" fill sizes="56px" className="object-contain" />
    </span>
  );
}

// Jib as a two-chord truss: a flat top chord and a bottom chord that slopes
// up to the tip, joined by a zigzag. Computed rather than typed out so the
// diagonals stay evenly spaced if the span changes.
function jibTruss(tipX: number, rootX: number, y: number) {
  const bays = 14;
  const rise = 8;
  const points: string[] = [];
  for (let i = 0; i <= bays; i += 1) {
    const x = tipX + ((rootX - tipX) * i) / bays;
    const bottom = y + rise * (i / bays);
    points.push(`${x.toFixed(1)},${(i % 2 === 0 ? y : bottom).toFixed(1)}`);
  }
  return points.join(" ");
}

export function ConstructionScene({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none relative select-none", className)}
      style={{ aspectRatio: `${PLANE_W} / ${PLANE_H}` }}
    >
      <svg
        viewBox={`0 0 ${PLANE_W} ${PLANE_H}`}
        className="absolute inset-0 size-full fill-none stroke-gold"
        strokeWidth={2}
        strokeLinejoin="round"
        focusable="false"
      >
        <defs>
          {/* The same gold/ink diagonal as the ground tape (.hazard-stripes),
              so the barrier reads as part of the same kit. */}
          <pattern
            id="construction-barrier-stripes"
            width={10}
            height={10}
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width={5} height={10} className="fill-gold stroke-none" />
            <rect x={5} width={5} height={10} className="fill-ink stroke-none" />
          </pattern>
        </defs>

        {/* Foundation: a wide slab the mast stands on, so the crane is
            anchored, not planted on a line. */}
        <rect x={364} y={GROUND - 14} width={52} height={14} className="fill-paper/15" />
        <line x1={372} y1={GROUND - 14} x2={372} y2={GROUND - 20} />
        <line x1={408} y1={GROUND - 14} x2={408} y2={GROUND - 20} />

        {/* Lattice mast: two rails with zigzag bracing between them. */}
        <line x1={381} y1={GROUND - 20} x2={381} y2={40} />
        <line x1={399} y1={GROUND - 20} x2={399} y2={40} />
        <polyline points="381,50 399,78 381,106 399,134 381,162 399,190 381,218 399,240" strokeWidth={1.5} />

        {/* Jib toward the tower, counter-jib behind the mast with its
            counterweight, and the apex bracing both arms. */}
        <line x1={110} y1={40} x2={390} y2={40} />
        <polyline points={jibTruss(110, 390, 40)} strokeWidth={1.25} />
        <line x1={390} y1={40} x2={462} y2={40} />
        <rect x={444} y={40} width={18} height={16} className="fill-gold stroke-none" />
        <line x1={390} y1={12} x2={390} y2={40} />
        <line x1={390} y1={12} x2={124} y2={40} strokeWidth={1.25} />
        <line x1={390} y1={12} x2={456} y2={40} strokeWidth={1.25} />
        <rect x={398} y={40} width={16} height={12} className="fill-ink" />

        {/* Trolley the cable runs through. */}
        <rect x={144} y={36} width={12} height={8} className="fill-gold stroke-none" />

        {/* A barrier standing on the ground between tower and crane. */}
        <line x1={230} y1={GROUND - 28} x2={230} y2={GROUND} />
        <line x1={282} y1={GROUND - 28} x2={282} y2={GROUND} />
        <rect
          x={226}
          y={GROUND - 28}
          width={60}
          height={10}
          fill="url(#construction-barrier-stripes)"
          strokeWidth={1.5}
        />
      </svg>

      {TOWER_ROWS.map((row, rowIndex) =>
        row.map((goal, colIndex) => (
          <Tile
            key={goal}
            goal={goal}
            x={TOWER_X + colIndex * PITCH}
            y={GROUND - TILE - rowIndex * PITCH}
            className="opacity-90"
          />
        )),
      )}

      {/* The hanging assembly sways as one piece around the trolley. Its box
          is the pivot's frame: origin-top is the trolley, so the cable, hook,
          slings and tile swing together like a real load. */}
      <div
        className="absolute origin-top animate-crane-sway"
        style={{
          left: pct(HOOK.x, PLANE_W),
          top: pct(HOOK.y, PLANE_H),
          width: pct(HOOK.w, PLANE_W),
          height: pct(HOOK.h, PLANE_H),
        }}
      >
        <svg
          viewBox={`0 0 ${HOOK.w} ${HOOK.h}`}
          className="absolute inset-0 size-full fill-none stroke-gold"
          strokeWidth={1.5}
          focusable="false"
        >
          <line x1={30} y1={0} x2={30} y2={17} />
          <rect x={27} y={15} width={6} height={8} className="fill-gold stroke-none" />
          <line x1={30} y1={22} x2={8} y2={27} strokeWidth={1} />
          <line x1={30} y1={22} x2={52} y2={27} strokeWidth={1} />
        </svg>
        <span
          className="absolute block opacity-90"
          style={{
            left: pct(8, HOOK.w),
            top: pct(27, HOOK.h),
            width: pct(TILE, HOOK.w),
            height: pct(TILE, HOOK.h),
          }}
        >
          <Image src={sdgIconSrc(HOISTED_GOAL)} alt="" fill sizes="56px" className="object-contain" />
        </span>
      </div>
    </div>
  );
}
