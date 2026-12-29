/**
 * Interactive multi-approach atelier SVG visualization for LeetCode #46: Permutations.
 * Grounded strictly in `0/46. Permutations.md`:
 *   - Approach 1: Swap-Based Backtracking (`backtrack(nums, remLen, result)`, fixing `lastIdx = remLen - 1`)
 *   - Approach 2: Lexicographical `next_permutation` (`sort`, then `do ... while (next_permutation(...))`)
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    TONES,
    createAtelierCanvas,
    drawArrowSegment,
    drawArrowhead,
    drawAtelierHeader,
    drawCard,
    drawPill,
    estTextWidth,
    fitFontSize,
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

function factorial(n) {
    let f = 1;
    for (let k = 2; k <= n; k += 1) f *= k;
    return f;
}

function validatePermInput(input) {
    const nums = input?.nums;
    if (!Array.isArray(nums) || nums.length < 1 || nums.length > 4 || !nums.every((x) => Number.isInteger(x))) {
        throw new Error("nums must contain 1 to 4 integers.");
    }
    if (new Set(nums).size !== nums.length) {
        throw new Error("nums must contain distinct integers.");
    }
    return nums;
}

function selectPermWindow(items, maxVisible) {
    if (items.length <= maxVisible) {
        return items.map((arr, idx) => ({ value: `[${arr.join(",")}]`, idx }));
    }
    const headCount = Math.max(4, maxVisible - 2);
    const out = [];
    for (let i = 0; i < headCount; i += 1) {
        out.push({ value: `[${items[i].join(",")}]`, idx: i });
    }
    out.push({ ellipsis: true, text: `+${items.length - headCount - 1} more` });
    out.push({ value: `[${items[items.length - 1].join(",")}]`, idx: items.length - 1 });
    return out;
}

function drawPermGrid(svg, y, result, totalExpected, latestIdx, isDone) {
    const W = 920;
    const maxLenSample = result.length > 0 ? Math.max(...result.map((a) => `[${a.join(",")}]`.length)) : 9;
    const pillW = Math.max(76, Math.min(138, Math.round(maxLenSample * 7.8 + 24)));
    const pillH = 25;
    const gapX = 10;
    const gapY = 7;
    const innerW = 816;
    const cols = Math.max(1, Math.min(8, Math.floor((innerW + gapX) / (pillW + gapX))));
    const items = selectPermWindow(result, 24);
    const rows = items.length === 0 ? 1 : Math.ceil(items.length / cols);
    const cardH = 48 + rows * pillH + Math.max(0, rows - 1) * gapY + 22;

    drawCard(svg, 32, y, 856, cardH, isDone ? PALETTE.emerald : PALETTE.border, isDone ? 1.8 : 1.4);

    svg.appendChild(
        svgEl(
            "text",
            { x: 52, y: y + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" },
            "result"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            { x: 108, y: y + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" },
            "(collected permutations)"
        )
    );
    drawPill(svg, 814, y + 20, 112, 21, `${result.length} / ${totalExpected} perms`, {
        fill: result.length === totalExpected ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: result.length === totalExpected ? PALETTE.emerald : PALETTE.borderStrong,
        fg: result.length === totalExpected ? PALETTE.emerald : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 9.8,
        fontWeight: 700,
    });

    const gy = y + 40;
    if (items.length === 0) {
        drawPill(svg, W / 2, gy + pillH / 2, 216, pillH, "No permutations recorded yet", {
            fill: PALETTE.cardInner,
            border: PALETTE.border,
            fg: PALETTE.textSubtle,
            fontFamily: FONT_MONO,
            fontSize: 10.2,
            fontWeight: 500,
            dashed: "4 3",
        });
    } else {
        const effCols = Math.min(cols, items.length);
        const totalRowW = effCols * pillW + (effCols - 1) * gapX;
        const gx0 = (W - totalRowW) / 2;

        items.forEach((entry, k) => {
            const r = Math.floor(k / cols);
            const c = k % cols;
            const px = gx0 + c * (pillW + gapX) + pillW / 2;
            const py = gy + r * (pillH + gapY) + pillH / 2;

            if (entry.ellipsis) {
                drawPill(svg, px, py, pillW, pillH, entry.text, {
                    fill: PALETTE.cardInner,
                    border: PALETTE.borderStrong,
                    fg: PALETTE.textSubtle,
                    fontFamily: FONT_MONO,
                    fontSize: 9.8,
                    fontWeight: 600,
                    dashed: "4 3",
                });
            } else {
                const isLatest = latestIdx === entry.idx;
                if (isLatest) {
                    svg.appendChild(
                        svgEl("rect", {
                            x: px - pillW / 2 - 3,
                            y: py - pillH / 2 - 3,
                            width: pillW + 6,
                            height: pillH + 6,
                            rx: (pillH + 6) / 2,
                            fill: "none",
                            stroke: PALETTE.emeraldGlow,
                            "stroke-width": 3.5,
                        })
                    );
                }
                drawPill(svg, px, py, pillW, pillH, entry.value, {
                    fill: isLatest || isDone ? PALETTE.emeraldBg : PALETTE.cardInner,
                    border: isLatest || isDone ? PALETTE.emerald : PALETTE.borderStrong,
                    fg: isLatest || isDone ? PALETTE.emerald : PALETTE.text,
                    fontFamily: FONT_MONO,
                    fontSize: 10.6,
                    fontWeight: isLatest ? 700 : 600,
                    strokeWidth: isLatest ? 1.8 : 1.1,
                });
            }
        });
    }

    return cardH;
}

function drawStatusStrip(svg, x, y, w, h, label, detail, toneName) {
    const t = TONES[toneName] || TONES.brass;
    drawCard(svg, x, y, w, h, t.border, 1.3, t.fill, 10);
    svg.appendChild(svgEl("rect", { x, y: y + 8, width: 4, height: h - 16, rx: 2, fill: t.border }));
    svg.appendChild(
        svgEl(
            "text",
            { x: x + 16, y: y + h * 0.36, fill: t.fg, "font-family": FONT_UI, "font-size": fitFontSize(label, w - 32, 12.2, 9.5, false), "font-weight": 700, "dominant-baseline": "central" },
            label
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            { x: x + 16, y: y + h * 0.72, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(detail, w - 32, 10.6, 8.6, true), "dominant-baseline": "central" },
            detail
        )
    );
}

function computeTileSlots(n, y) {
    const W = 920;
    const tileW = n === 1 ? 112 : n === 2 ? 112 : n === 3 ? 104 : 94;
    const tileH = 60;
    const gap = n === 1 ? 0 : n === 2 ? 72 : n === 3 ? 52 : 36;
    const totalW = n * tileW + (n - 1) * gap;
    const x0 = (W - totalW) / 2;
    return Array.from({ length: n }, (_, idx) => {
        const x = x0 + idx * (tileW + gap);
        return { x, y, w: tileW, h: tileH, cx: x + tileW / 2, cy: y + tileH / 2 };
    });
}

function drawSwapArc(svg, ta, tb, label, toneName, dashed = false, yTopLift = 48) {
    const t = TONES[toneName] || TONES.brass;
    const p0 = [ta.cx, ta.y - 3];
    const p2 = [tb.cx, tb.y - 3];
    const midX = (p0[0] + p2[0]) / 2;
    const ctrlY = Math.min(ta.y, tb.y) - yTopLift;
    const p1 = [midX, ctrlY];
    const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;

    const g = svgEl("g");
    if (!dashed) {
        g.appendChild(svgEl("path", { d, fill: "none", stroke: t.glow, "stroke-width": 7, "stroke-linecap": "round" }));
    }
    g.appendChild(
        svgEl("path", {
            d,
            fill: "none",
            stroke: t.border,
            "stroke-width": dashed ? 2.1 : 2.5,
            "stroke-dasharray": dashed ? "6 4" : null,
            "stroke-linecap": "round",
        })
    );
    drawArrowhead(g, quadBezierPoint(p0, p1, p2, 0.84), p2, t.border, 8, 4.4);
    drawArrowhead(g, quadBezierPoint(p0, p1, p2, 0.16), p0, t.border, 8, 4.4);

    const apex = quadBezierPoint(p0, p1, p2, 0.5);
    const pw = Math.max(88, Math.min(200, Math.round(estTextWidth(label, 9.8, true) + 22)));
    drawPill(g, apex[0], apex[1], pw, 20, label, {
        fill: t.fill,
        border: t.border,
        fg: t.fg,
        fontFamily: FONT_MONO,
        fontSize: 9.8,
        fontWeight: 700,
    });
    svg.appendChild(g);
}

/* ======================================================================
 * Approach 1: Swap-Based Backtracking
 * ====================================================================== */

