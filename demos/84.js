/**
 * Interactive Atelier SVG visualization for LeetCode #84: Largest Rectangle in Histogram.
 * Grounded strictly in `0/84. Largest Rectangle in Histogram.md`:
 *   - Append sentinel 0 to heights so all positive-height bars flush in the main loop
 *   - Monotonic non-decreasing stack<int> st of bar indices
 *   - While st.size() && heights[st.top()] > heights[i]:
 *       height = heights[st.top()]; st.pop();
 *       width = st.size() ? i - 1 - st.top() : i;
 *       maxArea = max(maxArea, height * width);
 *   - st.push(i);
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

function computeYTicks(maxH) {
    if (maxH <= 4) {
        const ticks = [];
        for (let v = 0; v <= maxH; v += 1) ticks.push(v);
        return ticks;
    }
    const desired = 4;
    const rawStep = maxH / desired;
    const step = Math.max(1, Math.ceil(rawStep));
    const ticks = [0];
    for (let v = step; v < maxH; v += step) ticks.push(v);
    if (ticks[ticks.length - 1] !== maxH) ticks.push(maxH);
    return ticks;
}

function selectStackWindow(stackEntries, maxVisible = 7) {
    if (stackEntries.length <= maxVisible) {
        return {
            rows: stackEntries.map((entry, pos) => ({ kind: "entry", entry, pos })),
            hiddenBottom: 0,
        };
    }
    const keepTop = maxVisible - 1;
    const hiddenBottom = stackEntries.length - keepTop;
    const rows = [{ kind: "ellipsis", count: hiddenBottom }];
    for (let pos = hiddenBottom; pos < stackEntries.length; pos += 1) {
        rows.push({ kind: "entry", entry: stackEntries[pos], pos });
    }
    return { rows, hiddenBottom };
}

function renderHistogramSvg(snap) {
    const {
        heights,
        rawLen,
        maxH,
        curIdx,
        stack,
        popped,
        candidate,
        bestRect,
        maxArea,
        mode,
        badgeText,
        badgeTone,
        badgeIcon,
        narrationTitle,
        narrationDetail,
        equationText,
    } = snap;

    const W = 920;
    const totalBars = heights.length;

    // Main split cards
    const topY = 56;
    const mainH = 312;
    const chartCardX = 32;
    const chartCardW = 592;
    const stackCardX = 638;
    const stackCardW = 250;

    // Narration card
    const narY = topY + mainH + 12;
    const narH = 74;

    // Bottom return / summary card
    const retY = narY + narH + 12;
    const retH = 56;
    const totalH = retY + retH + 18;

    const svg = createAtelierCanvas(W, totalH, `Largest Rectangle in Histogram: ${badgeText}`);

    // 1. Header (badge only)
    drawAtelierHeader(svg, {
        title: "",
        subtitle: "",
        badgeText,
        badgeTone,
        badgeIcon,
        width: W,
    });

    // 2. Left Main Card: Histogram Bar Chart
    const chartOutline =
        mode === "new_best" || mode === "complete"
            ? PALETTE.emerald
            : mode === "pop"
              ? PALETTE.brass
              : PALETTE.border;
    drawCard(svg, chartCardX, topY, chartCardW, mainH, chartOutline, chartOutline === PALETTE.border ? 1.4 : 1.7);

    svg.appendChild(
        svgEl(
            "text",
            {
                x: chartCardX + 18,
                y: topY + 20,
                fill: PALETTE.text,
                "font-family": FONT_MONO,
                "font-size": 14,
                "font-weight": 700,
                "dominant-baseline": "central",
            },
            "heights"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            {
                x: chartCardX + 86,
                y: topY + 20,
                fill: PALETTE.textSubtle,
                "font-family": FONT_UI,
                "font-size": 11.5,
                "dominant-baseline": "central",
            },
            `(${rawLen} bars + sentinel 0)`
        )
    );

    const bestPillText = `bestArea = ${maxArea}`;
    const bestPillW = Math.max(106, Math.ceil(estTextWidth(bestPillText, 10.5, true) + 22));
    drawPill(svg, chartCardX + chartCardW - 18 - bestPillW / 2, topY + 20, bestPillW, 22, bestPillText, {
        fill: maxArea > 0 ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: maxArea > 0 ? PALETTE.emerald : PALETTE.borderStrong,
        fg: maxArea > 0 ? PALETTE.emerald : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
        fontWeight: 700,
    });

    // Plot geometry
    const plotX = chartCardX + 44;
    const plotW = chartCardW - 64;
    const plotTop = topY + 54;
    const plotBottom = topY + mainH - 56;
    const plotH = plotBottom - plotTop;

    const yForVal = (v) => plotBottom - (v / Math.max(1, maxH)) * plotH;

    // Subtle horizontal Y-axis gridlines
    const yTicks = computeYTicks(maxH);
    for (const tick of yTicks) {
        const ty = yForVal(tick);
        svg.appendChild(
            svgEl("line", {
                x1: plotX,
                y1: ty,
                x2: plotX + plotW,
                y2: ty,
                stroke: tick === 0 ? PALETTE.borderStrong : PALETTE.border,
                "stroke-width": tick === 0 ? 1.5 : 1,
                "stroke-dasharray": tick === 0 ? null : "4 4",
                "stroke-opacity": tick === 0 ? 1 : 0.75,
            })
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: plotX - 8,
                    y: ty,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 10,
                    "text-anchor": "end",
                    "dominant-baseline": "central",
                },
                String(tick)
            )
        );
    }

    // Dynamic bar horizontal scaling
    const barGap = totalBars <= 6 ? 12 : totalBars <= 10 ? 7 : 4;
    const maxAllowedBarW = Math.floor((plotW - (totalBars - 1) * barGap) / totalBars);
    const barW = Math.max(18, Math.min(58, maxAllowedBarW));
    const totalBarsW = totalBars * barW + (totalBars - 1) * barGap;
    const startX = plotX + (plotW - totalBarsW) / 2;

    const bars = heights.map((h, idx) => {
        const x = startX + idx * (barW + barGap);
        const top = yForVal(h);
        return { idx, h, x, w: barW, cx: x + barW / 2, top, bh: Math.max(0, plotBottom - top) };
    });

    // Helper to get exact outer span rectangle coordinates for [fromIdx, toIdx]
    const rectSpan = (fromIdx, toIdx, heightVal) => {
        const rx = bars[fromIdx].x - 2;
        const rw = bars[toIdx].x + bars[toIdx].w - bars[fromIdx].x + 4;
        const ry = yForVal(heightVal);
        const rh = Math.max(0, plotBottom - ry);
        return { x: rx, y: ry, w: rw, h: rh };
    };

    // Draw boundary guide lines during pop
    if (candidate) {
        const leftGuideX = candidate.leftBound >= 0 ? bars[candidate.leftBound].x + bars[candidate.leftBound].w + barGap / 2 : bars[0].x - 4;
        const rightGuideX = bars[candidate.rightBound].x - barGap / 2;

        svg.appendChild(
            svgEl("line", {
                x1: leftGuideX,
                y1: plotTop - 8,
                x2: leftGuideX,
                y2: plotBottom + 2,
                stroke: PALETTE.indigo,
                "stroke-width": 1.3,
                "stroke-dasharray": "4 3",
            })
        );
        svg.appendChild(
            svgEl("line", {
                x1: rightGuideX,
                y1: plotTop - 8,
                x2: rightGuideX,
                y2: plotBottom + 2,
                stroke: PALETTE.brass,
                "stroke-width": 1.3,
                "stroke-dasharray": "4 3",
            })
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: leftGuideX,
                    y: plotTop - 13,
                    fill: PALETTE.indigo,
                    "font-family": FONT_MONO,
                    "font-size": 9.2,
                    "font-weight": 700,
                    "text-anchor": "middle",
                },
                `L=${candidate.leftBound}`
            )
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: rightGuideX,
                    y: plotTop - 13,
                    fill: PALETTE.brassBright,
                    "font-family": FONT_MONO,
                    "font-size": 9.2,
                    "font-weight": 700,
                    "text-anchor": "middle",
                },
                `R=${candidate.rightBound}`
            )
        );
    }

    // Draw histogram bars
    const stackSet = new Set(stack.map((s) => s.idx));
    for (let idx = 0; idx < totalBars; idx += 1) {
        const b = bars[idx];
        const isSentinel = idx === rawLen;
        const isPopped = popped && popped.idx === idx;
        const isCur = curIdx === idx;
        const isLeftBoundBar = candidate && candidate.leftBound === idx;
        const isInCand = candidate && idx >= candidate.from && idx <= candidate.to;
        const isInBest = bestRect && idx >= bestRect.from && idx <= bestRect.to && mode === "complete";
        const isOnStack = stackSet.has(idx);

        let fill = PALETTE.cardInner;
        let stroke = PALETTE.borderStrong;
        let sw = 1.2;
        let dashed = null;

        if (isSentinel) {
            fill = isCur ? PALETTE.brassBg : "#0c131a";
            stroke = isCur ? PALETTE.brass : PALETTE.borderStrong;
            sw = isCur ? 1.8 : 1.2;
            dashed = "4 3";
        } else if (isPopped) {
            fill = mode === "new_best" ? PALETTE.emeraldBg : PALETTE.brassBg;
            stroke = mode === "new_best" ? PALETTE.emerald : PALETTE.brassBright;
            sw = 2.0;
        } else if (isCur) {
            fill = PALETTE.tealBg;
            stroke = PALETTE.teal;
            sw = 1.9;
        } else if (isLeftBoundBar) {
            fill = PALETTE.indigoBg;
            stroke = PALETTE.indigo;
            sw = 1.8;
        } else if (isInBest) {
            fill = "#163127";
            stroke = PALETTE.emerald;
            sw = 1.5;
        } else if (isInCand) {
            fill = "#1c2836";
            stroke = mode === "new_best" ? PALETTE.emerald : PALETTE.brass;
            sw = 1.4;
        } else if (isOnStack) {
            fill = "#152334";
            stroke = "#4b698f";
            sw = 1.3;
        }

        if (b.h > 0) {
            svg.appendChild(
                svgEl("rect", {
                    x: b.x,
                    y: b.top,
                    width: b.w,
                    height: b.bh,
                    rx: barW >= 24 ? 4 : 2.5,
                    fill,
                    stroke,
                    "stroke-width": sw,
                    "stroke-dasharray": dashed,
                })
            );
        } else {
            // Flat bar for height 0 (including sentinel 0)
            svg.appendChild(
                svgEl("rect", {
                    x: b.x,
                    y: plotBottom - 4,
                    width: b.w,
                    height: 4,
                    rx: 2,
                    fill: isCur ? PALETTE.brass : PALETTE.borderStrong,
                    stroke: isSentinel ? stroke : null,
                    "stroke-width": isSentinel ? 1 : 0,
                    "stroke-dasharray": isSentinel ? "3 2" : null,
                })
            );
        }

        // Value label above bar (suppress if colliding with candidate/best equation pill)
        const valColor = isPopped
            ? mode === "new_best"
                ? PALETTE.emerald
                : PALETTE.brassBright
            : isCur
              ? PALETTE.tealBright
              : isSentinel
                ? PALETTE.textSubtle
                : PALETTE.textMuted;
        const valY = b.h === 0 ? plotBottom - 13 : b.top - 9;
        if (!(isInCand && candidate && Math.abs(b.top - yForVal(candidate.height)) < 6 && candidate.height > 0)) {
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: b.cx,
                        y: valY,
                        fill: valColor,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(String(b.h), b.w + 4, barW >= 32 ? 11.5 : 10, 8.5, true),
                        "font-weight": isPopped || isCur ? 700 : 600,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    String(b.h)
                )
            );
        }

        // Index label below baseline
        const idxColor = isCur
            ? PALETTE.tealBright
            : isPopped
              ? PALETTE.brassBright
              : isSentinel
                ? PALETTE.brass
                : PALETTE.textSubtle;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: b.cx,
                    y: plotBottom + 14,
                    fill: idxColor,
                    "font-family": FONT_MONO,
                    "font-size": barW >= 28 ? 10.5 : 9,
                    "font-weight": isCur || isPopped ? 700 : 400,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                isSentinel ? `${idx}*` : String(idx)
            )
        );
    }

    // Persistent Best Rectangle dashed emerald outline
    if (bestRect && bestRect.height > 0 && bestRect.from >= 0 && bestRect.to < rawLen) {
        const br = rectSpan(bestRect.from, bestRect.to, bestRect.height);
        const sameAsCandidate =
            candidate &&
            candidate.from === bestRect.from &&
            candidate.to === bestRect.to &&
            candidate.height === bestRect.height;

        if (mode === "complete") {
            svg.appendChild(
                svgEl("rect", {
                    x: br.x - 2,
                    y: br.y - 2,
                    width: br.w + 4,
                    height: br.h + 4,
                    rx: 6,
                    fill: "none",
                    stroke: PALETTE.emeraldGlow,
                    "stroke-width": 5,
                })
            );
            svg.appendChild(
                svgEl("rect", {
                    x: br.x,
                    y: br.y,
                    width: br.w,
                    height: br.h,
                    rx: 4,
                    fill: PALETTE.emerald,
                    "fill-opacity": 0.22,
                    stroke: PALETTE.emerald,
                    "stroke-width": 2.2,
                    "stroke-dasharray": "7 4",
                })
            );
        } else {
            svg.appendChild(
                svgEl("rect", {
                    x: br.x,
                    y: br.y,
                    width: br.w,
                    height: br.h,
                    rx: 4,
                    fill: PALETTE.emerald,
                    "fill-opacity": sameAsCandidate ? 0.2 : 0.08,
                    stroke: PALETTE.emerald,
                    "stroke-width": sameAsCandidate ? 2.2 : 1.7,
                    "stroke-dasharray": "6 4",
                })
            );
        }

        // Tag best outline when not currently duplicated by candidate overlay
        if (!sameAsCandidate) {
            const tagTxt = mode === "complete" ? `${bestRect.height} × ${bestRect.width} = ${bestRect.area}` : `best: ${bestRect.area}`;
            const tagW = Math.max(mode === "complete" ? 106 : 64, Math.ceil(estTextWidth(tagTxt, 10, true) + 16));
            const tagCx = Math.max(plotX + tagW / 2, Math.min(plotX + plotW - tagW / 2, br.x + br.w / 2));
            const tagY = br.h >= 34 && mode === "complete" ? br.y + br.h / 2 : Math.max(plotTop - 10, br.y - 12);
            drawPill(svg, tagCx, tagY, tagW, 20, tagTxt, {
                fill: PALETTE.emeraldBg,
                border: PALETTE.emerald,
                fg: PALETTE.emerald,
                fontFamily: FONT_MONO,
                fontSize: 10,
                fontWeight: 700,
                dashed: mode === "complete" ? null : "4 2",
            });
        }
    }

    // Active Popped Candidate Shaded Rectangle + Dimension Callouts
    if (candidate && candidate.height > 0) {
        const cr = rectSpan(candidate.from, candidate.to, candidate.height);
        const isBest = mode === "new_best";
        const cFill = isBest ? PALETTE.emerald : PALETTE.brass;
        const cStroke = isBest ? PALETTE.emerald : PALETTE.brassBright;
        const cBg = isBest ? PALETTE.emeraldBg : PALETTE.brassBg;

        svg.appendChild(
            svgEl("rect", {
                x: cr.x,
                y: cr.y,
                width: cr.w,
                height: cr.h,
                rx: 4,
                fill: cFill,
                "fill-opacity": 0.24,
                stroke: cStroke,
                "stroke-width": 2.1,
            })
        );

        // Width horizontal dimension callout
        const dimY = cr.h >= 46 ? cr.y + cr.h - 14 : Math.max(plotTop + 12, cr.y - 8);
        if (cr.w >= 34) {
            svg.appendChild(
                svgEl("line", {
                    x1: cr.x + 5,
                    y1: dimY,
                    x2: cr.x + cr.w - 5,
                    y2: dimY,
                    stroke: cStroke,
                    "stroke-width": 1.3,
                })
            );
            svg.appendChild(svgEl("line", { x1: cr.x + 5, y1: dimY - 4, x2: cr.x + 5, y2: dimY + 4, stroke: cStroke, "stroke-width": 1.3 }));
            svg.appendChild(svgEl("line", { x1: cr.x + cr.w - 5, y1: dimY - 4, x2: cr.x + cr.w - 5, y2: dimY + 4, stroke: cStroke, "stroke-width": 1.3 }));
        }

        // Height vertical dimension callout on left side of rectangle
        const hLineX = cr.x + 7;
        if (cr.h >= 28 && cr.w >= 56) {
            svg.appendChild(
                svgEl("line", {
                    x1: hLineX,
                    y1: cr.y + 4,
                    x2: hLineX,
                    y2: plotBottom - 4,
                    stroke: PALETTE.tealBright,
                    "stroke-width": 1.3,
                })
            );
            svg.appendChild(svgEl("line", { x1: hLineX - 4, y1: cr.y + 4, x2: hLineX + 4, y2: cr.y + 4, stroke: PALETTE.tealBright, "stroke-width": 1.3 }));
            svg.appendChild(svgEl("line", { x1: hLineX - 4, y1: plotBottom - 4, x2: hLineX + 4, y2: plotBottom - 4, stroke: PALETTE.tealBright, "stroke-width": 1.3 }));
        }

        // Equation pill centered in/above rectangle
        const eqTxt = `${candidate.height} × ${candidate.width} = ${candidate.area}`;
        const eqW = Math.max(88, Math.ceil(estTextWidth(eqTxt, 10.8, true) + 18));
        const eqCx = Math.max(plotX + eqW / 2, Math.min(plotX + plotW - eqW / 2, cr.x + cr.w / 2));
        const eqCy = cr.h >= 54 ? cr.y + cr.h / 2 - 4 : Math.max(plotTop + 6, cr.y - 18);
        drawPill(svg, eqCx, eqCy, eqW, 22, eqTxt, {
            fill: cBg,
            border: cStroke,
            fg: cStroke,
            fontFamily: FONT_MONO,
            fontSize: 10.8,
            fontWeight: 700,
            strokeWidth: 1.5,
        });
    }

    // Active cursor pointer pill `i = k` below index row
    const ptrRowY = plotBottom + 36;
    if (curIdx !== null && curIdx >= 0 && curIdx < totalBars) {
        const cb = bars[curIdx];
        const isSent = curIdx === rawLen;
        const pLabel = isSent ? `i = ${curIdx} (0)` : `i = ${curIdx}`;
        const pW = Math.max(54, Math.ceil(estTextWidth(pLabel, 9.8, true) + 16));
        const clampedCx = Math.max(chartCardX + 18 + pW / 2, Math.min(chartCardX + chartCardW - 18 - pW / 2, cb.cx));
        drawArrowSegment(svg, [clampedCx, ptrRowY - 9], [cb.cx, plotBottom + 20], isSent ? PALETTE.brass : PALETTE.teal, {
            width: 1.4,
            headLen: 5.5,
            headHalfW: 3,
        });
        drawPill(svg, clampedCx, ptrRowY, pW, 18, pLabel, {
            fill: isSent ? PALETTE.brassBg : PALETTE.tealBg,
            border: isSent ? PALETTE.brass : PALETTE.teal,
            fg: isSent ? PALETTE.brassBright : PALETTE.tealBright,
            fontFamily: FONT_MONO,
            fontSize: 9.8,
            fontWeight: 700,
        });
    } else if (mode === "complete") {
        drawPill(svg, chartCardX + chartCardW / 2, ptrRowY, 214, 18, "* index = appended sentinel 0", {
            fill: PALETTE.cardInner,
            border: PALETTE.borderStrong,
            fg: PALETTE.textMuted,
            fontFamily: FONT_MONO,
            fontSize: 9.5,
            fontWeight: 600,
        });
    } else {
        drawPill(svg, chartCardX + chartCardW / 2, ptrRowY, 232, 18, `* sentinel 0 appended at index ${rawLen}`, {
            fill: PALETTE.cardInner,
            border: PALETTE.borderStrong,
            fg: PALETTE.textMuted,
            fontFamily: FONT_MONO,
            fontSize: 9.5,
            fontWeight: 600,
        });
    }

    // 3. Right Main Card: Monotonic Non-Decreasing Stack Panel
    const stackOutline =
        mode === "pop" || mode === "new_best"
            ? PALETTE.brass
            : mode === "push"
              ? PALETTE.teal
              : PALETTE.border;
    drawCard(svg, stackCardX, topY, stackCardW, mainH, stackOutline, stackOutline === PALETTE.border ? 1.4 : 1.7);

    svg.appendChild(
        svgEl(
            "text",
            {
                x: stackCardX + 16,
                y: topY + 20,
                fill: PALETTE.text,
                "font-family": FONT_MONO,
                "font-size": 14,
                "font-weight": 700,
                "dominant-baseline": "central",
            },
            "st"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            {
                x: stackCardX + 38,
                y: topY + 20,
                fill: PALETTE.textSubtle,
                "font-family": FONT_MONO,
                "font-size": 10.5,
                "dominant-baseline": "central",
            },
            "(idx, h)"
        )
    );
    drawPill(svg, stackCardX + stackCardW - 44, topY + 20, 64, 22, `size=${stack.length}`, {
        fill: stack.length > 0 ? PALETTE.indigoBg : PALETTE.cardInner,
        border: stack.length > 0 ? PALETTE.indigo : PALETTE.borderStrong,
        fg: stack.length > 0 ? PALETTE.indigo : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 9.8,
        fontWeight: 600,
    });

    // Subtle invariant caption
    svg.appendChild(
        svgEl(
            "text",
            {
                x: stackCardX + stackCardW / 2,
                y: topY + 41,
                fill: PALETTE.textSubtle,
                "font-family": FONT_MONO,
                "font-size": 9.3,
                "text-anchor": "middle",
                "dominant-baseline": "central",
            },
            "non-decreasing heights (bottom -> top)"
        )
    );

    const sSlotX = stackCardX + 16;
    const sSlotW = stackCardW - 32;
    const sSlotH = 26;
    const sSlotGap = 5;
    const sBottomY = topY + mainH - 22;

    svg.appendChild(
        svgEl("line", {
            x1: sSlotX,
            y1: sBottomY + 2,
            x2: sSlotX + sSlotW,
            y2: sBottomY + 2,
            stroke: PALETTE.borderStrong,
            "stroke-width": 2,
            "stroke-linecap": "round",
        })
    );
    svg.appendChild(
        svgEl(
            "text",
            {
                x: stackCardX + stackCardW / 2,
                y: sBottomY + 12,
                fill: PALETTE.textSubtle,
                "font-family": FONT_UI,
                "font-size": 8.8,
                "font-weight": 700,
                "text-anchor": "middle",
                "letter-spacing": "0.08em",
            },
            "BOTTOM"
        )
    );

    const showPoppedSlot = popped !== null;
    const stackWin = selectStackWindow(stack, showPoppedSlot ? 6 : 7);

    if (stack.length === 0 && !showPoppedSlot) {
        const ey = sBottomY - 40;
        svg.appendChild(
            svgEl("rect", {
                x: sSlotX,
                y: ey,
                width: sSlotW,
                height: 36,
                rx: 7,
                fill: PALETTE.cardInner,
                stroke: PALETTE.borderStrong,
                "stroke-width": 1.2,
                "stroke-dasharray": "4 3",
            })
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: sSlotX + sSlotW / 2,
                    y: ey + 18,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 10.5,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                "empty (leftBound = -1)"
            )
        );
    } else {
        stackWin.rows.forEach((row, rIdx) => {
            const sy = sBottomY - 3 - (rIdx + 1) * sSlotH - rIdx * sSlotGap;
            const scy = sy + sSlotH / 2;

            if (row.kind === "ellipsis") {
                svg.appendChild(
                    svgEl("rect", {
                        x: sSlotX,
                        y: sy,
                        width: sSlotW,
                        height: sSlotH,
                        rx: 6,
                        fill: PALETTE.cardInner,
                        stroke: PALETTE.border,
                        "stroke-width": 1,
                        "stroke-dasharray": "4 3",
                    })
                );
                svg.appendChild(
                    svgEl(
                        "text",
                        {
                            x: sSlotX + sSlotW / 2,
                            y: scy,
                            fill: PALETTE.textSubtle,
                            "font-family": FONT_MONO,
                            "font-size": 10,
                            "text-anchor": "middle",
                            "dominant-baseline": "central",
                        },
                        `... ${row.count} below ...`
                    )
                );
                return;
            }

            const isTop = row.pos === stack.length - 1;
            const isNewPush = isTop && mode === "push";
            const isLeftBoundTop = isTop && candidate !== null;

            const sFill = isNewPush ? PALETTE.tealBg : isLeftBoundTop ? PALETTE.indigoBg : PALETTE.cardInner;
            const sBorder = isNewPush ? PALETTE.teal : isLeftBoundTop ? PALETTE.indigo : PALETTE.borderStrong;
            const sFg = isNewPush ? PALETTE.tealBright : isLeftBoundTop ? PALETTE.indigo : PALETTE.text;

            drawCard(svg, sSlotX, sy, sSlotW, sSlotH, sBorder, isNewPush || isLeftBoundTop ? 1.7 : 1.2, sFill, 6);

            // Mini proportional height bar inside slot
            const miniMaxW = 68;
            const miniW = row.entry.h > 0 ? Math.max(6, Math.round((row.entry.h / Math.max(1, maxH)) * miniMaxW)) : 3;
            svg.appendChild(
                svgEl("rect", {
                    x: sSlotX + 8,
                    y: sy + 7,
                    width: miniW,
                    height: sSlotH - 14,
                    rx: 2.5,
                    fill: isNewPush ? PALETTE.teal : isLeftBoundTop ? PALETTE.indigo : "#4b698f",
                    "fill-opacity": 0.78,
                })
            );

            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: sSlotX + 84,
                        y: scy,
                        fill: sFg,
                        "font-family": FONT_MONO,
                        "font-size": 11,
                        "font-weight": 700,
                        "dominant-baseline": "central",
                    },
                    `(${row.entry.idx}, ${row.entry.h})`
                )
            );

            if (isTop && !showPoppedSlot) {
                const tag = isNewPush ? "PUSH" : "TOP";
                drawPill(svg, sSlotX + sSlotW - 26, scy, 40, 16, tag, {
                    fill: PALETTE.bg,
                    border: sBorder,
                    fg: sFg,
                    fontFamily: FONT_UI,
                    fontSize: 8.5,
                    fontWeight: 700,
                    strokeWidth: 1,
                });
            } else if (isLeftBoundTop) {
                drawPill(svg, sSlotX + sSlotW - 24, scy, 38, 16, "L", {
                    fill: PALETTE.bg,
                    border: PALETTE.indigo,
                    fg: PALETTE.indigo,
                    fontFamily: FONT_MONO,
                    fontSize: 8.8,
                    fontWeight: 700,
                    strokeWidth: 1,
                });
            }
        });

        if (showPoppedSlot) {
            const pRowIdx = stackWin.rows.length;
            const py = sBottomY - 3 - (pRowIdx + 1) * sSlotH - pRowIdx * sSlotGap;
            const pcy = py + sSlotH / 2;
            const pTone = mode === "new_best" ? TONES.emerald : TONES.brass;
            svg.appendChild(
                svgEl("rect", {
                    x: sSlotX,
                    y: py,
                    width: sSlotW,
                    height: sSlotH,
                    rx: 6,
                    fill: pTone.fill,
                    stroke: pTone.border,
                    "stroke-width": 1.6,
                    "stroke-dasharray": "4 3",
                })
            );
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: sSlotX + 10,
                        y: pcy,
                        fill: pTone.fg,
                        "font-family": FONT_MONO,
                        "font-size": 11,
                        "font-weight": 700,
                        "dominant-baseline": "central",
                    },
                    `pop (${popped.idx}, ${popped.h})`
                )
            );
            drawPill(svg, sSlotX + sSlotW - 28, pcy, 44, 16, "POP", {
                fill: PALETTE.bg,
                border: pTone.border,
                fg: pTone.fg,
                fontFamily: FONT_UI,
                fontSize: 8.4,
                fontWeight: 700,
                strokeWidth: 1,
            });
        }
    }

    // 4. Middle Narration & Equation Card
    const narOutline =
        mode === "new_best" || mode === "complete"
            ? PALETTE.emerald
            : mode === "pop"
              ? PALETTE.brass
              : mode === "push"
                ? PALETTE.teal
                : PALETTE.border;
    drawCard(svg, 32, narY, 856, narH, narOutline, narOutline === PALETTE.border ? 1.4 : 1.6);

    const narBadge = {
        init: { text: "INIT", tone: TONES.neutral },
        push: { text: "PUSH", tone: TONES.teal },
        pop: { text: "POP & EVAL", tone: TONES.brass },
        new_best: { text: "NEW BEST", tone: TONES.emerald },
        complete: { text: "COMPLETE", tone: TONES.emerald },
    }[mode] || { text: "STEP", tone: TONES.neutral };

    drawPill(svg, 94, narY + 24, 92, 22, narBadge.text, {
        fill: narBadge.tone.fill,
        border: narBadge.tone.border,
        fg: narBadge.tone.fg,
        fontFamily: FONT_UI,
        fontSize: 9.8,
        fontWeight: 700,
        letterSpacing: "0.05em",
    });

    svg.appendChild(
        svgEl(
            "text",
            {
                x: 154,
                y: narY + 24,
                fill: PALETTE.text,
                "font-family": FONT_UI,
                "font-size": fitFontSize(narrationTitle, 440, 12.8, 10.2, false),
                "font-weight": 700,
                "dominant-baseline": "central",
            },
            narrationTitle
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            {
                x: 52,
                y: narY + 51,
                fill: PALETTE.textMuted,
                "font-family": FONT_UI,
                "font-size": fitFontSize(narrationDetail, 490, 11.2, 9.2, false),
                "dominant-baseline": "central",
            },
            narrationDetail
        )
    );

    // Equation pill on right side of narration card
    const eqCardX = 568;
    const eqCardW = 304;
    drawCard(svg, eqCardX, narY + 13, eqCardW, narH - 26, narOutline === PALETTE.border ? PALETTE.borderStrong : narOutline, 1.2, PALETTE.cardInner, 8);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: eqCardX + eqCardW / 2,
                y: narY + narH / 2,
                fill: mode === "new_best" || mode === "complete" ? PALETTE.emerald : mode === "pop" ? PALETTE.brassBright : mode === "push" ? PALETTE.tealBright : PALETTE.textMuted,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(equationText, eqCardW - 20, 11.8, 9, true),
                "font-weight": 700,
                "text-anchor": "middle",
                "dominant-baseline": "central",
            },
            equationText
        )
    );

    // 5. Bottom Summary / Return Card
    const retCy = retY + retH / 2;
    drawCard(svg, 32, retY, 856, retH, mode === "complete" ? PALETTE.emerald : PALETTE.border, mode === "complete" ? 1.8 : 1.4);

    svg.appendChild(
        svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "SUMMARY")
    );

    drawPill(svg, 184, retCy, 128, 30, `bestArea = ${maxArea}`, {
        fill: maxArea > 0 ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: maxArea > 0 ? PALETTE.emerald : PALETTE.borderStrong,
        fg: maxArea > 0 ? PALETTE.emerald : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 12,
        fontWeight: 700,
        icon: mode === "complete" ? "check" : null,
    });

    const spanLabel = bestRect ? `best span [${bestRect.from}, ${bestRect.to}] (${bestRect.height}×${bestRect.width})` : "best span: none";
    svg.appendChild(
        svgEl("text", { x: 268, y: retCy, fill: bestRect ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "dominant-baseline": "central" }, spanLabel)
    );

    const curSummary =
        mode === "complete"
            ? "O(n) time  |  O(n) space"
            : `i = ${curIdx >= 0 ? curIdx : "-"}   |   stack = ${stack.length}`;
    svg.appendChild(
        svgEl("text", { x: 868, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.2, "text-anchor": "end", "dominant-baseline": "central" }, curSummary)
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
                    host.appendChild(renderHistogramSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 84,
    title: "84. Largest Rectangle in Histogram",
    subtitle:
        "Appends a sentinel `0` bar and maintains a monotonic non-decreasing stack `st` to evaluate each popped bar's span in $O(n)$ time.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { heights: [2, 1, 5, 6, 2, 3] } },
        { name: "Example 2", input: { heights: [2, 4] } },
        { name: "Increasing", input: { heights: [1, 2, 3, 4, 5] } },
        { name: "Equal Bars", input: { heights: [3, 3, 3, 3] } },
    ],
    fields: [
        { key: "heights", label: "heights (non-negative ints, 1 to 14)", type: "array", placeholder: "2, 1, 5, 6, 2, 3" },
    ],
    code: [
        "int largestRectangleArea(vector<int>& heights) {",
        "    int maxArea = 0;",
        "    stack<int> st;",
        "    heights.push_back(0);",
        "    for (int i = 0; i < heights.size(); ++i) {",
        "        while (st.size() && heights[st.top()] > heights[i]) {",
        "            int height = heights[st.top()];",
        "            st.pop();",
        "            int width = st.size() ? i - 1 - st.top() : i;",
        "            maxArea = max(maxArea, height * width);",
        "        }",
        "        st.push(i);",
        "    }",
        "    return maxArea;",
        "}",
    ],
    trace(input) {
        const raw = input?.heights;
        if (!Array.isArray(raw) || raw.length < 1 || raw.length > 14 || !raw.every((v) => Number.isInteger(v) && v >= 0)) {
            throw new Error("heights must contain 1 to 14 non-negative integers.");
        }

        const rawLen = raw.length;
        const heights = [...raw, 0];
        const maxH = Math.max(1, ...raw);
        const st = [];
        let maxArea = 0;
        let bestRect = null;
        const steps = [];

        const cloneStack = () => st.map((idx) => ({ idx, h: heights[idx] }));
        const cloneBest = () => (bestRect ? { ...bestRect } : null);

        steps.push(
            makeStep(
                "Append sentinel `0` to `heights`",
                `Added trailing \`0\` at index \`${heights.length - 1}\` so every remaining positive-height bar is flushed by the loop.`,
                3,
                { maxArea, n: rawLen },
                {
                    heights,
                    rawLen,
                    maxH,
                    curIdx: -1,
                    stack: [],
                    popped: null,
                    candidate: null,
                    bestRect: null,
                    maxArea: 0,
                    mode: "init",
                    badgeText: "SENTINEL",
                    badgeTone: "neutral",
                    badgeIcon: null,
                    narrationTitle: `Append sentinel 0 at index ${rawLen}`,
                    narrationDetail: "Guarantees every remaining bar on the stack is strictly taller and gets evaluated inside the main loop.",
                    equationText: "st = []  |  maxArea = 0",
                }
            )
        );

        for (let i = 0; i < heights.length; i += 1) {
            while (st.length > 0 && heights[st[st.length - 1]] > heights[i]) {
                const topIdx = st.pop();
                const height = heights[topIdx];
                const leftBound = st.length > 0 ? st[st.length - 1] : -1;
                const width = st.length > 0 ? i - 1 - leftBound : i;
                const area = height * width;
                const improved = area > maxArea;
                if (improved) {
                    maxArea = area;
                    bestRect = { from: leftBound + 1, to: i - 1, height, width, area };
                }

                const cand = {
                    from: leftBound + 1,
                    to: i - 1,
                    leftBound,
                    rightBound: i,
                    height,
                    width,
                    area,
                };

                const widthFormula =
                    leftBound >= 0 ? `w = ${i} - 1 - ${leftBound} = ${width}` : `w = ${i}`;
                steps.push(
                    makeStep(
                        `Pop \`idx = ${topIdx}\` (\`height = ${height}\`): area \`${height} * ${width} = ${area}\``,
                        improved
                            ? `Span is \`[${leftBound + 1}, ${i - 1}]\` (width \`${width}\`). New best \`maxArea = ${maxArea}\`.`
                            : `Span is \`[${leftBound + 1}, ${i - 1}]\` (width \`${width}\`). \`maxArea\` stays \`${maxArea}\`.`,
                        9,
                        { i, height, width, area, maxArea },
                        {
                            heights,
                            rawLen,
                            maxH,
                            curIdx: i,
                            stack: cloneStack(),
                            popped: { idx: topIdx, h: height },
                            candidate: cand,
                            bestRect: cloneBest(),
                            maxArea,
                            mode: improved ? "new_best" : "pop",
                            badgeText: improved ? "NEW BEST" : "POP & EVAL",
                            badgeTone: improved ? "emerald" : "brass",
                            badgeIcon: improved ? "check" : null,
                            narrationTitle: improved
                                ? `Pop (${topIdx}, ${height}) — new best area ${area}!`
                                : `Pop (${topIdx}, ${height}) — area ${area} <= best ${maxArea}`,
                            narrationDetail: `Bounded strictly by L = ${leftBound} and R = ${i}; rectangle spans [${leftBound + 1}, ${i - 1}] (${widthFormula}).`,
                            equationText: `${height} × ${width} = ${area}  (best ${maxArea})`,
                        }
                    )
                );
            }

            st.push(i);
            const prevTop = st.length >= 2 ? st[st.length - 2] : null;
            const eqStr =
                prevTop !== null
                    ? `h[${prevTop}]=${heights[prevTop]} <= h[${i}]=${heights[i]}`
                    : `st.push(${i})  (h=${heights[i]})`;

            steps.push(
                makeStep(
                    `Push index \`${i}\` (\`height = ${heights[i]}\`)`,
                    "Stack heights remain non-decreasing from bottom to top.",
                    11,
                    { i, stackSize: st.length, maxArea },
                    {
                        heights,
                        rawLen,
                        maxH,
                        curIdx: i,
                        stack: cloneStack(),
                        popped: null,
                        candidate: null,
                        bestRect: cloneBest(),
                        maxArea,
                        mode: "push",
                        badgeText: i === rawLen ? "SENTINEL PUSH" : `PUSH i=${i}`,
                        badgeTone: "teal",
                        badgeIcon: "right",
                        narrationTitle:
                            i === rawLen
                                ? `All positive bars flushed — push sentinel (${i}, 0)`
                                : `Push (${i}, ${heights[i]}) onto monotonic stack`,
                        narrationDetail:
                            prevTop !== null
                                ? `Invariant holds: heights[${prevTop}] <= heights[${i}]. Equal heights stay stacked to capture full plateau width.`
                                : "Stack was empty before pushing this index.",
                        equationText: eqStr,
                    }
                )
            );
        }

        steps.push(
            makeStep(
                `Return \`maxArea = ${maxArea}\``,
                bestRect
                    ? `Largest rectangle spans original indices \`[${bestRect.from}, ${bestRect.to}]\` with area \`${maxArea}\`.`
                    : `Maximum rectangle area is \`${maxArea}\`.`,
                13,
                { maxArea },
                {
                    heights,
                    rawLen,
                    maxH,
                    curIdx: -1,
                    stack: cloneStack(),
                    popped: null,
                    candidate: null,
                    bestRect: cloneBest(),
                    maxArea,
                    mode: "complete",
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    narrationTitle: `Return maxArea = ${maxArea}`,
                    narrationDetail: bestRect
                        ? `Largest rectangle covers indices [${bestRect.from}, ${bestRect.to}] with height ${bestRect.height} and width ${bestRect.width}.`
                        : "All histogram bars have height 0, so the maximum rectangle area is 0.",
                    equationText: bestRect ? `${bestRect.height} × ${bestRect.width} = ${maxArea}` : "maxArea = 0",
                }
            )
        );

        Object.assign(steps.at(-1), { result: maxArea, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
