/**
 * Interactive obsidian atelier SVG visualization for LeetCode #56: Merge Intervals.
 * Grounded strictly in `0/56. Merge Intervals.md`:
 *   - sort(intervals.begin(), intervals.end()) (by start, then end)
 *   - Track active interval [start, end] seeded from intervals[0]
 *   - For i = 1 .. n - 1:
 *       if (intervals[i][0] <= end) end = max(end, intervals[i][1]);
 *       else { result.push_back({start, end}); start = intervals[i][0]; end = intervals[i][1]; }
 *   - After loop: result.push_back({start, end}); return result;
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
    estTextWidth,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function parseIntervals(raw, allowEmpty = false) {
    if (typeof raw !== "string") {
        throw new Error("intervals must be a string such as '1,3; 2,6; 8,10'.");
    }
    const trimmed = raw.trim();
    if (trimmed.length === 0) {
        if (allowEmpty) return [];
        throw new Error("Please enter at least one interval (e.g. '1,3; 2,6; 8,10').");
    }
    const parts = trimmed
        .split(";")
        .map((p) => p.trim())
        .filter((p) => p.length > 0);
    if (parts.length > 16) {
        throw new Error("Please enter at most 16 intervals for clear visualization.");
    }
    return parts.map((part, idx) => {
        const nums = part
            .split(",")
            .map((x) => x.trim())
            .filter((x) => x.length > 0)
            .map((x) => Number(x));
        if (nums.length !== 2 || !nums.every((v) => Number.isInteger(v))) {
            throw new Error(`Interval #${idx + 1} must be two integers separated by a comma (e.g. 1,3).`);
        }
        if (nums[0] > nums[1]) {
            throw new Error(`Interval #${idx + 1} (${nums[0]}, ${nums[1]}) has start > end.`);
        }
        return nums;
    });
}

const fmt = (pair) => `[${pair[0]},${pair[1]}]`;

function computeNiceTicks(minVal, maxVal, maxTicks = 10) {
    const span = maxVal - minVal;
    if (span <= 0) return [minVal];
    const rawStep = span / maxTicks;
    const pow10 = Math.pow(10, Math.floor(Math.log10(rawStep)));
    const normalized = rawStep / pow10;
    let niceMult = 1;
    if (normalized <= 1) niceMult = 1;
    else if (normalized <= 2) niceMult = 2;
    else if (normalized <= 5) niceMult = 5;
    else niceMult = 10;
    const step = Math.max(1, niceMult * pow10);
    const first = Math.ceil(minVal / step) * step;
    const ticks = [];
    for (let v = first; v <= maxVal; v += step) {
        ticks.push(v);
    }
    if (ticks.length === 0 || ticks[0] > minVal) ticks.unshift(minVal);
    if (ticks[ticks.length - 1] < maxVal) ticks.push(maxVal);
    // Avoid label collision near endpoints
    const pruned = [];
    for (let i = 0; i < ticks.length; i += 1) {
        if (pruned.length === 0) {
            pruned.push(ticks[i]);
        } else if (i === ticks.length - 1 && (ticks[i] - pruned[pruned.length - 1]) / span < 0.055 && pruned.length > 1) {
            pruned[pruned.length - 1] = ticks[i];
        } else if ((ticks[i] - pruned[pruned.length - 1]) / span >= 0.055) {
            pruned.push(ticks[i]);
        }
    }
    return pruned;
}

function drawBarLabel(parent, x0, x1, cy, text, color, plotX, plotRight, barH) {
    const barW = x1 - x0;
    const fs = barH >= 15 ? 9.5 : 8.5;
    const tw = estTextWidth(text, fs, true);
    if (barW >= tw + 12) {
        parent.appendChild(
            svgEl(
                "text",
                {
                    x: (x0 + x1) / 2,
                    y: cy,
                    fill: color,
                    "font-family": FONT_MONO,
                    "font-size": fs,
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                text
            )
        );
    } else if (x1 + tw + 12 <= plotRight + 32) {
        parent.appendChild(
            svgEl(
                "text",
                {
                    x: x1 + 6,
                    y: cy,
                    fill: color,
                    "font-family": FONT_MONO,
                    "font-size": fs,
                    "font-weight": 600,
                    "text-anchor": "start",
                    "dominant-baseline": "central",
                },
                text
            )
        );
    } else {
        parent.appendChild(
            svgEl(
                "text",
                {
                    x: Math.max(plotX, x0 - 6),
                    y: cy,
                    fill: color,
                    "font-family": FONT_MONO,
                    "font-size": fs,
                    "font-weight": 600,
                    "text-anchor": "end",
                    "dominant-baseline": "central",
                },
                text
            )
        );
    }
}

function renderMergeIntervalsSvg(snap) {
    const {
        displayIntervals,
        isSorted,
        activeIdx,
        activeRange,
        prevEndBefore,
        curPair,
        overlapKind,
        result,
        flushedJustNow,
        phase,
        badgeText,
        badgeTone,
        badgeIcon,
        actionLabel,
        actionTone,
        formulaText,
        narrationSub,
        domainMin,
        domainMax,
    } = snap;

    const n = displayIntervals.length;
    const W = 920;
    const cardX = 32;
    const cardW = W - 64;

    // Compact row pitch scaling up to n = 16
    const laneH = n <= 4 ? 30 : n <= 8 ? 24 : n <= 12 ? 20 : 17;
    const barH = n <= 4 ? 18 : n <= 8 ? 15 : n <= 12 ? 13 : 11;
    const laneGap = n <= 8 ? 4 : 3;

    const topY = 58;
    const axisY = topY + 52;
    const barsStartY = axisY + 18;
    const barsTotalH = n === 0 ? 44 : n * laneH + Math.max(0, n - 1) * laneGap;
    const topH = (barsStartY - topY) + barsTotalH + 16;

    const narY = topY + topH + 12;
    const narH = 72;

    const outY = narY + narH + 12;
    const outH = 116;

    const totalH = outY + outH + 20;
    const svg = createAtelierCanvas(W, totalH, `Merge Intervals: ${badgeText}`);

    drawAtelierHeader(svg, {
        title: "",
        subtitle: "",
        badgeText,
        badgeTone,
        badgeIcon,
        width: W,
    });

    // Shared coordinate projection
    const plotX = 112;
    const plotW = 736;
    const plotRight = plotX + plotW;
    const rawSpan = domainMax - domainMin;
    const domLo = rawSpan === 0 ? domainMin - 1 : domainMin;
    const domHi = rawSpan === 0 ? domainMax + 1 : domainMax;
    const domSpan = domHi - domLo;
    const xOf = (val) => plotX + ((val - domLo) / domSpan) * plotW;
    const ticks = computeNiceTicks(domLo, domHi, 10);

    // 1. Top Card: Numeric Timeline Axis & Proportional Interval Bars
    drawCard(svg, cardX, topY, cardW, topH);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: cardX + 18,
                y: topY + 20,
                fill: PALETTE.text,
                "font-family": FONT_MONO,
                "font-size": 14,
                "font-weight": 700,
                "dominant-baseline": "central",
            },
            "intervals"
        )
    );
    drawPill(svg, cardX + 146, topY + 20, isSorted ? 76 : 88, 20, isSorted ? "SORTED" : "UNSORTED", {
        fill: isSorted ? PALETTE.tealBg : PALETTE.indigoBg,
        border: isSorted ? PALETTE.teal : PALETTE.indigo,
        fg: isSorted ? PALETTE.tealBright : PALETTE.indigo,
        fontFamily: FONT_MONO,
        fontSize: 9.5,
        fontWeight: 700,
    });

    const spanLabel = `n = ${n}  |  [${domainMin} .. ${domainMax}]`;
    const spanW = Math.max(126, Math.ceil(estTextWidth(spanLabel, 10.5, true) + 22));
    drawPill(svg, cardX + cardW - 18 - spanW / 2, topY + 20, spanW, 22, spanLabel, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
        fontWeight: 600,
    });

    // Gridlines + Timeline Axis
    svg.appendChild(
        svgEl("line", {
            x1: plotX,
            y1: axisY,
            x2: plotRight,
            y2: axisY,
            stroke: PALETTE.borderStrong,
            "stroke-width": 1.6,
        })
    );
    for (const tv of ticks) {
        const tx = xOf(tv);
        svg.appendChild(
            svgEl("line", {
                x1: tx,
                y1: axisY - 4,
                x2: tx,
                y2: barsStartY + barsTotalH,
                stroke: "#1c2836",
                "stroke-width": 1,
                "stroke-dasharray": "3 3",
            })
        );
        svg.appendChild(
            svgEl("line", {
                x1: tx,
                y1: axisY - 4,
                x2: tx,
                y2: axisY + 4,
                stroke: PALETTE.borderStrong,
                "stroke-width": 1.4,
            })
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: tx,
                    y: axisY - 11,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 9.8,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                String(tv)
            )
        );
    }

    // Overlap / Disjoint check zone band across the bars
    if (curPair !== null && prevEndBefore !== null && overlapKind) {
        const zA = xOf(curPair[0]);
        const zB = xOf(prevEndBefore);
        const zLeft = Math.min(zA, zB);
        const zRight = Math.max(zA, zB);
        const zW = Math.max(3, zRight - zLeft);

        const isOverlap = overlapKind === "overlap" || overlapKind === "touch";
        const zFill = isOverlap ? PALETTE.emeraldGlow : PALETTE.crimsonGlow;
        const zStroke = isOverlap ? PALETTE.emerald : PALETTE.crimson;

        svg.appendChild(
            svgEl("rect", {
                x: zLeft,
                y: axisY + 2,
                width: zW,
                height: barsTotalH + 16,
                fill: zFill,
                opacity: overlapKind === "touch" ? 0.55 : 0.34,
            })
        );
        svg.appendChild(
            svgEl("line", {
                x1: zA,
                y1: axisY + 2,
                x2: zA,
                y2: barsStartY + barsTotalH + 2,
                stroke: zStroke,
                "stroke-width": 1.5,
                "stroke-dasharray": "4 3",
            })
        );
        svg.appendChild(
            svgEl("line", {
                x1: zB,
                y1: axisY + 2,
                x2: zB,
                y2: barsStartY + barsTotalH + 2,
                stroke: zStroke,
                "stroke-width": 1.5,
                "stroke-dasharray": "4 3",
            })
        );

        const zoneTag = overlapKind === "touch" ? "touch" : overlapKind === "overlap" ? "overlap" : "gap";
        drawPill(svg, (zLeft + zRight) / 2, axisY + 10, Math.max(46, estTextWidth(zoneTag, 8.5, true) + 14), 14, zoneTag, {
            fill: isOverlap ? PALETTE.emeraldBg : PALETTE.crimsonBg,
            border: zStroke,
            fg: isOverlap ? PALETTE.emerald : PALETTE.crimsonBright,
            fontFamily: FONT_MONO,
            fontSize: 8.5,
            fontWeight: 700,
            strokeWidth: 1.0,
        });
    }

    // Active range bracket indicator during sweep (shows `prev [start, end]` span at top of bars)
    if (activeRange && phase !== "unsorted" && phase !== "done" && prevEndBefore !== null && curPair !== null) {
        const px0 = xOf(activeRange[0]);
        const px1 = xOf(prevEndBefore);
        svg.appendChild(
            svgEl("line", {
                x1: px0,
                y1: barsStartY - 3,
                x2: Math.max(px0 + 4, px1),
                y2: barsStartY - 3,
                stroke: PALETTE.brass,
                "stroke-width": 2.2,
                "stroke-linecap": "round",
            })
        );
    }

    // Draw each interval bar
    if (n === 0) {
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: cardX + cardW / 2,
                    y: barsStartY + 22,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 12,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                "No intervals provided"
            )
        );
    } else {
        for (let i = 0; i < n; i += 1) {
            const pair = displayIntervals[i];
            const ly = barsStartY + i * (laneH + laneGap);
            const barY = ly + (laneH - barH) / 2;
            const cy = ly + laneH / 2;
            const isCur = activeIdx === i;
            const isPast = activeIdx !== null && i < activeIdx;
            const isDoneAll = phase === "done";

            // Subtle lane backdrop for active row
            if (isCur) {
                svg.appendChild(
                    svgEl("rect", {
                        x: cardX + 12,
                        y: ly,
                        width: cardW - 24,
                        height: laneH,
                        rx: 6,
                        fill: overlapKind === "disjoint" ? PALETTE.crimsonBg : PALETTE.brassBg,
                        opacity: 0.35,
                    })
                );
            }

            // Left index label
            const rowLbl = isCur ? `cur #${i}` : `#${i}`;
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: plotX - 16,
                        y: cy,
                        fill: isCur
                            ? overlapKind === "disjoint"
                                ? PALETTE.crimsonBright
                                : PALETTE.brassBright
                            : isPast || isDoneAll
                              ? PALETTE.textSubtle
                              : PALETTE.textMuted,
                        "font-family": FONT_MONO,
                        "font-size": isCur ? 10.2 : 9.6,
                        "font-weight": isCur ? 700 : 600,
                        "text-anchor": "end",
                        "dominant-baseline": "central",
                    },
                    rowLbl
                )
            );

            // Interval bar geometry (ensure zero-length point intervals are clearly visible)
            const rawX0 = xOf(pair[0]);
            const rawX1 = xOf(pair[1]);
            const isPoint = pair[0] === pair[1];
            const x0 = isPoint ? rawX0 - 5 : rawX0;
            const x1 = isPoint ? rawX1 + 5 : Math.max(rawX0 + 6, rawX1);
            const barW = x1 - x0;

            let fill = PALETTE.indigoBg;
            let border = PALETTE.indigo;
            let fg = PALETTE.text;
            let bw = 1.3;
            let glow = null;
            let opacity = 1.0;

            if (isDoneAll) {
                fill = PALETTE.cardInner;
                border = PALETTE.borderStrong;
                fg = PALETTE.textSubtle;
                opacity = 0.68;
            } else if (phase === "unsorted") {
                fill = PALETTE.indigoBg;
                border = PALETTE.indigo;
                fg = PALETTE.text;
            } else if (isCur) {
                if (overlapKind === "overlap" || overlapKind === "touch") {
                    fill = PALETTE.emeraldBg;
                    border = PALETTE.emerald;
                    fg = PALETTE.emerald;
                    glow = PALETTE.emeraldGlow;
                    bw = 2.0;
                } else if (overlapKind === "disjoint") {
                    fill = PALETTE.crimsonBg;
                    border = PALETTE.crimson;
                    fg = PALETTE.crimsonBright;
                    glow = PALETTE.crimsonGlow;
                    bw = 2.0;
                } else {
                    fill = PALETTE.brassBg;
                    border = PALETTE.brass;
                    fg = PALETTE.brassBright;
                    glow = PALETTE.brassGlow;
                    bw = 2.0;
                }
            } else if (isPast) {
                fill = PALETTE.cardInner;
                border = PALETTE.border;
                fg = PALETTE.textSubtle;
                opacity = 0.72;
            } else {
                fill = PALETTE.cardInner;
                border = PALETTE.borderStrong;
                fg = PALETTE.textMuted;
            }

            if (glow) {
                svg.appendChild(
                    svgEl("rect", {
                        x: x0 - 2.5,
                        y: barY - 2.5,
                        width: barW + 5,
                        height: barH + 5,
                        rx: barH / 2 + 2,
                        fill: "none",
                        stroke: glow,
                        "stroke-width": 3,
                    })
                );
            }

            svg.appendChild(
                svgEl("rect", {
                    x: x0,
                    y: barY,
                    width: barW,
                    height: barH,
                    rx: barH / 2,
                    fill,
                    stroke: border,
                    "stroke-width": bw,
                    opacity,
                })
            );

            drawBarLabel(svg, x0, x1, cy, fmt(pair), fg, plotX, plotRight, barH);
        }
    }

    // 2. Middle Card: Step Narration & `cur[0] <= prev[1]` Comparison
    const actTone = TONES[actionTone] || TONES.neutral;
    drawCard(svg, cardX, narY, cardW, narH, actTone.border, phase === "done" ? 1.7 : 1.4);

    const actW = Math.max(108, Math.min(138, Math.ceil(estTextWidth(actionLabel, 10, false) + 22)));
    drawPill(svg, cardX + 18 + actW / 2, narY + 24, actW, 24, actionLabel, {
        fill: actTone.fill,
        border: actTone.border,
        fg: actTone.fg,
        fontFamily: FONT_UI,
        fontSize: 10,
        fontWeight: 700,
        letterSpacing: "0.05em",
    });

    const fX = cardX + 18 + actW + 16;
    const fMaxW = cardX + cardW - 22 - fX;
    svg.appendChild(
        svgEl(
            "text",
            {
                x: fX,
                y: narY + 24,
                fill: PALETTE.text,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(formulaText, fMaxW, 12.6, 9.4, true),
                "font-weight": 700,
                "dominant-baseline": "central",
            },
            formulaText
        )
    );

    svg.appendChild(
        svgEl(
            "text",
            {
                x: cardX + 20,
                y: narY + 53,
                fill: PALETTE.textMuted,
                "font-family": FONT_UI,
                "font-size": fitFontSize(narrationSub, 520, 10.8, 8.8, false),
                "dominant-baseline": "central",
            },
            narrationSub
        )
    );

    // Right status pills in narration card
    const countVal = phase === "done" ? result.length : result.length + (activeRange ? 1 : 0);
    const statText = phase === "done" ? `final count = ${result.length}` : `result.size() = ${result.length}`;
    const statW = Math.max(122, Math.ceil(estTextWidth(statText, 10, true) + 20));
    drawPill(svg, cardX + cardW - 18 - statW / 2, narY + 53, statW, 20, statText, {
        fill: phase === "done" ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: phase === "done" ? PALETTE.emerald : PALETTE.borderStrong,
        fg: phase === "done" ? PALETTE.emerald : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10,
        fontWeight: 700,
    });
    if (activeRange && phase !== "done") {
        const prevTxt = `prev = ${fmt(activeRange)}`;
        const prevW = Math.max(108, Math.ceil(estTextWidth(prevTxt, 10, true) + 18));
        drawPill(svg, cardX + cardW - 18 - statW - 10 - prevW / 2, narY + 53, prevW, 20, prevTxt, {
            fill: PALETTE.brassBg,
            border: PALETTE.brass,
            fg: PALETTE.brassBright,
            fontFamily: FONT_MONO,
            fontSize: 10,
            fontWeight: 700,
        });
    } else if (phase === "done") {
        const redTxt = `${n} -> ${countVal}`;
        const redW = Math.max(76, Math.ceil(estTextWidth(redTxt, 10, true) + 18));
        drawPill(svg, cardX + cardW - 18 - statW - 10 - redW / 2, narY + 53, redW, 20, redTxt, {
            fill: PALETTE.tealBg,
            border: PALETTE.teal,
            fg: PALETTE.tealBright,
            fontFamily: FONT_MONO,
            fontSize: 10,
            fontWeight: 700,
        });
    }

    // 3. Bottom Card: Aligned `merged` Output Lane
    const outBorder = phase === "done" ? PALETTE.emerald : PALETTE.border;
    drawCard(svg, cardX, outY, cardW, outH, outBorder, phase === "done" ? 1.8 : 1.4);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: cardX + 18,
                y: outY + 20,
                fill: PALETTE.text,
                "font-family": FONT_MONO,
                "font-size": 13.5,
                "font-weight": 700,
                "dominant-baseline": "central",
            },
            phase === "done" ? "merged result" : "merged (result + active)"
        )
    );

    const legendX = cardX + cardW - 18;
    if (phase !== "done") {
        drawPill(svg, legendX - 46, outY + 20, 92, 18, "ACTIVE [s,e]", {
            fill: PALETTE.brassBg,
            border: PALETTE.brass,
            fg: PALETTE.brassBright,
            fontFamily: FONT_MONO,
            fontSize: 8.8,
            fontWeight: 700,
        });
        drawPill(svg, legendX - 146, outY + 20, 88, 18, "FLUSHED", {
            fill: PALETTE.emeraldBg,
            border: PALETTE.emerald,
            fg: PALETTE.emerald,
            fontFamily: FONT_MONO,
            fontSize: 8.8,
            fontWeight: 700,
        });
    } else {
        drawPill(svg, legendX - 64, outY + 20, 128, 18, `${result.length} MERGED INTERVAL${result.length === 1 ? "" : "S"}`, {
            fill: PALETTE.emeraldBg,
            border: PALETTE.emerald,
            fg: PALETTE.emerald,
            fontFamily: FONT_MONO,
            fontSize: 8.8,
            fontWeight: 700,
        });
    }

    const trackY = outY + 58;
    const mBarH = 22;
    const mBarY = trackY - mBarH / 2;

    // Matching gridlines + baseline
    svg.appendChild(
        svgEl("line", {
            x1: plotX,
            y1: trackY,
            x2: plotRight,
            y2: trackY,
            stroke: PALETTE.borderStrong,
            "stroke-width": 1.4,
            "stroke-dasharray": "4 3",
        })
    );
    for (const tv of ticks) {
        const tx = xOf(tv);
        svg.appendChild(
            svgEl("line", {
                x1: tx,
                y1: outY + 34,
                x2: tx,
                y2: outY + 80,
                stroke: "#1c2836",
                "stroke-width": 1,
                "stroke-dasharray": "3 3",
            })
        );
    }

    svg.appendChild(
        svgEl(
            "text",
            {
                x: plotX - 16,
                y: trackY,
                fill: PALETTE.textMuted,
                "font-family": FONT_MONO,
                "font-size": 10,
                "font-weight": 700,
                "text-anchor": "end",
                "dominant-baseline": "central",
            },
            "merged"
        )
    );

    // Flushed intervals in `result`
    for (let rIdx = 0; rIdx < result.length; rIdx += 1) {
        const pair = result[rIdx];
        const isJustFlushed = flushedJustNow && rIdx === result.length - 1;
        const isPoint = pair[0] === pair[1];
        const x0 = isPoint ? xOf(pair[0]) - 5 : xOf(pair[0]);
        const x1 = isPoint ? xOf(pair[1]) + 5 : Math.max(xOf(pair[0]) + 8, xOf(pair[1]));
        const barW = x1 - x0;

        if (isJustFlushed || phase === "done") {
            svg.appendChild(
                svgEl("rect", {
                    x: x0 - 2.5,
                    y: mBarY - 2.5,
                    width: barW + 5,
                    height: mBarH + 5,
                    rx: 8,
                    fill: "none",
                    stroke: PALETTE.emeraldGlow,
                    "stroke-width": 3,
                })
            );
        }

        svg.appendChild(
            svgEl("rect", {
                x: x0,
                y: mBarY,
                width: barW,
                height: mBarH,
                rx: 6,
                fill: PALETTE.emeraldBg,
                stroke: PALETTE.emerald,
                "stroke-width": isJustFlushed ? 2.2 : 1.7,
            })
        );
        drawBarLabel(svg, x0, x1, trackY, fmt(pair), PALETTE.emerald, plotX, plotRight, mBarH);
    }

    // Active interval bar (with extension highlight on merge!)
    if (activeRange && phase !== "done") {
        const isExtended = (overlapKind === "overlap" || overlapKind === "touch") && prevEndBefore !== null && activeRange[1] > prevEndBefore;
        const isPoint = activeRange[0] === activeRange[1];
        const x0 = isPoint ? xOf(activeRange[0]) - 5 : xOf(activeRange[0]);
        const x1 = isPoint ? xOf(activeRange[1]) + 5 : Math.max(xOf(activeRange[0]) + 8, xOf(activeRange[1]));
        const barW = x1 - x0;

        svg.appendChild(
            svgEl("rect", {
                x: x0 - 3,
                y: mBarY - 3,
                width: barW + 6,
                height: mBarH + 6,
                rx: 8,
                fill: "none",
                stroke: isExtended ? PALETTE.emeraldGlow : PALETTE.brassGlow,
                "stroke-width": 3.2,
            })
        );

        svg.appendChild(
            svgEl("rect", {
                x: x0,
                y: mBarY,
                width: barW,
                height: mBarH,
                rx: 6,
                fill: PALETTE.brassBg,
                stroke: PALETTE.brass,
                "stroke-width": 2.0,
            })
        );

        // Highlight newly extended segment in emerald overlay
        if (isExtended) {
            const extX0 = Math.max(x0, xOf(prevEndBefore));
            const extW = Math.max(4, x1 - extX0);
            svg.appendChild(
                svgEl("rect", {
                    x: extX0,
                    y: mBarY,
                    width: extW,
                    height: mBarH,
                    rx: 5,
                    fill: PALETTE.emeraldBg,
                    stroke: PALETTE.emerald,
                    "stroke-width": 1.8,
                })
            );
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: extX0 + extW / 2,
                        y: mBarY - 8,
                        fill: PALETTE.emerald,
                        "font-family": FONT_MONO,
                        "font-size": 8.8,
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    `+${activeRange[1] - prevEndBefore}`
                )
            );
        } else if (overlapKind === "overlap" && prevEndBefore !== null && activeRange[1] === prevEndBefore) {
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: (x0 + x1) / 2,
                        y: mBarY - 8,
                        fill: PALETTE.tealBright,
                        "font-family": FONT_MONO,
                        "font-size": 8.8,
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    "absorbed"
                )
            );
        }

        drawBarLabel(svg, x0, x1, trackY, fmt(activeRange), PALETTE.brassBright, plotX, plotRight, mBarH);
    }

    // Output literal summary line
    const outLiteral =
        result.length === 0 && !activeRange
            ? "result = { }"
            : phase === "done"
              ? `result = { ${result.map(fmt).join(", ")} }`
              : `flushed = { ${result.map(fmt).join(", ")} }${result.length > 0 ? "  ·  " : ""}active = ${fmt(activeRange)}`;
    svg.appendChild(
        svgEl(
            "text",
            {
                x: cardX + 20,
                y: outY + outH - 18,
                fill: phase === "done" ? PALETTE.emerald : PALETTE.textMuted,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(outLiteral, cardW - 40, 11.2, 8.8, true),
                "font-weight": phase === "done" ? 700 : 600,
                "dominant-baseline": "central",
            },
            outLiteral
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
                    host.appendChild(renderMergeIntervalsSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 56,
    title: "56. Merge Intervals — Sort & Sweep",
    subtitle:
        "Sorts `intervals` ascending, tracks the active range `[start, end]`, and flushes `{start, end}` into `result` whenever `intervals[i][0] > end`.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { intervals: "1,3; 2,6; 8,10; 15,18" } },
        { name: "Unsorted Input", input: { intervals: "8,10; 1,3; 15,18; 2,6" } },
        { name: "Touching Endpoints", input: { intervals: "1,4; 4,5" } },
        { name: "Nested Intervals", input: { intervals: "1,10; 2,3; 4,8; 11,12" } },
    ],
    fields: [
        {
            key: "intervals",
            label: "intervals (pairs 'a,b' separated by ';')",
            type: "text",
            placeholder: "1,3; 2,6; 8,10; 15,18",
        },
    ],
    code: [
        "vector<vector<int>> merge(vector<vector<int>>& intervals) {",
        "    vector<vector<int>> result;",
        "    sort(intervals.begin(), intervals.end());",
        "    int start = intervals[0][0], end = intervals[0][1];",
        "    for (int i = 1; i < intervals.size(); ++i) {",
        "        if (intervals[i][0] <= end) {",
        "            end = max(end, intervals[i][1]);",
        "        } else {",
        "            result.push_back({start, end});",
        "            start = intervals[i][0];",
        "            end = intervals[i][1];",
        "        }",
        "    }",
        "    result.push_back({start, end});",
        "    return result;",
        "}",
    ],
    trace(input) {
        const rawIntervals = parseIntervals(input?.intervals, false);
        const domainMin = Math.min(...rawIntervals.map((p) => p[0]));
        const domainMax = Math.max(...rawIntervals.map((p) => p[1]));
        const steps = [];

        steps.push(
            makeStep(
                "Input intervals before sorting",
                `Received \`${rawIntervals.length}\` interval${rawIntervals.length === 1 ? "" : "s"}. Next step sorts by start, then end.`,
                2,
                { n: rawIntervals.length },
                {
                    displayIntervals: rawIntervals.map((p) => [p[0], p[1]]),
                    isSorted: false,
                    activeIdx: null,
                    activeRange: null,
                    prevEndBefore: null,
                    curPair: null,
                    overlapKind: null,
                    result: [],
                    flushedJustNow: false,
                    phase: "unsorted",
                    badgeText: "UNSORTED INPUT",
                    badgeTone: "indigo",
                    badgeIcon: null,
                    actionLabel: "UNSORTED",
                    actionTone: "indigo",
                    formulaText: "sort(intervals.begin(), intervals.end())  // by start, then end",
                    narrationSub: `Received ${rawIntervals.length} interval${rawIntervals.length === 1 ? "" : "s"}; sorting brings overlapping candidates adjacent.`,
                    domainMin,
                    domainMax,
                }
            )
        );

        const intervals = rawIntervals.map((p) => [p[0], p[1]]);
        intervals.sort((a, b) => (a[0] !== b[0] ? a[0] - b[0] : a[1] - b[1]));

        let start = intervals[0][0];
        let end = intervals[0][1];
        const result = [];

        steps.push(
            makeStep(
                `Sorted — initialize active [${start}, ${end}]`,
                `After sorting, seed \`start = ${start}\` and \`end = ${end}\` from \`intervals[0]\`.`,
                3,
                { start, end, i: 0, "result.size()": 0 },
                {
                    displayIntervals: intervals,
                    isSorted: true,
                    activeIdx: 0,
                    activeRange: [start, end],
                    prevEndBefore: null,
                    curPair: null,
                    overlapKind: null,
                    result: [],
                    flushedJustNow: false,
                    phase: "init",
                    badgeText: `INIT ${fmt([start, end])}`,
                    badgeTone: "brass",
                    badgeIcon: "right",
                    actionLabel: "SORT & INIT",
                    actionTone: "brass",
                    formulaText: `start = ${start}, end = ${end}  // seed prev from intervals[0]`,
                    narrationSub: "Sorted ascending by start then end. Sweep remaining intervals i = 1 .. n - 1.",
                    domainMin,
                    domainMax,
                }
            )
        );

        for (let i = 1; i < intervals.length; i += 1) {
            const cur = intervals[i];
            if (cur[0] <= end) {
                const prevEnd = end;
                const isTouch = cur[0] === prevEnd;
                end = Math.max(end, cur[1]);
                const extended = end > prevEnd;
                steps.push(
                    makeStep(
                        `Overlap at i = ${i}: merge ${fmt(cur)} into [${start}, ${end}]`,
                        `\`${cur[0]} <= ${prevEnd}\`, so extend \`end = max(${prevEnd}, ${cur[1]}) = ${end}\`.`,
                        6,
                        { i, cur: fmt(cur), start, end },
                        {
                            displayIntervals: intervals,
                            isSorted: true,
                            activeIdx: i,
                            activeRange: [start, end],
                            prevEndBefore: prevEnd,
                            curPair: cur,
                            overlapKind: isTouch ? "touch" : "overlap",
                            result: result.map((p) => [p[0], p[1]]),
                            flushedJustNow: false,
                            phase: "merge",
                            badgeText: isTouch ? `TOUCH MERGE i=${i}` : `MERGE i=${i}`,
                            badgeTone: "emerald",
                            badgeIcon: "check",
                            actionLabel: isTouch ? "TOUCH MERGE" : "EXTEND MERGE",
                            actionTone: "emerald",
                            formulaText: `cur[0] <= prev[1]  :  ${cur[0]} <= ${prevEnd} (true)  ->  end = max(${prevEnd}, ${cur[1]}) = ${end}`,
                            narrationSub: extended
                                ? `Extended active end from ${prevEnd} to ${end} (+${end - prevEnd}).`
                                : `${fmt(cur)} lies completely inside [${start}, ${end}]; active bar unchanged.`,
                            domainMin,
                            domainMax,
                        }
                    )
                );
            } else {
                const flushed = [start, end];
                result.push(flushed);
                start = cur[0];
                end = cur[1];
                steps.push(
                    makeStep(
                        `Disjoint at i = ${i}: flush ${fmt(flushed)}, reset to ${fmt(cur)}`,
                        `\`${cur[0]} > ${flushed[1]}\`, so push \`${fmt(flushed)}\` into \`result\` and start a new active range \`${fmt(cur)}\`.`,
                        8,
                        { i, flushed: fmt(flushed), start, end },
                        {
                            displayIntervals: intervals,
                            isSorted: true,
                            activeIdx: i,
                            activeRange: [start, end],
                            prevEndBefore: flushed[1],
                            curPair: cur,
                            overlapKind: "disjoint",
                            result: result.map((p) => [p[0], p[1]]),
                            flushedJustNow: true,
                            phase: "flush",
                            badgeText: `FLUSH ${fmt(flushed)}`,
                            badgeTone: "crimson",
                            badgeIcon: "right",
                            actionLabel: "FLUSH & RESET",
                            actionTone: "crimson",
                            formulaText: `cur[0] <= prev[1]  :  ${cur[0]} <= ${flushed[1]} (false)  ->  flush ${fmt(flushed)}, prev = ${fmt(cur)}`,
                            narrationSub: `Gap of ${cur[0] - flushed[1]} between ${flushed[1]} and ${cur[0]}; appended ${fmt(flushed)} to merged lane.`,
                            domainMin,
                            domainMax,
                        }
                    )
                );
            }
        }

        result.push([start, end]);
        steps.push(
            makeStep(
                `Flush final interval ${fmt([start, end])} & return`,
                `Loop finished; append remaining active interval \`${fmt([start, end])}\` to produce \`${result.length}\` merged interval${result.length === 1 ? "" : "s"}.`,
                13,
                { "result.size()": result.length },
                {
                    displayIntervals: intervals,
                    isSorted: true,
                    activeIdx: null,
                    activeRange: null,
                    prevEndBefore: null,
                    curPair: null,
                    overlapKind: null,
                    result: result.map((p) => [p[0], p[1]]),
                    flushedJustNow: true,
                    phase: "done",
                    badgeText: `COMPLETE (${result.length})`,
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    actionLabel: "COMPLETE",
                    actionTone: "emerald",
                    formulaText: `result.push_back(${fmt([start, end])})  ->  return result (count = ${result.length})`,
                    narrationSub: `Reduced ${intervals.length} input interval${intervals.length === 1 ? "" : "s"} to ${result.length} disjoint merged interval${result.length === 1 ? "" : "s"}.`,
                    domainMin,
                    domainMax,
                }
            )
        );

        Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
