/**
 * Interactive obsidian Atelier SVG showcase for LeetCode #10: Regular Expression Matching.
 * Preserves all 3 approaches from `0/10. Regular Expression Matching.md`:
 *   1. Plain Recursive DFS (exponential worst-case, live repeated-state counter)
 *   2. Memoized DFS (top-down DP with memo[sIdx][pIdx] cache hits)
 *   3. Bottom-Up 2D DP (suffix table dp[i][j] filled from (m, n) to (0, 0))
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
    estTextWidth,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

const W = 920;
const MAX_STEPS = 200;

function stripMarkup(text) {
    return String(text ?? "")
        .replace(/`/g, "")
        .replace(/\$/g, "")
        .replace(/\\to\b/g, "->")
        .replace(/\s+/g, " ")
        .trim();
}

function validateInput(input) {
    const s = input?.s;
    const p = input?.p;
    if (typeof s !== "string" || typeof p !== "string") {
        throw new Error("Both s and p must be strings.");
    }
    if (s.length > 12 || p.length > 14) {
        throw new Error("Please keep s <= 12 chars and p <= 14 chars to avoid huge traces.");
    }
    return { s, p };
}

function drawText(svg, x, y, text, opts = {}) {
    const {
        fill = PALETTE.text,
        fontFamily = FONT_MONO,
        fontSize = 12,
        fontWeight = 600,
        anchor = "middle",
        maxWidth = null,
        minSize = 8.5,
    } = opts;
    const str = String(text ?? "");
    const size = maxWidth ? fitFontSize(str, maxWidth, fontSize, minSize, fontFamily === FONT_MONO) : fontSize;
    svg.appendChild(
        svgEl(
            "text",
            {
                x,
                y,
                fill,
                "font-family": fontFamily,
                "font-size": size,
                "font-weight": fontWeight,
                "text-anchor": anchor,
                "dominant-baseline": "central",
            },
            str
        )
    );
}

function drawTokenTapeCard(svg, x, y, w, h, label, str, activeIdx, ptrName, starIdx = -1) {
    drawCard(svg, x, y, w, h, PALETTE.border, 1.35, PALETTE.card, 12);
    drawText(svg, x + 16, y + 18, label, {
        fill: PALETTE.brassBright,
        fontFamily: FONT_MONO,
        fontSize: 12,
        fontWeight: 700,
        anchor: "start",
    });
    drawText(svg, x + w - 16, y + 18, `len = ${str.length}`, {
        fill: PALETTE.textSubtle,
        fontFamily: FONT_UI,
        fontSize: 10.5,
        fontWeight: 500,
        anchor: "end",
    });

    const tokens = [...str, "END"];
    const innerW = w - 28;
    const maxPitch = label === "s" ? 36 : 34;
    const pitch = Math.min(maxPitch, innerW / tokens.length);
    const gap = pitch < 26 ? 2 : 4;
    const tileW = Math.max(16, pitch - gap);
    const tileH = 28;
    const totalW = tokens.length * tileW + (tokens.length - 1) * gap;
    const startX = x + (w - totalW) / 2;
    const tileY = y + 52;

    tokens.forEach((tok, idx) => {
        const tx = startX + idx * (tileW + gap);
        const cx = tx + tileW / 2;
        const isActive = idx === activeIdx;
        const isStar = idx === starIdx;
        const isEnd = idx === tokens.length - 1;

        let fill = PALETTE.cardInner;
        let border = PALETTE.border;
        let fg = isEnd ? PALETTE.textSubtle : PALETTE.text;
        let bw = 1.1;

        if (isActive) {
            svg.appendChild(
                svgEl("rect", {
                    x: tx - 2.5,
                    y: tileY - 2.5,
                    width: tileW + 5,
                    height: tileH + 5,
                    rx: 8,
                    fill: "none",
                    stroke: PALETTE.brassGlow,
                    "stroke-width": 3,
                })
            );
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            bw = 1.8;
        } else if (isStar) {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
            bw = 1.5;
        } else if (activeIdx !== null && idx < activeIdx) {
            fill = PALETTE.indigoBg;
            border = PALETTE.borderStrong;
            fg = PALETTE.textMuted;
        }

        drawCard(svg, tx, tileY, tileW, tileH, border, bw, fill, 6);
        const disp = isEnd ? "END" : tok;
        drawText(svg, cx, tileY + tileH / 2, disp, {
            fill: fg,
            fontFamily: FONT_MONO,
            fontSize: isEnd ? 8.5 : 13,
            fontWeight: 700,
            maxWidth: tileW - 4,
            minSize: 7.2,
        });

        drawText(svg, cx, tileY + tileH + 12, String(idx), {
            fill: isActive ? PALETTE.brassBright : isStar ? PALETTE.tealBright : PALETTE.textSubtle,
            fontFamily: FONT_MONO,
            fontSize: 9,
            fontWeight: isActive || isStar ? 700 : 500,
        });

        if (isActive) {
            const pText = `${ptrName}=${idx}`;
            const pw = Math.max(40, Math.min(72, Math.ceil(estTextWidth(pText, 9.5, true) + 12)));
            const clampedCx = Math.max(x + 8 + pw / 2, Math.min(x + w - 8 - pw / 2, cx));
            drawPill(svg, clampedCx, tileY - 12, pw, 17, pText, {
                fill: PALETTE.brassBg,
                border: PALETTE.brass,
                fg: PALETTE.brassBright,
                fontFamily: FONT_MONO,
                fontSize: 9.2,
                fontWeight: 700,
            });
        }

        if (isStar) {
            drawPill(svg, cx, tileY + tileH + 12, 18, 14, "*", {
                fill: PALETTE.tealBg,
                border: PALETTE.teal,
                fg: PALETTE.tealBright,
                fontFamily: FONT_MONO,
                fontSize: 10,
                fontWeight: 700,
            });
        }
    });
}

function drawMetricBox(svg, x, y, w, h, label, value, toneName = "neutral") {
    const tone = TONES[toneName] || TONES.neutral;
    drawCard(svg, x, y, w, h, tone.border, 1.25, tone.fill, 10);
    drawText(svg, x + w / 2, y + 18, label, {
        fill: PALETTE.textMuted,
        fontFamily: FONT_UI,
        fontSize: 10,
        fontWeight: 600,
        maxWidth: w - 12,
    });
    drawText(svg, x + w / 2, y + h - 22, String(value), {
        fill: tone.fg,
        fontFamily: FONT_MONO,
        fontSize: 20,
        fontWeight: 700,
        maxWidth: w - 12,
        minSize: 11,
    });
}

function drawNarrationCard(svg, y, badgeTone, title, note) {
    const tone = TONES[badgeTone] || TONES.neutral;
    drawCard(svg, 32, y, 856, 72, tone.border, 1.3, PALETTE.card, 12);
    drawText(svg, 460, y + 25, stripMarkup(title), {
        fill: tone.fg,
        fontFamily: FONT_UI,
        fontSize: 14,
        fontWeight: 700,
        maxWidth: 820,
        minSize: 10,
    });
    drawText(svg, 460, y + 50, stripMarkup(note), {
        fill: PALETTE.textMuted,
        fontFamily: FONT_UI,
        fontSize: 12,
        fontWeight: 500,
        maxWidth: 820,
        minSize: 9.5,
    });
}

function drawCallStackPanel(svg, x, y, w, h, stack, maxVisible = 6) {
    drawCard(svg, x, y, w, h, PALETTE.border, 1.3, PALETTE.card, 12);
    drawText(svg, x + 16, y + 20, "DFS CALL STACK", {
        fill: PALETTE.indigo,
        fontFamily: FONT_UI,
        fontSize: 10.5,
        fontWeight: 700,
        anchor: "start",
    });
    drawText(svg, x + w - 16, y + 20, `depth = ${stack.length}`, {
        fill: PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 10,
        anchor: "end",
    });

    if (stack.length === 0) {
        drawText(svg, x + w / 2, y + h / 2 + 6, "(stack empty — returned)", {
            fill: PALETTE.textSubtle,
            fontFamily: FONT_MONO,
            fontSize: 11,
        });
        return;
    }

    const visible = stack.slice(-maxVisible).reverse();
    const hiddenCount = Math.max(0, stack.length - maxVisible);
    const slotH = 29;
    const gap = 6;
    const startY = y + 38;

    visible.forEach((frame, idx) => {
        const fy = startY + idx * (slotH + gap);
        const isTop = idx === 0;
        const tone = isTop ? TONES.brass : TONES.indigo;
        drawCard(svg, x + 16, fy, w - 32, slotH, tone.border, isTop ? 1.6 : 1.1, tone.fill, 8);
        drawText(svg, x + 28, fy + slotH / 2, `dfs(${frame.sIdx}, ${frame.pIdx})`, {
            fill: tone.fg,
            fontFamily: FONT_MONO,
            fontSize: 12,
            fontWeight: isTop ? 700 : 600,
            anchor: "start",
        });
        if (frame.note) {
            drawText(svg, x + w - 28, fy + slotH / 2, frame.note, {
                fill: isTop ? PALETTE.brassBright : PALETTE.textSubtle,
                fontFamily: FONT_UI,
                fontSize: 9.5,
                fontWeight: 600,
                anchor: "end",
                maxWidth: Math.max(70, w - 160),
            });
        } else if (isTop) {
            drawPill(svg, x + w - 46, fy + slotH / 2, 44, 17, "TOP", {
                fill: PALETTE.brassBg,
                border: PALETTE.brass,
                fg: PALETTE.brassBright,
                fontFamily: FONT_UI,
                fontSize: 8.8,
                fontWeight: 700,
            });
        }
    });

    if (hiddenCount > 0) {
        drawText(svg, x + w / 2, y + h - 14, `+ ${hiddenCount} earlier frame${hiddenCount === 1 ? "" : "s"} below`, {
            fill: PALETTE.textSubtle,
            fontFamily: FONT_UI,
            fontSize: 9.8,
        });
    }
}

function drawTableGridCard(svg, x, y, w, h, titleText, table, s, p, activeR, activeC, opts = {}) {
    const {
        depCells = [],
        isCacheHit = false,
        isMemo = false,
        legend = null,
    } = opts;

    drawCard(svg, x, y, w, h, PALETTE.border, 1.35, PALETTE.card, 12);
    drawText(svg, x + 16, y + 20, titleText, {
        fill: isMemo ? PALETTE.tealBright : PALETTE.brassBright,
        fontFamily: FONT_UI,
        fontSize: 10.5,
        fontWeight: 700,
        anchor: "start",
    });

    if (legend) {
        drawText(svg, x + w - 16, y + 20, legend, {
            fill: PALETTE.textSubtle,
            fontFamily: FONT_UI,
            fontSize: 9.8,
            anchor: "end",
            maxWidth: w - 190,
        });
    }

    const rowLabels = [...s, "ε"];
    const colLabels = [...p, "ε"];
    const rows = rowLabels.length;
    const cols = colLabels.length;
    const hdrW = 34;
    const hdrH = 22;
    const availW = w - 28 - hdrW;
    const availH = h - 46 - hdrH;
    const cellW = Math.max(16, Math.min(38, Math.floor(availW / cols)));
    const cellH = Math.max(15, Math.min(28, Math.floor(availH / rows)));
    const gridW = hdrW + cols * cellW;
    const gridH = hdrH + rows * cellH;
    const gx = x + (w - gridW) / 2;
    const gy = y + 36 + (h - 46 - gridH) / 2;

    const depSet = new Set(depCells.map(([r, c]) => `${r},${c}`));

    // Column headers
    colLabels.forEach((ch, c) => {
        const cx = gx + hdrW + c * cellW + cellW / 2;
        drawText(svg, cx, gy + hdrH / 2 - 4, ch, {
            fill: c === activeC ? PALETTE.brassBright : PALETTE.textMuted,
            fontFamily: FONT_MONO,
            fontSize: cellW < 22 ? 8.5 : 10,
            fontWeight: c === activeC ? 700 : 600,
        });
        if (cellW >= 20) {
            drawText(svg, cx, gy + hdrH - 4, String(c), {
                fill: PALETTE.textSubtle,
                fontFamily: FONT_MONO,
                fontSize: 7.4,
            });
        }
    });

    // Row headers + cells
    const cellCenter = (r, c) => [
        gx + hdrW + c * cellW + cellW / 2,
        gy + hdrH + r * cellH + cellH / 2,
    ];

    for (let r = 0; r < rows; r += 1) {
        const ry = gy + hdrH + r * cellH;
        drawText(svg, gx + hdrW / 2 - 2, ry + cellH / 2, `${r}:${rowLabels[r]}`, {
            fill: r === activeR ? PALETTE.brassBright : PALETTE.textMuted,
            fontFamily: FONT_MONO,
            fontSize: cellH < 20 ? 8 : 9.5,
            fontWeight: r === activeR ? 700 : 600,
            maxWidth: hdrW - 2,
            minSize: 7,
        });

        for (let c = 0; c < cols; c += 1) {
            const cx = gx + hdrW + c * cellW;
            const raw = table[r][c];
            const isTrue = raw === 1 || raw === true;
            const isFalse = raw === 0 || raw === false;
            const isActive = r === activeR && c === activeC;
            const isDep = depSet.has(`${r},${c}`);

            let fill = PALETTE.cardInner;
            let border = PALETTE.border;
            let fg = PALETTE.textSubtle;
            let bw = 0.9;
            let txt = "·";

            if (isTrue) {
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                txt = "T";
                bw = 1.1;
            } else if (isFalse) {
                fill = PALETTE.crimsonBg;
                border = PALETTE.crimson;
                fg = PALETTE.crimsonBright;
                txt = "F";
                bw = 1.0;
            }

            if (isDep) {
                border = PALETTE.indigo;
                bw = 1.8;
                if (!isTrue && !isFalse) fill = PALETTE.indigoBg;
            }

            if (isActive) {
                const haloColor = isCacheHit ? PALETTE.tealGlow : PALETTE.brassGlow;
                svg.appendChild(
                    svgEl("rect", {
                        x: cx - 1,
                        y: ry - 1,
                        width: cellW + 2,
                        height: cellH + 2,
                        rx: 5,
                        fill: "none",
                        stroke: haloColor,
                        "stroke-width": 2.6,
                    })
                );
                border = isCacheHit ? PALETTE.tealBright : PALETTE.brassBright;
                bw = 2.0;
                if (!isTrue && !isFalse) {
                    fill = isCacheHit ? PALETTE.tealBg : PALETTE.brassBg;
                    fg = isCacheHit ? PALETTE.tealBright : PALETTE.brassBright;
                }
            }

            svg.appendChild(
                svgEl("rect", {
                    x: cx + 1,
                    y: ry + 1,
                    width: Math.max(4, cellW - 2),
                    height: Math.max(4, cellH - 2),
                    rx: 4,
                    fill,
                    stroke: border,
                    "stroke-width": bw,
                })
            );
            drawText(svg, cx + cellW / 2, ry + cellH / 2, txt, {
                fill: fg,
                fontFamily: FONT_MONO,
                fontSize: Math.min(11, Math.max(7.5, cellH * 0.52)),
                fontWeight: isActive || isDep ? 700 : 600,
            });
        }
    }

    // Dependency arrows for DP transitions
    if (activeR >= 0 && activeC >= 0 && depCells.length > 0) {
        const [tx, ty] = cellCenter(activeR, activeC);
        for (const [dr, dc] of depCells) {
            if (dr < 0 || dr >= rows || dc < 0 || dc >= cols) continue;
            const [sx, sy] = cellCenter(dr, dc);
            const dx = tx - sx;
            const dy = ty - sy;
            const dist = Math.hypot(dx, dy);
            if (dist < 4) continue;
            const ux = dx / dist;
            const uy = dy / dist;
            drawArrowSegment(
                svg,
                [sx + ux * Math.min(8, cellW * 0.35), sy + uy * Math.min(8, cellH * 0.35)],
                [tx - ux * Math.min(8, cellW * 0.35), ty - uy * Math.min(8, cellH * 0.35)],
                PALETTE.tealBright,
                { width: 1.5, headLen: 6, headHalfW: 3.4 }
            );
        }
    }
}

function renderPlainDfsSvg(snap) {
    const H = 538;
    const aria = `${stripMarkup(snap.title)}. ${stripMarkup(snap.note)}`;
    const svg = createAtelierCanvas(W, H, aria);
    drawAtelierHeader(svg, {
        title: "",
        subtitle: "",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width: W,
    });

    drawTokenTapeCard(svg, 32, 56, 418, 106, "s", snap.s, snap.sIdx, "sIdx");
    drawTokenTapeCard(svg, 466, 56, 422, 106, "p", snap.p, snap.pIdx, "pIdx", snap.starIdx);

    drawCallStackPanel(svg, 32, 176, 418, 256, snap.stack, 6);

    // Right card: measured counters + branch + repeated states
    drawCard(svg, 466, 176, 422, 256, PALETTE.border, 1.35, PALETTE.card, 12);
    drawText(svg, 482, 196, "MEASURED COUNTERS (PLAIN DFS)", {
        fill: PALETTE.brassBright,
        fontFamily: FONT_UI,
        fontSize: 10.5,
        fontWeight: 700,
        anchor: "start",
    });

    drawMetricBox(svg, 482, 212, 122, 66, "Calls", snap.calls, "brass");
    drawMetricBox(svg, 616, 212, 122, 66, "Repeated", snap.repeatedTotal, snap.repeatedTotal > 0 ? "crimson" : "neutral");
    drawMetricBox(svg, 750, 212, 122, 66, "Peak Stack", snap.peakStack, "indigo");

    const branchTone = TONES[snap.branchTone] || TONES.teal;
    drawCard(svg, 482, 290, 390, 40, branchTone.border, 1.2, branchTone.fill, 9);
    drawText(svg, 677, 310, snap.branchLabel, {
        fill: branchTone.fg,
        fontFamily: FONT_MONO,
        fontSize: 11.5,
        fontWeight: 700,
        maxWidth: 368,
    });

    // Repeated states badges
    drawText(svg, 482, 352, "REPEATED (sIdx, pIdx) STATES", {
        fill: snap.repeatedEntries.length > 0 ? PALETTE.crimsonBright : PALETTE.textSubtle,
        fontFamily: FONT_UI,
        fontSize: 10,
        fontWeight: 700,
        anchor: "start",
    });

    if (snap.repeatedEntries.length === 0) {
        drawText(svg, 677, 390, "None yet — try 'Repeated States' preset!", {
            fill: PALETTE.textSubtle,
            fontFamily: FONT_UI,
            fontSize: 11,
            maxWidth: 380,
        });
    } else {
        const shown = snap.repeatedEntries.slice(0, 6);
        const colW = 124;
        const gap = 9;
        shown.forEach(([key, count], idx) => {
            const col = idx % 3;
            const row = Math.floor(idx / 3);
            const px = 482 + col * (colW + gap) + colW / 2;
            const py = 378 + row * 28;
            drawPill(svg, px, py, colW, 22, `(${key}) ×${count}`, {
                fill: PALETTE.crimsonBg,
                border: PALETTE.crimson,
                fg: PALETTE.crimsonBright,
                fontFamily: FONT_MONO,
                fontSize: 10,
                fontWeight: 700,
            });
        });
    }

    drawNarrationCard(svg, 446, snap.badgeTone, snap.title, snap.note);
    return svg;
}

function renderMemoDfsSvg(snap) {
    const rows = snap.s.length + 1;
    const cellH = Math.max(15, Math.min(28, Math.floor(240 / rows)));
    const midH = Math.max(264, 62 + rows * cellH + 18);
    const narrY = 176 + midH + 14;
    const H = narrY + 72 + 18;

    const aria = `${stripMarkup(snap.title)}. ${stripMarkup(snap.note)}`;
    const svg = createAtelierCanvas(W, H, aria);
    drawAtelierHeader(svg, {
        title: "",
        subtitle: "",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width: W,
    });

    drawTokenTapeCard(svg, 32, 56, 418, 106, "s", snap.s, snap.sIdx, "sIdx");
    drawTokenTapeCard(svg, 466, 56, 422, 106, "p", snap.p, snap.pIdx, "pIdx", snap.starIdx);

    drawTableGridCard(svg, 32, 176, 524, midH, "MEMO TABLE  memo[sIdx][pIdx]", snap.memo, snap.s, snap.p, snap.sIdx, snap.pIdx, {
        isCacheHit: snap.isCacheHit,
        isMemo: true,
        legend: "T=true · F=false · ·=unvisited",
    });

    // Right column: 2x2 counters + compact stack
    drawMetricBox(svg, 572, 176, 152, 62, "Calls", snap.calls, "brass");
    drawMetricBox(svg, 736, 176, 152, 62, "Cache Hits", snap.cacheHits, snap.cacheHits > 0 ? "teal" : "neutral");
    drawMetricBox(svg, 572, 248, 152, 62, "Unique", snap.uniqueStates, "emerald");
    drawMetricBox(svg, 736, 248, 152, 62, "Peak Stack", snap.peakStack, "indigo");

    const stackH = Math.max(118, midH - 144);
    const maxFrames = Math.max(2, Math.floor((stackH - 46) / 35));
    drawCallStackPanel(svg, 572, 320, 316, stackH, snap.stack, maxFrames);

    drawNarrationCard(svg, narrY, snap.badgeTone, snap.title, snap.note);
    return svg;
}

function renderBottomUpDpSvg(snap) {
    const rows = snap.s.length + 1;
    const cellH = Math.max(16, Math.min(30, Math.floor(248 / rows)));
    const midH = Math.max(268, 62 + rows * cellH + 18);
    const narrY = 176 + midH + 14;
    const H = narrY + 72 + 18;

    const aria = `${stripMarkup(snap.title)}. ${stripMarkup(snap.note)}`;
    const svg = createAtelierCanvas(W, H, aria);
    drawAtelierHeader(svg, {
        title: "",
        subtitle: "",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width: W,
    });

    drawTokenTapeCard(svg, 32, 56, 418, 106, "s", snap.s, snap.i, "i");
    drawTokenTapeCard(svg, 466, 56, 422, 106, "p", snap.p, snap.j, "j", snap.starIdx);

    drawTableGridCard(svg, 32, 176, 612, midH, "SUFFIX DP TABLE  dp[i][j]  (s[i..] matches p[j..])", snap.dp, snap.s, snap.p, snap.i, snap.j, {
        depCells: snap.deps,
        isMemo: false,
        legend: "T=true · F=false · ·=pending",
    });

    // Right stats column
    drawCard(svg, 660, 176, 228, midH, PALETTE.border, 1.35, PALETTE.card, 12);
    drawText(svg, 774, 196, "TABLE STATS", {
        fill: PALETTE.brassBright,
        fontFamily: FONT_UI,
        fontSize: 10.5,
        fontWeight: 700,
    });

    const cellTone = TONES[snap.cellTone] || TONES.brass;
    drawCard(svg, 676, 214, 196, 42, cellTone.border, 1.4, cellTone.fill, 9);
    drawText(svg, 774, 235, snap.cellLabel, {
        fill: cellTone.fg,
        fontFamily: FONT_MONO,
        fontSize: 12.5,
        fontWeight: 700,
        maxWidth: 180,
    });

    drawMetricBox(svg, 676, 268, 196, 60, "Writes", snap.writes, "brass");
    drawMetricBox(svg, 676, 338, 196, 60, "Table Cells", snap.totalCells, "indigo");

    if (midH >= 280) {
        const legendY = 414;
        if (legendY + 18 < 176 + midH) {
            drawPill(svg, 724, legendY, 92, 20, "ACTIVE", {
                fill: PALETTE.brassBg,
                border: PALETTE.brass,
                fg: PALETTE.brassBright,
                fontFamily: FONT_UI,
                fontSize: 8.8,
            });
            drawPill(svg, 824, legendY, 92, 20, "DEP", {
                fill: PALETTE.indigoBg,
                border: PALETTE.indigo,
                fg: PALETTE.indigo,
                fontFamily: FONT_UI,
                fontSize: 8.8,
            });
        }
    }

    drawNarrationCard(svg, narrY, snap.badgeTone, snap.title, snap.note);
    return svg;
}

function makeStep(title, note, vars, renderer, snap) {
    return {
        title,
        note,
        vars,
        views: [
            {
                type: "custom",
                frameless: true,
                render(host) {
                    host.appendChild(renderer({ ...snap, title, note }));
                },
            },
        ],
    };
}

function tracePlainDfs(input) {
    const { s, p } = validateInput(input);
    const sLen = s.length;
    const pLen = p.length;
    const steps = [];
    const callStack = [];
    const visitCounts = new Map();
    let calls = 0;
    let peakStack = 0;
    let truncated = false;

    function pushStep(title, note, vars, extra) {
        if (steps.length >= MAX_STEPS) {
            truncated = true;
            return false;
        }
        const repeatedEntries = [...visitCounts.entries()]
            .filter(([, c]) => c > 1)
            .sort((a, b) => b[1] - a[1]);
        const repeatedTotal = repeatedEntries.reduce((acc, [, c]) => acc + (c - 1), 0);
        steps.push(
            makeStep(title, note, vars, renderPlainDfsSvg, {
                s,
                p,
                calls,
                peakStack,
                repeatedEntries,
                repeatedTotal,
                stack: callStack.map((f) => ({ ...f })),
                ...extra,
            })
        );
        return true;
    }

    function dfs(sIdx, pIdx) {
        if (truncated) return false;
        calls += 1;
        const key = `${sIdx},${pIdx}`;
        visitCounts.set(key, (visitCounts.get(key) || 0) + 1);
        callStack.push({ sIdx, pIdx });
        if (callStack.length > peakStack) peakStack = callStack.length;

        if (pIdx === pLen) {
            const ok = sIdx === sLen;
            pushStep(
                `Base case pIdx == pLen at dfs(${sIdx}, ${pIdx}) -> ${ok}`,
                `Pattern exhausted (pIdx = ${pIdx}). Return sIdx == sLen (${sIdx} == ${sLen} -> ${ok}).`,
                { sIdx, pIdx, calls, peakStack, result: String(ok) },
                {
                    sIdx,
                    pIdx,
                    starIdx: -1,
                    badgeText: ok ? "BASE MATCH" : "BASE MISS",
                    badgeTone: ok ? "emerald" : "crimson",
                    badgeIcon: ok ? "check" : "cross",
                    branchLabel: `Base: return ${ok}`,
                    branchTone: ok ? "emerald" : "crimson",
                }
            );
            callStack.pop();
            return ok;
        }

        const firstMatch = sIdx < sLen && (s[sIdx] === p[pIdx] || p[pIdx] === ".");
        const hasStar = pIdx + 1 < pLen && p[pIdx + 1] === "*";

        if (hasStar) {
            pushStep(
                `dfs(${sIdx}, ${pIdx}): Star '${p[pIdx]}*' — Try skip dfs(${sIdx}, ${pIdx + 2}) first`,
                `p[pIdx + 1] == '*', firstMatch = ${firstMatch}. Try 0 copies of '${p[pIdx]}' via dfs(${sIdx}, ${pIdx + 2}).`,
                { sIdx, pIdx, calls, peakStack, firstMatch: String(firstMatch) },
                {
                    sIdx,
                    pIdx,
                    starIdx: pIdx + 1,
                    badgeText: `STAR ${p[pIdx]}*`,
                    badgeTone: "brass",
                    badgeIcon: "right",
                    branchLabel: `Skip '${p[pIdx]}*' -> dfs(${sIdx}, ${pIdx + 2})`,
                    branchTone: "brass",
                }
            );

            if (dfs(sIdx, pIdx + 2)) {
                callStack.pop();
                return true;
            }
            if (truncated) {
                callStack.pop();
                return false;
            }

            if (firstMatch) {
                pushStep(
                    `dfs(${sIdx}, ${pIdx}): Skip failed — Consume '${s[sIdx]}', stay on '${p[pIdx]}*'`,
                    `Skipping failed, but firstMatch == true. Advance sIdx to ${sIdx + 1} and keep pIdx = ${pIdx}.`,
                    { sIdx, pIdx, calls, peakStack, firstMatch: "true" },
                    {
                        sIdx,
                        pIdx,
                        starIdx: pIdx + 1,
                        badgeText: "CONSUME",
                        badgeTone: "teal",
                        badgeIcon: "right",
                        branchLabel: `Consume '${s[sIdx]}' -> dfs(${sIdx + 1}, ${pIdx})`,
                        branchTone: "teal",
                    }
                );
                const res = dfs(sIdx + 1, pIdx);
                callStack.pop();
                return res;
            }

            pushStep(
                `dfs(${sIdx}, ${pIdx}): Skip failed & firstMatch = false -> false`,
                `Neither 0 nor 1+ copies of '${p[pIdx]}*' can match here. Return false.`,
                { sIdx, pIdx, calls, peakStack, result: "false" },
                {
                    sIdx,
                    pIdx,
                    starIdx: pIdx + 1,
                    badgeText: "RETURN FALSE",
                    badgeTone: "crimson",
                    badgeIcon: "cross",
                    branchLabel: `Return false (no match for '${p[pIdx]}*')`,
                    branchTone: "crimson",
                }
            );
            callStack.pop();
            return false;
        }

        if (!firstMatch) {
            pushStep(
                `dfs(${sIdx}, ${pIdx}): Mismatch (firstMatch = false) -> false`,
                (sIdx >= sLen
                    ? `sIdx == sLen while pattern still expects '${p[pIdx]}'.`
                    : `s[${sIdx}] = '${s[sIdx]}' does not match p[${pIdx}] = '${p[pIdx]}'.`) + " Return false.",
                { sIdx, pIdx, calls, peakStack, result: "false" },
                {
                    sIdx,
                    pIdx,
                    starIdx: -1,
                    badgeText: "MISMATCH",
                    badgeTone: "crimson",
                    badgeIcon: "cross",
                    branchLabel: "Mismatch -> return false",
                    branchTone: "crimson",
                }
            );
            callStack.pop();
            return false;
        }

        pushStep(
            `dfs(${sIdx}, ${pIdx}): Matched '${s[sIdx]}' with '${p[pIdx]}' -> dfs(${sIdx + 1}, ${pIdx + 1})`,
            `firstMatch == true and no trailing '*', so advance both pointers to (${sIdx + 1}, ${pIdx + 1}).`,
            { sIdx, pIdx, calls, peakStack, firstMatch: "true" },
            {
                sIdx,
                pIdx,
                starIdx: -1,
                badgeText: "MATCH",
                badgeTone: "emerald",
                badgeIcon: "right",
                branchLabel: `Advance -> dfs(${sIdx + 1}, ${pIdx + 1})`,
                branchTone: "emerald",
            }
        );
        const res = dfs(sIdx + 1, pIdx + 1);
        callStack.pop();
        return res;
    }

    const matched = dfs(0, 0);
    const repeatedEntries = [...visitCounts.entries()]
        .filter(([, c]) => c > 1)
        .sort((a, b) => b[1] - a[1]);
    const repeatedTotal = repeatedEntries.reduce((acc, [, c]) => acc + (c - 1), 0);

    steps.push(
        makeStep(
            truncated
                ? `Trace capped at ${MAX_STEPS} steps`
                : `Result — isMatch("${s}", "${p}") = ${matched}`,
            truncated
                ? `Plain DFS hit ${MAX_STEPS} steps (${calls} calls, ${repeatedTotal} repeated). Compare with Memoized DFS!`
                : `Measured: ${calls} calls, ${repeatedTotal} repeated calls, peak stack depth ${peakStack}.`,
            { calls, peakStack, repeated: repeatedTotal, result: String(matched) },
            renderPlainDfsSvg,
            {
                s,
                p,
                sIdx: matched ? sLen : 0,
                pIdx: matched ? pLen : 0,
                starIdx: -1,
                calls,
                peakStack,
                repeatedEntries,
                repeatedTotal,
                stack: [],
                badgeText: truncated ? "CAPPED" : matched ? "MATCH: TRUE" : "MATCH: FALSE",
                badgeTone: truncated ? "brass" : matched ? "emerald" : "crimson",
                badgeIcon: truncated ? null : matched ? "check" : "cross",
                branchLabel: truncated ? `Capped at ${MAX_STEPS} steps` : `Final answer: ${matched}`,
                branchTone: truncated ? "brass" : matched ? "emerald" : "crimson",
            }
        )
    );
    Object.assign(steps.at(-1), { result: matched, computationComplete: !truncated, playbackTruncated: truncated });
    return steps;
}

function traceMemoDfs(input) {
    const { s, p } = validateInput(input);
    const sLen = s.length;
    const pLen = p.length;
    const memo = Array.from({ length: sLen + 1 }, () => Array(pLen + 1).fill(-1));
    const steps = [];
    const callStack = [];
    let calls = 0;
    let cacheHits = 0;
    let uniqueStates = 0;
    let peakStack = 0;
    let truncated = false;

    const cloneMemo = () => memo.map((row) => [...row]);

    function pushStep(title, note, vars, extra) {
        if (steps.length >= MAX_STEPS) {
            truncated = true;
            return false;
        }
        steps.push(
            makeStep(title, note, vars, renderMemoDfsSvg, {
                s,
                p,
                memo: cloneMemo(),
                calls,
                cacheHits,
                uniqueStates,
                peakStack,
                stack: callStack.map((f) => ({ ...f })),
                ...extra,
            })
        );
        return true;
    }

    function dfs(sIdx, pIdx) {
        if (truncated) return false;
        calls += 1;
        callStack.push({ sIdx, pIdx });
        if (callStack.length > peakStack) peakStack = callStack.length;

        if (memo[sIdx][pIdx] !== -1) {
            cacheHits += 1;
            const cached = memo[sIdx][pIdx] === 1;
            pushStep(
                `Cache hit at memo[${sIdx}][${pIdx}] -> ${cached}`,
                `State (${sIdx}, ${pIdx}) was already solved! Return cached ${cached} without re-exploring.`,
                { sIdx, pIdx, calls, cacheHits, uniqueStates, peakStack },
                {
                    sIdx,
                    pIdx,
                    starIdx: -1,
                    isCacheHit: true,
                    badgeText: "CACHE HIT",
                    badgeTone: "teal",
                    badgeIcon: "check",
                }
            );
            callStack.pop();
            return cached;
        }

        let ans = false;
        let starIdx = -1;
        if (pIdx === pLen) {
            ans = sIdx === sLen;
        } else {
            const firstMatch = sIdx < sLen && (s[sIdx] === p[pIdx] || p[pIdx] === ".");
            if (pIdx + 1 < pLen && p[pIdx + 1] === "*") {
                starIdx = pIdx + 1;
                pushStep(
                    `dfs(${sIdx}, ${pIdx}): Explore '${p[pIdx]}*' (skip first)`,
                    `Unvisited state (${sIdx}, ${pIdx}). Try skipping '${p[pIdx]}*' via (${sIdx}, ${pIdx + 2}).`,
                    { sIdx, pIdx, calls, cacheHits, uniqueStates, peakStack },
                    {
                        sIdx,
                        pIdx,
                        starIdx,
                        isCacheHit: false,
                        badgeText: `STAR ${p[pIdx]}*`,
                        badgeTone: "brass",
                        badgeIcon: "right",
                    }
                );
                ans = dfs(sIdx, pIdx + 2) || (firstMatch && dfs(sIdx + 1, pIdx));
            } else {
                pushStep(
                    `dfs(${sIdx}, ${pIdx}): Match single char (firstMatch = ${firstMatch})`,
                    firstMatch
                        ? `Advance to (${sIdx + 1}, ${pIdx + 1}).`
                        : `Mismatch — store false in memo[${sIdx}][${pIdx}].`,
                    { sIdx, pIdx, calls, cacheHits, uniqueStates, peakStack },
                    {
                        sIdx,
                        pIdx,
                        starIdx: -1,
                        isCacheHit: false,
                        badgeText: firstMatch ? "MATCH" : "MISMATCH",
                        badgeTone: firstMatch ? "emerald" : "crimson",
                        badgeIcon: firstMatch ? "right" : "cross",
                    }
                );
                ans = firstMatch && dfs(sIdx + 1, pIdx + 1);
            }
        }

        memo[sIdx][pIdx] = ans ? 1 : 0;
        uniqueStates += 1;
        pushStep(
            `Store memo[${sIdx}][${pIdx}] = ${ans}`,
            `Memoized result ${ans} for state (${sIdx}, ${pIdx}). Unique states stored: ${uniqueStates}.`,
            { sIdx, pIdx, calls, cacheHits, uniqueStates, peakStack },
            {
                sIdx,
                pIdx,
                starIdx,
                isCacheHit: false,
                badgeText: ans ? "STORE TRUE" : "STORE FALSE",
                badgeTone: ans ? "emerald" : "crimson",
                badgeIcon: ans ? "check" : "cross",
            }
        );
        callStack.pop();
        return ans;
    }

    const matched = dfs(0, 0);
    steps.push(
        makeStep(
            `Result — isMatch("${s}", "${p}") = ${matched}`,
            `Measured: ${calls} calls, ${cacheHits} cache hits, ${uniqueStates} unique states, peak stack ${peakStack}.`,
            { calls, cacheHits, uniqueStates, peakStack, result: String(matched) },
            renderMemoDfsSvg,
            {
                s,
                p,
                memo: cloneMemo(),
                sIdx: 0,
                pIdx: 0,
                starIdx: -1,
                isCacheHit: false,
                calls,
                cacheHits,
                uniqueStates,
                peakStack,
                stack: [],
                badgeText: matched ? "MATCH: TRUE" : "MATCH: FALSE",
                badgeTone: matched ? "emerald" : "crimson",
                badgeIcon: matched ? "check" : "cross",
            }
        )
    );
    Object.assign(steps.at(-1), { result: matched, computationComplete: !truncated, playbackTruncated: truncated });
    return steps;
}

function traceBottomUpDp(input) {
    const { s, p } = validateInput(input);
    const sLen = s.length;
    const pLen = p.length;
    const totalCells = (sLen + 1) * (pLen + 1);
    const dp = Array.from({ length: sLen + 1 }, () => Array(pLen + 1).fill(null));
    const steps = [];
    let writes = 0;
    let playbackTruncated = false;

    const cloneDp = () => dp.map((row) => [...row]);

    for (let i = 0; i < sLen; i += 1) dp[i][pLen] = false;
    dp[sLen][pLen] = true;
    writes += 1;

    steps.push(
        makeStep(
            `Base case: dp[${sLen}][${pLen}] = true`,
            `Two empty suffixes match. All other cells in the last column (j = ${pLen}) are false.`,
            { writes, stored: totalCells },
            renderBottomUpDpSvg,
            {
                s,
                p,
                dp: cloneDp(),
                i: sLen,
                j: pLen,
                starIdx: -1,
                deps: [],
                writes,
                totalCells,
                cellLabel: `dp[${sLen}][${pLen}] = T`,
                cellTone: "emerald",
                badgeText: "BASE CASE",
                badgeTone: "emerald",
                badgeIcon: "check",
            }
        )
    );

    for (let i = sLen; i >= 0; i -= 1) {
        for (let j = pLen - 1; j >= 0; j -= 1) {
            const firstMatch = i < sLen && (s[i] === p[j] || p[j] === ".");
            const hasStar = j + 1 < pLen && p[j + 1] === "*";
            let deps;
            let ruleText;
            if (hasStar) {
                const skip = Boolean(dp[i][j + 2]);
                const take = firstMatch && Boolean(dp[i + 1]?.[j]);
                dp[i][j] = skip || take;
                deps = firstMatch && i + 1 <= sLen ? [[i, j + 2], [i + 1, j]] : [[i, j + 2]];
                ruleText = `dp[${i}][${j + 2}](${skip ? "T" : "F"}) || (match=${firstMatch} && dp[${i + 1}][${j}]) -> ${dp[i][j] ? "T" : "F"}`;
            } else {
                const diag = firstMatch && Boolean(dp[i + 1]?.[j + 1]);
                dp[i][j] = diag;
                deps = firstMatch && i + 1 <= sLen ? [[i + 1, j + 1]] : [];
                ruleText = `match=${firstMatch} && dp[${i + 1}][${j + 1}] -> ${dp[i][j] ? "T" : "F"}`;
            }
            writes += 1;

            if (steps.length < MAX_STEPS - 1) {
                const val = dp[i][j];
                steps.push(
                    makeStep(
                        `dp[${i}][${j}] = ${val}${hasStar ? ` (star '${p[j]}*')` : ""}`,
                        ruleText,
                        { i, j, writes, stored: totalCells },
                        renderBottomUpDpSvg,
                        {
                            s,
                            p,
                            dp: cloneDp(),
                            i,
                            j,
                            starIdx: hasStar ? j + 1 : -1,
                            deps,
                            writes,
                            totalCells,
                            cellLabel: `dp[${i}][${j}] = ${val ? "T" : "F"}`,
                            cellTone: val ? "emerald" : "crimson",
                            badgeText: hasStar ? `STAR ${p[j]}*` : val ? "FILL TRUE" : "FILL FALSE",
                            badgeTone: val ? "emerald" : "crimson",
                            badgeIcon: val ? "check" : "cross",
                        }
                    )
                );
            } else {
                playbackTruncated = true;
            }
        }
    }

    const ans = Boolean(dp[0][0]);
    steps.push(
        makeStep(
            `Result — dp[0][0] = ${ans}`,
            `Bottom-up DP completed with ${writes} writes across ${totalCells} table cells.`,
            { writes, stored: totalCells, result: String(ans) },
            renderBottomUpDpSvg,
            {
                s,
                p,
                dp: cloneDp(),
                i: 0,
                j: 0,
                starIdx: -1,
                deps: [],
                writes,
                totalCells,
                cellLabel: `dp[0][0] = ${ans ? "T" : "F"}`,
                cellTone: ans ? "emerald" : "crimson",
                badgeText: ans ? "MATCH: TRUE" : "MATCH: FALSE",
                badgeTone: ans ? "emerald" : "crimson",
                badgeIcon: ans ? "check" : "cross",
            }
        )
    );
    Object.assign(steps.at(-1), { result: ans, computationComplete: true, playbackTruncated });
    return steps;
}

export default {
    id: 10,
    stageOnly: true,
    title: "10. Regular Expression Matching — DFS vs Memo vs DP",
    subtitle: "Compare plain recursive DFS, memoized top-down DFS, and bottom-up 2D DP on identical inputs with measured operation counts.",
    presets: [
        { name: "No Match", input: { s: "aa", p: "a" } },
        { name: "Star Repeat", input: { s: "aa", p: "a*" } },
        { name: "Wildcard Star", input: { s: "ab", p: ".*" } },
        { name: "Skip & Match", input: { s: "aab", p: "c*a*b" } },
        { name: "Repeated States", input: { s: "aab", p: "a*a*c" } },
    ],
    fields: [
        { key: "s", label: "s (string, max 12)", type: "text", placeholder: "aab" },
        { key: "p", label: "p (pattern, max 14)", type: "text", placeholder: "c*a*b" },
    ],
    randomInput() {
        const randInt = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
        const alpha = ["a", "b", "c"];
        const pick = (arr) => arr[randInt(0, arr.length - 1)];
        const s = Array.from({ length: randInt(2, 5) }, () => pick(alpha)).join("");
        const parts = [];
        const tokens = randInt(2, 4);
        for (let i = 0; i < tokens; i += 1) {
            const ch = Math.random() < 0.2 ? "." : pick(alpha);
            parts.push(Math.random() < 0.55 ? `${ch}*` : ch);
        }
        return { s, p: parts.join("") };
    },
    approaches: [
        {
            name: "Plain Recursive DFS",
            stageOnly: true,
            subtitle: "Exponential worst-case time, $O(m+n)$ stack — no caching of repeated `(sIdx, pIdx)` states.",
            code: [
                "class Solution {",
                "    bool dfs(string& s, string& p, int sIdx, int pIdx) {",
                "        int sLen = s.size();",
                "        int pLen = p.size();",
                "        if (pIdx == pLen) return sIdx == sLen;",
                "        bool firstMatch = sIdx < sLen && (s[sIdx] == p[pIdx] || p[pIdx] == '.');",
                "        if (pIdx + 1 < pLen && p[pIdx + 1] == '*')",
                "            return dfs(s, p, sIdx, pIdx + 2) || (firstMatch && dfs(s, p, sIdx + 1, pIdx));",
                "        return firstMatch && dfs(s, p, sIdx + 1, pIdx + 1);",
                "    }",
                "public:",
                "    bool isMatch(string s, string p) { return dfs(s, p, 0, 0); }",
                "};",
            ],
            trace: tracePlainDfs,
        },
        {
            name: "Memoized DFS (Top-Down DP)",
            stageOnly: true,
            subtitle: "$O(mn)$ time and space — caches every `(sIdx, pIdx)` state so overlapping subproblems become cache hits.",
            code: [
                "class Solution {",
                "    bool dfs(string& s, string& p, int sIdx, int pIdx, vector<vector<int>>& memo) {",
                "        if (memo[sIdx][pIdx] != -1) return memo[sIdx][pIdx] == 1;",
                "        int sLen = s.size(), pLen = p.size();",
                "        bool ans = false;",
                "        if (pIdx == pLen) ans = (sIdx == sLen);",
                "        else {",
                "            bool firstMatch = sIdx < sLen && (s[sIdx] == p[pIdx] || p[pIdx] == '.');",
                "            if (pIdx + 1 < pLen && p[pIdx + 1] == '*')",
                "                ans = dfs(s, p, sIdx, pIdx + 2, memo) || (firstMatch && dfs(s, p, sIdx + 1, pIdx, memo));",
                "            else",
                "                ans = firstMatch && dfs(s, p, sIdx + 1, pIdx + 1, memo);",
                "        }",
                "        return (memo[sIdx][pIdx] = ans ? 1 : 0) == 1;",
                "    }",
                "public:",
                "    bool isMatch(string s, string p) {",
                "        vector<vector<int>> memo(s.size() + 1, vector<int>(p.size() + 1, -1));",
                "        return dfs(s, p, 0, 0, memo);",
                "    }",
                "};",
            ],
            trace: traceMemoDfs,
        },
        {
            name: "Bottom-Up 2D DP",
            stageOnly: true,
            subtitle: "$O(mn)$ time and space — fills suffix table `dp[i][j]` iteratively from `(m, n)` back to `(0, 0)`.",
            code: [
                "class Solution {",
                "public:",
                "    bool isMatch(string s, string p) {",
                "        int sLen = s.size(), pLen = p.size();",
                "        vector<vector<bool>> dp(sLen + 1, vector<bool>(pLen + 1, false));",
                "        dp[sLen][pLen] = true;",
                "        for (int i = sLen; i >= 0; --i) {",
                "            for (int j = pLen - 1; j >= 0; --j) {",
                "                bool firstMatch = i < sLen && (s[i] == p[j] || p[j] == '.');",
                "                if (j + 1 < pLen && p[j + 1] == '*')",
                "                    dp[i][j] = dp[i][j + 2] || (firstMatch && dp[i + 1][j]);",
                "                else",
                "                    dp[i][j] = firstMatch && dp[i + 1][j + 1];",
                "            }",
                "        }",
                "        return dp[0][0];",
                "    }",
                "};",
            ],
            trace: traceBottomUpDp,
        },
    ],
};
