// `npm run icons`: draws the app icon (the lime "//" from the OJT//TRACKER mark) and writes
// every PNG the app needs. Uses Next's built-in renderer (next/og), so no extra dependencies.
// Re-run it after changing the design below, then commit the PNGs.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { ImageResponse } from "next/og";
import { createElement as h } from "react";

const BACKGROUND = "#0e0f0c";
const LIME = "#c6f432";

type Variant = {
  file: string;
  size: number;
  /** Rounded tile with transparent corners. Off where the OS applies its own mask. */
  rounded: boolean;
  /** How big the mark is relative to the tile. Maskable icons keep it inside the safe zone. */
  scale: number;
};

const VARIANTS: Variant[] = [
  { file: "public/icons/icon-192.png", size: 192, rounded: true, scale: 1 },
  { file: "public/icons/icon-512.png", size: 512, rounded: true, scale: 1 },
  // Android crops maskable icons to a circle/squircle; the safe zone is the middle 80%.
  { file: "public/icons/icon-maskable-512.png", size: 512, rounded: false, scale: 0.72 },
  // iOS rounds the corners itself and shows transparency as black, so fill the square.
  { file: "src/app/apple-icon.png", size: 180, rounded: false, scale: 0.9 },
  // Browser tab icon: slightly larger mark so it still reads at 16px.
  { file: "src/app/icon.png", size: 96, rounded: true, scale: 1.12 },
];

function mark({ size, rounded, scale }: Variant) {
  const barWidth = size * 0.12 * scale;
  const barHeight = size * 0.54 * scale;
  const bar = () =>
    h("div", {
      style: {
        width: barWidth,
        height: barHeight,
        background: LIME,
        borderRadius: barWidth * 0.18,
        transform: "rotate(22deg)",
      },
    });

  return h(
    "div",
    {
      style: {
        width: size,
        height: size,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: size * 0.1 * scale,
        background: BACKGROUND,
        borderRadius: rounded ? size * 0.22 : 0,
      },
    },
    bar(),
    bar(),
  );
}

async function main() {
  for (const variant of VARIANTS) {
    const image = new ImageResponse(mark(variant), { width: variant.size, height: variant.size });
    const target = join(process.cwd(), variant.file);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, Buffer.from(await image.arrayBuffer()));
    console.log(`${variant.file} (${variant.size}px)`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
