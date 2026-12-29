/**
 * Interactive obsidian atelier SVG visualization for LeetCode #15: 3Sum.
 * Grounded strictly in `0/15. 3Sum.md`:
 *   - If nums.size() < 3, return empty result.
 *   - Sort nums ascending; iterate anchor i while i < nums.size() && nums[i] <= 0.
 *   - Skip duplicate anchors: if (i > 0 && nums[i] == nums[i - 1]) continue.
 *   - Search [left = i + 1, right = nums.size() - 1] while left < right:
 *       - Skip duplicate left  (left > i + 1 && nums[left] == nums[left - 1])  -> ++left
 *       - Skip duplicate right (right < n - 1 && nums[right] == nums[right + 1]) -> --right
 *       - Compare sum = nums[left] + nums[right] vs -nums[i] (equivalently total = nums[i]+nums[left]+nums[right] vs 0):
 *           < 0 -> ++left, > 0 -> --right, == 0 -> record triplet & ++left.
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    TONES,
    createAtelierCanvas,
    drawArrowSegment,
    drawAtelierHeader,
    drawCard,
    drawPill,
    drawVectorIcon,
    estTextWidth,
    fitFontSize,
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

const CANVAS_W = 920;

function computeTileLayout(n, arrayCardY) {
    if (n <= 10) {
        const isSmall = n <= 6;
        const gap = isSmall ? 18 : n <= 8 ? 12 : 8;
        const maxTileW = isSmall ? 92 : 76;
        const tileW = Math.min(maxTileW, Math.floor((808 - (n - 1) * gap) / n));
        const tileH = isSmall ? 54 : 50;
        const totalW = n * tileW + (n - 1) * gap;
        const startX = (CANVAS_W - totalW) / 2;
        const y0 = arrayCardY + 84;
        const tiles = Array.from({ length: n }, (_, idx) => {
            const x = startX + idx * (tileW + gap);
            return { x, y: y0, w: tileW, h: tileH, cx: x + tileW / 2, cy: y0 + tileH / 2, row: 0 };
        });
        return { tiles, cardH: 198, twoRows: false, idxOffsetY: 14 };
    }

    const perRow = Math.ceil(n / 2);
    const gap = 8;
    const tileW = Math.min(76, Math.floor((808 - (perRow - 1) * gap) / perRow));
    const tileH = 44;
    const rowGap = 62;
    const tiles = [];
    for (let r = 0; r < 2; r += 1) {
        const startIdx = r * perRow;
        const endIdx = Math.min(n, startIdx + perRow);
        const count = endIdx - startIdx;
        const totalW = count * tileW + (count - 1) * gap;
        const startX = (CANVAS_W - totalW) / 2;
        const y0 = arrayCardY + 82 + r * (tileH + rowGap);
        for (let idx = startIdx; idx < endIdx; idx += 1) {
            const local = idx - startIdx;
            const x = startX + local * (tileW + gap);
            tiles.push({ x, y: y0, w: tileW, h: tileH, cx: x + tileW / 2, cy: y0 + tileH / 2, row: r });
        }
    }
    return { tiles, cardH: 196 + tileH + rowGap + 2, twoRows: true, idxOffsetY: 12 };
}

function layoutTripletBadges(triplets, maxInnerW) {
    const badgeH = 28;
    const gapX = 10;
    const gapY = 10;
    const rows = [];
    let current = [];
    let usedW = 0;

    for (let idx = 0; idx < triplets.length; idx += 1) {
        const text = `[${triplets[idx].join(", ")}]`;
        const w = Math.max(88, Math.min(180, Math.ceil(estTextWidth(text, 12, true) + 28)));
        if (current.length > 0 && usedW + gapX + w > maxInnerW) {
            rows.push(current);
            current = [];
            usedW = 0;
        }
        current.push({ text, w, idx });
        usedW += (current.length > 1 ? gapX : 0) + w;
    }
    if (current.length > 0) rows.push(current);
    return { rows, badgeH, gapX, gapY };
}

function drawPointerPill(svg, tile, label, toneKey, placement, extraOffsetY = 0, compact = false) {
    const tone = TONES[toneKey] || TONES.brass;
    const h = compact ? 18 : 20;
    const fontSize = compact ? 9.5 : 10.5;
    const w = Math.max(compact ? 32 : 42, Math.ceil(estTextWidth(label, fontSize, true) + (compact ? 14 : 18)));
    const clampedCx = Math.max(46 + w / 2, Math.min(CANVAS_W - 46 - w / 2, tile.cx));

    if (placement === "top") {
        const pillCy = tile.y - 22 - extraOffsetY;
        const lineEndY = tile.y - 4;
        if (extraOffsetY > 0) {
            svg.appendChild(
                svgEl("line", {
                    x1: tile.cx,
                    y1: pillCy + h / 2 + 1,
                    x2: tile.cx,
                    y2: lineEndY - 3,
                    stroke: tone.border,
                    "stroke-width": 1.3,
                    "stroke-dasharray": "2 2",
                })
            );
        }
        drawPill(svg, clampedCx, pillCy, w, h, label, {
            fill: tone.fill,
            border: tone.border,
            fg: tone.fg,
            fontFamily: FONT_MONO,
            fontSize,
            fontWeight: 700,
        });
        drawVectorIcon(svg, tile.cx, tile.y - 7, "down", tone.border, 0.72);
    } else {
        const pillCy = tile.y + tile.h + 26 + extraOffsetY;
        drawPill(svg, clampedCx, pillCy, w, h, label, {
            fill: tone.fill,
            border: tone.border,
            fg: tone.fg,
            fontFamily: FONT_MONO,
            fontSize,
            fontWeight: 700,
        });
        svg.appendChild(
            svgEl("line", {
                x1: tile.cx,
                y1: tile.y + tile.h + 4,
                x2: tile.cx,
                y2: pillCy - h / 2 - 2,
                stroke: tone.border,
                "stroke-width": 1.2,
                opacity: 0.75,
            })
        );
    }
}

function drawConnectorArc(svg, ta, tb, color, glow, archDir, lift, dashed = false) {
    const startY = archDir < 0 ? ta.y - 2 : ta.y + ta.h + 2;
    const endY = archDir < 0 ? tb.y - 2 : tb.y + tb.h + 2;
    const p0 = [ta.cx, startY];
    const p2 = [tb.cx, endY];
    let p1;
    if (ta.row === tb.row) {
        p1 = [(p0[0] + p2[0]) / 2, startY + archDir * lift];
    } else {
        p1 = [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2];
    }
    const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
    if (glow) {
        svg.appendChild(
            svgEl("path", {
                d,
                fill: "none",
                stroke: glow,
                "stroke-width": dashed ? 4.2 : 5.6,
                "stroke-linecap": "round",
                opacity: dashed ? 0.55 : 0.8,
            })
        );
    }
    svg.appendChild(
        svgEl("path", {
            d,
            fill: "none",
            stroke: color,
            "stroke-width": dashed ? 1.8 : 2.3,
            "stroke-linecap": "round",
            "stroke-dasharray": dashed ? "5 4" : null,
        })
    );
    svg.appendChild(svgEl("circle", { cx: p0[0], cy: p0[1], r: 3.1, fill: color }));
    svg.appendChild(svgEl("circle", { cx: p2[0], cy: p2[1], r: 3.1, fill: color }));
    return quadBezierPoint(p0, p1, p2, 0.5);
}

function renderThreeSumSvg(snap) {
    const { nums, i, left, right, triplets, phase, totalSum, gaugeMax } = snap;
    const n = nums.length;

    const arrayCardY = 58;
    const layout = computeTileLayout(n, arrayCardY);
    const { tiles, cardH: arrayCardH, twoRows, idxOffsetY } = layout;

    const midY = arrayCardY + arrayCardH + 14;
    const midH = 192;

    const resY = midY + midH + 14;
    const badgeLayout = layoutTripletBadges(triplets, 816);
    const resRows = Math.max(1, badgeLayout.rows.length);
    const resH = 54 + resRows * badgeLayout.badgeH + (resRows - 1) * badgeLayout.gapY + 18;
    const totalH = resY + resH + 20;

    const svg = createAtelierCanvas(CANVAS_W, totalH, `3Sum trace: ${snap.badgeText}`);

    // 1. Header (no problem title/subtitle inside canvas)
    drawAtelierHeader(svg, {
        title: "",
        subtitle: "",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width: CANVAS_W,
    });

    // 2. Top Card: Sorted Array Tile Strip
    drawCard(svg, 32, arrayCardY, 856, arrayCardH);
    svg.appendChild(
        svgEl(
            "text",
            { x: 52, y: arrayCardY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14.5, "font-weight": 700, "dominant-baseline": "central" },
            "nums"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            { x: 99, y: arrayCardY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 12, "dominant-baseline": "central" },
            `(sorted, n = ${n})`
        )
    );

    const statusPillText = i >= 0 && nums[i] <= 0 && phase !== "done" ? `need pair = ${-nums[i]}` : "goal: sum == 0";
    const statusPillW = Math.max(118, Math.ceil(estTextWidth(statusPillText, 11.5, true) + 26));
    drawPill(svg, 868 - statusPillW / 2, arrayCardY + 20, statusPillW, 24, statusPillText, {
        fill: i >= 0 && nums[i] <= 0 && phase !== "done" ? PALETTE.brassBg : PALETTE.cardInner,
        border: i >= 0 && nums[i] <= 0 && phase !== "done" ? PALETTE.brass : PALETTE.borderStrong,
        fg: i >= 0 && nums[i] <= 0 && phase !== "done" ? PALETTE.brassBright : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 11.5,
        fontWeight: 600,
    });

    // Curved connector arcs drawn behind pointer pills
    const hasTripletPointers = i >= 0 && left >= 0 && right >= 0 && left < n && right < n;
    if (hasTripletPointers && phase !== "skip_anchor") {
        const isHit = phase === "found";
        const isSkip = phase === "skip_left" || phase === "skip_right";
        const arcColor = isHit ? PALETTE.emerald : isSkip ? PALETTE.crimson : PALETTE.teal;
        const arcGlow = isHit ? PALETTE.emeraldGlow : isSkip ? null : PALETTE.tealGlow;
        const sameRowIL = tiles[i].row === tiles[left].row;
        const sameRowLR = tiles[left].row === tiles[right].row;
        if (sameRowIL) {
            drawConnectorArc(svg, tiles[i], tiles[left], isHit ? PALETTE.emerald : PALETTE.brass, isHit ? PALETTE.emeraldGlow : PALETTE.brassGlow, -1, twoRows ? 30 : 44, isSkip);
        }
        if (sameRowLR) {
            drawConnectorArc(svg, tiles[left], tiles[right], isHit ? PALETTE.emerald : PALETTE.indigo, isHit ? PALETTE.emeraldGlow : PALETTE.indigoGlow, -1, twoRows ? 38 : 54, isSkip);
        } else {
            drawConnectorArc(svg, tiles[left], tiles[right], arcColor, arcGlow, 1, 20, isSkip);
        }
    }

    // Array tiles
    const foundHighlight = phase === "found";
    const skipI = phase === "skip_anchor";
    const skipL = phase === "skip_left";
    const skipR = phase === "skip_right";
    const stopPos = phase === "stop_positive";

    for (let idx = 0; idx < n; idx += 1) {
        const val = nums[idx];
        const t = tiles[idx];
        const isI = idx === i;
        const isL = idx === left;
        const isR = idx === right;
        const isExhausted = phase === "done" || (i >= 0 && idx < i) || (stopPos && idx >= i);
        const inFoundSet = foundHighlight && (isI || isL || isR);

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.3;
        let dashed = null;

        if (inFoundSet) {
            svg.appendChild(svgEl("rect", { x: t.x - 4, y: t.y - 4, width: t.w + 8, height: t.h + 8, rx: 12, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4.2 }));
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.2;
        } else if (isI) {
            const tone = skipI ? TONES.crimson : TONES.brass;
            svg.appendChild(svgEl("rect", { x: t.x - 3, y: t.y - 3, width: t.w + 6, height: t.h + 6, rx: 11, fill: "none", stroke: tone.glow, "stroke-width": 3.4 }));
            fill = tone.fill;
            border = tone.border;
            fg = tone.fg;
            bw = 2.1;
            if (skipI) dashed = "4 3";
        } else if (isL) {
            const tone = skipL ? TONES.crimson : TONES.teal;
            svg.appendChild(svgEl("rect", { x: t.x - 3, y: t.y - 3, width: t.w + 6, height: t.h + 6, rx: 11, fill: "none", stroke: tone.glow, "stroke-width": 3.2 }));
            fill = tone.fill;
            border = tone.border;
            fg = tone.fg;
            bw = 2.0;
            if (skipL) dashed = "4 3";
        } else if (isR) {
            const tone = skipR ? TONES.crimson : TONES.indigo;
            svg.appendChild(svgEl("rect", { x: t.x - 3, y: t.y - 3, width: t.w + 6, height: t.h + 6, rx: 11, fill: "none", stroke: tone.glow, "stroke-width": 3.2 }));
            fill = tone.fill;
            border = tone.border;
            fg = tone.fg;
            bw = 2.0;
            if (skipR) dashed = "4 3";
        } else if (isExhausted) {
            fill = "#0b1118";
            border = PALETTE.border;
            fg = PALETTE.textSubtle;
            bw = 1.1;
        } else if (left >= 0 && right >= 0 && idx > left && idx < right) {
            fill = "#111a25";
            border = PALETTE.borderStrong;
        }

        svg.appendChild(
            svgEl("rect", {
                x: t.x,
                y: t.y,
                width: t.w,
                height: t.h,
                rx: twoRows ? 8 : 9,
                fill,
                stroke: border,
                "stroke-width": bw,
                "stroke-dasharray": dashed,
            })
        );

        const valStr = String(val);
        const baseValSize = twoRows ? 13.5 : n <= 6 ? 19 : 15.5;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: t.cx,
                    y: t.cy,
                    fill: fg,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(valStr, t.w - 10, baseValSize, 9, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                valStr
            )
        );

        // Index label underneath tile (offset cleanly when no bottom pill occupies it)
        const idxColor = inFoundSet ? PALETTE.emerald : isI ? (skipI ? PALETTE.crimsonBright : PALETTE.brassBright) : isL ? PALETTE.tealBright : isR ? PALETTE.indigo : PALETTE.textSubtle;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: t.cx,
                    y: t.y + t.h + idxOffsetY - (isR ? 2 : 0),
                    fill: idxColor,
                    "font-family": FONT_MONO,
                    "font-size": twoRows ? 9.2 : 10,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                    opacity: isR ? 0.55 : 1,
                },
                String(idx)
            )
        );
    }

    // Pointer pills: i (brass), left (teal), right (indigo)
    if (i >= 0 && i < n) {
        const iLabel = skipI ? "i (skip)" : stopPos ? "i (>0)" : "i";
        const iTone = foundHighlight ? "emerald" : skipI || stopPos ? "crimson" : "brass";
        drawPointerPill(svg, tiles[i], iLabel, iTone, "top", 0, twoRows);
    }
    if (left >= 0 && left < n) {
        const lLabel = twoRows ? (skipL ? "L*" : "L") : skipL ? "left*" : "left";
        const lTone = foundHighlight ? "emerald" : skipL ? "crimson" : "teal";
        // Stagger slightly if adjacent to i on same row to guarantee zero pill overlap
        const adjacentToI = i >= 0 && tiles[i].row === tiles[left].row && Math.abs(tiles[left].cx - tiles[i].cx) < 62;
        drawPointerPill(svg, tiles[left], lLabel, lTone, "top", adjacentToI ? 18 : 0, twoRows);
    }
    if (right >= 0 && right < n) {
        const rLabel = twoRows ? (skipR ? "R*" : "R") : skipR ? "right*" : "right";
        const rTone = foundHighlight ? "emerald" : skipR ? "crimson" : "indigo";
        drawPointerPill(svg, tiles[right], rLabel, rTone, "bottom", 2, twoRows);
    }

    // Compact legend along bottom of array card
    const legY = arrayCardY + arrayCardH - 13;
    const legendItems = [
        { color: PALETTE.brass, label: "i (anchor)" },
        { color: PALETTE.teal, label: "left" },
        { color: PALETTE.indigo, label: "right" },
        { color: PALETTE.emerald, label: "triplet == 0" },
        { color: PALETTE.crimson, label: "dup skip / >0 stop" },
    ];
    let lx = 54;
    for (const item of legendItems) {
        svg.appendChild(svgEl("rect", { x: lx, y: legY - 4.5, width: 9, height: 9, rx: 2.5, fill: item.color }));
        svg.appendChild(
            svgEl("text", { x: lx + 14, y: legY, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10.2, "dominant-baseline": "central" }, item.label)
        );
        lx += estTextWidth(item.label, 10.2, false) + 34;
    }

    // 3. Middle Left Card: Live Sum Gauge vs 0
    const gaugeCardX = 32;
    const gaugeCardW = 500;
    const gaugeTone =
        phase === "found"
            ? PALETTE.emerald
            : totalSum !== null && totalSum < 0
              ? PALETTE.teal
              : totalSum !== null && totalSum > 0
                ? PALETTE.indigo
                : phase === "skip_anchor" || phase === "skip_left" || phase === "skip_right" || phase === "stop_positive"
                  ? PALETTE.crimson
                  : PALETTE.border;
    drawCard(svg, gaugeCardX, midY, gaugeCardW, midH, gaugeTone, totalSum !== null || phase === "found" ? 1.7 : 1.4);

    svg.appendChild(
        svgEl(
            "text",
            { x: gaugeCardX + 20, y: midY + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            "LIVE SUM GAUGE  VS  0"
        )
    );

    const cmpText =
        phase === "found"
            ? "== 0  MATCH"
            : totalSum !== null && totalSum < 0
              ? "< 0  (++left)"
              : totalSum !== null && totalSum > 0
                ? "> 0  (--right)"
                : phase === "skip_anchor"
                  ? "DUP ANCHOR"
                  : phase === "skip_left"
                    ? "DUP LEFT"
                    : phase === "skip_right"
                      ? "DUP RIGHT"
                      : phase === "stop_positive"
                        ? "EARLY STOP"
                        : phase === "done"
                          ? "COMPLETE"
                          : "INIT";
    const cmpToneKey =
        phase === "found"
            ? "emerald"
            : totalSum !== null && totalSum < 0
              ? "teal"
              : totalSum !== null && totalSum > 0
                ? "indigo"
                : phase.startsWith("skip") || phase === "stop_positive"
                  ? "crimson"
                  : "neutral";
    const cmpTone = TONES[cmpToneKey];
    drawPill(svg, gaugeCardX + gaugeCardW - 76, midY + 19, 118, 22, cmpText, {
        fill: cmpTone.fill,
        border: cmpTone.border,
        fg: cmpTone.fg,
        fontFamily: FONT_MONO,
        fontSize: 10,
        fontWeight: 700,
    });

    // Equation box
    const eqX = gaugeCardX + 18;
    const eqY = midY + 40;
    const eqW = gaugeCardW - 36;
    const eqH = 44;
    drawCard(svg, eqX, eqY, eqW, eqH, totalSum !== null ? gaugeTone : PALETTE.border, 1.3, PALETTE.cardInner, 9);

    if (totalSum !== null && i >= 0 && left >= 0 && right >= 0) {
        const a = nums[i];
        const b = nums[left];
        const c = nums[right];
        const fullStr = `sum = (${a}) + (${b}) + (${c}) = ${totalSum}  ${totalSum < 0 ? "<" : totalSum > 0 ? ">" : "=="} 0`;
        const fSize = fitFontSize(fullStr, eqW - 22, 13.5, 9.5, true);
        const tEl = svgEl("text", { x: eqX + eqW / 2, y: eqY + eqH / 2, "font-family": FONT_MONO, "font-size": fSize, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" });
        tEl.appendChild(svgEl("tspan", { fill: PALETTE.textMuted }, "sum = "));
        tEl.appendChild(svgEl("tspan", { fill: PALETTE.brassBright }, `(${a})`));
        tEl.appendChild(svgEl("tspan", { fill: PALETTE.textSubtle }, " + "));
        tEl.appendChild(svgEl("tspan", { fill: PALETTE.tealBright }, `(${b})`));
        tEl.appendChild(svgEl("tspan", { fill: PALETTE.textSubtle }, " + "));
        tEl.appendChild(svgEl("tspan", { fill: PALETTE.indigo }, `(${c})`));
        tEl.appendChild(svgEl("tspan", { fill: PALETTE.textMuted }, " = "));
        tEl.appendChild(svgEl("tspan", { fill: cmpTone.fg }, `${totalSum} ${totalSum < 0 ? "<" : totalSum > 0 ? ">" : "=="} 0`));
        svg.appendChild(tEl);
    } else if (phase === "init") {
        svg.appendChild(
            svgEl("text", { x: eqX + eqW / 2, y: eqY + eqH / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.2, "text-anchor": "middle", "dominant-baseline": "central" }, "sum = nums[i] + nums[left] + nums[right]  vs  0")
        );
    } else if (phase === "anchor") {
        const msg = `anchor nums[${i}] = ${nums[i]}  |  need nums[left] + nums[right] == ${-nums[i]}`;
        svg.appendChild(
            svgEl("text", { x: eqX + eqW / 2, y: eqY + eqH / 2, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": fitFontSize(msg, eqW - 20, 11.8, 9, true), "font-weight": 600, "text-anchor": "middle", "dominant-baseline": "central" }, msg)
        );
    } else {
        svg.appendChild(
            svgEl("text", { x: eqX + eqW / 2, y: eqY + eqH / 2, fill: cmpTone.fg, "font-family": FONT_MONO, "font-size": fitFontSize(snap.gaugeHint, eqW - 20, 11.8, 9, true), "font-weight": 600, "text-anchor": "middle", "dominant-baseline": "central" }, snap.gaugeHint)
        );
    }

    // Horizontal gauge track centered at 0
    const trX = gaugeCardX + 34;
    const trW = gaugeCardW - 68;
    const trY = midY + 124;
    const trH = 12;
    const midX = trX + trW / 2;
    const maxAbs = Math.max(1, gaugeMax || 4);

    // Track segments
    svg.appendChild(svgEl("rect", { x: trX, y: trY, width: trW / 2, height: trH, rx: 6, fill: PALETTE.tealBg, stroke: PALETTE.border, "stroke-width": 1 }));
    svg.appendChild(svgEl("rect", { x: midX, y: trY, width: trW / 2, height: trH, rx: 6, fill: PALETTE.indigoBg, stroke: PALETTE.border, "stroke-width": 1 }));
    svg.appendChild(svgEl("line", { x1: midX, y1: trY - 10, x2: midX, y2: trY + trH + 10, stroke: PALETTE.emerald, "stroke-width": 2 }));

    // Gauge ticks
    svg.appendChild(svgEl("text", { x: trX, y: trY - 15, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 10, "dominant-baseline": "central" }, `-${maxAbs}`));
    svg.appendChild(svgEl("text", { x: midX, y: trY - 16, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": 11, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "0"));
    svg.appendChild(svgEl("text", { x: trX + trW, y: trY - 15, fill: PALETTE.indigo, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "end", "dominant-baseline": "central" }, `+${maxAbs}`));

    // Gauge zone hints
    svg.appendChild(svgEl("text", { x: trX + trW * 0.25, y: trY + trH + 22, fill: PALETTE.tealBright, "font-family": FONT_UI, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, "< 0  ->  ++left"));
    svg.appendChild(svgEl("text", { x: midX, y: trY + trH + 22, fill: PALETTE.emerald, "font-family": FONT_UI, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, "record"));
    svg.appendChild(svgEl("text", { x: trX + trW * 0.75, y: trY + trH + 22, fill: PALETTE.indigo, "font-family": FONT_UI, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, "> 0  ->  --right"));

    // Active gauge marker
    if (totalSum !== null) {
        const clamped = Math.max(-1, Math.min(1, totalSum / maxAbs));
        const mx = midX + clamped * (trW / 2 - 8);
        const my = trY + trH / 2;
        if (Math.abs(mx - midX) > 4) {
            svg.appendChild(svgEl("line", { x1: midX, y1: my, x2: mx, y2: my, stroke: cmpTone.border, "stroke-width": 5, "stroke-linecap": "round" }));
        }
        svg.appendChild(svgEl("circle", { cx: mx, cy: my, r: 10.5, fill: cmpTone.glow, opacity: 0.9 }));
        svg.appendChild(svgEl("circle", { cx: mx, cy: my, r: 6.8, fill: cmpTone.border, stroke: PALETTE.bg, "stroke-width": 1.8 }));

        if (totalSum < 0) {
            drawArrowSegment(svg, [mx + 14, trY - 12], [Math.min(midX - 6, mx + 52), trY - 12], PALETTE.tealBright, { width: 1.8, headLen: 6.5, headHalfW: 3.6 });
        } else if (totalSum > 0) {
            drawArrowSegment(svg, [mx - 14, trY - 12], [Math.max(midX + 6, mx - 52), trY - 12], PALETTE.indigo, { width: 1.8, headLen: 6.5, headHalfW: 3.6 });
        }
    } else {
        svg.appendChild(svgEl("circle", { cx: midX, cy: trY + trH / 2, r: 4.5, fill: PALETTE.card, stroke: PALETTE.emerald, "stroke-width": 1.5 }));
    }

    // Sub-note at bottom of gauge card
    svg.appendChild(
        svgEl("text", { x: gaugeCardX + 20, y: midY + midH - 14, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.2, "dominant-baseline": "central" }, snap.subEq || "2Sum form: nums[left] + nums[right] vs -nums[i]")
    );

    // 4. Middle Right Card: Compact Step Action / Narration
    const actX = 548;
    const actW = 340;
    drawCard(svg, actX, midY, actW, midH, PALETTE.border, 1.4);
    svg.appendChild(
        svgEl(
            "text",
            { x: actX + 18, y: midY + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            "STEP ACTION"
        )
    );
    drawPill(svg, actX + actW - 44, midY + 19, 54, 20, `L${snap.lineNum}`, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10,
        fontWeight: 600,
    });

    // Action badge box
    drawCard(svg, actX + 16, midY + 40, actW - 32, 38, cmpTone.border, 1.3, cmpTone.fill, 8);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: actX + actW / 2,
                y: midY + 59,
                fill: cmpTone.fg,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(snap.actionHeadline, actW - 50, 12.2, 9.2, true),
                "font-weight": 700,
                "text-anchor": "middle",
                "dominant-baseline": "central",
            },
            snap.actionHeadline
        )
    );

    // Two-line compact explanation
    svg.appendChild(
        svgEl(
            "text",
            {
                x: actX + 18,
                y: midY + 98,
                fill: PALETTE.text,
                "font-family": FONT_UI,
                "font-size": fitFontSize(snap.narration1, actW - 36, 11.4, 9.2, false),
                "dominant-baseline": "central",
            },
            snap.narration1
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            {
                x: actX + 18,
                y: midY + 116,
                fill: PALETTE.textMuted,
                "font-family": FONT_UI,
                "font-size": fitFontSize(snap.narration2, actW - 36, 10.8, 8.8, false),
                "dominant-baseline": "central",
            },
            snap.narration2
        )
    );

    // Mini pointer readout cells
    const statLabels = [
        { label: "i", val: i >= 0 ? `${i} (${nums[i]})` : "-", color: PALETTE.brassBright },
        { label: "left", val: left >= 0 && left < n ? `${left} (${nums[left]})` : "-", color: PALETTE.tealBright },
        { label: "right", val: right >= 0 && right < n ? `${right} (${nums[right]})` : "-", color: PALETTE.indigo },
    ];
    const sw = (actW - 32 - 12) / 3;
    statLabels.forEach((st, idx) => {
        const bx = actX + 16 + idx * (sw + 6);
        const by = midY + 136;
        drawCard(svg, bx, by, sw, 40, PALETTE.border, 1.1, PALETTE.cardInner, 7);
        svg.appendChild(svgEl("text", { x: bx + sw / 2, y: by + 12, fill: st.color, "font-family": FONT_MONO, "font-size": 9.8, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, st.label));
        svg.appendChild(svgEl("text", { x: bx + sw / 2, y: by + 28, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(st.val, sw - 8, 10.8, 8.5, true), "text-anchor": "middle", "dominant-baseline": "central" }, st.val));
    });

    // 5. Bottom Card: Collected Unique Triplets
    const hasNew = phase === "found";
    drawCard(svg, 32, resY, 856, resH, hasNew ? PALETTE.emerald : PALETTE.border, hasNew ? 1.7 : 1.4);
    svg.appendChild(
        svgEl(
            "text",
            { x: 52, y: resY + 21, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            "COLLECTED UNIQUE TRIPLETS  (result)"
        )
    );
    drawPill(svg, 830, resY + 21, 78, 22, `count = ${triplets.length}`, {
        fill: triplets.length > 0 ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: triplets.length > 0 ? PALETTE.emerald : PALETTE.borderStrong,
        fg: triplets.length > 0 ? PALETTE.emerald : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 10.2,
        fontWeight: 700,
    });

    const bodyY0 = resY + 46;
    if (triplets.length === 0) {
        const emptyText = phase === "done" ? "[]  —  No unique triplets sum to 0" : "No unique triplets collected yet";
        svg.appendChild(
            svgEl("text", { x: CANVAS_W / 2, y: bodyY0 + 16, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "text-anchor": "middle", "dominant-baseline": "central" }, emptyText)
        );
    } else {
        badgeLayout.rows.forEach((row, rIdx) => {
            const cy = bodyY0 + rIdx * (badgeLayout.badgeH + badgeLayout.gapY) + badgeLayout.badgeH / 2;
            let rx = 52;
            row.forEach((b) => {
                const isLatest = b.idx === triplets.length - 1;
                if (isLatest && hasNew) {
                    svg.appendChild(svgEl("rect", { x: rx - 3, y: cy - badgeLayout.badgeH / 2 - 3, width: b.w + 6, height: badgeLayout.badgeH + 6, rx: 17, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 3.5 }));
                }
                drawPill(svg, rx + b.w / 2, cy, b.w, badgeLayout.badgeH, b.text, {
                    fill: isLatest && hasNew ? PALETTE.emeraldBg : PALETTE.cardInner,
                    border: isLatest && hasNew ? PALETTE.emerald : PALETTE.teal,
                    fg: isLatest && hasNew ? PALETTE.emerald : PALETTE.text,
                    fontFamily: FONT_MONO,
                    fontSize: 12,
                    fontWeight: 700,
                    icon: isLatest && hasNew ? "check" : null,
                    iconScale: 0.78,
                });
                rx += b.w + badgeLayout.gapX;
            });
        });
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
                    host.appendChild(renderThreeSumSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 15,
    title: "15. 3Sum — Sort + Deduplicated Two-Pointer Trace",
    subtitle:
        "Sorts `nums`, fixes anchor `nums[i] <= 0`, and searches `(i, n)` with `left` / `right` pointers while skipping duplicates.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { nums: [-1, 0, 1, 2, -1, -4] } },
        { name: "All Zero", input: { nums: [0, 0, 0, 0] } },
        { name: "No Triplet", input: { nums: [0, 1, 1] } },
    ],
    fields: [{ key: "nums", label: "nums (comma-separated integers)", type: "array", placeholder: "-1, 0, 1, 2, -1, -4" }],
    code: [
        "sort(nums.begin(), nums.end());",
        "for (int i = 0; i < nums.size() && nums[i] <= 0; ++i) {",
        "    if (i > 0 && nums[i] == nums[i - 1]) continue;",
        "    int left = i + 1, right = nums.size() - 1;",
        "    while (left < right) {",
        "        if (left > i + 1 && nums[left] == nums[left - 1]) ++left;",
        "        else if (right < nums.size() - 1 && nums[right] == nums[right + 1]) --right;",
        "        else {",
        "            int sum = nums[left] + nums[right];",
        "            if (sum < -nums[i]) ++left;",
        "            else if (sum > -nums[i]) --right;",
        "            else { result.push_back({nums[i], nums[left], nums[right]}); ++left; }",
        "        }",
        "    }",
        "}",
        "return result;",
    ],
    trace(input) {
        const raw = input?.nums;
        if (!Array.isArray(raw) || raw.length < 3 || raw.length > 16) {
            throw new Error("nums must contain 3 to 16 integers.");
        }
        if (!raw.every((x) => Number.isInteger(x))) {
            throw new Error("All elements in nums must be integers.");
        }

        const nums = [...raw].sort((a, b) => a - b);
        const n = nums.length;
        const maxPossibleAbs = Math.max(
            4,
            Math.abs(nums[0] + nums[1] + nums[2]),
            Math.abs(nums[n - 1] + nums[n - 2] + nums[n - 3])
        );
        const steps = [];
        const result = [];
        const copyRes = () => result.map((t) => [...t]);

        steps.push(
            makeStep(
                `Sort \`nums\` $\\to$ \`[${nums.join(", ")}]\``,
                "Sorting enables two-pointer search and adjacent duplicate skipping.",
                0,
                { n },
                {
                    nums, i: -1, left: -1, right: -1, triplets: [],
                    phase: "init", totalSum: null, gaugeMax: maxPossibleAbs,
                    badgeText: "SORTED", badgeTone: "neutral", badgeIcon: null, lineNum: 1,
                    actionHeadline: "sort(nums.begin(), nums.end())",
                    narration1: "Sorted ascending so pointer moves monotonically shift the sum.",
                    narration2: "Next: fix anchor i where nums[i] <= 0 and run two pointers.",
                    gaugeHint: "Array sorted — ready to anchor i",
                }
            )
        );

        let stoppedByPositive = false;
        for (let i = 0; i < n; i += 1) {
            if (nums[i] > 0) {
                stoppedByPositive = true;
                steps.push(
                    makeStep(
                        `Stop loop: anchor \`nums[${i}] = ${nums[i]} > 0\``,
                        "All remaining sorted elements are positive, so no triplet can sum to `0`.",
                        1,
                        { i, "nums[i]": nums[i], count: result.length },
                        {
                            nums, i, left: -1, right: -1, triplets: copyRes(),
                            phase: "stop_positive", totalSum: null, gaugeMax: maxPossibleAbs,
                            badgeText: "EARLY STOP", badgeTone: "crimson", badgeIcon: "cross", lineNum: 2,
                            actionHeadline: `break  (nums[${i}] = ${nums[i]} > 0)`,
                            narration1: `Anchor nums[${i}] = ${nums[i]} is strictly positive.`,
                            narration2: "Values right of i are >= nums[i] > 0, so sum > 0 always.",
                            gaugeHint: `nums[${i}] = ${nums[i]} > 0 — no zero sum possible`,
                        }
                    )
                );
                break;
            }

            if (i > 0 && nums[i] === nums[i - 1]) {
                steps.push(
                    makeStep(
                        `Anchor \`i = ${i}\`: skip duplicate \`nums[${i}] = ${nums[i]}\``,
                        `\`nums[${i}] == nums[${i - 1}]\`, so skip to avoid duplicate triplets.`,
                        2,
                        { i, "nums[i]": nums[i], count: result.length },
                        {
                            nums, i, left: -1, right: -1, triplets: copyRes(),
                            phase: "skip_anchor", totalSum: null, gaugeMax: maxPossibleAbs,
                            badgeText: "SKIP DUP i", badgeTone: "crimson", badgeIcon: "right", lineNum: 3,
                            actionHeadline: "continue  (duplicate anchor)",
                            narration1: `nums[${i}] (${nums[i]}) == nums[${i - 1}] (${nums[i - 1]}).`,
                            narration2: "Skip anchor i to guarantee unique triplets in result.",
                            gaugeHint: `Skipped duplicate anchor nums[${i}] = ${nums[i]}`,
                        }
                    )
                );
                continue;
            }

            let left = i + 1;
            let right = n - 1;
            const target = -nums[i];

            steps.push(
                makeStep(
                    `Anchor \`i = ${i}\` (\`nums[i] = ${nums[i]}\`), target \`-nums[i] = ${target}\``,
                    `Initialize two pointers \`left = ${left}\`, \`right = ${right}\`.`,
                    3,
                    { i, left, right, target },
                    {
                        nums, i, left, right, triplets: copyRes(),
                        phase: "anchor", totalSum: null, gaugeMax: maxPossibleAbs,
                        badgeText: `ANCHOR i = ${i}`, badgeTone: "brass", badgeIcon: null, lineNum: 4,
                        actionHeadline: `left = ${left}, right = ${right}`,
                        narration1: `Fixed nums[${i}] = ${nums[i]}; seek pair summing to ${target}.`,
                        narration2: `Search window (${i}, ${n - 1}] with deduplicated two pointers.`,
                        gaugeHint: `Need nums[left] + nums[right] == ${target}`,
                        subEq: `2Sum target: -nums[${i}] = ${target}`,
                    }
                )
            );

            while (left < right) {
                if (left > i + 1 && nums[left] === nums[left - 1]) {
                    const prevVal = nums[left];
                    left += 1;
                    steps.push(
                        makeStep(
                            `Skip duplicate \`left\` $\\to$ \`${left}\``,
                            `\`nums[left] == nums[left - 1]\`, advance \`++left\` to avoid repeating the same pair.`,
                            5,
                            { i, left, right, count: result.length },
                            {
                                nums, i, left: Math.min(left, n - 1), right, triplets: copyRes(),
                                phase: "skip_left", totalSum: null, gaugeMax: maxPossibleAbs,
                                badgeText: "SKIP DUP L", badgeTone: "crimson", badgeIcon: "right", lineNum: 6,
                                actionHeadline: `++left  (-> ${left})`,
                                narration1: `Duplicate value ${prevVal} at left == nums[left - 1].`,
                                narration2: "Advance left past duplicate before evaluating sum.",
                                gaugeHint: `Skipped duplicate left (${prevVal}) -> left = ${left}`,
                                subEq: `2Sum target: -nums[${i}] = ${target}`,
                            }
                        )
                    );
                } else if (right < n - 1 && nums[right] === nums[right + 1]) {
                    const prevVal = nums[right];
                    right -= 1;
                    steps.push(
                        makeStep(
                            `Skip duplicate \`right\` $\\to$ \`${right}\``,
                            `\`nums[right] == nums[right + 1]\`, move \`--right\` to avoid repeating the same pair.`,
                            6,
                            { i, left, right, count: result.length },
                            {
                                nums, i, left, right: Math.max(right, 0), triplets: copyRes(),
                                phase: "skip_right", totalSum: null, gaugeMax: maxPossibleAbs,
                                badgeText: "SKIP DUP R", badgeTone: "crimson", badgeIcon: "left", lineNum: 7,
                                actionHeadline: `--right  (-> ${right})`,
                                narration1: `Duplicate value ${prevVal} at right == nums[right + 1].`,
                                narration2: "Move right leftwards past duplicate before checking sum.",
                                gaugeHint: `Skipped duplicate right (${prevVal}) -> right = ${right}`,
                                subEq: `2Sum target: -nums[${i}] = ${target}`,
                            }
                        )
                    );
                } else {
                    const pairSum = nums[left] + nums[right];
                    const totalSum = nums[i] + pairSum;
                    if (pairSum < target) {
                        steps.push(
                            makeStep(
                                `\`sum = ${totalSum} < 0\` (${pairSum} < ${target}) — Advance \`++left\``,
                                `\`nums[${left}] + nums[${right}] = ${pairSum} < -nums[${i}]\`, so move \`left\` rightwards.`,
                                9,
                                { i, left, right, sum: totalSum, pairSum, target },
                                {
                                    nums, i, left, right, triplets: copyRes(),
                                    phase: "lt", totalSum, gaugeMax: maxPossibleAbs,
                                    badgeText: "SUM < 0", badgeTone: "teal", badgeIcon: "right", lineNum: 10,
                                    actionHeadline: `++left  (${left} -> ${left + 1})`,
                                    narration1: `Total ${totalSum} < 0  (${pairSum} < -nums[${i}] = ${target}).`,
                                    narration2: "Array is sorted: advancing left increases the sum.",
                                    subEq: `2Sum: ${nums[left]} + ${nums[right]} = ${pairSum} < ${target}`,
                                }
                            )
                        );
                        left += 1;
                    } else if (pairSum > target) {
                        steps.push(
                            makeStep(
                                `\`sum = ${totalSum} > 0\` (${pairSum} > ${target}) — Move \`--right\``,
                                `\`nums[${left}] + nums[${right}] = ${pairSum} > -nums[${i}]\`, so move \`right\` leftwards.`,
                                10,
                                { i, left, right, sum: totalSum, pairSum, target },
                                {
                                    nums, i, left, right, triplets: copyRes(),
                                    phase: "gt", totalSum, gaugeMax: maxPossibleAbs,
                                    badgeText: "SUM > 0", badgeTone: "indigo", badgeIcon: "left", lineNum: 11,
                                    actionHeadline: `--right  (${right} -> ${right - 1})`,
                                    narration1: `Total ${totalSum} > 0  (${pairSum} > -nums[${i}] = ${target}).`,
                                    narration2: "Array is sorted: decrementing right decreases the sum.",
                                    subEq: `2Sum: ${nums[left]} + ${nums[right]} = ${pairSum} > ${target}`,
                                }
                            )
                        );
                        right -= 1;
                    } else {
                        const triplet = [nums[i], nums[left], nums[right]];
                        result.push(triplet);
                        steps.push(
                            makeStep(
                                `Triplet Found — \`[${triplet.join(", ")}]\``,
                                `\`nums[${i}] + nums[${left}] + nums[${right}] = 0\`. Record triplet and advance \`++left\`.`,
                                11,
                                { i, left, right, sum: 0, count: result.length },
                                {
                                    nums, i, left, right, triplets: copyRes(),
                                    phase: "found", totalSum: 0, gaugeMax: maxPossibleAbs,
                                    badgeText: "TRIPLET FOUND", badgeTone: "emerald", badgeIcon: "check", lineNum: 12,
                                    actionHeadline: `record [${triplet.join(", ")}]  &  ++left`,
                                    narration1: `Exact match: ${nums[i]} + ${nums[left]} + ${nums[right]} = 0.`,
                                    narration2: "Pushed to result; advance left (duplicates skipped next).",
                                    subEq: `2Sum: ${nums[left]} + ${nums[right]} = ${pairSum} == ${target}`,
                                }
                            )
                        );
                        left += 1;
                    }
                }
            }
        }

        steps.push(
            makeStep(
                `Return \`result\` (\`${result.length}\` unique triplets)`,
                stoppedByPositive ? "Search terminated early after anchor became positive." : "Search complete.",
                15,
                { count: result.length },
                {
                    nums, i: -1, left: -1, right: -1, triplets: copyRes(),
                    phase: "done", totalSum: null, gaugeMax: maxPossibleAbs,
                    badgeText: result.length > 0 ? "COMPLETE" : "NO TRIPLET",
                    badgeTone: result.length > 0 ? "emerald" : "neutral",
                    badgeIcon: result.length > 0 ? "check" : null,
                    lineNum: 16,
                    actionHeadline: `return result  (${result.length} found)`,
                    narration1: `Finished deduplicated two-pointer sweep over ${n} values.`,
                    narration2: result.length > 0 ? "All unique zero-sum triplets are collected below." : "No triplet in nums sums to 0.",
                    gaugeHint: `Complete — ${result.length} unique triplet${result.length === 1 ? "" : "s"}`,
                }
            )
        );

        Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
