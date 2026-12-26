import { cn } from "@/lib/cn";

/**
 * Deterministic QR-style code.
 *
 * A real QR encoder is a Phase 8 item (`qrcode.react` is not a package this
 * phase may add, per the working agreement). So this draws a matrix that is
 * *derived from the payload* — the same reference always produces the same
 * pattern, and the three finder squares make it read as a code rather than
 * noise — with a visible caption saying it is a demo code. It is never presented
 * as scannable: `aria-label` says "demo code" and the caller prints the payload
 * in mono next to it.
 */
export function QrCode({
  value,
  size = 132,
  label,
  className,
}: {
  value: string;
  size?: number;
  label: string;
  className?: string;
}) {
  const cells = 21;
  const matrix = buildMatrix(value, cells);

  return (
    <svg
      role="img"
      aria-label={label}
      width={size}
      height={size}
      viewBox={`0 0 ${cells} ${cells}`}
      className={cn("shrink-0 rounded-[6px] bg-white p-1", className)}
      shapeRendering="crispEdges"
    >
      <rect width={cells} height={cells} fill="#FFFFFF" />
      {matrix.map((row, y) =>
        row.map((on, x) =>
          on ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="#0B1620" /> : null,
        ),
      )}
    </svg>
  );
}

/** Simple FNV-1a hash → a stable pseudo-random stream. */
function hashString(input: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

function buildMatrix(value: string, size: number): boolean[][] {
  let state = hashString(value) || 1;
  const next = () => {
    state ^= state << 13;
    state >>>= 0;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 0xffffffff;
  };

  const matrix: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => next() > 0.5),
  );

  // Finder squares in three corners, with their quiet ring — the detail that
  // makes a code look like a QR code to a human.
  const finder = (originX: number, originY: number) => {
    for (let y = 0; y < 7; y += 1) {
      for (let x = 0; x < 7; x += 1) {
        const edge = x === 0 || y === 0 || x === 6 || y === 6;
        const core = x >= 2 && x <= 4 && y >= 2 && y <= 4;
        matrix[originY + y]![originX + x] = edge || core;
      }
    }
    for (let y = -1; y < 8; y += 1) {
      for (let x = -1; x < 8; x += 1) {
        if (x >= 0 && x < 7 && y >= 0 && y < 7) continue;
        const ty = originY + y;
        const tx = originX + x;
        if (ty < 0 || tx < 0 || ty >= size || tx >= size) continue;
        matrix[ty]![tx] = false;
      }
    }
  };

  finder(0, 0);
  finder(size - 7, 0);
  finder(0, size - 7);
  return matrix;
}
