import type { APIRoute, GetStaticPaths } from "astro";
import sharp from "sharp";
import { formatDate, getRoutablePosts, postSlug, type BlogPost, type ShoesRole } from "@/utils/posts";

const ORCA_PATH =
  "M32.2 28.8 31.7 30.5 31.7 32.0 31.8 32.9 32.3 34.2 33.9 37.0 35.4 38.9 37.5 41.0 39.4 42.6 43.4 45.4 46.9 47.4 51.5 49.6 60.6 52.5 66.3 53.8 68.9 53.7 69.8 53.2 70.2 52.8 70.5 51.8 70.5 51.1 70.0 49.1 68.6 45.8 67.1 43.0 64.7 39.7 61.7 36.1 58.6 33.1 55.4 30.7 52.3 29.0 49.1 27.6 44.7 26.1 42.8 25.8 39.4 25.7 36.2 26.1 34.1 27.0 33.2 27.6ZM47.4 1.6 42.3 2.1 37.2 3.2 32.8 4.7 28.3 6.6 24.1 9.0 20.8 11.3 17.6 13.9 14.1 17.4 10.7 21.7 8.3 25.5 6.5 28.8 4.6 33.5 3.1 38.5 2.4 42.4 1.9 47.0 1.9 51.8 2.3 55.7 3.1 60.2 4.9 66.0 6.2 69.3 8.4 73.5 10.8 77.2 14.3 81.5 17.7 84.9 21.3 87.8 26.1 90.9 30.0 92.9 33.9 94.5 38.4 95.9 43.1 96.8 47.7 97.2 52.7 97.2 57.8 96.7 62.8 95.6 67.3 94.1 71.7 92.2 76.0 89.8 79.3 87.5 82.5 84.9 86.0 81.4 89.4 77.2 91.8 73.3 93.6 70.0 95.5 65.3 97.0 60.3 97.7 56.4 98.2 51.8 98.2 47.0 97.8 43.1 97.0 38.6 95.2 32.8 93.9 29.5 91.7 25.3 89.3 21.7 85.8 17.3 82.4 13.9 78.8 11.0 74.0 7.9 70.1 5.9 66.2 4.3 61.7 2.9 57.0 2.0 52.4 1.6ZM69.7 10.8 73.1 12.8 76.9 15.4 79.3 17.4 83.4 21.7 85.8 24.9 88.2 28.7 90.3 33.1 91.6 36.7 92.5 40.2 93.2 44.6 93.4 46.6 93.3 53.4 92.7 57.9 91.7 61.7 90.2 66.1 88.3 69.9 86.8 72.6 85.2 74.7 78.7 72.8 70.4 70.0 60.3 65.9 51.9 61.9 46.5 60.0 42.7 59.1 39.9 58.7 36.3 58.7 33.1 59.4 31.9 59.8 30.0 60.9 29.0 61.7 27.7 63.2 26.8 64.7 26.1 66.1 25.5 68.3 25.1 70.4 25.0 72.6 25.0 74.3 26.0 79.4 26.8 81.8 28.1 84.5 30.3 87.8 30.2 87.9 25.4 85.0 22.4 82.8 21.0 81.6 16.6 77.0 14.5 74.2 11.9 70.1 10.1 66.3 8.6 62.4 7.5 58.2 6.9 54.1 6.7 51.8 6.8 45.7 7.3 41.6 8.4 37.0 9.9 32.8 11.8 28.8 13.9 25.3 16.3 22.1 18.3 19.9 22.6 15.9 25.5 13.7 29.1 11.5 33.5 9.4 37.6 7.9 41.7 6.9 45.5 6.3 48.0 6.1 51.9 6.1 54.4 6.3 57.7 6.8 62.4 7.9 65.6 9.0Z";

