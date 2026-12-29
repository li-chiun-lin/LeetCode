/**
 * Interactive GIF-parity atelier SVG stage for LeetCode #3:
 * Longest Substring Without Repeating Characters.
 * Grounded strictly in `0/3. Longest Substring Without Repeating Characters.md`:
 *   - map<char, bool> inWindow;
 *   - int left = 0, right = 0, maxLen = 0;
 *   - On collision: maxLen = max(maxLen, right - left); shrink left until duplicate is cleared.
 *   - On unique char: inWindow[s[right++]] = true;
 *   - Return max(maxLen, right - left);
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    createAtelierCanvas,
    drawArrowSegment,
    drawArrowhead,
    drawAtelierHeader,
    drawCard,
    drawPill,
    drawVectorIcon,
    estTextWidth,
    fitFontSize,
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

const STAGE_W = 920;
const PAD_X = 32;
const CONTENT_W = STAGE_W - 2 * PAD_X; // 856

function displayChar(ch) {
    if (ch === " ") return "sp";
    if (ch === "\t") return "\\t";
    if (ch === "\n") return "\\n";
    if (ch === "\r") return "\\r";
    return ch;
}

function quoteSnippet(str, maxChars = 14) {
    if (str.length <= maxChars) return `"${str}"`;
    return `"${str.slice(0, maxChars - 3)}..."`;
}

function sortKeys(keys) {
    return [...keys].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

function computeWindowLayout(n, cardY) {
    if (n === 0) {
        const tileW = 82;
        const tileH = 62;
        const tileY0 = cardY + 80;
        const endW = 48;
        const endX = STAGE_W / 2 - endW / 2;
        return {
            tiles: [],
            endSlot: { x: endX, y: tileY0 + 8, w: endW, h: tileH - 16, cx: endX + endW / 2, cy: tileY0 + tileH / 2, row: 0 },
            tileH,
            tileGap: 20,
            twoRows: false,
            rowRanges: [[0, 0]],
            rowY: [tileY0],
            cardH: 206,
            idxOffsetY: 21,
        };
    }

    if (n <= 12) {
        const tileH = 62;
        const tileY0 = cardY + 80; // 142 when cardY = 62
        if (n <= 6) {
            const tileW = 82;
            const tileGap = 20;
            const endW = 36;
            const totalTilesW = n * tileW + (n - 1) * tileGap;
            const startX = STAGE_W / 2 - totalTilesW / 2;
            const tiles = Array.from({ length: n }, (_, i) => {
                const x = startX + i * (tileW + tileGap);
                return { x, y: tileY0, w: tileW, h: tileH, cx: x + tileW / 2, cy: tileY0 + tileH / 2, row: 0 };
            });
            const endX = startX + n * (tileW + tileGap);
            return {
                tiles,
                endSlot: { x: endX, y: tileY0 + 8, w: endW, h: tileH - 16, cx: endX + endW / 2, cy: tileY0 + tileH / 2, row: 0 },
                tileH,
                tileGap,
                twoRows: false,
                rowRanges: [[0, n]],
                rowY: [tileY0],
                cardH: 206,
                idxOffsetY: 21,
            };
        }

        const endW = 32;
        const tileGap = n <= 8 ? 12 : 8;
        const maxUsable = CONTENT_W - 52; // 804
        const tileW = Math.min(82, Math.floor((maxUsable - endW - n * tileGap) / n));
        const totalW = n * (tileW + tileGap) + endW;
        const startX = STAGE_W / 2 - totalW / 2;
        const tiles = Array.from({ length: n }, (_, i) => {
            const x = startX + i * (tileW + tileGap);
            return { x, y: tileY0, w: tileW, h: tileH, cx: x + tileW / 2, cy: tileY0 + tileH / 2, row: 0 };
        });
        const endX = startX + n * (tileW + tileGap);
        return {
            tiles,
            endSlot: { x: endX, y: tileY0 + 8, w: endW, h: tileH - 16, cx: endX + endW / 2, cy: tileY0 + tileH / 2, row: 0 },
            tileH,
            tileGap,
            twoRows: false,
            rowRanges: [[0, n]],
            rowY: [tileY0],
            cardH: 206,
            idxOffsetY: 21,
        };
    }

    // Wrapped 2-row layout for 13..30 characters
    const perRow = Math.ceil(n / 2);
    const endW = 30;
    const tileGap = 6;
    const maxUsable = CONTENT_W - 52; // 804
    const row1Count = n - perRow;
    const maxCols = Math.max(perRow, row1Count + 1);
    const tileW = Math.min(54, Math.floor((maxUsable - endW - maxCols * tileGap) / maxCols));
    const tileH = 44;
    const row0Y = cardY + 76;
    const row1Y = row0Y + tileH + 78; // generous band for idx, left pill, right pill, & DUP arc
    const tiles = [];

    // Row 0
    const row0TotalW = perRow * tileW + (perRow - 1) * tileGap;
    const row0X0 = STAGE_W / 2 - row0TotalW / 2;
    for (let i = 0; i < perRow; i += 1) {
        const x = row0X0 + i * (tileW + tileGap);
        tiles.push({ x, y: row0Y, w: tileW, h: tileH, cx: x + tileW / 2, cy: row0Y + tileH / 2, row: 0 });
    }

    // Row 1 + trailing end sentinel
    const row1TotalW = row1Count * (tileW + tileGap) + endW;
    const row1X0 = STAGE_W / 2 - row1TotalW / 2;
    for (let i = perRow; i < n; i += 1) {
        const local = i - perRow;
        const x = row1X0 + local * (tileW + tileGap);
        tiles.push({ x, y: row1Y, w: tileW, h: tileH, cx: x + tileW / 2, cy: row1Y + tileH / 2, row: 1 });
    }
    const endX = row1X0 + row1Count * (tileW + tileGap);
    const endSlot = { x: endX, y: row1Y + 6, w: endW, h: tileH - 12, cx: endX + endW / 2, cy: row1Y + tileH / 2, row: 1 };

    return {
        tiles,
        endSlot,
        tileH,
        tileGap,
        twoRows: true,
        rowRanges: [
            [0, perRow],
            [perRow, n],
        ],
        rowY: [row0Y, row1Y],
        cardH: row1Y + tileH + 58 - cardY,
        idxOffsetY: 14,
    };
}

function computeMapGrid(keyCount, cardX, cardY, cardW) {
    const innerW = cardW - 32; // 388
    const startY = cardY + 44;

    if (keyCount === 0) {
        return { slots: [], gridH: 68, cols: 1, chipH: 68, startY, compact: false };
    }

    if (keyCount <= 4) {
        const chipW = 88;
        const chipH = 68;
        const gap = 12;
        const totalW = keyCount * chipW + (keyCount - 1) * gap;
        const x0 = cardX + (cardW - totalW) / 2;
        const slots = Array.from({ length: keyCount }, (_, idx) => {
            const x = x0 + idx * (chipW + gap);
            return { x, y: startY, w: chipW, h: chipH, cx: x + chipW / 2, cy: startY + chipH / 2 };
        });
        return { slots, gridH: chipH, cols: keyCount, chipH, startY, compact: false };
    }

    if (keyCount <= 6) {
        const gap = 8;
        const chipW = Math.floor((innerW - (keyCount - 1) * gap) / keyCount);
        const chipH = 68;
        const totalW = keyCount * chipW + (keyCount - 1) * gap;
        const x0 = cardX + (cardW - totalW) / 2;
        const slots = Array.from({ length: keyCount }, (_, idx) => {
            const x = x0 + idx * (chipW + gap);
            return { x, y: startY, w: chipW, h: chipH, cx: x + chipW / 2, cy: startY + chipH / 2 };
        });
        return { slots, gridH: chipH, cols: keyCount, chipH, startY, compact: keyCount >= 5 };
    }

    const cols = 6;
    const rows = Math.ceil(keyCount / cols);
    const gapX = 6;
    const gapY = rows <= 2 ? 10 : rows <= 3 ? 8 : 6;
    const chipW = Math.floor((innerW - (cols - 1) * gapX) / cols);
    const chipH = rows <= 2 ? 52 : rows <= 3 ? 44 : 36;
    const totalW = cols * chipW + (cols - 1) * gapX;
    const x0 = cardX + (cardW - totalW) / 2;
    const slots = Array.from({ length: keyCount }, (_, idx) => {
        const r = Math.floor(idx / cols);
        const c = idx % cols;
        const x = x0 + c * (chipW + gapX);
        const y = startY + r * (chipH + gapY);
        return { x, y, w: chipW, h: chipH, cx: x + chipW / 2, cy: y + chipH / 2 };
    });
    const gridH = rows * chipH + (rows - 1) * gapY;
    return { slots, gridH, cols, chipH, startY, compact: true };
}

function drawPointerBadge(parent, cx, cy, text, fill, border, fg, pointToY, side, arrowTargetX = cx) {
    const bw = Math.max(66, Math.min(82, Math.ceil(estTextWidth(text, 10, true) + 20)));
    const bh = 20;
    const clampedCx = Math.max(PAD_X + bw / 2 + 8, Math.min(STAGE_W - PAD_X - bw / 2 - 8, cx));
    const startY = side === "above" ? cy + bh / 2 : cy - bh / 2;
    drawArrowSegment(parent, [clampedCx, startY], [arrowTargetX, pointToY], border, {
        width: 1.9,
        headLen: 5.8,
        headHalfW: 3.6,
    });
    drawPill(parent, clampedCx, cy, bw, bh, text, {
        fill,
        border,
        fg,
        fontFamily: FONT_MONO,
        fontSize: 10,
        fontWeight: 700,
    });
    return { cx: clampedCx, w: bw };
}

function drawWindowBrackets(parent, layout, left, right, mode) {
    const { tiles, rowRanges, tileGap, tileH } = layout;
    if (tiles.length === 0) {
        // Empty string marker hairline at end sentinel
        const es = layout.endSlot;
        parent.appendChild(
            svgEl("rect", {
                x: es.x - 10,
                y: es.y - 6,
                width: 4,
                height: es.h + 12,
                rx: 2,
                fill: PALETTE.brass,
            })
        );
        return;
    }

    let wFill = PALETTE.tealBg;
    let wStroke = PALETTE.teal;
    if (mode === "collision") {
        wFill = PALETTE.crimsonBg;
        wStroke = PALETTE.crimsonBright;
    } else if (mode === "return") {
        wFill = PALETTE.emeraldBg;
        wStroke = PALETTE.emerald;
    } else if (mode === "shrink_skip" || mode === "shrink_dup") {
        wFill = PALETTE.brassBg;
        wStroke = PALETTE.brass;
    }

    if (right <= left) {
        // Empty window marker hairline
        let hx;
        let hy;
        if (left < tiles.length) {
            const t = tiles[left];
            const prevSameRow = left > 0 && tiles[left - 1].row === t.row;
            hx = prevSameRow ? t.x - tileGap / 2 - 2 : t.x - 9;
            hy = t.y - 9;
        } else {
            const last = tiles[tiles.length - 1];
            hx = last.x + last.w + 5;
            hy = last.y - 9;
        }
        parent.appendChild(
            svgEl("rect", {
                x: hx,
                y: hy,
                width: 4,
                height: tileH + 18,
                rx: 2,
                fill: PALETTE.brass,
            })
        );
        return;
    }

    const padSide = Math.min(7, Math.max(2.5, tileGap / 2 - 1));
    for (const [rStart, rEnd] of rowRanges) {
        const s = Math.max(left, rStart);
        const e = Math.min(right, rEnd);
        if (s >= e) continue;
        const tFirst = tiles[s];
        const tLast = tiles[e - 1];
        const bx0 = tFirst.x - padSide;
        const bx1 = tLast.x + tLast.w + padSide;
        parent.appendChild(
            svgEl("rect", {
                x: bx0,
                y: tFirst.y - 10,
                width: bx1 - bx0,
                height: tFirst.h + 20,
                rx: 12,
                fill: wFill,
                stroke: wStroke,
                "stroke-width": 2.2,
            })
        );
    }
}

function renderSlidingWindowSvg(snap) {
    const {
        chars,
        rawStr,
        left,
        right,
        inWindow,
        maxLen,
        prevMaxLen,
        bestSpan,
        badgeText,
        badgeTone,
        badgeIcon,
        codeNote,
        codeColor,
        eventNote,
        eventColor,
        mode,
        activeTile = -1,
        dupIdx = -1,
        flashKey = null,
    } = snap;

    const n = chars.length;
    const winCardY = 62;
    const winLayout = computeWindowLayout(n, winCardY);
    const winCardH = winLayout.cardH;

    const midY = winCardY + winCardH + 12;
    const midGap = 16;
    const halfW = (CONTENT_W - midGap) / 2; // 420
    const mapCardX = PAD_X;
    const metricCardX = PAD_X + halfW + midGap;

    const sortedKeys = sortKeys(inWindow.keys());
    const mapGrid = computeMapGrid(sortedKeys.length, mapCardX, midY, halfW);
    const midH = Math.max(130, 44 + mapGrid.gridH + 18);

    const bestY = midY + midH + 12;
    const bestH = 80;
    const totalH = bestY + bestH + 18;

    const svg = createAtelierCanvas(STAGE_W, totalH, `Longest Substring interactive state: ${badgeText}`);

    // 1. Header
    drawAtelierHeader(svg, {
        title: "3. Longest Substring",
        subtitle: `|  s = ${quoteSnippet(rawStr, 16)}  |  Sliding window [left, right)`,
        badgeText,
        badgeTone,
        badgeIcon,
        width: STAGE_W,
    });

    // 2. Top Card: SLIDING WINDOW [left, right)
    const winBorder = mode === "collision" ? PALETTE.crimson : mode === "return" ? PALETTE.emerald : PALETTE.border;
    drawCard(svg, PAD_X, winCardY, CONTENT_W, winCardH, winBorder, mode === "collision" || mode === "return" ? 1.8 : 1.4);

    svg.appendChild(
        svgEl(
            "text",
            {
                x: PAD_X + 18,
                y: winCardY + 20,
                fill: PALETTE.textMuted,
                "font-family": FONT_UI,
                "font-size": 11,
                "font-weight": 700,
                "letter-spacing": "0.06em",
                "dominant-baseline": "central",
            },
            "SLIDING WINDOW  [left, right)"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            {
                x: PAD_X + CONTENT_W - 18,
                y: winCardY + 20,
                fill: codeColor,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(codeNote, 470, 11, 8.8, true),
                "text-anchor": "end",
                "dominant-baseline": "central",
            },
            codeNote
        )
    );

    // Sliding window bracket behind tiles
    drawWindowBrackets(svg, winLayout, left, right, mode);

    // Trailing end sentinel slot (index = s.size())
    const es = winLayout.endSlot;
    const atEnd = right === n;
    drawCard(svg, es.x, es.y, es.w, es.h, atEnd ? PALETTE.emerald : PALETTE.border, 1.2, PALETTE.cardInner, 7);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: es.cx,
                y: es.cy,
                fill: atEnd ? PALETTE.emerald : PALETTE.textSubtle,
                "font-family": FONT_MONO,
                "font-size": winLayout.twoRows ? 9 : 10,
                "font-weight": 700,
                "text-anchor": "middle",
                "dominant-baseline": "central",
            },
            "end"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            {
                x: es.cx,
                y: (n === 0 ? es.y + es.h + 13 : winLayout.rowY[es.row] + winLayout.tileH + winLayout.idxOffsetY),
                fill: atEnd ? PALETTE.emerald : PALETTE.textSubtle,
                "font-family": FONT_MONO,
                "font-size": winLayout.twoRows ? 9.5 : 11,
                "text-anchor": "middle",
                "dominant-baseline": "central",
            },
            String(n)
        )
    );

    if (n === 0) {
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: STAGE_W / 2,
                    y: winCardY + 124,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 11.5,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                'empty string s = ""  (loop skipped)'
            )
        );
    }

    // Character tiles 0..n-1
    const baseCharSize = winLayout.twoRows ? 15 : n <= 6 ? 24 : n <= 9 ? 20 : 17;
    for (let i = 0; i < n; i += 1) {
        const t = winLayout.tiles[i];
        const ch = displayChar(chars[i]);
        const inside = i >= left && i < right;
        const isDupPair = mode === "collision" && (i === dupIdx || i === right);
        const isErasing = (mode === "shrink_skip" || mode === "shrink_dup") && i === activeTile;
        const isEntering = mode === "expand" && i === activeTile;

        let tFill = PALETTE.cardInner;
        let tBorder = i === right ? PALETTE.borderStrong : PALETTE.border;
        let tFg = i === right ? PALETTE.text : PALETTE.textMuted;
        let tBw = 1.4;

        if (isDupPair) {
            svg.appendChild(
                svgEl("rect", {
                    x: t.x - 3.5,
                    y: t.y - 3.5,
                    width: t.w + 7,
                    height: t.h + 7,
                    rx: 12,
                    fill: "none",
                    stroke: PALETTE.crimsonGlow,
                    "stroke-width": 3.5,
                })
            );
            tFill = PALETTE.crimsonGlow;
            tBorder = PALETTE.crimsonBright;
            tFg = PALETTE.text;
            tBw = 2.2;
        } else if (mode === "return" && inside) {
            svg.appendChild(
                svgEl("rect", {
                    x: t.x - 3.5,
                    y: t.y - 3.5,
                    width: t.w + 7,
                    height: t.h + 7,
                    rx: 12,
                    fill: "none",
                    stroke: PALETTE.emeraldGlow,
                    "stroke-width": 3.5,
                })
            );
            tFill = PALETTE.emeraldGlow;
            tBorder = PALETTE.emerald;
            tFg = PALETTE.text;
            tBw = 2.0;
        } else if (isEntering) {
            tFill = PALETTE.tealGlow;
            tBorder = PALETTE.tealBright;
            tFg = PALETTE.text;
            tBw = 2.2;
        } else if (isErasing) {
            tFill = PALETTE.brassGlow;
            tBorder = PALETTE.brassBright;
            tFg = PALETTE.text;
            tBw = 2.2;
        } else if (inside) {
            tFill = "#143032";
            tBorder = PALETTE.teal;
            tFg = PALETTE.text;
            tBw = 1.6;
        } else if (i < left) {
            tFill = "#0e141b";
            tBorder = "#202b38";
            tFg = PALETTE.textSubtle;
            tBw = 1.2;
        }

        drawCard(svg, t.x, t.y, t.w, t.h, tBorder, tBw, tFill, winLayout.twoRows ? 7 : 9);
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: t.cx,
                    y: t.cy,
                    fill: tFg,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(ch, t.w - 8, baseCharSize, 10, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                ch
            )
        );

        const idxColor = isDupPair ? PALETTE.crimsonBright : mode === "return" && inside ? PALETTE.emerald : PALETTE.textSubtle;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: t.cx,
                    y: t.y + t.h + winLayout.idxOffsetY,
                    fill: idxColor,
                    "font-family": FONT_MONO,
                    "font-size": winLayout.twoRows ? 9.5 : 11,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                String(i)
            )
        );
    }

    // Pointer geometry
    const leftAnchor = left < n ? winLayout.tiles[left] : es;
    const rightAnchor = right < n ? winLayout.tiles[right] : es;
    const leftCx = leftAnchor.cx;
    const rightCx = rightAnchor.cx;

    // Detect whether a same-row collision DUP pill would collide horizontally with right pill
    let dupPillY = 0;
    let rightPillY = rightAnchor.y - 38;
    let drawSameRowCollisionArc = false;
    let colP0 = null;
    let colP2 = null;
    let colApexX = 0;
    let colPeakY = 0;
    if (mode === "collision" && dupIdx >= 0 && right < n) {
        const dupTile = winLayout.tiles[dupIdx];
        const curTile = winLayout.tiles[right];
        if (dupTile.row === curTile.row) {
            drawSameRowCollisionArc = true;
            const offset = Math.min(20, Math.max(6, dupTile.w * 0.22));
            colP0 = [dupTile.cx + offset, dupTile.y - 2];
            colP2 = [curTile.cx - offset, curTile.y - 2];
            colApexX = (colP0[0] + colP2[0]) / 2;
            const dist = Math.abs(colApexX - rightCx);
            if (dist < 68) {
                colPeakY = curTile.y - 19;
                dupPillY = curTile.y - 19;
                rightPillY = curTile.y - 44;
            } else {
                colPeakY = curTile.y - 32;
                dupPillY = curTile.y - 33;
                rightPillY = curTile.y - 38;
            }
        }
    }

    // Left pointer pill (below index row)
    const isShrink = mode === "shrink_skip" || mode === "shrink_dup";
    const leftPointY = leftAnchor.row === es.row && n === 0 ? es.y + es.h + 22 : winLayout.rowY[leftAnchor.row] + winLayout.tileH + (winLayout.twoRows ? 21 : 29);
    const leftPillY = winLayout.twoRows ? leftPointY + 17 : winCardY + winCardH - 17;
    drawPointerBadge(
        svg,
        leftCx,
        leftPillY,
        `left=${left}`,
        isShrink ? PALETTE.brassBg : PALETTE.indigoBg,
        isShrink ? PALETTE.brass : PALETTE.indigo,
        isShrink ? PALETTE.brassBright : PALETTE.text,
        leftPointY,
        "below",
        leftCx
    );

    // Right pointer pill (above tile row)
    const rFill = mode === "collision" ? PALETTE.crimsonBg : mode === "return" ? PALETTE.emeraldBg : PALETTE.tealBg;
    const rBorder = mode === "collision" ? PALETTE.crimson : mode === "return" ? PALETTE.emerald : PALETTE.teal;
    const rFg = mode === "collision" ? PALETTE.crimsonBright : mode === "return" ? PALETTE.emerald : PALETTE.tealBright;
    const rPointY = n === 0 ? es.y - 10 : winLayout.rowY[rightAnchor.row] - 11;
    const rPillY = n === 0 ? winCardY + 42 : winLayout.twoRows ? rightPillY : Math.min(104, rightPillY);
    drawPointerBadge(svg, rightCx, rPillY, `right=${right}`, rFill, rBorder, rFg, rPointY, "above", rightCx);

    // 3. Middle Left Card: map<char, bool> inWindow
    drawCard(svg, mapCardX, midY, halfW, midH);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: mapCardX + 16,
                y: midY + 20,
                fill: PALETTE.textMuted,
                "font-family": FONT_UI,
                "font-size": 11,
                "font-weight": 700,
                "letter-spacing": "0.06em",
                "dominant-baseline": "central",
            },
            "map<char, bool> inWindow"
        )
    );

    let trueCount = 0;
    for (const v of inWindow.values()) {
        if (v) trueCount += 1;
    }
    svg.appendChild(
        svgEl(
            "text",
            {
                x: mapCardX + halfW - 16,
                y: midY + 20,
                fill: trueCount > 0 ? PALETTE.tealBright : PALETTE.textSubtle,
                "font-family": FONT_MONO,
                "font-size": 11,
                "text-anchor": "end",
                "dominant-baseline": "central",
            },
            `${trueCount} true`
        )
    );

    const mapChipCenters = new Map();
    if (sortedKeys.length === 0) {
        drawCard(svg, mapCardX + 16, mapGrid.startY, halfW - 32, mapGrid.gridH, PALETTE.border, 1.2, PALETTE.cardInner, 9);
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: mapCardX + halfW / 2,
                    y: mapGrid.startY + mapGrid.gridH / 2,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 11.5,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                "empty map  (no chars seen yet)"
            )
        );
    } else {
        for (let idx = 0; idx < sortedKeys.length; idx += 1) {
            const ch = sortedKeys[idx];
            const slot = mapGrid.slots[idx];
            mapChipCenters.set(ch, slot);

            const isOn = Boolean(inWindow.get(ch));
            const isFlash = ch === flashKey;

            let mFill = isOn ? PALETTE.tealBg : PALETTE.cardInner;
            let mBorder = isOn ? PALETTE.teal : PALETTE.border;
            let mBw = isFlash ? 2.1 : 1.4;
            let keyFg = isOn ? PALETTE.text : PALETTE.textSubtle;
            let valFg = isOn ? PALETTE.tealBright : PALETTE.textSubtle;
            let iconKind = isOn ? "check" : "cross";
            let statusTxt = isOn ? "true" : "false";

            if (isFlash && mode === "collision") {
                svg.appendChild(
                    svgEl("rect", {
                        x: slot.x - 3,
                        y: slot.y - 3,
                        width: slot.w + 6,
                        height: slot.h + 6,
                        rx: 10,
                        fill: "none",
                        stroke: PALETTE.crimsonGlow,
                        "stroke-width": 3,
                    })
                );
                mFill = PALETTE.crimsonGlow;
                mBorder = PALETTE.crimsonBright;
                keyFg = PALETTE.text;
                valFg = PALETTE.crimsonBright;
                iconKind = "cross";
                statusTxt = "DUP!";
            } else if (isFlash && isShrink) {
                mFill = PALETTE.brassBg;
                mBorder = PALETTE.brass;
                keyFg = PALETTE.textMuted;
                valFg = PALETTE.brassBright;
                iconKind = "cross";
                statusTxt = "false";
            } else if (isFlash && mode === "expand") {
                mBorder = PALETTE.tealBright;
            }

            drawCard(svg, slot.x, slot.y, slot.w, slot.h, mBorder, mBw, mFill, mapGrid.chipH <= 44 ? 7 : 9);
            const chLabel = `'${displayChar(ch)}'`;

            if (mapGrid.chipH >= 52) {
                const splitY = slot.y + Math.round(slot.h * 0.62);
                svg.appendChild(
                    svgEl(
                        "text",
                        {
                            x: slot.cx,
                            y: slot.y + Math.round(slot.h * 0.34),
                            fill: keyFg,
                            "font-family": FONT_MONO,
                            "font-size": fitFontSize(chLabel, slot.w - 10, mapGrid.compact ? 14 : 18, 9.5, true),
                            "font-weight": 700,
                            "text-anchor": "middle",
                            "dominant-baseline": "central",
                        },
                        chLabel
                    )
                );
                svg.appendChild(svgEl("line", { x1: slot.x + 8, y1: splitY, x2: slot.x + slot.w - 8, y2: splitY, stroke: PALETTE.border, "stroke-width": 1 }));
                const bottomCy = splitY + (slot.y + slot.h - splitY) / 2;
                if (slot.w >= 72) {
                    drawVectorIcon(svg, slot.cx - 20, bottomCy, iconKind, valFg, 0.72);
                    svg.appendChild(
                        svgEl(
                            "text",
                            {
                                x: slot.cx + 8,
                                y: bottomCy,
                                fill: valFg,
                                "font-family": FONT_MONO,
                                "font-size": 11,
                                "font-weight": 600,
                                "text-anchor": "middle",
                                "dominant-baseline": "central",
                            },
                            statusTxt
                        )
                    );
                } else {
                    const shortStatus = statusTxt === "DUP!" ? "DUP!" : isOn ? "T" : "F";
                    drawVectorIcon(svg, slot.cx - 12, bottomCy, iconKind, valFg, 0.62);
                    svg.appendChild(
                        svgEl(
                            "text",
                            {
                                x: slot.cx + 7,
                                y: bottomCy,
                                fill: valFg,
                                "font-family": FONT_MONO,
                                "font-size": fitFontSize(shortStatus, slot.w - 28, 9.5, 7.8, true),
                                "font-weight": 700,
                                "text-anchor": "middle",
                                "dominant-baseline": "central",
                            },
                            shortStatus
                        )
                    );
                }
            } else {
                // Ultra-compact chip for 13..30 distinct characters
                svg.appendChild(
                    svgEl(
                        "text",
                        {
                            x: slot.cx - 9,
                            y: slot.cy,
                            fill: keyFg,
                            "font-family": FONT_MONO,
                            "font-size": fitFontSize(chLabel, slot.w - 24, 11, 8.2, true),
                            "font-weight": 700,
                            "text-anchor": "middle",
                            "dominant-baseline": "central",
                        },
                        chLabel
                    )
                );
                drawVectorIcon(svg, slot.x + slot.w - 11, slot.cy, iconKind, valFg, 0.62);
            }
        }
    }

    // 4. Middle Right Card: WINDOW METRICS
    drawCard(svg, metricCardX, midY, halfW, midH);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: metricCardX + 16,
                y: midY + 20,
                fill: PALETTE.textMuted,
                "font-family": FONT_UI,
                "font-size": 11,
                "font-weight": 700,
                "letter-spacing": "0.06em",
                "dominant-baseline": "central",
            },
            "WINDOW METRICS"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            {
                x: metricCardX + halfW - 16,
                y: midY + 20,
                fill: eventColor,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(eventNote, 185, 11, 8.8, true),
                "text-anchor": "end",
                "dominant-baseline": "central",
            },
            eventNote
        )
    );

    const curWin = chars.slice(left, right).join("");
    const curLen = right - left;
    const bestStr = bestSpan ? chars.slice(bestSpan[0], bestSpan[1]).join("") : "";

    const boxW = 190;
    const boxH = 34;
    const boxGx = 8;
    const boxGy = 8;
    const gridH = 2 * boxH + boxGy;
    const row0Y = midH > 130 ? midY + 44 + (mapGrid.gridH - gridH) / 2 : midY + 44;
    const gridX0 = metricCardX + 16;

    const metrics = [
        {
            label: "window",
            val: curWin ? quoteSnippet(curWin, 10) : '""',
            vColor: curWin ? PALETTE.tealBright : PALETTE.textSubtle,
            bColor: PALETTE.border,
        },
        {
            label: "curLen",
            val: String(curLen),
            vColor: curLen > 0 ? PALETTE.tealBright : PALETTE.textSubtle,
            bColor: PALETTE.border,
        },
        {
            label: "maxLen",
            val: String(maxLen),
            vColor: mode === "return" ? PALETTE.emerald : maxLen > 0 ? PALETTE.brassBright : PALETTE.textSubtle,
            bColor: mode === "return" ? PALETTE.emerald : mode === "collision" ? PALETTE.brass : PALETTE.border,
        },
        {
            label: "best",
            val: bestStr ? quoteSnippet(bestStr, 10) : "none",
            vColor: mode === "return" ? PALETTE.emerald : bestStr ? PALETTE.brassBright : PALETTE.textSubtle,
            bColor: mode === "return" ? PALETTE.emerald : mode === "collision" ? PALETTE.brass : PALETTE.border,
        },
    ];

    metrics.forEach((m, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const bx = gridX0 + col * (boxW + boxGx);
        const by = row0Y + row * (boxH + boxGy);
        drawCard(svg, bx, by, boxW, boxH, m.bColor, 1.3, PALETTE.cardInner, 7);
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: bx + 12,
                    y: by + boxH / 2,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 11,
                    "dominant-baseline": "central",
                },
                m.label
            )
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: bx + boxW - 12,
                    y: by + boxH / 2,
                    fill: m.vColor,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(m.val, 114, 13, 9.2, true),
                    "font-weight": 700,
                    "text-anchor": "end",
                    "dominant-baseline": "central",
                },
                m.val
            )
        );
    });

    if (midH >= 190) {
        const infoY = row0Y + gridH + 22;
        const infoTxt = `s.size() = ${n}   |   distinct seen = ${sortedKeys.length}   |   active = ${trueCount}`;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: metricCardX + halfW / 2,
                    y: infoY,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(infoTxt, halfW - 36, 10.5, 8.8, true),
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                infoTxt
            )
        );
    }

    // 5. Bottom Card: BEST SUBSTRING
    const bestBorder =
        mode === "return" ? PALETTE.emerald : mode === "collision" && bestSpan ? PALETTE.brass : PALETTE.border;
    drawCard(svg, PAD_X, bestY, CONTENT_W, bestH, bestBorder, mode === "return" || mode === "collision" ? 1.8 : 1.4);

    svg.appendChild(
        svgEl(
            "text",
            {
                x: PAD_X + 18,
                y: bestY + 29,
                fill: PALETTE.textMuted,
                "font-family": FONT_UI,
                "font-size": 11,
                "font-weight": 700,
                "letter-spacing": "0.06em",
                "dominant-baseline": "central",
            },
            "BEST SUBSTRING"
        )
    );

    let subNote;
    let subFg;
    if (mode === "return") {
        subNote = `return max(${prevMaxLen}, ${right} - ${left}) = ${maxLen}`;
        subFg = PALETTE.emerald;
    } else if (mode === "collision") {
        subNote = `maxLen = max(${prevMaxLen}, ${right} - ${left}) = ${maxLen}`;
        subFg = PALETTE.brassBright;
    } else if (bestSpan) {
        subNote = `saved [${bestSpan[0]}, ${bestSpan[1]}) = ${quoteSnippet(bestStr, 14)}`;
        subFg = PALETTE.brassBright;
    } else {
        subNote = "recorded on collision & return";
        subFg = PALETTE.textSubtle;
    }
    svg.appendChild(
        svgEl(
            "text",
            {
                x: PAD_X + 18,
                y: bestY + 51,
                fill: subFg,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(subNote, 248, 11, 8.4, true),
                "dominant-baseline": "central",
            },
            subNote
        )
    );

    // Mini character strip
    const miniStripY0 = bestY + 20;
    const miniH = 40;
    if (n === 0) {
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: 494,
                    y: bestY + 40,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 11.5,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                "(empty string -> length 0)"
            )
        );
    } else {
        const useExactMini = n <= 6;
        const miniGap = useExactMini ? 8 : n <= 12 ? 4 : 2;
        const availW = n <= 12 ? 320 : 338;
        const miniW = useExactMini ? 44 : Math.max(8, Math.min(44, Math.floor((availW - (n - 1) * miniGap) / n)));
        const totalMiniW = n * miniW + (n - 1) * miniGap;
        const miniX0 = useExactMini ? (n === 6 ? 332 : 484 - totalMiniW / 2) : 479 - totalMiniW / 2;

        if (bestSpan) {
            const [bs0, bs1] = bestSpan;
            const hlX0 = miniX0 + bs0 * (miniW + miniGap) - 4;
            const hlX1 = miniX0 + (bs1 - 1) * (miniW + miniGap) + miniW + 4;
            svg.appendChild(
                svgEl("rect", {
                    x: hlX0,
                    y: miniStripY0 - 6,
                    width: hlX1 - hlX0,
                    height: miniH + 12,
                    rx: 9,
                    fill: mode === "return" ? PALETTE.emeraldBg : PALETTE.brassBg,
                    stroke: mode === "return" ? PALETTE.emerald : PALETTE.brass,
                    "stroke-width": 1.9,
                })
            );
        }

        for (let i = 0; i < n; i += 1) {
            const rx = miniX0 + i * (miniW + miniGap);
            const inBest = Boolean(bestSpan && i >= bestSpan[0] && i < bestSpan[1]);
            let cf = PALETTE.cardInner;
            let cb = PALETTE.border;
            let cfg = PALETTE.textSubtle;
            if (inBest && mode === "return") {
                cf = PALETTE.emeraldGlow;
                cb = PALETTE.emerald;
                cfg = PALETTE.text;
            } else if (inBest) {
                cf = PALETTE.brassGlow;
                cb = PALETTE.brassBright;
                cfg = PALETTE.text;
            }
            drawCard(svg, rx, miniStripY0, miniW, miniH, cb, inBest ? 1.8 : 1.1, cf, miniW >= 18 ? 7 : 3);
            if (miniW >= 13) {
                const ch = displayChar(chars[i]);
                svg.appendChild(
                    svgEl(
                        "text",
                        {
                            x: rx + miniW / 2,
                            y: miniStripY0 + miniH / 2,
                            fill: cfg,
                            "font-family": FONT_MONO,
                            "font-size": fitFontSize(ch, miniW - 4, 14, 7.5, true),
                            "font-weight": 700,
                            "text-anchor": "middle",
                            "dominant-baseline": "central",
                        },
                        ch
                    )
                );
            }
        }
    }

    // Right readout pill
    const pillLabel =
        mode === "return"
            ? bestStr
                ? `maxLen = ${maxLen}  ${quoteSnippet(bestStr, 8)}`
                : `maxLen = ${maxLen}  ""`
            : bestSpan
              ? `maxLen = ${maxLen}  ${quoteSnippet(bestStr, 8)}`
              : "maxLen = 0  (pending)";
    const pillW = Math.max(176, Math.min(210, Math.ceil(estTextWidth(pillLabel, 11.5, true) + (mode === "return" ? 38 : 24))));
    const pillCx = PAD_X + CONTENT_W - 16 - pillW / 2;

    if (mode === "return") {
        drawPill(svg, pillCx, bestY + 40, pillW, 38, pillLabel, {
            fill: PALETTE.emeraldBg,
            border: PALETTE.emerald,
            fg: PALETTE.emerald,
            fontFamily: FONT_UI,
            fontSize: 11.5,
            fontWeight: 700,
            icon: "check",
            iconScale: 0.92,
            strokeWidth: 1.6,
        });
    } else if (bestSpan) {
        drawPill(svg, pillCx, bestY + 40, pillW, 38, pillLabel, {
            fill: PALETTE.brassBg,
            border: PALETTE.brass,
            fg: PALETTE.brassBright,
            fontFamily: FONT_UI,
            fontSize: 11.5,
            fontWeight: 700,
            strokeWidth: 1.5,
        });
    } else {
        drawPill(svg, pillCx, bestY + 40, pillW, 38, pillLabel, {
            fill: PALETTE.cardInner,
            border: PALETTE.border,
            fg: PALETTE.textSubtle,
            fontFamily: FONT_UI,
            fontSize: 11.5,
            fontWeight: 600,
            strokeWidth: 1.3,
        });
    }

    // 6. TOP LAYER: Crimson collision arc & dashed beam to inWindow[ch]
    if (mode === "collision" && dupIdx >= 0 && right < n) {
        const dupTile = winLayout.tiles[dupIdx];
        const curTile = winLayout.tiles[right];
        const fxGroup = svgEl("g", { class: "pv-atelier-beam" });

        // Curved crimson DUP arc between duplicate tile and s[right]
        if (drawSameRowCollisionArc && colP0 && colP2) {
            const ctrlY = 2 * colPeakY - 0.5 * (colP0[1] + colP2[1]);
            const d = `M ${colP0[0]} ${colP0[1]} Q ${colApexX} ${ctrlY} ${colP2[0]} ${colP2[1]}`;
            fxGroup.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.crimsonGlow, "stroke-width": 7, "stroke-linecap": "round" }));
            fxGroup.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.crimsonBright, "stroke-width": 2.6, "stroke-linecap": "round" }));
            fxGroup.appendChild(svgEl("circle", { cx: colP0[0], cy: colP0[1], r: 4.2, fill: PALETTE.crimsonBright }));
            fxGroup.appendChild(svgEl("circle", { cx: colP2[0], cy: colP2[1], r: 4.2, fill: PALETTE.crimsonBright }));
            drawPill(fxGroup, colApexX, dupPillY, 50, 18, "DUP", {
                fill: PALETTE.crimsonGlow,
                border: PALETTE.crimsonBright,
                fg: PALETTE.text,
                fontFamily: FONT_MONO,
                fontSize: 9.8,
                fontWeight: 700,
                strokeWidth: 1.4,
            });
        } else {
            // Cross-row curved crimson arc through the middle gap band
            const p0 = [dupTile.cx, dupTile.y + dupTile.h + 2];
            const p2 = [curTile.cx, curTile.y - 2];
            const p1 = [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2];
            const mid = quadBezierPoint(p0, p1, p2, 0.5);
            const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
            fxGroup.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.crimsonGlow, "stroke-width": 7, "stroke-linecap": "round" }));
            fxGroup.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.crimsonBright, "stroke-width": 2.6, "stroke-linecap": "round" }));
            fxGroup.appendChild(svgEl("circle", { cx: p0[0], cy: p0[1], r: 4.2, fill: PALETTE.crimsonBright }));
            fxGroup.appendChild(svgEl("circle", { cx: p2[0], cy: p2[1], r: 4.2, fill: PALETTE.crimsonBright }));
            drawPill(fxGroup, mid[0], mid[1], 50, 18, "DUP", {
                fill: PALETTE.crimsonGlow,
                border: PALETTE.crimsonBright,
                fg: PALETTE.text,
                fontFamily: FONT_MONO,
                fontSize: 9.8,
                fontWeight: 700,
                strokeWidth: 1.4,
            });
        }

        // Dashed crimson beam from s[right] down to inWindow[s[right]]
        const dupChar = chars[right];
        const mSlot = mapChipCenters.get(dupChar);
        if (mSlot) {
            const pTop = [curTile.cx, curTile.y + curTile.h + 2];
            const pMap = [mSlot.cx, mSlot.y - 4];
            const dx = pMap[0] - pTop[0];
            const dy = pMap[1] - pTop[1];
            const dist = Math.hypot(dx, dy);
            if (dist > 8) {
                const ux = dx / dist;
                const uy = dy / dist;
                const pLineEnd = [pMap[0] - ux * 6, pMap[1] - uy * 6];
                fxGroup.appendChild(
                    svgEl("line", {
                        x1: pTop[0],
                        y1: pTop[1],
                        x2: pLineEnd[0],
                        y2: pLineEnd[1],
                        stroke: PALETTE.crimsonBright,
                        "stroke-width": 2.1,
                        "stroke-dasharray": "7 5",
                        "stroke-linecap": "round",
                    })
                );
                drawArrowhead(fxGroup, pTop, pMap, PALETTE.crimsonBright, 7.5, 4.5);
                fxGroup.appendChild(svgEl("circle", { cx: pTop[0], cy: pTop[1], r: 3.5, fill: PALETTE.crimsonBright }));
            }
        }

        svg.appendChild(fxGroup);
    }

    return svg;
}

function makeStep(title, note, activeLine, vars, snap) {
    return {
        title,
        note,
        activeLine,
        vars,
        views: [
            {
                type: "custom",
                frameless: true,
                render(host) {
                    host.appendChild(renderSlidingWindowSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 3,
    title: "3. Longest Substring Without Repeating Characters — Sliding Window",
    subtitle:
        "Maintains sliding window `[left, right)` with `inWindow`, shrinking `left` past duplicates and tracking `maxLen`.",
    stageOnly: true,
    presets: [
        { name: "Walkthrough", input: { s: "abcbda" } },
        { name: "Example 1", input: { s: "abcabcbb" } },
        { name: "All Same", input: { s: "bbbbb" } },
        { name: "Middle Window", input: { s: "pwwkew" } },
        { name: "Empty", input: { s: "" } },
    ],
    fields: [{ key: "s", label: "s (string)", type: "text", placeholder: "abcabcbb" }],
    code: [
        "map<char, bool> inWindow;",
        "int left = 0, right = 0, maxLen = 0;",
        "while (right < s.size()) {",
        "    if (inWindow[s[right]]) {",
        "        maxLen = max(maxLen, right - left);",
        "        while (s[left] != s[right])",
        "            inWindow[s[left++]] = false;",
        "        inWindow[s[left++]] = false;",
        "    } else {",
        "        inWindow[s[right++]] = true;",
        "    }",
        "}",
        "return max(maxLen, right - left);",
    ],
    trace(input) {
        const s = input?.s;
        if (typeof s !== "string") {
            throw new Error("s must be a string.");
        }
        if (s.length > 30) {
            throw new Error("Please enter a string of at most 30 characters.");
        }

        const chars = [...s];
        const steps = [];
        const inWindow = new Map();
        let left = 0;
        let right = 0;
        let maxLen = 0;
        let bestSpan = null;

        steps.push(
            makeStep(
                "Initialize `left = 0`, `right = 0`, `maxLen = 0`",
                "Start with empty window `[0, 0)` and empty `map<char, bool> inWindow`.",
                1,
                { left, right, maxLen },
                {
                    chars,
                    rawStr: s,
                    left,
                    right,
                    inWindow: new Map(inWindow),
                    maxLen,
                    prevMaxLen: 0,
                    bestSpan,
                    badgeText: "READY",
                    badgeTone: "indigo",
                    badgeIcon: null,
                    codeNote: "int left = 0, right = 0, maxLen = 0;",
                    codeColor: PALETTE.textMuted,
                    eventNote: "init",
                    eventColor: PALETTE.textSubtle,
                    mode: "ready",
                }
            )
        );

        while (right < chars.length) {
            const ch = chars[right];
            if (inWindow.get(ch)) {
                const prevMaxLen = maxLen;
                const curLen = right - left;
                if (curLen > maxLen) {
                    maxLen = curLen;
                    bestSpan = [left, right];
                }
                let dupIdx = left;
                for (let k = left; k < right; k += 1) {
                    if (chars[k] === ch) {
                        dupIdx = k;
                        break;
                    }
                }

                steps.push(
                    makeStep(
                        "Duplicate `" + displayChar(ch) + "` at `right = " + right + "` -- Record `maxLen = " + maxLen + "`",
                        "`inWindow['" + displayChar(ch) + "']` is `true`, so update `maxLen = max(" + prevMaxLen + ", " + right + " - " + left + ") = " + maxLen + "` before shrinking `left`.",
                        4,
                        { left, right, "s[right]": ch, "right - left": curLen, maxLen },
                        {
                            chars,
                            rawStr: s,
                            left,
                            right,
                            inWindow: new Map(inWindow),
                            maxLen,
                            prevMaxLen,
                            bestSpan: bestSpan ? [...bestSpan] : null,
                            badgeText: "COLLISION",
                            badgeTone: "crimson",
                            badgeIcon: "cross",
                            codeNote: `maxLen = max(${prevMaxLen}, ${right} - ${left}) = ${maxLen};`,
                            codeColor: PALETTE.brassBright,
                            eventNote: `dup '${displayChar(ch)}' at ${dupIdx}`,
                            eventColor: PALETTE.crimsonBright,
                            mode: "collision",
                            dupIdx,
                            flashKey: ch,
                        }
                    )
                );

                while (chars[left] !== ch) {
                    const erasedIdx = left;
                    const rem = chars[left];
                    inWindow.set(rem, false);
                    left += 1;
                    steps.push(
                        makeStep(
                            "Shrink `left` -- Clear `inWindow['" + displayChar(rem) + "'] = false`",
                            "`s[left] != s[right]`, so mark `'" + displayChar(rem) + "'` as `false` and advance `left` -> `" + left + "`.",
                            6,
                            { left, right, removed: rem, maxLen },
                            {
                                chars,
                                rawStr: s,
                                left,
                                right,
                                inWindow: new Map(inWindow),
                                maxLen,
                                prevMaxLen,
                                bestSpan: bestSpan ? [...bestSpan] : null,
                                badgeText: "SHRINK",
                                badgeTone: "brass",
                                badgeIcon: "right",
                                codeNote: `left=${left}: '${displayChar(ch)}' still inWindow!`,
                                codeColor: PALETTE.brassBright,
                                eventNote: `erase '${displayChar(rem)}'`,
                                eventColor: PALETTE.brassBright,
                                mode: "shrink_skip",
                                activeTile: erasedIdx,
                                dupIdx,
                                flashKey: rem,
                            }
                        )
                    );
                }

                const dupErasedIdx = left;
                const dup = chars[left];
                inWindow.set(dup, false);
                left += 1;
                steps.push(
                    makeStep(
                        "Drop matching `" + displayChar(dup) + "` -- Advance `left` to `" + left + "`",
                        "Reached `s[left] == s[right]` (`'" + displayChar(dup) + "'`). Clear `inWindow['" + displayChar(dup) + "'] = false` and advance `left` -> `" + left + "`.",
                        7,
                        { left, right, cleared: dup, maxLen },
                        {
                            chars,
                            rawStr: s,
                            left,
                            right,
                            inWindow: new Map(inWindow),
                            maxLen,
                            prevMaxLen,
                            bestSpan: bestSpan ? [...bestSpan] : null,
                            badgeText: "SHRINK",
                            badgeTone: "brass",
                            badgeIcon: "right",
                            codeNote: `left=${left}: duplicate '${displayChar(dup)}' cleared`,
                            codeColor: PALETTE.brassBright,
                            eventNote: `erase '${displayChar(dup)}'`,
                            eventColor: PALETTE.brassBright,
                            mode: "shrink_dup",
                            activeTile: dupErasedIdx,
                            dupIdx,
                            flashKey: dup,
                        }
                    )
                );
            } else {
                const enteredIdx = right;
                inWindow.set(ch, true);
                right += 1;
                const curLen = right - left;
                steps.push(
                    makeStep(
                        "Expand `right` -- Mark `inWindow['" + displayChar(ch) + "'] = true`",
                        "`'" + displayChar(ch) + "'` is not in the active window, so set `inWindow['" + displayChar(ch) + "'] = true` and advance `right` -> `" + right + "`.",
                        9,
                        { left, right, added: ch, "right - left": curLen, maxLen },
                        {
                            chars,
                            rawStr: s,
                            left,
                            right,
                            inWindow: new Map(inWindow),
                            maxLen,
                            prevMaxLen: maxLen,
                            bestSpan: bestSpan ? [...bestSpan] : null,
                            badgeText: "EXPAND",
                            badgeTone: "teal",
                            badgeIcon: "right",
                            codeNote: `window = ${quoteSnippet(chars.slice(left, right).join(""), 14)}  len = ${curLen}`,
                            codeColor: PALETTE.tealBright,
                            eventNote: `add '${displayChar(ch)}'`,
                            eventColor: PALETTE.tealBright,
                            mode: "expand",
                            activeTile: enteredIdx,
                            flashKey: ch,
                        }
                    )
                );
            }
        }

        const prevMaxLen = maxLen;
        const finalLen = Math.max(maxLen, right - left);
        if (right - left > maxLen) {
            bestSpan = [left, right];
        }
        maxLen = finalLen;
        const bestSub = bestSpan ? chars.slice(bestSpan[0], bestSpan[1]).join("") : "";

        steps.push(
            makeStep(
                "Return `max(" + prevMaxLen + ", " + right + " - " + left + ") = " + finalLen + "`",
                finalLen === 0 ? "Empty input yields length `0`." : "Longest unique-character substring is `\"" + bestSub + "\"` of length `" + finalLen + "`.",
                12,
                { maxLen: prevMaxLen, "right - left": right - left, result: finalLen },
                {
                    chars,
                    rawStr: s,
                    left,
                    right,
                    inWindow: new Map(inWindow),
                    maxLen: finalLen,
                    prevMaxLen,
                    bestSpan: bestSpan ? [...bestSpan] : null,
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    codeNote: `return max(${prevMaxLen}, ${right} - ${left}) = ${finalLen}  (${quoteSnippet(bestSub, 10)})`,
                    codeColor: PALETTE.emerald,
                    eventNote: bestSub ? `best ${quoteSnippet(bestSub, 10)}` : 'best ""',
                    eventColor: PALETTE.emerald,
                    mode: "return",
                }
            )
        );

        Object.assign(steps.at(-1), { result: finalLen, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
