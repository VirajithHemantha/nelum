/**
 * Small height-field water simulation (classic two-buffer wave equation).
 * Runs on the CPU on a coarse grid, so it needs no float render targets and
 * behaves the same on every phone. The shader reads slopes from `data`.
 */
export class Ripple {
  /** RGBA per cell: slope x, slope y, height, dissolve amount */
  readonly data: Float32Array;
  private cur: Float32Array;
  private prev: Float32Array;
  private wet: Float32Array;

  constructor(
    readonly cols: number,
    readonly rows: number,
    private damping: number
  ) {
    const n = cols * rows;
    this.data = new Float32Array(n * 4);
    this.cur = new Float32Array(n);
    this.prev = new Float32Array(n);
    this.wet = new Float32Array(n);
  }

  /** Press the surface at (u, v) in 0..1. Radius is in cells. */
  drop(u: number, v: number, radius: number, strength: number, wet = 0, wetRadius = radius) {
    const cx = u * this.cols;
    const cy = v * this.rows;
    const reach = Math.ceil(Math.max(radius, wetRadius) * 2);
    const x0 = Math.max(1, Math.floor(cx - reach));
    const x1 = Math.min(this.cols - 2, Math.ceil(cx + reach));
    const y0 = Math.max(1, Math.floor(cy - reach));
    const y1 = Math.min(this.rows - 2, Math.ceil(cy + reach));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const d2 = (x - cx) ** 2 + (y - cy) ** 2;
        const i = y * this.cols + x;
        this.cur[i] -= strength * Math.exp(-d2 / (radius * radius));
        if (wet) this.wet[i] = Math.min(1.2, this.wet[i] + wet * Math.exp(-d2 / (wetRadius * wetRadius)));
      }
    }
  }

  step(wetDecay = 1) {
    const { cols, rows, cur, prev, wet, damping } = this;
    for (let y = 1; y < rows - 1; y++) {
      for (let x = 1, i = y * cols + 1; x < cols - 1; x++, i++) {
        const around = cur[i - 1] + cur[i + 1] + cur[i - cols] + cur[i + cols];
        prev[i] = (cur[i] * 2 - prev[i] + (around - 4 * cur[i]) * 0.22) * damping;
        if (wetDecay !== 1) wet[i] *= wetDecay;
      }
    }
    this.cur = prev;
    this.prev = cur;
  }

  pack() {
    const { cols, rows, cur, wet, data } = this;
    for (let y = 1; y < rows - 1; y++) {
      for (let x = 1, i = y * cols + 1; x < cols - 1; x++, i++) {
        const j = i * 4;
        data[j] = cur[i + 1] - cur[i - 1];
        data[j + 1] = cur[i + cols] - cur[i - cols];
        data[j + 2] = cur[i];
        data[j + 3] = wet[i];
      }
    }
  }
}