function renderApproach1Svg(snap) {
    const {
        nums,
        remLen,
        i,
        lastIdx,
        depthTrail,
        result,
        totalExpected,
        badgeText,
        badgeTone,
        badgeIcon,
        actionLabel,
        actionDetail,
        actionTone,
        phase,
        latestIdx,
    } = snap;

    const W = 920;
    const n = nums.length;
    const isComplete = phase === "record";
    const isDone = phase === "done";
    const isSwap = phase === "swap";
    const isRestore = phase === "restore";

    const topY = 58;
    const topH = 222;
    const tiles = computeTileSlots(n, topY + 102);

    const depthY = topY + topH + 12;
    const depthH = 84;

    const statusY = depthY + depthH + 10;
    const statusH = 54;

    const gridY = statusY + statusH + 12;

    // Precompute bottom card height tightly
    const maxLenSample = result.length > 0 ? Math.max(...result.map((a) => `[${a.join(",")}]`.length)) : 9;
    const pillW = Math.max(76, Math.min(138, Math.round(maxLenSample * 7.8 + 24)));
    const cols = Math.max(1, Math.min(8, Math.floor((816 + 10) / (pillW + 10))));
    const itemsLen = Math.min(24, result.length);
    const rows = itemsLen === 0 ? 1 : Math.ceil(itemsLen / cols);
    const estGridH = 48 + rows * 25 + Math.max(0, rows - 1) * 7 + 22;

    const totalH = gridY + estGridH + 20;
    const svg = createAtelierCanvas(W, totalH, `Permutations Swap Backtracking: ${badgeText}`);

    drawAtelierHeader(svg, {
        title: "",
        subtitle: "",
        badgeText,
        badgeTone,
        badgeIcon,
        width: W,
    });

    // ---- TOP CARD: nums with fixed region shaded + swap arc ----
    drawCard(svg, 32, topY, 856, topH, isComplete || isDone ? PALETTE.emerald : PALETTE.border, isComplete || isDone ? 1.8 : 1.4);

    svg.appendChild(
        svgEl("text", { x: 52, y: topY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "nums")
    );
    svg.appendChild(
        svgEl("text", { x: 98, y: topY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.2, "dominant-baseline": "central" }, `(n = ${n})`)
    );
    drawPill(svg, 780, topY + 20, 178, 22, `remLen = ${remLen}  |  fixed = ${n - remLen}`, {
        fill: remLen === 0 ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: remLen === 0 ? PALETTE.emerald : PALETTE.borderStrong,
        fg: remLen === 0 ? PALETTE.emerald : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 9.8,
        fontWeight: 700,
    });

    // Region shading: Unfixed [0 .. remLen-1] vs Fixed [remLen .. n-1]
    if (remLen > 0 && !isDone) {
        const u0 = tiles[0];
        const u1 = tiles[remLen - 1];
        svg.appendChild(
            svgEl("rect", {
                x: u0.x - 10,
                y: u0.y - 10,
                width: u1.x + u1.w - u0.x + 20,
                height: u0.h + 20,
                rx: 12,
                fill: "#101b28",
                stroke: PALETTE.borderStrong,
                "stroke-width": 1.1,
                "stroke-dasharray": "4 3",
            })
        );
        svg.appendChild(
            svgEl(
                "text",
                { x: (u0.x + u1.x + u1.w) / 2, y: u0.y + u0.h + 26, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 9.4, "text-anchor": "middle", "dominant-baseline": "central" },
                remLen === 1 ? "UNFIXED [0]" : `UNFIXED [0..${remLen - 1}]`
            )
        );
    }

    if (remLen < n && !isDone) {
        const f0 = tiles[remLen];
        const f1 = tiles[n - 1];
        svg.appendChild(
            svgEl("rect", {
                x: f0.x - 10,
                y: f0.y - 10,
                width: f1.x + f1.w - f0.x + 20,
                height: f0.h + 20,
                rx: 12,
                fill: PALETTE.emeraldBg,
                stroke: PALETTE.emerald,
                "stroke-width": 1.2,
                opacity: 0.45,
            })
        );
        svg.appendChild(
            svgEl(
                "text",
                { x: (f0.x + f1.x + f1.w) / 2, y: f0.y + f0.h + 26, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": 9.4, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" },
                remLen === n - 1 ? `FIXED [${remLen}]` : `FIXED [${remLen}..${n - 1}]`
            )
        );
    }

    // Tiles
    for (let idx = 0; idx < n; idx += 1) {
        const t = tiles[idx];
        const isFixed = idx >= remLen;
        const isI = i === idx && (isSwap || isRestore);
        const isLast = lastIdx === idx && (isSwap || isRestore);

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.4;

        if (isComplete || isDone) {
            svg.appendChild(svgEl("rect", { x: t.x - 3.5, y: t.y - 3.5, width: t.w + 7, height: t.h + 7, rx: 13, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4 }));
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.0;
        } else if (isLast && isSwap) {
            svg.appendChild(svgEl("rect", { x: t.x - 3.5, y: t.y - 3.5, width: t.w + 7, height: t.h + 7, rx: 13, fill: "none", stroke: PALETTE.tealGlow, "stroke-width": 3.5 }));
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
            bw = 2.0;
        } else if (isI && isSwap) {
            svg.appendChild(svgEl("rect", { x: t.x - 3.5, y: t.y - 3.5, width: t.w + 7, height: t.h + 7, rx: 13, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 3.5 }));
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            bw = 2.0;
        } else if ((isI || isLast) && isRestore) {
            fill = PALETTE.crimsonBg;
            border = PALETTE.crimson;
            fg = PALETTE.crimsonBright;
            bw = 1.8;
        } else if (isFixed) {
            fill = "#132922";
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 1.4;
        }

        svg.appendChild(svgEl("rect", { x: t.x, y: t.y, width: t.w, height: t.h, rx: 10, fill, stroke: border, "stroke-width": bw }));

        const valStr = String(nums[idx]);
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: t.cx,
                    y: t.cy,
                    fill: fg,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(valStr, t.w - 14, 21, 11, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                valStr
            )
        );

        svg.appendChild(
            svgEl(
                "text",
                { x: t.cx, y: t.y + t.h + 44, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" },
                `[${idx}]`
            )
        );
    }

    // Swap arc or self-fix badge
    if ((isSwap || isRestore) && i !== null && lastIdx !== null) {
        if (i !== lastIdx) {
            drawSwapArc(
                svg,
                tiles[i],
                tiles[lastIdx],
                isRestore ? `swap back ${i} ↔ ${lastIdx}` : `swap i=${i} ↔ lastIdx=${lastIdx}`,
                isRestore ? "crimson" : "brass",
                isRestore,
                84
            );
            drawPill(svg, tiles[i].cx, tiles[i].y - 16, 48, 17, `i = ${i}`, {
                fill: isRestore ? PALETTE.crimsonBg : PALETTE.brassBg,
                border: isRestore ? PALETTE.crimson : PALETTE.brass,
                fg: isRestore ? PALETTE.crimsonBright : PALETTE.brassBright,
                fontFamily: FONT_MONO,
                fontSize: 9.2,
                fontWeight: 700,
            });
            drawPill(svg, tiles[lastIdx].cx, tiles[lastIdx].y - 16, 74, 17, `lastIdx = ${lastIdx}`, {
                fill: isRestore ? PALETTE.crimsonBg : PALETTE.tealBg,
                border: isRestore ? PALETTE.crimson : PALETTE.teal,
                fg: isRestore ? PALETTE.crimsonBright : PALETTE.tealBright,
                fontFamily: FONT_MONO,
                fontSize: 9.0,
                fontWeight: 700,
            });
        } else {
            const t = tiles[i];
            drawPill(svg, t.cx, t.y - 26, 134, 21, isRestore ? `restore i=${i} (no-op)` : `i = lastIdx = ${i} (fix)`, {
                fill: isRestore ? PALETTE.crimsonBg : PALETTE.tealBg,
                border: isRestore ? PALETTE.crimson : PALETTE.teal,
                fg: isRestore ? PALETTE.crimsonBright : PALETTE.tealBright,
                fontFamily: FONT_MONO,
                fontSize: 9.4,
                fontWeight: 700,
                dashed: isRestore ? "3 2" : null,
            });
            drawArrowSegment(svg, [t.cx, t.y - 14], [t.cx, t.y - 3], isRestore ? PALETTE.crimson : PALETTE.teal, { width: 1.5, headLen: 6, headHalfW: 3.4 });
        }
    }

    // ---- RECURSION DEPTH STRIP ----
    drawCard(svg, 32, depthY, 856, depthH);
    svg.appendChild(
        svgEl("text", { x: 52, y: depthY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RECURSION DEPTH TRAIL")
    );

    const nodeCount = n + 1;
    const nodeGap = n === 1 ? 80 : n === 2 ? 64 : n === 3 ? 46 : 30;
    const nodeW = Math.min(156, Math.floor((812 - (nodeCount - 1) * nodeGap) / nodeCount));
    const nodeH = 34;
    const totalNW = nodeCount * nodeW + (nodeCount - 1) * nodeGap;
    const nx0 = (W - totalNW) / 2;
    const ny = depthY + 34;

    for (let d = 0; d < nodeCount; d += 1) {
        const nx = nx0 + d * (nodeW + nodeGap);
        const ncx = nx + nodeW / 2;
        const ncy = ny + nodeH / 2;
        const fr = depthTrail[d] || null;
        const isActiveDepth = !isDone && d === depthTrail.length - 1;
        const curRem = n - d;

        let nFill = PALETTE.cardInner;
        let nBorder = PALETTE.border;
        let nFg = PALETTE.textSubtle;
        let dashed = "4 3";

        if (fr) {
            dashed = null;
            if (isActiveDepth && curRem === 0) {
                nFill = PALETTE.emeraldBg;
                nBorder = PALETTE.emerald;
                nFg = PALETTE.emerald;
            } else if (isActiveDepth) {
                nFill = PALETTE.brassBg;
                nBorder = PALETTE.brass;
                nFg = PALETTE.brassBright;
            } else {
                nFill = PALETTE.indigoBg;
                nBorder = PALETTE.indigo;
                nFg = PALETTE.text;
            }
        }

        if (d > 0) {
            const prevRight = nx0 + (d - 1) * (nodeW + nodeGap) + nodeW;
            const edgeCol = fr ? (isActiveDepth ? PALETTE.brass : PALETTE.indigo) : PALETTE.border;
            drawArrowSegment(svg, [prevRight + 3, ncy], [nx - 3, ncy], edgeCol, { width: 1.5, headLen: 6.5, headHalfW: 3.6, dashed: fr ? null : "3 3" });
            if (fr && fr.swapLbl) {
                svg.appendChild(
                    svgEl(
                        "text",
                        { x: (prevRight + nx) / 2, y: ncy - 10, fill: isActiveDepth ? PALETTE.brassBright : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 8.6, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" },
                        fr.swapLbl
                    )
                );
            }
        }

        svg.appendChild(svgEl("rect", { x: nx, y: ny, width: nodeW, height: nodeH, rx: 8, fill: nFill, stroke: nBorder, "stroke-width": isActiveDepth ? 1.8 : 1.1, "stroke-dasharray": dashed }));

        const txt = curRem === 0 ? `d=${d} base` : `d=${d} rem=${curRem}`;
        svg.appendChild(
            svgEl(
                "text",
                { x: ncx, y: ncy, fill: nFg, "font-family": FONT_MONO, "font-size": fitFontSize(txt, nodeW - 14, 10.6, 8.5, true), "font-weight": isActiveDepth ? 700 : 600, "text-anchor": "middle", "dominant-baseline": "central" },
                txt
            )
        );
    }

    // ---- STEP ACTION STATUS STRIP ----
    drawStatusStrip(svg, 32, statusY, 856, statusH, actionLabel, actionDetail, actionTone);

    // ---- COLLECTED PERMUTATIONS GRID ----
    drawPermGrid(svg, gridY, result, totalExpected, latestIdx, isDone);

    return svg;
}

/* ======================================================================
 * Approach 2: Lexicographical next_permutation
 * ====================================================================== */

function renderApproach2Svg(snap) {
    const {
        nums,
        phase,
        pivot,
        succ,
        suffixStart,
        suffixEnd,
        result,
        totalExpected,
        badgeText,
        badgeTone,
        badgeIcon,
        actionLabel,
        actionDetail,
        actionTone,
        latestIdx,
    } = snap;

    const W = 920;
    const n = nums.length;
    const isDone = phase === "done";
    const isRecord = phase === "record";
    const isPivot = phase === "pivot";
    const isSwap = phase === "swap";
    const isReverse = phase === "reverse";
    const isWrap = phase === "wrap";

    const topY = 58;
    const topH = 232;
    const tiles = computeTileSlots(n, topY + 102);

    const pipeY = topY + topH + 12;
    const pipeH = 88;

    const gridY = pipeY + pipeH + 12;
    const maxLenSample = result.length > 0 ? Math.max(...result.map((a) => `[${a.join(",")}]`.length)) : 9;
    const pillW = Math.max(76, Math.min(138, Math.round(maxLenSample * 7.8 + 24)));
    const cols = Math.max(1, Math.min(8, Math.floor((816 + 10) / (pillW + 10))));
    const itemsLen = Math.min(24, result.length);
    const rows = itemsLen === 0 ? 1 : Math.ceil(itemsLen / cols);
    const estGridH = 48 + rows * 25 + Math.max(0, rows - 1) * 7 + 22;

    const totalH = gridY + estGridH + 20;
    const svg = createAtelierCanvas(W, totalH, `Permutations next_permutation: ${badgeText}`);

    drawAtelierHeader(svg, {
        title: "",
        subtitle: "",
        badgeText,
        badgeTone,
        badgeIcon,
        width: W,
    });

    // ---- TOP CARD: nums with pivot scan / successor arc / reversal bracket ----
    drawCard(svg, 32, topY, 856, topH, isRecord || isDone ? PALETTE.emerald : isWrap ? PALETTE.crimson : PALETTE.border, isRecord || isDone || isWrap ? 1.8 : 1.4);

    svg.appendChild(
        svgEl("text", { x: 52, y: topY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "nums")
    );
    svg.appendChild(
        svgEl("text", { x: 98, y: topY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.2, "dominant-baseline": "central" }, "(lexicographical order)")
    );
    drawPill(svg, 804, topY + 20, 128, 22, `perm #${Math.max(1, result.length)} / ${totalExpected}`, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 9.8,
        fontWeight: 700,
    });

    // Descending / reversed suffix region tint
    if ((isPivot || isSwap || isReverse || isWrap) && suffixStart !== null && suffixEnd !== null && suffixStart <= suffixEnd) {
        const s0 = tiles[suffixStart];
        const s1 = tiles[suffixEnd];
        const col = isReverse ? PALETTE.indigo : isWrap ? PALETTE.crimson : PALETTE.crimson;
        const bg = isReverse ? PALETTE.indigoBg : PALETTE.crimsonBg;
        svg.appendChild(
            svgEl("rect", {
                x: s0.x - 10,
                y: s0.y - 10,
                width: s1.x + s1.w - s0.x + 20,
                height: s0.h + 20,
                rx: 12,
                fill: bg,
                stroke: col,
                "stroke-width": 1.2,
                "stroke-dasharray": isReverse ? null : "4 3",
                opacity: 0.5,
            })
        );
    }

    // Tiles
    for (let idx = 0; idx < n; idx += 1) {
        const t = tiles[idx];
        const isPiv = pivot === idx && (isPivot || isSwap);
        const isSuc = succ === idx && isSwap;
        const inSuffix = suffixStart !== null && idx >= suffixStart && idx <= suffixEnd;

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.4;

        if (isRecord || isDone) {
            svg.appendChild(svgEl("rect", { x: t.x - 3.5, y: t.y - 3.5, width: t.w + 7, height: t.h + 7, rx: 13, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4 }));
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.0;
        } else if (isPiv) {
            svg.appendChild(svgEl("rect", { x: t.x - 3.5, y: t.y - 3.5, width: t.w + 7, height: t.h + 7, rx: 13, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 3.5 }));
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            bw = 2.0;
        } else if (isSuc) {
            svg.appendChild(svgEl("rect", { x: t.x - 3.5, y: t.y - 3.5, width: t.w + 7, height: t.h + 7, rx: 13, fill: "none", stroke: PALETTE.tealGlow, "stroke-width": 3.5 }));
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
            bw = 2.0;
        } else if (isReverse && inSuffix) {
            fill = PALETTE.indigoBg;
            border = PALETTE.indigo;
            fg = PALETTE.indigo;
            bw = 1.7;
        } else if (isWrap) {
            fill = PALETTE.crimsonBg;
            border = PALETTE.crimson;
            fg = PALETTE.crimsonBright;
            bw = 1.5;
        }

        svg.appendChild(svgEl("rect", { x: t.x, y: t.y, width: t.w, height: t.h, rx: 10, fill, stroke: border, "stroke-width": bw }));

        const valStr = String(nums[idx]);
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: t.cx,
                    y: t.cy,
                    fill: fg,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(valStr, t.w - 14, 21, 11, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                valStr
            )
        );

        svg.appendChild(
            svgEl(
                "text",
                { x: t.cx, y: t.y + t.h + 22, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" },
                `[${idx}]`
            )
        );

        // Adjacent comparison symbols during pivot scan & wrap
        if ((isPivot || isWrap) && idx < n - 1) {
            const nt = tiles[idx + 1];
            const midX = (t.x + t.w + nt.x) / 2;
            const isAsc = nums[idx] < nums[idx + 1];
            const isPivotEdge = pivot === idx && isAsc;
            drawPill(svg, midX, t.cy, 24, 20, isAsc ? "<" : "≥", {
                fill: isPivotEdge ? PALETTE.brassBg : PALETTE.card,
                border: isPivotEdge ? PALETTE.brass : PALETTE.crimson,
                fg: isPivotEdge ? PALETTE.brassBright : PALETTE.crimsonBright,
                fontFamily: FONT_MONO,
                fontSize: 11,
                fontWeight: 700,
                strokeWidth: isPivotEdge ? 1.6 : 1.0,
            });
        }
    }

    // Pivot pointer pill during scan
    if (isPivot && pivot !== null) {
        const pt = tiles[pivot];
        drawPill(svg, pt.cx, pt.y - 26, 86, 20, `pivot i = ${pivot}`, {
            fill: PALETTE.brassBg,
            border: PALETTE.brass,
            fg: PALETTE.brassBright,
            fontFamily: FONT_MONO,
            fontSize: 9.6,
            fontWeight: 700,
        });
        drawArrowSegment(svg, [pt.cx, pt.y - 15], [pt.cx, pt.y - 3], PALETTE.brass, { width: 1.6, headLen: 6, headHalfW: 3.4 });
    }

    // Successor swap arc
    if (isSwap && pivot !== null && succ !== null) {
        drawSwapArc(svg, tiles[pivot], tiles[succ], `swap i=${pivot} ↔ j=${succ}`, "teal", false, 84);
        drawPill(svg, tiles[pivot].cx, tiles[pivot].y - 16, 66, 17, `pivot i=${pivot}`, {
            fill: PALETTE.brassBg,
            border: PALETTE.brass,
            fg: PALETTE.brassBright,
            fontFamily: FONT_MONO,
            fontSize: 8.8,
            fontWeight: 700,
        });
        drawPill(svg, tiles[succ].cx, tiles[succ].y - 16, 64, 17, `succ j=${succ}`, {
            fill: PALETTE.tealBg,
            border: PALETTE.teal,
            fg: PALETTE.tealBright,
            fontFamily: FONT_MONO,
            fontSize: 8.8,
            fontWeight: 700,
        });
    }

    // Suffix reversal bracket below tiles
    if (isReverse && suffixStart !== null && suffixEnd !== null) {
        const s0 = tiles[suffixStart];
        const s1 = tiles[suffixEnd];
        const bx0 = s0.x + 6;
        const bx1 = s1.x + s1.w - 6;
        const by = s0.y + s0.h + 36;
        const brkY = by + 9;
        svg.appendChild(
            svgEl("path", {
                d: `M ${bx0} ${by} L ${bx0} ${brkY} L ${bx1} ${brkY} L ${bx1} ${by}`,
                fill: "none",
                stroke: PALETTE.indigo,
                "stroke-width": 2.0,
                "stroke-linecap": "round",
                "stroke-linejoin": "round",
            })
        );
        const label = suffixStart === suffixEnd ? `reverse [${suffixStart}] (len 1)` : `reverse suffix [${suffixStart}..${suffixEnd}]`;
        const lw = Math.max(146, Math.round(estTextWidth(label, 9.5, true) + 22));
        drawPill(svg, (bx0 + bx1) / 2, brkY + 12, lw, 19, label, {
            fill: PALETTE.indigoBg,
            border: PALETTE.indigo,
            fg: PALETTE.indigo,
            fontFamily: FONT_MONO,
            fontSize: 9.5,
            fontWeight: 700,
        });
    } else if (isWrap) {
        const label = n === 1 ? "single element — no pivot exists" : "descending order — no pivot (loop ends)";
        drawPill(svg, W / 2, tiles[0].y + tiles[0].h + 44, Math.max(240, Math.round(estTextWidth(label, 10, true) + 26)), 20, label, {
            fill: PALETTE.crimsonBg,
            border: PALETTE.crimson,
            fg: PALETTE.crimsonBright,
            fontFamily: FONT_MONO,
            fontSize: 9.8,
            fontWeight: 700,
        });
    } else if ((isPivot || isSwap) && suffixStart !== null && suffixEnd !== null) {
        const s0 = tiles[suffixStart];
        const s1 = tiles[suffixEnd];
        const midX = (s0.x + s1.x + s1.w) / 2;
        svg.appendChild(
            svgEl(
                "text",
                { x: midX, y: s0.y + s0.h + 42, fill: PALETTE.crimsonBright, "font-family": FONT_MONO, "font-size": 9.4, "font-weight": 600, "text-anchor": "middle", "dominant-baseline": "central" },
                `descending suffix [${suffixStart}..${suffixEnd}]`
            )
        );
    }

    // ---- MIDDLE CARD: next_permutation 3-phase pipeline + narration ----
    drawCard(svg, 32, pipeY, 856, pipeH);

    const stages = [
        { lbl: "1. Find Pivot i", active: isPivot, tone: "brass" },
        { lbl: "2. Swap Succ j", active: isSwap, tone: "teal" },
        { lbl: "3. Reverse Suffix", active: isReverse, tone: "indigo" },
    ];
    const stW = 148;
    const stH = 24;
    const stGap = 28;
    const stX0 = 52;
    const stY = pipeY + 21;

    stages.forEach((st, idx) => {
        const cx = stX0 + idx * (stW + stGap) + stW / 2;
        const tone = st.active ? TONES[st.tone] : TONES.neutral;
        drawPill(svg, cx, stY, stW, stH, st.lbl, {
            fill: st.active ? tone.fill : PALETTE.cardInner,
            border: st.active ? tone.border : PALETTE.border,
            fg: st.active ? tone.fg : PALETTE.textSubtle,
            fontFamily: FONT_MONO,
            fontSize: 9.8,
            fontWeight: st.active ? 700 : 500,
        });
        if (idx < stages.length - 1) {
            drawArrowSegment(svg, [cx + stW / 2 + 4, stY], [cx + stW / 2 + stGap - 4, stY], PALETTE.borderStrong, { width: 1.3, headLen: 5.5, headHalfW: 3.1 });
        }
    });

    const aTone = TONES[actionTone] || TONES.brass;
    svg.appendChild(svgEl("rect", { x: 52, y: pipeY + 44, width: 4, height: 32, rx: 2, fill: aTone.border }));
    svg.appendChild(
        svgEl(
            "text",
            { x: 66, y: pipeY + 53, fill: aTone.fg, "font-family": FONT_UI, "font-size": fitFontSize(actionLabel, 800, 11.8, 9.5, false), "font-weight": 700, "dominant-baseline": "central" },
            actionLabel
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            { x: 66, y: pipeY + 70, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(actionDetail, 800, 10.3, 8.6, true), "dominant-baseline": "central" },
            actionDetail
        )
    );

    // ---- COLLECTED PERMUTATIONS GRID ----
    drawPermGrid(svg, gridY, result, totalExpected, latestIdx, isDone);

    return svg;
}

function makeStep(title, note, activeLine, vars, renderFn) {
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
                    host.appendChild(renderFn());
                },
            },
        ],
    };
}