const SANS_FONT = "'Liberation Sans', 'DejaVu Sans', 'Segoe UI', Arial, sans-serif";
const MONO_FONT = "'DejaVu Sans Mono', 'Liberation Mono', Consolas, 'Courier New', monospace";

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function wrapText(text: string, maxChars: number, maxLines: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  let truncated = false;

  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (next.length <= maxChars) {
      cur = next;
    } else {
      if (lines.length === maxLines - 1) {
        truncated = true;
        break;
      }
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  if (truncated && lines.length > 0) {
    lines[lines.length - 1] = `${lines[lines.length - 1].replace(/[.,:;—-]?$/, "")}…`;
  }
  return lines;
}

function shortShoesBadge(shoes: ShoesRole): string {
  switch (shoes) {
    case "dancer":
      return "Dancer’s shoes";
    case "engineer":
      return "Engineer’s shoes";
    case "product-owner":
      return "Product owner";
  }
}

function buildDanceMapSvg(): string {
  return `<g transform="translate(716, 62)">
    <rect x="0" y="0" width="420" height="394" rx="18" fill="#11181f" stroke="#263540" stroke-width="1.5"/>
    <text x="22" y="32" fill="#48bdbc" font-family="${MONO_FONT}" font-size="13" font-weight="700" letter-spacing="2.2">CASINO DANCE MAP</text>
    <circle cx="392" cy="27" r="5" fill="#e8b04b"/>
    <ellipse cx="210" cy="212" rx="134" ry="112" fill="none" stroke="#263540" stroke-width="1.5" stroke-dasharray="5 7"/>
    <path d="M 88 192 Q 152 94 270 106" fill="none" stroke="#2e4452" stroke-width="2.4"/>
    <path d="M 88 232 Q 152 330 270 318" fill="none" stroke="#2e4452" stroke-width="2.4"/>
    <path d="M 334 190 Q 324 134 282 108" fill="none" stroke="#2e4452" stroke-width="2.4"/>
    <path d="M 334 234 Q 324 290 282 316" fill="none" stroke="#2e4452" stroke-width="2.4"/>
    <path d="M 96 198 Q 210 152 324 198" fill="none" stroke="#48bdbc" stroke-width="2.8" opacity="0.65"/>
    <path d="M 88 190 Q 98 122 150 106" fill="none" stroke="#e8b04b" stroke-width="11" stroke-linecap="round" opacity="0.22"/>
    <path d="M 170 106 Q 268 120 326 190" fill="none" stroke="#e8b04b" stroke-width="11" stroke-linecap="round" opacity="0.22"/>
    <path d="M 322 228 Q 210 280 98 228" fill="none" stroke="#48bdbc" stroke-width="11" stroke-linecap="round" opacity="0.24"/>
    <path d="M 88 190 Q 98 122 150 106" fill="none" stroke="#e8b04b" stroke-width="3.8" stroke-linecap="round"/>
    <path d="M 170 106 Q 268 120 326 190" fill="none" stroke="#e8b04b" stroke-width="3.8" stroke-linecap="round"/>
    <path d="M 322 228 Q 210 280 98 228" fill="none" stroke="#48bdbc" stroke-width="3.8" stroke-linecap="round"/>
    <path d="M 54 198 C 16 164, 16 260, 54 226" fill="none" stroke="#48bdbc" stroke-width="3" stroke-linecap="round"/>
    <path d="M 366 198 C 404 164, 404 260, 366 226" fill="none" stroke="#48bdbc" stroke-width="2.4" stroke-linecap="round" opacity="0.6"/>
    <circle cx="262" cy="144" r="12" fill="#e8b04b" opacity="0.3"/>
    <circle cx="262" cy="144" r="5.5" fill="#e8b04b" stroke="#0a0a0b" stroke-width="2"/>
    <g transform="translate(80, 212)">
      <rect x="-42" y="-18" width="84" height="36" rx="18" fill="#48bdbc"/>
      <text x="0" y="6" text-anchor="middle" fill="#0a0a0b" font-family="${SANS_FONT}" font-size="16" font-weight="800">Open</text>
    </g>
    <g transform="translate(160, 102)">
      <rect x="-50" y="-17" width="100" height="34" rx="17" fill="#1b2630" stroke="#e8b04b" stroke-width="2"/>
      <text x="0" y="5" text-anchor="middle" fill="#f4f4f2" font-family="${SANS_FONT}" font-size="15" font-weight="700">Crossed</text>
    </g>
    <g transform="translate(278, 102)">
      <rect x="-44" y="-17" width="88" height="34" rx="17" fill="#1b2630" stroke="#394c5a" stroke-width="1.5"/>
      <text x="0" y="5" text-anchor="middle" fill="#aaabb3" font-family="${SANS_FONT}" font-size="15" font-weight="700">Closed</text>
    </g>
    <g transform="translate(338, 212)">
      <rect x="-42" y="-18" width="84" height="36" rx="18" fill="#1b2630" stroke="#e8b04b" stroke-width="2"/>
      <text x="0" y="6" text-anchor="middle" fill="#f4f4f2" font-family="${SANS_FONT}" font-size="16" font-weight="800">Caída</text>
    </g>
    <g transform="translate(160, 322)">
      <rect x="-52" y="-17" width="104" height="34" rx="17" fill="#1b2630" stroke="#394c5a" stroke-width="1.5"/>
      <text x="0" y="5" text-anchor="middle" fill="#aaabb3" font-family="${SANS_FONT}" font-size="14" font-weight="700">Right–right</text>
    </g>
    <g transform="translate(278, 322)">
      <rect x="-42" y="-17" width="84" height="34" rx="17" fill="#1b2630" stroke="#394c5a" stroke-width="1.5"/>
      <text x="0" y="5" text-anchor="middle" fill="#aaabb3" font-family="${SANS_FONT}" font-size="15" font-weight="700">Apart</text>
    </g>
  </g>`;
}

function renderPostOgSvg(post: BlogPost): string {
  const { title, description, tags, series, seriesOrder, seriesHub, shoes, pubDate } = post.data;
  const isBmd = series === "build-my-dance";

  const kicker = isBmd
    ? seriesOrder
      ? `BUILD MY DANCE · EPISODE ${seriesOrder}`
      : "BUILD MY DANCE · SEASON 1"
    : "BIG BLACK DORCA · FIELD NOTE";

  const displayTitle = isBmd && seriesHub ? "Build My Dance" : title;
  const titleMaxChars = isBmd ? 19 : 30;
  const titleFontSize = isBmd
    ? displayTitle.length > 34
      ? 52
      : 62
    : displayTitle.length > 52
      ? 52
      : 62;
  const titleLineHeight = Math.round(titleFontSize * 1.18);
  const titleLines = wrapText(displayTitle, titleMaxChars, 3);

  const descMaxChars = isBmd ? 40 : 60;
  const descLines = wrapText(description, descMaxChars, 2);

  const titleStartY = 185;
  const afterTitleY = titleStartY + (titleLines.length - 1) * titleLineHeight;
  const descStartY = afterTitleY + 44;

  const pillItems: Array<{ text: string; accent: boolean }> =
    isBmd && seriesHub
      ? [
          { text: "Dancer", accent: false },
          { text: "Engineer", accent: false },
          { text: "Product owner", accent: true },
        ]
      : shoes
        ? [
            { text: shortShoesBadge(shoes), accent: true },
            ...tags
              .filter((t) => t !== "build-my-dance")
              .slice(0, 2)
              .map((t) => ({ text: `#${t}`, accent: false })),
          ]
        : tags.slice(0, 4).map((t) => ({ text: `#${t}`, accent: false }));

  let pillX = 72;
  const pillY = Math.min(432, descStartY + descLines.length * 34 + 14);
  const maxPillRight = isBmd ? 688 : 1120;

  const pillsSvg = pillItems
    .map((item) => {
      const w = Math.max(84, Math.round(item.text.length * 10.6 + 30));
      if (pillX + w > maxPillRight) return "";
      const stroke = item.accent ? "#e8b04b" : "#48bdbc";
      const fill = item.accent ? "#231c12" : "#112228";
      const svg = `<g transform="translate(${pillX}, ${pillY})">
        <rect x="0" y="0" width="${w}" height="38" rx="19" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>
        <text x="${w / 2}" y="25" text-anchor="middle" fill="#f4f4f2" font-family="${MONO_FONT}" font-size="16" font-weight="700">${escapeXml(item.text)}</text>
      </g>`;
      pillX += w + 12;
      return svg;
    })
    .filter(Boolean)
    .join("\n");

  const rightGraphic = isBmd
    ? buildDanceMapSvg()
    : `<g transform="translate(885, 86) scale(2.85)" opacity="0.14">
        <path fill="#48bdbc" fill-rule="evenodd" d="${ORCA_PATH}"/>
      </g>`;

  const rightFooter = isBmd ? "buildmy.dance" : formatDate(pubDate).toUpperCase();

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#0a0a0b"/>
        <stop offset="62%" stop-color="#0c151a"/>
        <stop offset="100%" stop-color="#0d252b"/>
      </linearGradient>
      <linearGradient id="ray1" x1="0.85" y1="0" x2="0.25" y2="1">
        <stop offset="0%" stop-color="#48bdbc" stop-opacity="0.22"/>
        <stop offset="65%" stop-color="#12787d" stop-opacity="0.05"/>
        <stop offset="100%" stop-color="#0a0a0b" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="ray2" x1="0.95" y1="0" x2="0.5" y2="1">
        <stop offset="0%" stop-color="#e8b04b" stop-opacity="0.16"/>
        <stop offset="65%" stop-color="#0a0a0b" stop-opacity="0"/>
      </linearGradient>
    </defs>

    <rect width="1200" height="630" fill="url(#bg)"/>
    <polygon points="790,0 1000,0 690,515 470,515" fill="url(#ray1)"/>
    <polygon points="980,0 1165,0 910,515 745,515" fill="url(#ray2)"/>

    ${rightGraphic}

    <g transform="translate(72, 64)">
      <g transform="scale(0.46)">
        <path fill="#f4f4f2" fill-rule="evenodd" d="${ORCA_PATH}"/>
      </g>
      <circle cx="66" cy="23" r="5" fill="#48bdbc"/>
      <text x="84" y="30" fill="#48bdbc" font-family="${MONO_FONT}" font-size="20" font-weight="700" letter-spacing="2.8">${escapeXml(kicker)}</text>
    </g>

    ${titleLines
      .map(
        (line, i) =>
          `<text x="72" y="${titleStartY + i * titleLineHeight}" fill="#f4f4f2" font-family="${SANS_FONT}" font-size="${titleFontSize}" font-weight="800" letter-spacing="-1.4">${escapeXml(line)}</text>`
      )
      .join("\n")}

    ${descLines
      .map(
        (line, i) =>
          `<text x="72" y="${descStartY + i * 34}" fill="#b7bbc4" font-family="${SANS_FONT}" font-size="23" font-weight="400">${escapeXml(line)}</text>`
      )
      .join("\n")}

    ${pillsSvg}

    <path d="M0 520 C 310 474, 780 554, 1200 494 L 1200 630 L 0 630 Z" fill="#f7f7f5"/>
    <path d="M0 520 C 310 474, 780 554, 1200 494" fill="none" stroke="#48bdbc" stroke-width="3.5" opacity="0.9"/>

    <text x="72" y="582" fill="#0a0a0b" font-family="${MONO_FONT}" font-size="22" font-weight="700">blog.bigblackdorca.dev</text>
    <text x="1134" y="582" text-anchor="end" fill="#12787d" font-family="${MONO_FONT}" font-size="20" font-weight="700">${escapeXml(rightFooter)}</text>
  </svg>`;
}

export const getStaticPaths: GetStaticPaths = async () => {
  const posts = await getRoutablePosts();
  return posts.map((post) => ({
    params: { slug: postSlug(post) },
    props: { post },
  }));
};

export const GET: APIRoute = async ({ props }) => {
  const { post } = props as { post: BlogPost };
  const svg = renderPostOgSvg(post);
  const jpeg = await sharp(Buffer.from(svg))
    .jpeg({ quality: 88, mozjpeg: true })
    .toBuffer();

  return new Response(new Uint8Array(jpeg), {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
};
