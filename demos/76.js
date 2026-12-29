/**
 * Interactive obsidian atelier SVG visualization for LeetCode #76: Minimum Window Substring.
 * Grounded strictly in `0/76. Minimum Window Substring.md`:
 *   - map<char, int> need; for (char c : t) ++need[c];
 *   - int required = need.size(), formed = 0, left = 0, right = 0;
 *   - map<char, int> windowCounts;
 *   - int minLen = INT_MAX, bestLeft = 0, bestRight = 0;  // minLen stores span (right - left)
 *   - Expand right across s; shrink left while left <= right && formed == required.
 *   - Return minLen == INT_MAX ? "" : s.substr(bestLeft, minLen + 1).
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    TONES,
    createAtelierCanvas,
    drawAtelierHeader,
    drawCard,
    drawPill,
    drawVectorIcon,
    estTextWidth,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

const MAX_TRACE_STEPS = 140;
const CANVAS_W = 920;
const PAD_X = 32;
const INNER_W = CANVAS_W - PAD_X * 2; // 856

function sortMapEntries(mapObj) {
    return [...mapObj.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
}

function snapshotMap(mapObj) {
    return new Map(mapObj);
}

function formatChar(ch) {
    if (ch === " ") return "␣";
    if (ch === "\t") return "\\t";
    if (ch === "\n") return "\\n";
    return ch;
}

function quoteSlice(str, maxLen = 18) {
    if (!str) return '""';
    if (str.length <= maxLen) return `"${str}"`;
    return `"${str.slice(0, maxLen - 1)}…"`;
}

function drawUpArrow(parent, cx, cy, color, scale = 0.78) {
    const s = scale;
    const d = `M ${cx} ${cy + 4.8 * s} L ${cx} ${cy - 4.8 * s} M ${cx - 3.5 * s} ${cy - 1.4 * s} L ${cx} ${cy - 4.8 * s} L ${cx + 3.5 * s} ${cy - 1.4 * s}`;
    parent.appendChild(
        svgEl("path", {
            d,
            fill: "none",
            stroke: color,
            "stroke-width": (1.9 * s).toFixed(2),
            "stroke-linecap": "round",
            "stroke-linejoin": "round",
        })
    );
}

function wrapMonoLines(text, maxChars, maxLines = 2) {
    const words = String(text ?? "").split(/\s+/).filter(Boolean);
    if (words.length === 0) return [];
    const lines = [];
    let current = "";
    for (const w of words) {
        const candidate = current ? `${current} ${w}` : w;
        if (candidate.length <= maxChars || !current) {
            current = candidate;
        } else {
            lines.push(current);
            if (lines.length === maxLines - 1) {
                current = w;
            } else {
                current = w;
            }
        }
        if (lines.length >= maxLines) break;
    }
    if (lines.length < maxLines && current) {
        lines.push(current);
    } else if (lines.length === maxLines && current && !lines[maxLines - 1].endsWith(current)) {
        const merged = `${lines[maxLines - 1]} ${current}`;
        lines[maxLines - 1] = merged.length > maxChars ? `${merged.slice(0, maxChars - 1)}…` : merged;
    }
    return lines;
}

function computeTapeLayout(m, cardY) {
    if (m === 0) {
        return { tiles: [], rows: [], cardH: 118, twoRows: false };
    }
    const headerH = 38;
    const topPtrZone = 32;
    const idxZone = 16;
    const bestTrack = 13;
    const bottomPtrZone = 30;
    const bottomPad = 12;

    if (m <= 16) {
        const gap = m <= 6 ? 16 : m <= 10 ? 11 : m <= 13 ? 8 : 6;
        const tileW = m <= 5 ? 72 : Math.min(62, Math.floor((804 - (m - 1) * gap) / m));
        const tileH = m <= 12 ? 52 : 46;
        const totalW = m * tileW + (m - 1) * gap;
        const startX = (CANVAS_W - totalW) / 2;
        const y0 = cardY + headerH + topPtrZone;
        const tiles = Array.from({ length: m }, (_, i) => {
            const x = startX + i * (tileW + gap);
            return { idx: i, x, y: y0, w: tileW, h: tileH, cx: x + tileW / 2, cy: y0 + tileH / 2, row: 0 };
        });
        const cardH = headerH + topPtrZone + tileH + idxZone + bestTrack + bottomPtrZone + bottomPad;
        return {
            tiles,
            rows: [{ row: 0, start: 0, end: m - 1, y: y0, h: tileH }],
            cardH,
            twoRows: false,
        };
    }

    const perRow = Math.ceil(m / 2);
    const gap = 7;
    const tileW = Math.min(58, Math.floor((800 - (perRow - 1) * gap) / perRow));
    const tileH = 44;
    const rowGap = 92; // generous room between rows for index + best underline + left/right pointers
    const tiles = [];
    const rows = [];
    for (let r = 0; r < 2; r += 1) {
        const start = r * perRow;
        const end = Math.min(m - 1, start + perRow - 1);
        const count = end - start + 1;
        const totalW = count * tileW + (count - 1) * gap;
        const startX = (CANVAS_W - totalW) / 2;
        const y0 = cardY + headerH + topPtrZone + r * (tileH + rowGap);
        for (let i = start; i <= end; i += 1) {
            const local = i - start;
            const x = startX + local * (tileW + gap);
            tiles.push({ idx: i, x, y: y0, w: tileW, h: tileH, cx: x + tileW / 2, cy: y0 + tileH / 2, row: r });
        }
        rows.push({ row: r, start, end, y: y0, h: tileH });
    }
    const cardH = headerH + topPtrZone + 2 * tileH + rowGap + idxZone + bestTrack + bottomPtrZone + bottomPad;
    return { tiles, rows, cardH, twoRows: true };
}

function drawWindowBracket(svg, tiles, rowMeta, winL, winR, toneKey, halfOpenLabel = null) {
    if (winL === null || winR === null || winR < winL || tiles.length === 0) return;
    const tone = TONES[toneKey] || TONES.teal;
    const padX = 5;
    const padY = 5;

    for (const r of rowMeta) {
        const segL = Math.max(winL, r.start);
        const segR = Math.min(winR, r.end);
        if (segL > segR) continue;
        const tL = tiles[segL];
        const tR = tiles[segR];
        const bx = tL.x - padX;
        const by = r.y - padY;
        const bw = tR.x + tR.w + padX - bx;
        const bh = r.h + padY * 2;
        const isFirstSeg = segL === winL;
        const isLastSeg = segR === winR;

        // Soft glowing backdrop inside the window span
        svg.appendChild(
            svgEl("rect", {
                x: bx,
                y: by,
                width: bw,
                height: bh,
                rx: 11,
                fill: tone.fill,
                "fill-opacity": 0.42,
                stroke: tone.glow,
                "stroke-width": 4.2,
            })
        );

        // Crisp bracket border (dashed continuation across wrapped row break)
        const topY = by;
        const botY = by + bh;
        const leftX = bx;
        const rightX = bx + bw;
        svg.appendChild(
            svgEl("rect", {
                x: bx,
                y: by,
                width: bw,
                height: bh,
                rx: 11,
                fill: "none",
                stroke: tone.border,
                "stroke-width": 2.0,
                "stroke-dasharray": isFirstSeg && isLastSeg ? null : "6 3",
            })
        );

        // Bold corner bracket caps at window start/end
        const capLen = 10;
        if (isFirstSeg) {
            const dL = `M ${leftX + capLen} ${topY} L ${leftX + 4} ${topY} Q ${leftX} ${topY} ${leftX} ${topY + 4} L ${leftX} ${botY - 4} Q ${leftX} ${botY} ${leftX + 4} ${botY} L ${leftX + capLen} ${botY}`;
            svg.appendChild(
                svgEl("path", { d: dL, fill: "none", stroke: tone.fg, "stroke-width": 2.6, "stroke-linecap": "round" })
            );
        }
        if (isLastSeg) {
            const dR = `M ${rightX - capLen} ${topY} L ${rightX - 4} ${topY} Q ${rightX} ${topY} ${rightX} ${topY + 4} L ${rightX} ${botY - 4} Q ${rightX} ${botY} ${rightX - 4} ${botY} L ${rightX - capLen} ${botY}`;
            svg.appendChild(
                svgEl("path", { d: dR, fill: "none", stroke: tone.fg, "stroke-width": 2.6, "stroke-linecap": "round" })
            );
        }

        if (halfOpenLabel && isFirstSeg) {
            const lw = Math.max(76, Math.min(138, Math.ceil(estTextWidth(halfOpenLabel, 9.6, true) + 16)));
            const lcx = Math.min(CANVAS_W - PAD_X - lw / 2 - 4, Math.max(PAD_X + lw / 2 + 4, bx + bw / 2));
            drawPill(svg, lcx, by - 14, lw, 16, halfOpenLabel, {
                fill: PALETTE.bg,
                border: tone.border,
                fg: tone.fg,
                fontFamily: FONT_MONO,
                fontSize: 9.2,
                fontWeight: 600,
                strokeWidth: 1.1,
            });
        }
    }
}

function drawBestUnderline(svg, tiles, rowMeta, bestL, bestR, isNewBest) {
    if (bestL === null || bestR === null || bestR < bestL || tiles.length === 0) return;
    for (const r of rowMeta) {
        const segL = Math.max(bestL, r.start);
        const segR = Math.min(bestR, r.end);
        if (segL > segR) continue;
        const tL = tiles[segL];
        const tR = tiles[segR];
        const x1 = tL.x + 2;
        const x2 = tR.x + tR.w - 2;
        const uy = r.y + r.h + 23;

        if (isNewBest) {
            svg.appendChild(
                svgEl("line", {
                    x1,
                    y1: uy,
                    x2,
                    y2: uy,
                    stroke: PALETTE.emeraldGlow,
                    "stroke-width": 6.5,
                    "stroke-linecap": "round",
                })
            );
        }
        svg.appendChild(
            svgEl("line", {
                x1,
                y1: uy,
                x2,
                y2: uy,
                stroke: PALETTE.emerald,
                "stroke-width": 2.4,
                "stroke-dasharray": "6 4",
                "stroke-linecap": "round",
            })
        );
        if (segL === bestL) {
            svg.appendChild(
                svgEl("line", { x1, y1: uy - 5, x2: x1, y2: uy + 2, stroke: PALETTE.emerald, "stroke-width": 2.2, "stroke-linecap": "round" })
            );
        }
        if (segR === bestR) {
            svg.appendChild(
                svgEl("line", { x1: x2, y1: uy - 5, x2: x2, y2: uy + 2, stroke: PALETTE.emerald, "stroke-width": 2.2, "stroke-linecap": "round" })
            );
        }
    }
}

function renderMinWindowSvg(snap) {
    const {
        s,
        t,
        phase,
        badgeText,
        badgeTone,
        badgeIcon,
        needEntries,
        windowMap,
        required,
        formed,
        formedBefore,
        left,
        right,
        winL,
        winR,
        winTone,
        activeChar,
        activeKind, // "expand" | "pop" | "broke" | "none"
        prevCharCount,
        newCharCount,
        bestLeft,
        bestRight,
        minLen,
        isNewBest,
        actionTitle,
        actionExpr,
        actionDetail,
        actionTone,
        currentSlice,
        currentNote,
        isEmptyInput,
        isFinal,
        isImpossible,
    } = snap;

    const m = s.length;
    const hasBest = minLen !== Infinity && bestRight >= bestLeft && m > 0;
    const bestSlice = hasBest ? s.slice(bestLeft, bestRight + 1) : "";

    // 1. Dynamic heights
    const tapeY = 58;
    const tapeLayout = computeTapeLayout(m, tapeY);
    const tapeH = tapeLayout.cardH;

    const twoCols = needEntries.length > 8;
    const tableRows = needEntries.length === 0 ? 1 : twoCols ? Math.ceil(needEntries.length / 2) : needEntries.length;
    const rowH = twoCols ? 25 : 27;
    const rowGap = 5;
    const rowPitch = rowH + rowGap;

    const tableHeaderH = 40 + 22;
    const extraStripH = 34;
    const tableMinH = tableHeaderH + Math.max(4, tableRows) * rowPitch + 10 + extraStripH + 12;
    const rightMinH = 294;
    const midY = tapeY + tapeH + 14;
    const midH = Math.max(rightMinH, tableMinH);

    const botY = midY + midH + 14;
    const botH = 88;
    const totalH = botY + botH + 22;

    const svg = createAtelierCanvas(CANVAS_W, totalH, `Minimum Window Substring: ${badgeText}`);

    // Header (no title or subtitle inside SVG canvas — badge only)
    drawAtelierHeader(svg, {
        title: "",
        subtitle: "",
        badgeText,
        badgeTone,
        badgeIcon,
        width: CANVAS_W,
    });

    // 2. Top Card: Character Tape `s`
    const tapeBorder = isFinal ? (hasBest ? PALETTE.emerald : PALETTE.crimson) : PALETTE.border;
    drawCard(svg, PAD_X, tapeY, INNER_W, tapeH, tapeBorder, isFinal ? 1.7 : 1.4);

    svg.appendChild(
        svgEl(
            "text",
            { x: 50, y: tapeY + 19, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 15, "font-weight": 700, "dominant-baseline": "central" },
            "s"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            { x: 66, y: tapeY + 19, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "dominant-baseline": "central" },
            `(m = ${m})`
        )
    );

    const tLabel = `t = ${quoteSlice(t, 16)}`;
    const tPillW = Math.max(76, Math.min(230, Math.ceil(estTextWidth(tLabel, 11.2, true) + 22)));
    drawPill(svg, 144 + tPillW / 2, tapeY + 19, tPillW, 22, tLabel, {
        fill: PALETTE.brassBg,
        border: PALETTE.brass,
        fg: PALETTE.brassBright,
        fontFamily: FONT_MONO,
        fontSize: 11.2,
        fontWeight: 600,
    });

    // Compact legend on right of tape header
    const legendY = tapeY + 19;
    // Best dashed underline swatch
    svg.appendChild(
        svgEl("line", {
            x1: 794,
            y1: legendY,
            x2: 818,
            y2: legendY,
            stroke: PALETTE.emerald,
            "stroke-width": 2.4,
            "stroke-dasharray": "5 3",
            "stroke-linecap": "round",
        })
    );
    svg.appendChild(
        svgEl("text", { x: 824, y: legendY, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 600, "dominant-baseline": "central" }, "best")
    );
    // Active window swatch
    const activeSwatchTone = TONES[winTone] || TONES.teal;
    svg.appendChild(
        svgEl("rect", {
            x: 688,
            y: legendY - 6,
            width: 18,
            height: 12,
            rx: 3,
            fill: activeSwatchTone.fill,
            stroke: activeSwatchTone.border,
            "stroke-width": 1.6,
        })
    );
    svg.appendChild(
        svgEl("text", { x: 712, y: legendY, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 600, "dominant-baseline": "central" }, "[left, right)")
    );
    // Target char dot legend
    svg.appendChild(svgEl("circle", { cx: 618, cy: legendY, r: 3.3, fill: PALETTE.brass }));
    svg.appendChild(
        svgEl("text", { x: 626, y: legendY, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 600, "dominant-baseline": "central" }, "in t")
    );

    const needKeySet = new Set(needEntries.map(([k]) => k));

    if (m === 0) {
        svg.appendChild(
            svgEl("rect", {
                x: PAD_X + 24,
                y: tapeY + 46,
                width: INNER_W - 48,
                height: 52,
                rx: 10,
                fill: PALETTE.cardInner,
                stroke: PALETTE.borderStrong,
                "stroke-width": 1.2,
                "stroke-dasharray": "5 4",
            })
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: CANVAS_W / 2,
                    y: tapeY + 72,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 13,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                's is empty ("") — no contiguous window exists'
            )
        );
    } else {
        const showWindowBracket = !isFinal && winL !== null && winR !== null && winR >= winL;
        if (showWindowBracket) {
            const hideTopTag = activeKind === "expand" || activeKind === "pop" || activeKind === "broke";
            drawWindowBracket(
                svg,
                tapeLayout.tiles,
                tapeLayout.rows,
                winL,
                winR,
                winTone,
                hideTopTag ? null : `[${winL}, ${winR + 1})`
            );
        } else if (isFinal && hasBest) {
            drawWindowBracket(svg, tapeLayout.tiles, tapeLayout.rows, bestLeft, bestRight, "emerald", `best [${bestLeft}, ${bestRight + 1})`);
        }

        // Draw character tiles
        for (let i = 0; i < m; i += 1) {
            const ch = s[i];
            const tile = tapeLayout.tiles[i];
            const inNeed = needKeySet.has(ch);
            const inWin = showWindowBracket && i >= winL && i <= winR;
            const inBest = hasBest && i >= bestLeft && i <= bestRight;
            const isExpandTile = activeKind === "expand" && i === right;
            const isPopTile = (activeKind === "pop" || activeKind === "broke") && i === left;

            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.text;
            let bw = 1.25;

            if (isFinal) {
                if (inBest) {
                    svg.appendChild(
                        svgEl("rect", {
                            x: tile.x - 3,
                            y: tile.y - 3,
                            width: tile.w + 6,
                            height: tile.h + 6,
                            rx: 10,
                            fill: "none",
                            stroke: PALETTE.emeraldGlow,
                            "stroke-width": 3.4,
                        })
                    );
                    fill = PALETTE.emeraldBg;
                    border = PALETTE.emerald;
                    fg = PALETTE.emerald;
                    bw = 2.0;
                } else if (isImpossible) {
                    border = PALETTE.border;
                    fg = PALETTE.textSubtle;
                    bw = 1.1;
                } else {
                    border = PALETTE.border;
                    fg = PALETTE.textSubtle;
                    bw = 1.1;
                }
            } else if (isPopTile && activeKind === "broke") {
                svg.appendChild(
                    svgEl("rect", {
                        x: tile.x - 3,
                        y: tile.y - 3,
                        width: tile.w + 6,
                        height: tile.h + 6,
                        rx: 10,
                        fill: "none",
                        stroke: PALETTE.crimsonGlow,
                        "stroke-width": 3.8,
                    })
                );
                fill = PALETTE.crimsonBg;
                border = PALETTE.crimson;
                fg = PALETTE.crimsonBright;
                bw = 2.1;
            } else if (isPopTile) {
                svg.appendChild(
                    svgEl("rect", {
                        x: tile.x - 3,
                        y: tile.y - 3,
                        width: tile.w + 6,
                        height: tile.h + 6,
                        rx: 10,
                        fill: "none",
                        stroke: PALETTE.brassGlow,
                        "stroke-width": 3.6,
                    })
                );
                fill = PALETTE.brassBg;
                border = PALETTE.brass;
                fg = PALETTE.brassBright;
                bw = 2.0;
            } else if (isExpandTile) {
                const et = TONES[winTone] || TONES.teal;
                svg.appendChild(
                    svgEl("rect", {
                        x: tile.x - 3,
                        y: tile.y - 3,
                        width: tile.w + 6,
                        height: tile.h + 6,
                        rx: 10,
                        fill: "none",
                        stroke: et.glow,
                        "stroke-width": 3.6,
                    })
                );
                fill = et.fill;
                border = et.border;
                fg = et.fg;
                bw = 2.0;
            } else if (inWin) {
                const wt = TONES[winTone] || TONES.teal;
                fill = wt.fill;
                border = inNeed ? wt.border : PALETTE.borderStrong;
                fg = inNeed ? PALETTE.text : PALETTE.textMuted;
                bw = inNeed ? 1.55 : 1.2;
            } else if (left > i && !isFinal) {
                fill = "#0a0f16";
                border = PALETTE.border;
                fg = PALETTE.textSubtle;
                bw = 1.05;
            }

            svg.appendChild(
                svgEl("rect", {
                    x: tile.x,
                    y: tile.y,
                    width: tile.w,
                    height: tile.h,
                    rx: tapeLayout.twoRows ? 7 : 9,
                    fill,
                    stroke: border,
                    "stroke-width": bw,
                })
            );

            const dispCh = formatChar(ch);
            const chSize = tapeLayout.twoRows ? 14 : m <= 8 ? 20 : m <= 12 ? 17 : 15;
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: tile.cx,
                        y: tile.cy,
                        fill: fg,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(dispCh, tile.w - 10, chSize, 10, true),
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    dispCh
                )
            );

            // Target-character indicator dot in top-right corner
            if (inNeed) {
                const needVal = needEntries.find(([k]) => k === ch)?.[1] ?? 0;
                const haveVal = windowMap.get(ch) ?? 0;
                const dotColor = isFinal && inBest
                    ? PALETTE.emerald
                    : inWin && haveVal >= needVal
                      ? PALETTE.emerald
                      : inWin
                        ? PALETTE.crimsonBright
                        : PALETTE.brass;
                svg.appendChild(
                    svgEl("circle", {
                        cx: tile.x + tile.w - (tapeLayout.twoRows ? 6 : 8),
                        cy: tile.y + (tapeLayout.twoRows ? 6 : 8),
                        r: tapeLayout.twoRows ? 2.5 : 3.2,
                        fill: dotColor,
                    })
                );
            }

            // Index below tile
            const idxColor = isExpandTile
                ? (TONES[winTone]?.fg || PALETTE.tealBright)
                : isPopTile
                  ? (activeKind === "broke" ? PALETTE.crimsonBright : PALETTE.brassBright)
                  : inBest && (isFinal || !showWindowBracket)
                    ? PALETTE.emerald
                    : inWin
                      ? PALETTE.textMuted
                      : PALETTE.textSubtle;
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: tile.cx,
                        y: tile.y + tile.h + 11,
                        fill: idxColor,
                        "font-family": FONT_MONO,
                        "font-size": tapeLayout.twoRows ? 9.5 : 10.5,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    String(i)
                )
            );
        }

        // Dashed emerald best-window underline (always shown once a best window is found)
        if (hasBest) {
            drawBestUnderline(svg, tapeLayout.tiles, tapeLayout.rows, bestLeft, bestRight, isNewBest || isFinal);
        }

        // Pointer pills: `right` above, `left` below
        if (!isFinal && phase !== "init") {
            if (right >= 0 && right < m) {
                const rt = tapeLayout.tiles[right];
                const rTone = activeKind === "expand" ? (TONES[winTone] || TONES.teal) : TONES.indigo;
                const rLabel = `r=${right}`;
                const rPillW = Math.max(46, Math.ceil(estTextWidth(rLabel, 10, true) + 14));
                const rCx = Math.max(PAD_X + rPillW / 2 + 6, Math.min(CANVAS_W - PAD_X - rPillW / 2 - 6, rt.cx));
                drawPill(svg, rCx, rt.y - 23, rPillW, 18, rLabel, {
                    fill: rTone.fill,
                    border: rTone.border,
                    fg: rTone.fg,
                    fontFamily: FONT_MONO,
                    fontSize: 10,
                    fontWeight: 700,
                });
                drawVectorIcon(svg, rt.cx, rt.y - 9, "down", rTone.border, 0.72);
            }
            if (left >= 0 && left < m) {
                const lt = tapeLayout.tiles[left];
                const lTone = activeKind === "broke" ? TONES.crimson : activeKind === "pop" ? TONES.brass : TONES.teal;
                const lLabel = `l=${left}`;
                const lPillW = Math.max(46, Math.ceil(estTextWidth(lLabel, 10, true) + 14));
                const lCx = Math.max(PAD_X + lPillW / 2 + 6, Math.min(CANVAS_W - PAD_X - lPillW / 2 - 6, lt.cx));
                const pillY = lt.y + lt.h + 41;
                drawUpArrow(svg, lt.cx, lt.y + lt.h + 29, lTone.border, 0.68);
                drawPill(svg, lCx, pillY, lPillW, 18, lLabel, {
                    fill: lTone.fill,
                    border: lTone.border,
                    fg: lTone.fg,
                    fontFamily: FONT_MONO,
                    fontSize: 10,
                    fontWeight: 700,
                });
            }
        }
    }

    // 3. Middle Left Card: `need` vs `windowCounts` Frequency Table
    const leftX = PAD_X;
    const leftW = 528;
    const tableBorder = phase === "init" ? PALETTE.brass : activeKind === "broke" ? PALETTE.crimson : formed === required && required > 0 && !isFinal ? PALETTE.emerald : PALETTE.border;
    drawCard(svg, leftX, midY, leftW, midH, tableBorder, tableBorder === PALETTE.border ? 1.4 : 1.7);

    svg.appendChild(
        svgEl(
            "text",
            { x: leftX + 18, y: midY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" },
            "need vs windowCounts"
        )
    );
    const reqPillLabel = `required = ${required}`;
    drawPill(svg, leftX + leftW - 68, midY + 20, 104, 22, reqPillLabel, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
        fontWeight: 600,
    });

    const colHdrY = midY + 46;
    const hdrStyle = {
        fill: PALETTE.textSubtle,
        "font-family": FONT_UI,
        "font-size": 9.6,
        "font-weight": 700,
        "letter-spacing": "0.06em",
        "dominant-baseline": "central",
    };

    const drawSingleRow = (rx, ry, rw, rh, ch, needCount, haveCount) => {
        const satisfied = haveCount >= needCount;
        const isActiveRow = activeChar === ch && activeKind !== "none";
        const isBrokeRow = isActiveRow && activeKind === "broke";
        const isPopRow = isActiveRow && activeKind === "pop";
        const isExpandRow = isActiveRow && activeKind === "expand";
        const rcY = ry + rh / 2;

        let rFill = PALETTE.cardInner;
        let rBorder = satisfied ? "#235c3f" : "#5a272a";
        let bw = 1.2;
        if (isBrokeRow) {
            rFill = PALETTE.crimsonBg;
            rBorder = PALETTE.crimson;
            bw = 1.8;
        } else if (isPopRow) {
            rFill = satisfied ? PALETTE.emeraldBg : PALETTE.brassBg;
            rBorder = PALETTE.brass;
            bw = 1.7;
        } else if (isExpandRow) {
            rFill = satisfied ? PALETTE.emeraldBg : PALETTE.tealBg;
            rBorder = satisfied ? PALETTE.emerald : PALETTE.teal;
            bw = 1.7;
        } else if (satisfied) {
            rFill = "#11241d";
        } else {
            rFill = "#1c1316";
        }

        drawCard(svg, rx, ry, rw, rh, rBorder, bw, rFill, 7);

        // Character badge
        const disp = formatChar(ch);
        const chColor = isBrokeRow ? PALETTE.crimsonBright : satisfied ? PALETTE.emerald : PALETTE.text;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: rx + (twoCols ? 22 : 34),
                    y: rcY,
                    fill: chColor,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(`'${disp}'`, twoCols ? 34 : 46, twoCols ? 11.5 : 13, 9.5, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                `'${disp}'`
            )
        );

        if (twoCols) {
            // Compact 2-col layout (rw ≈ 240)
            svg.appendChild(
                svgEl(
                    "text",
                    { x: rx + 62, y: rcY, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "middle", "dominant-baseline": "central" },
                    String(needCount)
                )
            );
            const haveTxt = isActiveRow && prevCharCount !== null && newCharCount !== null ? `${prevCharCount}→${newCharCount}` : String(haveCount);
            const haveColor = satisfied ? PALETTE.emerald : PALETTE.crimsonBright;
            svg.appendChild(
                svgEl(
                    "text",
                    { x: rx + 108, y: rcY, fill: haveColor, "font-family": FONT_MONO, "font-size": fitFontSize(haveTxt, 48, 11, 8.8, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" },
                    haveTxt
                )
            );
            // Compact ratio bar
            const barX = rx + 136;
            const barW = 44;
            const barH = 7;
            const ratio = needCount > 0 ? Math.min(1, haveCount / needCount) : 1;
            svg.appendChild(svgEl("rect", { x: barX, y: rcY - barH / 2, width: barW, height: barH, rx: 3.5, fill: PALETTE.bg, stroke: PALETTE.border, "stroke-width": 0.9 }));
            if (ratio > 0) {
                svg.appendChild(svgEl("rect", { x: barX, y: rcY - barH / 2, width: Math.max(4, barW * ratio), height: barH, rx: 3.5, fill: satisfied ? PALETTE.emerald : PALETTE.crimson }));
            }
            // Status text
            const stText = isBrokeRow ? "BROKE" : satisfied ? (haveCount > needCount ? `+${haveCount - needCount}` : "OK") : `-${needCount - haveCount}`;
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: rx + rw - 28,
                        y: rcY,
                        fill: satisfied ? PALETTE.emerald : PALETTE.crimsonBright,
                        "font-family": FONT_MONO,
                        "font-size": 9.6,
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    stText
                )
            );
        } else {
            // Roomy 1-col layout (rw = 492)
            svg.appendChild(
                svgEl(
                    "text",
                    { x: rx + 102, y: rcY, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 600, "text-anchor": "middle", "dominant-baseline": "central" },
                    String(needCount)
                )
            );
            const haveTxt = isActiveRow && prevCharCount !== null && newCharCount !== null ? `${prevCharCount} → ${newCharCount}` : String(haveCount);
            const haveColor = satisfied ? PALETTE.emerald : PALETTE.crimsonBright;
            svg.appendChild(
                svgEl(
                    "text",
                    { x: rx + 178, y: rcY, fill: haveColor, "font-family": FONT_MONO, "font-size": fitFontSize(haveTxt, 72, 12.5, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" },
                    haveTxt
                )
            );
            // Mini fill bar
            const barX = rx + 230;
            const barW = 114;
            const barH = 9;
            const ratio = needCount > 0 ? Math.min(1, haveCount / needCount) : 1;
            svg.appendChild(svgEl("rect", { x: barX, y: rcY - barH / 2, width: barW, height: barH, rx: 4.5, fill: PALETTE.bg, stroke: PALETTE.borderStrong, "stroke-width": 0.9 }));
            if (ratio > 0) {
                svg.appendChild(
                    svgEl("rect", {
                        x: barX,
                        y: rcY - barH / 2,
                        width: Math.max(5, barW * ratio),
                        height: barH,
                        rx: 4.5,
                        fill: satisfied ? PALETTE.emerald : PALETTE.crimson,
                    })
                );
            }
            // Excess tick or ratio text
            const statusPillCx = rx + 420;
            if (isBrokeRow) {
                drawPill(svg, statusPillCx, rcY, 108, 19, "BROKE", {
                    fill: PALETTE.crimsonGlow,
                    border: PALETTE.crimson,
                    fg: PALETTE.crimsonBright,
                    icon: "cross",
                    iconScale: 0.72,
                    fontSize: 9.4,
                });
            } else if (satisfied) {
                const label = haveCount > needCount ? `OK (+${haveCount - needCount})` : "SATISFIED";
                drawPill(svg, statusPillCx, rcY, 108, 19, label, {
                    fill: PALETTE.emeraldGlow,
                    border: PALETTE.emerald,
                    fg: PALETTE.emerald,
                    icon: "check",
                    iconScale: 0.72,
                    fontSize: 9.4,
                });
            } else {
                const deficit = needCount - haveCount;
                drawPill(svg, statusPillCx, rcY, 108, 19, `NEED +${deficit}`, {
                    fill: PALETTE.crimsonBg,
                    border: PALETTE.crimson,
                    fg: PALETTE.crimsonBright,
                    fontFamily: FONT_MONO,
                    fontSize: 9.4,
                    fontWeight: 700,
                });
            }
        }
    };

    const rowY0 = midY + 60;
    if (needEntries.length === 0) {
        svg.appendChild(
            svgEl("rect", {
                x: leftX + 18,
                y: rowY0,
                width: leftW - 36,
                height: 36,
                rx: 8,
                fill: PALETTE.cardInner,
                stroke: PALETTE.border,
                "stroke-dasharray": "4 3",
            })
        );
        svg.appendChild(
            svgEl("text", { x: leftX + leftW / 2, y: rowY0 + 18, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "middle", "dominant-baseline": "central" }, "empty need map (t = \"\")")
        );
    } else if (twoCols) {
        const subW = (leftW - 36 - 12) / 2; // 240
        const perCol = Math.ceil(needEntries.length / 2);
        for (let c = 0; c < 2; c += 1) {
            const cx0 = leftX + 18 + c * (subW + 12);
            svg.appendChild(svgEl("text", { x: cx0 + 22, y: colHdrY, "text-anchor": "middle", ...hdrStyle }, "CHAR"));
            svg.appendChild(svgEl("text", { x: cx0 + 62, y: colHdrY, "text-anchor": "middle", ...hdrStyle }, "NEED"));
            svg.appendChild(svgEl("text", { x: cx0 + 108, y: colHdrY, "text-anchor": "middle", ...hdrStyle }, "HAVE"));
            svg.appendChild(svgEl("text", { x: cx0 + 186, y: colHdrY, "text-anchor": "middle", ...hdrStyle }, "STATE"));
            for (let r = 0; r < perCol; r += 1) {
                const idx = c * perCol + r;
                if (idx >= needEntries.length) break;
                const [ch, needCount] = needEntries[idx];
                const haveCount = windowMap.get(ch) ?? 0;
                drawSingleRow(cx0, rowY0 + r * rowPitch, subW, rowH, ch, needCount, haveCount);
            }
        }
    } else {
        const rx = leftX + 18;
        const rw = leftW - 36; // 492
        svg.appendChild(svgEl("text", { x: rx + 34, y: colHdrY, "text-anchor": "middle", ...hdrStyle }, "CHAR"));
        svg.appendChild(svgEl("text", { x: rx + 102, y: colHdrY, "text-anchor": "middle", ...hdrStyle }, "NEED"));
        svg.appendChild(svgEl("text", { x: rx + 178, y: colHdrY, "text-anchor": "middle", ...hdrStyle }, "HAVE"));
        svg.appendChild(svgEl("text", { x: rx + 287, y: colHdrY, "text-anchor": "middle", ...hdrStyle }, "PROGRESS"));
        svg.appendChild(svgEl("text", { x: rx + 420, y: colHdrY, "text-anchor": "middle", ...hdrStyle }, "STATUS"));

        needEntries.forEach(([ch, needCount], idx) => {
            const haveCount = windowMap.get(ch) ?? 0;
            drawSingleRow(rx, rowY0 + idx * rowPitch, rw, rowH, ch, needCount, haveCount);
        });
    }

    // Extra non-target chars currently inside windowCounts (count > 0 and not in need)
    const extraEntries = sortMapEntries(windowMap).filter(([k, v]) => v > 0 && !needKeySet.has(k));
    const extraY = midY + midH - extraStripH - 10;
    drawCard(svg, leftX + 18, extraY, leftW - 36, extraStripH - 4, PALETTE.border, 1.0, PALETTE.cardInner, 7);
    const extraText =
        extraEntries.length === 0
            ? "non-target in window: none"
            : (() => {
                  const shown = extraEntries.slice(0, 8).map(([k, v]) => `'${formatChar(k)}':${v}`);
                  const rest = extraEntries.length - shown.length;
                  return `non-target in window: ${shown.join("  ")}${rest > 0 ? `  +${rest}` : ""}`;
              })();
    svg.appendChild(
        svgEl(
            "text",
            {
                x: leftX + 30,
                y: extraY + (extraStripH - 4) / 2,
                fill: extraEntries.length === 0 ? PALETTE.textSubtle : PALETTE.textMuted,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(extraText, leftW - 60, 10.6, 8.6, true),
                "dominant-baseline": "central",
            },
            extraText
        )
    );

    // 4. Middle Right Card: `formed / required` Progress Meter + In-Canvas Action Card
    const rightX = leftX + leftW + 14; // 574
    const rightW = CANVAS_W - PAD_X - rightX; // 314
    const isValidNow = required > 0 && formed === required && !isEmptyInput;
    const rightCardBorder =
        activeKind === "broke"
            ? PALETTE.crimson
            : isValidNow || (isFinal && hasBest)
              ? PALETTE.emerald
              : isImpossible
                ? PALETTE.crimson
                : PALETTE.border;
    drawCard(svg, rightX, midY, rightW, midH, rightCardBorder, rightCardBorder === PALETTE.border ? 1.4 : 1.7);

    svg.appendChild(
        svgEl(
            "text",
            { x: rightX + 18, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            "FORMED / REQUIRED"
        )
    );
    const invLabel = isEmptyInput ? "EMPTY" : isImpossible ? "NO MATCH" : isFinal ? "SOLVED" : isValidNow ? "VALID" : "SEEKING";
    const invTone = isEmptyInput ? "neutral" : isImpossible ? "crimson" : isValidNow || isFinal ? "emerald" : "indigo";
    const invT = TONES[invTone];
    drawPill(svg, rightX + rightW - 56, midY + 20, 80, 20, invLabel, {
        fill: invT.fill,
        border: invT.border,
        fg: invT.fg,
        fontSize: 9.4,
        fontWeight: 700,
        icon: isValidNow || (isFinal && hasBest) ? "check" : isImpossible ? "cross" : null,
        iconScale: 0.72,
    });

    // Progress meter inner card
    const meterY = midY + 38;
    const meterH = 84;
    drawCard(svg, rightX + 16, meterY, rightW - 32, meterH, PALETTE.borderStrong, 1.2, PALETTE.cardInner, 9);

    const formedColor = activeKind === "broke" ? PALETTE.crimsonBright : isValidNow ? PALETTE.emerald : formed > 0 ? PALETTE.brassBright : PALETTE.textMuted;
    const meterText = svgEl("text", {
        x: rightX + 32,
        y: meterY + 27,
        "font-family": FONT_MONO,
        "font-size": 24,
        "font-weight": 700,
        "dominant-baseline": "central",
    });
    meterText.appendChild(svgEl("tspan", { fill: formedColor }, String(formed)));
    meterText.appendChild(svgEl("tspan", { fill: PALETTE.textSubtle, "font-size": 19 }, ` / ${required}`));
    svg.appendChild(meterText);

    const pct = required > 0 ? Math.round((formed / required) * 100) : 0;
    svg.appendChild(
        svgEl(
            "text",
            {
                x: rightX + rightW - 30,
                y: meterY + 27,
                fill: isValidNow ? PALETTE.emerald : activeKind === "broke" ? PALETTE.crimsonBright : PALETTE.textSubtle,
                "font-family": FONT_MONO,
                "font-size": 12.5,
                "font-weight": 700,
                "text-anchor": "end",
                "dominant-baseline": "central",
            },
            `${pct}%`
        )
    );

    // Segmented progress bar (up to 12 segments; smooth bar above 12)
    const segX0 = rightX + 32;
    const segTotalW = rightW - 64;
    const segY = meterY + 50;
    const segH = 12;
    if (required > 0 && required <= 12) {
        const sGap = required > 6 ? 4 : 6;
        const sw = (segTotalW - (required - 1) * sGap) / required;
        for (let k = 0; k < required; k += 1) {
            const filled = k < formed;
            const justDropped = activeKind === "broke" && k === formed && formedBefore > formed;
            svg.appendChild(
                svgEl("rect", {
                    x: segX0 + k * (sw + sGap),
                    y: segY,
                    width: sw,
                    height: segH,
                    rx: 4,
                    fill: filled ? PALETTE.emerald : justDropped ? PALETTE.crimsonBg : PALETTE.bg,
                    stroke: filled ? PALETTE.emerald : justDropped ? PALETTE.crimson : PALETTE.borderStrong,
                    "stroke-width": filled || justDropped ? 1.4 : 1.0,
                })
            );
        }
    } else {
        svg.appendChild(svgEl("rect", { x: segX0, y: segY, width: segTotalW, height: segH, rx: 6, fill: PALETTE.bg, stroke: PALETTE.borderStrong, "stroke-width": 1.0 }));
        const ratio = required > 0 ? Math.min(1, formed / required) : 0;
        if (ratio > 0) {
            svg.appendChild(svgEl("rect", { x: segX0, y: segY, width: Math.max(8, segTotalW * ratio), height: segH, rx: 6, fill: isValidNow ? PALETTE.emerald : PALETTE.brass }));
        }
    }

    const eqStr = isEmptyInput
        ? "empty input -> return \"\""
        : formed === required && required > 0
          ? "formed == required (shrink left)"
          : activeKind === "broke"
            ? `formed dropped: ${formedBefore} → ${formed}`
            : `${required - formed} distinct char${required - formed === 1 ? "" : "s"} remaining`;
    svg.appendChild(
        svgEl(
            "text",
            {
                x: rightX + 32,
                y: meterY + 73,
                fill: isValidNow ? PALETTE.emerald : activeKind === "broke" ? PALETTE.crimsonBright : PALETTE.textSubtle,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(eqStr, rightW - 64, 10, 8.2, true),
                "dominant-baseline": "central",
            },
            eqStr
        )
    );

    // Step-action narration card
    const actY = meterY + meterH + 12;
    const actH = midH - (actY - midY) - 52;
    const aTone = TONES[actionTone] || TONES.neutral;
    drawCard(svg, rightX + 16, actY, rightW - 32, actH, aTone.border, 1.3, aTone.fill, 9);

    svg.appendChild(
        svgEl(
            "text",
            {
                x: rightX + 28,
                y: actY + 18,
                fill: aTone.fg,
                "font-family": FONT_UI,
                "font-size": 10.2,
                "font-weight": 700,
                "letter-spacing": "0.05em",
                "dominant-baseline": "central",
            },
            actionTitle.toUpperCase()
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            {
                x: rightX + 28,
                y: actY + 40,
                fill: PALETTE.text,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(actionExpr, rightW - 56, 11.4, 8.5, true),
                "font-weight": 700,
                "dominant-baseline": "central",
            },
            actionExpr
        )
    );

    const detailLines = wrapMonoLines(actionDetail, 34, 3);
    detailLines.forEach((ln, idx) => {
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: rightX + 28,
                    y: actY + 62 + idx * 16,
                    fill: PALETTE.textMuted,
                    "font-family": FONT_UI,
                    "font-size": fitFontSize(ln, rightW - 56, 10.6, 8.4, false),
                    "dominant-baseline": "central",
                },
                ln
            )
        );
    });

    // Bottom 3-chip pointer summary row inside right panel
    const chipY = midY + midH - 42;
    const chipW = (rightW - 32 - 12) / 3;
    const chips = [
        { k: "left", v: isEmptyInput ? "-" : String(left), c: PALETTE.tealBright },
        { k: "right", v: isEmptyInput ? "-" : String(Math.min(right, m)), c: PALETTE.indigo },
        { k: "minLen", v: minLen === Infinity ? "INT_MAX" : String(minLen), c: hasBest ? PALETTE.emerald : PALETTE.textSubtle },
    ];
    chips.forEach((chp, idx) => {
        const cx0 = rightX + 16 + idx * (chipW + 6);
        drawCard(svg, cx0, chipY, chipW, 30, PALETTE.border, 1.0, PALETTE.cardInner, 7);
        svg.appendChild(
            svgEl(
                "text",
                { x: cx0 + chipW / 2, y: chipY + 10, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 8.6, "text-anchor": "middle", "dominant-baseline": "central" },
                chp.k
            )
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: cx0 + chipW / 2,
                    y: chipY + 22,
                    fill: chp.c,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(chp.v, chipW - 8, 10.6, 8.2, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                chp.v
            )
        );
    });

    // 5. Bottom Card: Current Window Slice vs Best Minimum Window
    const botBorder = isFinal ? (hasBest ? PALETTE.emerald : PALETTE.crimson) : isNewBest ? PALETTE.emerald : PALETTE.border;
    drawCard(svg, PAD_X, botY, INNER_W, botH, botBorder, botBorder === PALETTE.border ? 1.4 : 1.8);

    // Center divider
    svg.appendChild(
        svgEl("line", {
            x1: CANVAS_W / 2,
            y1: botY + 14,
            x2: CANVAS_W / 2,
            y2: botY + botH - 14,
            stroke: PALETTE.borderStrong,
            "stroke-width": 1.2,
            "stroke-dasharray": "4 4",
        })
    );

    // Left Half: Current Window Slice
    const lHalfX = PAD_X + 20;
    svg.appendChild(
        svgEl(
            "text",
            { x: lHalfX, y: botY + 22, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            "CURRENT WINDOW"
        )
    );
    const curTone = isFinal ? TONES.neutral : TONES[winTone] || TONES.neutral;
    const curLabel = currentSlice === null ? "—" : currentSlice.length === 0 ? '""' : quoteSlice(currentSlice, 18);
    const curPillW = Math.max(92, Math.min(256, Math.ceil(estTextWidth(curLabel, 14.5, true) + 28)));
    drawPill(svg, lHalfX + curPillW / 2, botY + 56, curPillW, 34, curLabel, {
        fill: currentSlice ? curTone.fill : PALETTE.cardInner,
        border: currentSlice ? curTone.border : PALETTE.borderStrong,
        fg: currentSlice ? curTone.fg : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 14.5,
        fontWeight: 700,
    });
    svg.appendChild(
        svgEl(
            "text",
            {
                x: CANVAS_W / 2 - 20,
                y: botY + 56,
                fill: PALETTE.textSubtle,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(currentNote, Math.max(60, 388 - curPillW - 14), 11, 8.2, true),
                "text-anchor": "end",
                "dominant-baseline": "central",
            },
            currentNote
        )
    );

    // Right Half: Best Minimum Window
    const rHalfX = CANVAS_W / 2 + 22;
    svg.appendChild(
        svgEl(
            "text",
            { x: rHalfX, y: botY + 22, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            isFinal ? "RETURNED MINIMUM WINDOW" : "BEST WINDOW SO FAR"
        )
    );
    if (isNewBest) {
        drawPill(svg, CANVAS_W - PAD_X - 58, botY + 22, 82, 18, "NEW BEST", {
            fill: PALETTE.emeraldGlow,
            border: PALETTE.emerald,
            fg: PALETTE.emerald,
            fontSize: 9.2,
            icon: "check",
            iconScale: 0.7,
        });
    }

    const bestLabel = hasBest ? quoteSlice(bestSlice, 18) : '""';
    const bestPillW = Math.max(92, Math.min(248, Math.ceil(estTextWidth(bestLabel, 15, true) + (hasBest ? 42 : 28))));
    drawPill(svg, rHalfX + bestPillW / 2, botY + 56, bestPillW, 34, bestLabel, {
        fill: hasBest ? PALETTE.emeraldBg : isImpossible ? PALETTE.crimsonBg : PALETTE.cardInner,
        border: hasBest ? PALETTE.emerald : isImpossible ? PALETTE.crimson : PALETTE.borderStrong,
        fg: hasBest ? PALETTE.emerald : isImpossible ? PALETTE.crimsonBright : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 15,
        fontWeight: 700,
        icon: hasBest ? "check" : isImpossible ? "cross" : null,
        iconScale: 0.88,
        strokeWidth: hasBest ? 1.6 : 1.3,
    });

    const bestNote = hasBest
        ? `s[${bestLeft}..${bestRight}] · len ${minLen + 1}`
        : isImpossible
          ? "minLen = INT_MAX"
          : "none yet (INT_MAX)";
    svg.appendChild(
        svgEl(
            "text",
            {
                x: CANVAS_W - PAD_X - 20,
                y: botY + 56,
                fill: hasBest ? PALETTE.emerald : isImpossible ? PALETTE.crimsonBright : PALETTE.textSubtle,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(bestNote, Math.max(60, 386 - bestPillW - 14), 11, 8.2, true),
                "text-anchor": "end",
                "dominant-baseline": "central",
            },
            bestNote
        )
    );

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
                    host.appendChild(renderMinWindowSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 76,
    title: "76. Minimum Window Substring — Sliding Window",
    subtitle:
        "Expands `right` until `formed == required`, then shrinks `left` using `need` and `windowCounts` maps to track `minLen`.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { s: "ADOBECODEBANC", t: "ABC" } },
        { name: "Exact Match", input: { s: "a", t: "a" } },
        { name: "Impossible", input: { s: "a", t: "aa" } },
        { name: "Duplicates in t", input: { s: "AAABBC", t: "AABC" } },
    ],
    fields: [
        {
            key: "s",
            label: "s (source string)",
            type: "text",
            placeholder: "ADOBECODEBANC",
        },
        {
            key: "t",
            label: "t (target characters)",
            type: "text",
            placeholder: "ABC",
        },
    ],
    code: [
        "if (s.size() == 0 || t.size() == 0) return \"\";",
        "map<char, int> need;",
        "for (char c : t) ++need[c];",
        "int required = need.size(), formed = 0;",
        "int left = 0, right = 0;",
        "map<char, int> windowCounts;",
        "int minLen = INT_MAX, bestLeft = 0, bestRight = 0;",
        "while (right < s.size()) {",
        "    ++windowCounts[s[right]];",
        "    if (windowCounts[s[right]] == need[s[right]])",
        "        ++formed;",
        "    while (left <= right && formed == required) {",
        "        if (right - left < minLen) {",
        "            minLen = right - left;",
        "            bestLeft = left;",
        "            bestRight = right;",
        "        }",
        "        --windowCounts[s[left]];",
        "        if (need[s[left]] && windowCounts[s[left]] < need[s[left]])",
        "            --formed;",
        "        ++left;",
        "    }",
        "    ++right;",
        "}",
        "return minLen == INT_MAX ? \"\" : s.substr(bestLeft, minLen + 1);",
    ],
    trace(input) {
        const s = String(input?.s ?? "");
        const t = String(input?.t ?? "");

        if (s.length > 24 || t.length > 16) {
            throw new Error("Please keep s <= 24 chars and t <= 16 chars for clear visualization.");
        }

        const steps = [];
        let truncated = false;
        const pushStep = (step) => {
            if (steps.length < MAX_TRACE_STEPS - 1) steps.push(step);
            else truncated = true;
        };

        if (s.length === 0 || t.length === 0) {
            const need = new Map();
            for (const ch of t) need.set(ch, (need.get(ch) ?? 0) + 1);
            const needEntries = sortMapEntries(need);
            steps.push(
                makeStep(
                    "Empty Input — Return `\"\"`",
                    "Either `s` or `t` is empty, so no valid window exists.",
                    0,
                    { s, t, result: '""' },
                    {
                        s,
                        t,
                        phase: "empty",
                        badgeText: "EMPTY INPUT",
                        badgeTone: "crimson",
                        badgeIcon: "cross",
                        needEntries,
                        windowMap: new Map(),
                        required: needEntries.length,
                        formed: 0,
                        formedBefore: 0,
                        left: 0,
                        right: 0,
                        winL: null,
                        winR: null,
                        winTone: "crimson",
                        activeChar: null,
                        activeKind: "none",
                        prevCharCount: null,
                        newCharCount: null,
                        bestLeft: 0,
                        bestRight: -1,
                        minLen: Infinity,
                        isNewBest: false,
                        actionTitle: "Early return",
                        actionExpr: 'if (s.empty() || t.empty()) return "";',
                        actionDetail: "Cannot form a non-empty window matching every character in t.",
                        actionTone: "crimson",
                        currentSlice: "",
                        currentNote: "no window",
                        isEmptyInput: true,
                        isFinal: true,
                        isImpossible: true,
                    }
                )
            );
            Object.assign(steps.at(-1), { result: "", computationComplete: true, playbackTruncated: truncated });
            return steps;
        }

        const need = new Map();
        for (const ch of t) {
            need.set(ch, (need.get(ch) ?? 0) + 1);
        }
        const needEntries = sortMapEntries(need);
        const required = need.size;
        let formed = 0;
        let left = 0;
        let right = 0;
        const windowCounts = new Map();
        let minLen = Infinity;
        let bestLeft = 0;
        let bestRight = 0;

        const bestStr = () => (minLen === Infinity ? '""' : `"${s.slice(bestLeft, bestRight + 1)}"`);

        // Step 0: Init
        pushStep(
            makeStep(
                "Build Target Frequency Map `need`",
                `\`required = ${required}\` distinct character(s) from \`t = "${t}"\` must reach their target counts.`,
                3,
                { required, formed, left, right, minLen: "INT_MAX" },
                {
                    s,
                    t,
                    phase: "init",
                    badgeText: "INIT NEED MAP",
                    badgeTone: "brass",
                    badgeIcon: null,
                    needEntries,
                    windowMap: snapshotMap(windowCounts),
                    required,
                    formed: 0,
                    formedBefore: 0,
                    left: 0,
                    right: 0,
                    winL: null,
                    winR: null,
                    winTone: "brass",
                    activeChar: null,
                    activeKind: "none",
                    prevCharCount: null,
                    newCharCount: null,
                    bestLeft: 0,
                    bestRight: -1,
                    minLen: Infinity,
                    isNewBest: false,
                    actionTitle: "Initialize",
                    actionExpr: `required = ${required}, formed = 0`,
                    actionDetail: `Counted ${t.length} char(s) from t into need; window [0, 0) starts empty.`,
                    actionTone: "brass",
                    currentSlice: "",
                    currentNote: "[0, 0) · len 0",
                    isEmptyInput: false,
                    isFinal: false,
                    isImpossible: false,
                }
            )
        );

        while (right < s.length) {
            const rc = s[right];
            const prevRC = windowCounts.get(rc) ?? 0;
            const nextRC = prevRC + 1;
            windowCounts.set(rc, nextRC);
            const targetCount = need.get(rc) ?? 0;
            const formedBefore = formed;

            let matched = false;
            if (targetCount > 0 && nextRC === targetCount) {
                formed += 1;
                matched = true;
            }

            const isValid = formed === required;
            const curSlice = s.slice(left, right + 1);
            const winTone = isValid ? "emerald" : matched ? "teal" : "indigo";

            pushStep(
                makeStep(
                    `Expand \`right = ${right}\` ('${formatChar(rc)}')`,
                    matched
                        ? `\`windowCounts['${rc}']\` reached \`${targetCount}\`, so \`formed = ${formed}/${required}\`.`
                        : `\`windowCounts['${rc}'] = ${nextRC}\` (need \`${targetCount}\`).`,
                    matched ? 10 : 8,
                    { left, right, char: rc, formed, required, best: bestStr() },
                    {
                        s,
                        t,
                        phase: "expand",
                        badgeText: isValid ? "WINDOW VALID" : matched ? "CHAR SATISFIED" : "EXPAND RIGHT",
                        badgeTone: winTone,
                        badgeIcon: isValid ? "check" : "right",
                        needEntries,
                        windowMap: snapshotMap(windowCounts),
                        required,
                        formed,
                        formedBefore,
                        left,
                        right,
                        winL: left,
                        winR: right,
                        winTone,
                        activeChar: targetCount > 0 ? rc : null,
                        activeKind: "expand",
                        prevCharCount: prevRC,
                        newCharCount: nextRC,
                        bestLeft,
                        bestRight,
                        minLen,
                        isNewBest: false,
                        actionTitle: "Expand window",
                        actionExpr: `++windowCounts['${formatChar(rc)}'] → ${nextRC}`,
                        actionDetail: matched
                            ? `Reached need['${formatChar(rc)}'] = ${targetCount}; ++formed (${formed}/${required}).`
                            : targetCount > 0
                              ? nextRC < targetCount
                                  ? `Need ${targetCount - nextRC} more '${formatChar(rc)}' to satisfy.`
                                  : `Already satisfied (excess +${nextRC - targetCount}).`
                              : `'${formatChar(rc)}' is not in t (ignored for formed).`,
                        actionTone: winTone,
                        currentSlice: curSlice,
                        currentNote: `[${left}, ${right + 1}) · len ${right - left + 1}`,
                        isEmptyInput: false,
                        isFinal: false,
                        isImpossible: false,
                    }
                )
            );

            while (left <= right && formed === required) {
                const span = right - left;
                const improved = span < minLen;
                if (improved) {
                    minLen = span;
                    bestLeft = left;
                    bestRight = right;
                }

                const lc = s[left];
                const prevLC = windowCounts.get(lc) ?? 0;
                const newLC = prevLC - 1;
                windowCounts.set(lc, newLC);
                const lcNeed = need.get(lc) ?? 0;
                const preShrinkFormed = formed;
                let broke = false;
                if (lcNeed > 0 && newLC < lcNeed) {
                    formed -= 1;
                    broke = true;
                }

                const shrinkSlice = s.slice(left, right + 1);
                const shrinkTone = broke ? "crimson" : improved ? "emerald" : "brass";

                pushStep(
                    makeStep(
                        `${improved ? "New Best " : "Shrink "}\`[${left}, ${right}]\` — Pop '${formatChar(lc)}'`,
                        (improved ? `Updated \`minLen = ${minLen}\` (\`${s.slice(bestLeft, bestRight + 1)}\`). ` : "") +
                            (broke
                                ? `Dropping '${lc}' lowered its count below \`need['${lc}'] = ${lcNeed}\`, so \`formed = ${formed}\`.`
                                : `Still valid after decrementing '${lc}'; advance \`left\`.`),
                        broke ? 19 : improved ? 13 : 20,
                        { left, right, minLen, bestLeft, bestRight, formed, required },
                        {
                            s,
                            t,
                            phase: "shrink",
                            badgeText: broke ? "BROKE INVARIANT" : improved ? "NEW BEST" : "SHRINK LEFT",
                            badgeTone: shrinkTone,
                            badgeIcon: broke ? "cross" : improved ? "check" : "left",
                            needEntries,
                            windowMap: snapshotMap(windowCounts),
                            required,
                            formed,
                            formedBefore: preShrinkFormed,
                            left,
                            right,
                            winL: left,
                            winR: right,
                            winTone: shrinkTone,
                            activeChar: lcNeed > 0 ? lc : null,
                            activeKind: broke ? "broke" : "pop",
                            prevCharCount: prevLC,
                            newCharCount: newLC,
                            bestLeft,
                            bestRight,
                            minLen,
                            isNewBest: improved,
                            actionTitle: broke ? "Pop breaks window" : improved ? "New best & shrink" : "Shrink left",
                            actionExpr: `--windowCounts['${formatChar(lc)}'] → ${newLC}`,
                            actionDetail: broke
                                ? `${newLC} < need['${formatChar(lc)}'] (${lcNeed}) ⇒ --formed (${formed}/${required}). Next ++left.`
                                : (improved ? `Best span = ${minLen} (len ${minLen + 1}). ` : "") +
                                  (lcNeed > 0
                                      ? `Still >= need (${lcNeed}); ++left.`
                                      : `'${formatChar(lc)}' not in t; ++left.`),
                            actionTone: shrinkTone,
                            currentSlice: shrinkSlice,
                            currentNote: `[${left}, ${right + 1}) · len ${span + 1}`,
                            isEmptyInput: false,
                            isFinal: false,
                            isImpossible: false,
                        }
                    )
                );

                left += 1;
            }

            right += 1;
        }

        const ans = minLen === Infinity ? "" : s.slice(bestLeft, bestRight + 1);
        const impossible = minLen === Infinity;
        const noteSuffix = truncated ? " (Intermediate steps capped for playback; algorithm ran to completion.)" : "";
        steps.push(
            makeStep(
                impossible ? 'No Valid Window — Return `""`' : `Return \`"${ans}"\``,
                (impossible
                    ? `Never satisfied all \`${required}\` required characters.`
                    : `Shortest window covering \`"${t}"\` is \`s[${bestLeft}..${bestRight}]\` with length ${minLen + 1}.`) + noteSuffix,
                24,
                { result: ans || '""', minLen: impossible ? "INT_MAX" : minLen },
                {
                    s,
                    t,
                    phase: "done",
                    badgeText: impossible ? "NO VALID WINDOW" : "COMPLETE",
                    badgeTone: impossible ? "crimson" : "emerald",
                    badgeIcon: impossible ? "cross" : "check",
                    needEntries,
                    windowMap: snapshotMap(windowCounts),
                    required,
                    formed,
                    formedBefore: formed,
                    left,
                    right,
                    winL: impossible ? null : bestLeft,
                    winR: impossible ? null : bestRight,
                    winTone: impossible ? "crimson" : "emerald",
                    activeChar: null,
                    activeKind: "none",
                    prevCharCount: null,
                    newCharCount: null,
                    bestLeft,
                    bestRight,
                    minLen,
                    isNewBest: false,
                    actionTitle: impossible ? "Search exhausted" : "Answer found",
                    actionExpr: impossible ? 'return "";' : `s.substr(${bestLeft}, ${minLen + 1})`,
                    actionDetail: impossible
                        ? `Scanned all ${s.length} chars; never reached formed == ${required}.`
                        : `Shortest substring containing "${t}" has length ${minLen + 1}.${truncated ? " (Trace capped.)" : ""}`,
                    actionTone: impossible ? "crimson" : "emerald",
                    currentSlice: null,
                    currentNote: `scanned ${s.length} chars`,
                    isEmptyInput: false,
                    isFinal: true,
                    isImpossible: impossible,
                }
            )
        );

        Object.assign(steps.at(-1), { result: ans, computationComplete: true, playbackTruncated: truncated });
        return steps;
    },
};