const approach1 = {
    name: "Approach 1: Swap-Based Backtracking",
    subtitle:
        "Fixes each position from back (`lastIdx = remLen - 1`) inward by swapping `nums[i]` with `nums[lastIdx]`, recursing, and swapping back.",
    stageOnly: true,
    code: [
        "void backtrack(vector<int>& nums, int remLen, vector<vector<int>>& result) {",
        "    if (remLen <= 0) {",
        "        result.push_back(nums);",
        "        return;",
        "    }",
        "    int lastIdx = remLen - 1;",
        "    for (int i = 0; i < remLen; ++i) {",
        "        swap(nums[i], nums[lastIdx]);",
        "        backtrack(nums, remLen - 1, result);",
        "        swap(nums[i], nums[lastIdx]);",
        "    }",
        "}",
    ],
    trace(input) {
        const nums = [...validatePermInput(input)];
        const n = nums.length;
        const totalExpected = factorial(n);
        const result = [];
        const steps = [];
        const depthTrail = [{ swapLbl: null }];

        const pushA1 = (title, note, activeLine, vars, snap) => {
            steps.push(makeStep(title, note, activeLine, vars, () => renderApproach1Svg({ ...snap, totalExpected })));
        };

        pushA1(
            `Start \`backtrack(nums, remLen = ${n})\``,
            `Initial array \`[${nums.join(", ")}]\`. Fix positions from index \`${n - 1}\` down to \`0\`.`,
            0,
            { remLen: n, nums: `[${nums.join(", ")}]` },
            {
                nums: [...nums],
                remLen: n,
                i: null,
                lastIdx: n - 1,
                depthTrail: depthTrail.map((d) => ({ ...d })),
                result: [],
                badgeText: "BACKTRACK",
                badgeTone: "brass",
                badgeIcon: null,
                actionLabel: `Start at remLen = ${n}, lastIdx = ${n - 1}`,
                actionDetail: `Try placing every nums[i] for i in [0..${n - 1}] into slot ${n - 1}`,
                actionTone: "brass",
                phase: "init",
                latestIdx: -1,
            }
        );

        function backtrack(remLen) {
            if (remLen <= 0) {
                result.push([...nums]);
                pushA1(
                    `\`remLen == 0\` — Record \`[${nums.join(", ")}]\` (#${result.length})`,
                    "All positions fixed; append current `nums` to `result`.",
                    2,
                    { remLen: 0, found: result.length, nums: `[${nums.join(", ")}]` },
                    {
                        nums: [...nums],
                        remLen: 0,
                        i: null,
                        lastIdx: null,
                        depthTrail: depthTrail.map((d) => ({ ...d })),
                        result: result.map((a) => [...a]),
                        badgeText: `FOUND #${result.length}`,
                        badgeTone: "emerald",
                        badgeIcon: "check",
                        actionLabel: `result.push_back([${nums.join(", ")}])`,
                        actionDetail: `Base case remLen == 0  ->  permutation #${result.length} of ${totalExpected}`,
                        actionTone: "emerald",
                        phase: "record",
                        latestIdx: result.length - 1,
                    }
                );
                return;
            }

            const lastIdx = remLen - 1;
            for (let i = 0; i < remLen; i += 1) {
                [nums[i], nums[lastIdx]] = [nums[lastIdx], nums[i]];
                const swapLbl = i === lastIdx ? `fix ${nums[lastIdx]}` : `${i}↔${lastIdx}`;
                depthTrail.push({ swapLbl });
                pushA1(
                    `\`remLen = ${remLen}\`: swap \`i = ${i}\` with \`lastIdx = ${lastIdx}\` $\\to$ \`[${nums.join(", ")}]\``,
                    `Fixed \`${nums[lastIdx]}\` at slot \`${lastIdx}\`; recurse on \`remLen = ${remLen - 1}\`.`,
                    7,
                    { remLen, i, lastIdx, placed: nums[lastIdx], nums: `[${nums.join(", ")}]` },
                    {
                        nums: [...nums],
                        remLen: remLen - 1,
                        i,
                        lastIdx,
                        depthTrail: depthTrail.map((d) => ({ ...d })),
                        result: result.map((a) => [...a]),
                        badgeText: i === lastIdx ? `FIX [${lastIdx}]` : `SWAP ${i} ↔ ${lastIdx}`,
                        badgeTone: i === lastIdx ? "teal" : "brass",
                        badgeIcon: null,
                        actionLabel: i === lastIdx ? `Keep ${nums[lastIdx]} fixed at slot ${lastIdx}` : `swap(nums[${i}], nums[${lastIdx}]) -> fixed ${nums[lastIdx]}`,
                        actionDetail: `Recurse on remLen = ${remLen - 1}  |  unfixed: ${remLen - 1 > 0 ? `[0..${remLen - 2}]` : "none"}`,
                        actionTone: i === lastIdx ? "teal" : "brass",
                        phase: "swap",
                        latestIdx: -1,
                    }
                );

                backtrack(remLen - 1);
                depthTrail.pop();

                [nums[i], nums[lastIdx]] = [nums[lastIdx], nums[i]];
                if (i !== lastIdx) {
                    pushA1(
                        `Restore: swap back \`i = ${i}\` and \`lastIdx = ${lastIdx}\` $\\to$ \`[${nums.join(", ")}]\``,
                        `Undo swap to restore \`nums\` before next loop iteration.`,
                        9,
                        { remLen, i, lastIdx, nums: `[${nums.join(", ")}]` },
                        {
                            nums: [...nums],
                            remLen,
                            i,
                            lastIdx,
                            depthTrail: depthTrail.map((d) => ({ ...d })),
                            result: result.map((a) => [...a]),
                            badgeText: "SWAP BACK",
                            badgeTone: "crimson",
                            badgeIcon: "left",
                            actionLabel: `Restore: swap(nums[${i}], nums[${lastIdx}])`,
                            actionDetail: `nums restored to [${nums.join(", ")}]  |  continue remLen = ${remLen}`,
                            actionTone: "crimson",
                            phase: "restore",
                            latestIdx: -1,
                        }
                    );
                }
            }
        }

        backtrack(n);

        pushA1(
            `Done — Generated \`${result.length}\` permutation(s)`,
            `Total permutations: $${n}! = ${result.length}$.`,
            11,
            { total: result.length },
            {
                nums: [...nums],
                remLen: 0,
                i: null,
                lastIdx: null,
                depthTrail: [],
                result: result.map((a) => [...a]),
                badgeText: "COMPLETE",
                badgeTone: "emerald",
                badgeIcon: "check",
                actionLabel: `Returned all ${result.length} permutations`,
                actionDetail: `${n}! = ${result.length}  |  O(n * n!) time, O(n) stack space`,
                actionTone: "emerald",
                phase: "done",
                latestIdx: -1,
            }
        );

        Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};

const approach2 = {
    name: "Approach 2: Lexicographical next_permutation",
    subtitle:
        "Sorts `nums` ascending, then repeatedly appends `nums` and advances via `next_permutation` until wrapping around.",
    stageOnly: true,
    code: [
        "vector<vector<int>> permute(vector<int>& nums) {",
        "    vector<vector<int>> result;",
        "    sort(begin(nums), end(nums));",
        "    do {",
        "        result.push_back(nums);",
        "    } while (next_permutation(begin(nums), end(nums)));",
        "    return result;",
        "}",
    ],
    trace(input) {
        const orig = [...validatePermInput(input)];
        const nums = [...orig].sort((a, b) => a - b);
        const n = nums.length;
        const totalExpected = factorial(n);
        const result = [];
        const steps = [];

        const pushA2 = (title, note, activeLine, vars, snap) => {
            steps.push(makeStep(title, note, activeLine, vars, () => renderApproach2Svg({ ...snap, totalExpected })));
        };

        pushA2(
            `Sorted start: \`[${nums.join(", ")}]\``,
            "Begin at the smallest lexicographical permutation.",
            2,
            { nums: `[${nums.join(", ")}]` },
            {
                nums: [...nums],
                phase: "init",
                pivot: null,
                succ: null,
                suffixStart: null,
                suffixEnd: null,
                result: [],
                badgeText: "SORTED",
                badgeTone: "brass",
                badgeIcon: null,
                actionLabel: `sort(begin(nums), end(nums)) -> [${nums.join(", ")}]`,
                actionDetail: `Smallest lexicographical start (from [${orig.join(", ")}])`,
                actionTone: "brass",
                latestIdx: -1,
            }
        );

        while (true) {
            result.push([...nums]);
            pushA2(
                `Record #${result.length}: \`[${nums.join(", ")}]\``,
                "Push current arrangement into `result`, then advance with `next_permutation`.",
                4,
                { count: result.length, current: `[${nums.join(", ")}]` },
                {
                    nums: [...nums],
                    phase: "record",
                    pivot: null,
                    succ: null,
                    suffixStart: null,
                    suffixEnd: null,
                    result: result.map((a) => [...a]),
                    badgeText: `RECORD #${result.length}`,
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    actionLabel: `result.push_back([${nums.join(", ")}])`,
                    actionDetail: `Collected ${result.length} / ${totalExpected} permutations in lexicographical order`,
                    actionTone: "emerald",
                    latestIdx: result.length - 1,
                }
            );

            // Step 1: Find rightmost pivot i with nums[i] < nums[i+1]
            let pivot = n - 2;
            while (pivot >= 0 && nums[pivot] >= nums[pivot + 1]) pivot -= 1;

            if (pivot < 0) {
                pushA2(
                    `No pivot found — \`next_permutation\` returns \`false\``,
                    "Entire array is descending; loop terminates after recording all permutations.",
                    5,
                    { count: result.length, wrapped: true },
                    {
                        nums: [...nums],
                        phase: "wrap",
                        pivot: null,
                        succ: null,
                        suffixStart: 0,
                        suffixEnd: n - 1,
                        result: result.map((a) => [...a]),
                        badgeText: "WRAP AROUND",
                        badgeTone: "crimson",
                        badgeIcon: "cross",
                        actionLabel: "next_permutation() -> false (last permutation reached)",
                        actionDetail: n === 1 ? "n = 1: no ascending adjacent pair exists" : `All ${n} elements are descending -> wrap & exit loop`,
                        actionTone: "crimson",
                        latestIdx: -1,
                    }
                );
                break;
            }

            pushA2(
                `Scan pivot: found \`i = ${pivot}\` (\`${nums[pivot]} < ${nums[pivot + 1]}\`)`,
                `Rightmost ascending pair is at \`i = ${pivot}\`; suffix \`[${pivot + 1}..${n - 1}]\` is descending.`,
                5,
                { pivot, value: nums[pivot], next: nums[pivot + 1] },
                {
                    nums: [...nums],
                    phase: "pivot",
                    pivot,
                    succ: null,
                    suffixStart: pivot + 1,
                    suffixEnd: n - 1,
                    result: result.map((a) => [...a]),
                    badgeText: `PIVOT i = ${pivot}`,
                    badgeTone: "brass",
                    badgeIcon: null,
                    actionLabel: `Found pivot i = ${pivot}: nums[${pivot}] (${nums[pivot]}) < nums[${pivot + 1}] (${nums[pivot + 1]})`,
                    actionDetail: `Descending suffix is [${pivot + 1}..${n - 1}]`,
                    actionTone: "brass",
                    latestIdx: -1,
                }
            );

            // Step 2: Find smallest successor j > pivot with nums[j] > nums[pivot]
            let succ = n - 1;
            while (nums[succ] <= nums[pivot]) succ -= 1;
            const prevPivotVal = nums[pivot];
            const prevSuccVal = nums[succ];
            [nums[pivot], nums[succ]] = [nums[succ], nums[pivot]];

            pushA2(
                `Swap pivot \`i = ${pivot}\` with successor \`j = ${succ}\` $\\to$ \`[${nums.join(", ")}]\``,
                `Smallest value greater than \`${prevPivotVal}\` in suffix is \`${prevSuccVal}\` at \`j = ${succ}\`.`,
                5,
                { pivot, succ, nums: `[${nums.join(", ")}]` },
                {
                    nums: [...nums],
                    phase: "swap",
                    pivot,
                    succ,
                    suffixStart: pivot + 1,
                    suffixEnd: n - 1,
                    result: result.map((a) => [...a]),
                    badgeText: `SWAP ${pivot} ↔ ${succ}`,
                    badgeTone: "teal",
                    badgeIcon: null,
                    actionLabel: `swap(nums[${pivot}], nums[${succ}])  (${prevPivotVal} <-> ${prevSuccVal})`,
                    actionDetail: `Next: reverse suffix [${pivot + 1}..${n - 1}] to minimize tail`,
                    actionTone: "teal",
                    latestIdx: -1,
                }
            );

            // Step 3: Reverse suffix [pivot+1 .. n-1]
            let lo = pivot + 1;
            let hi = n - 1;
            while (lo < hi) {
                [nums[lo], nums[hi]] = [nums[hi], nums[lo]];
                lo += 1;
                hi -= 1;
            }

            pushA2(
                `Reverse suffix \`[${pivot + 1}..${n - 1}]\` $\\to$ \`[${nums.join(", ")}]\``,
                "Reversing makes the suffix ascending, yielding the immediate next permutation.",
                5,
                { suffix: `[${pivot + 1}..${n - 1}]`, nums: `[${nums.join(", ")}]` },
                {
                    nums: [...nums],
                    phase: "reverse",
                    pivot,
                    succ: null,
                    suffixStart: pivot + 1,
                    suffixEnd: n - 1,
                    result: result.map((a) => [...a]),
                    badgeText: "REVERSE SUFFIX",
                    badgeTone: "indigo",
                    badgeIcon: null,
                    actionLabel: `reverse(nums[${pivot + 1}..${n - 1}]) -> [${nums.join(", ")}]`,
                    actionDetail: `Suffix is now ascending — ready to record next permutation`,
                    actionTone: "indigo",
                    latestIdx: -1,
                }
            );
        }

        pushA2(
            `Done — Returned \`${result.length}\` permutation(s)`,
            "`next_permutation` wrapped back to ascending order and ended the loop.",
            6,
            { total: result.length },
            {
                nums: [...nums],
                phase: "done",
                pivot: null,
                succ: null,
                suffixStart: null,
                suffixEnd: null,
                result: result.map((a) => [...a]),
                badgeText: "COMPLETE",
                badgeTone: "emerald",
                badgeIcon: "check",
                actionLabel: `Returned all ${result.length} permutations`,
                actionDetail: `${n}! = ${result.length}  |  O(n * n!) time, O(1) aux space`,
                actionTone: "emerald",
                latestIdx: -1,
            }
        );

        Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};

export default {
    id: 46,
    title: "46. Permutations",
    stageOnly: true,
    presets: [
        { name: "Example 1 (3 nums)", input: { nums: [1, 2, 3] } },
        { name: "Example 2 (2 nums)", input: { nums: [0, 1] } },
        { name: "Single Element", input: { nums: [1] } },
        { name: "4 nums (24 perms)", input: { nums: [1, 2, 3, 4] } },
    ],
    fields: [
        { key: "nums", label: "nums (1 to 4 distinct ints)", type: "array", placeholder: "1, 2, 3" },
    ],
    approaches: [approach1, approach2],
};
