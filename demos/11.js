/**
 * Interactive obsidian atelier SVG visualization for LeetCode #11: Container With Most Water.
 * Grounded strictly in `0/11. Container With Most Water.md`:
 *   - int left = 0, right = height.size() - 1, bestArea = 0;
 *   - while (left < right): compute min(height[left], height[right]) * (right - left)
 *   - update bestArea, then move only the shorter wall inward (++left or --right).
 *   - return bestArea.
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
    nextSvgUid,
    svgEl,
} from "../site/atelier_svg.js";

function formatNum(n) {
    return Number(n).toLocaleString("en-US");
}

function resolvePointerX(leftRaw, rightRaw, leftW, rightW, minX, maxX) {
    let lx = Math.max(minX + leftW / 2, Math.min(maxX - leftW / 2, leftRaw));
    let rx = Math.max(minX + rightW / 2, Math.min(maxX - rightW / 2, rightRaw));
    const minSep = leftW / 2 + rightW / 2 + 10;
    if (rx - lx < minSep) {
        const mid = (lx + rx) / 2;
        lx = mid - minSep / 2;
        rx = mid + minSep / 2;
        if (lx < minX + leftW / 2) {
            lx = minX + leftW / 2;
            rx = lx + minSep;
        }
        if (rx > maxX - rightW / 2) {
            rx = maxX - rightW / 2;
            lx = rx - minSep;
        }
    }
    return { lx, rx };
}

function drawLegendSwatch(svg, x, y, color, label, dashed = false) {
    if (dashed) {
        svg.appendChild(
            svgEl("rect", {
                x,
                y: y - 5,
                width: 12,
                height: 10,
                rx: 2,
                fill: "none",
                stroke: color,
                "stroke-width": 1.4,
                "stroke-dasharray": "3 2",
            })
        );
    } else {
        svg.appendChild(svgEl("rect", { x, y: y - 5, width: 10, height: 10, rx: 2.5, fill: color }));
    }
    svg.appendChild(
        svgEl(
            "text",
            {
                x: x + (dashed ? 16 : 14),
                y,
                fill: PALETTE.textSubtle,
                "font-family": FONT_UI,
                "font-size": 10.2,
                "font-weight": 600,
                "dominant-baseline": "central",
            },
            label
        )
    );
    return x + (dashed ? 16 : 14) + estTextWidth(label, 10.2, false) + 14;
}

function renderContainerSvg(snap) {
    const {
        height,
        left,
        right,
        bestLeft,
        bestRight,
        bestArea,
        bestMinH,
        curArea,
        curMinH,
        width,
        improved,
        leftIsShorter,
        phase,
        badgeText,
        badgeTone,
        badgeIcon,
    } = snap;

    const W = 920;
    const chartY = 58;
    const chartH = 314;
    const cmpY = chartY + chartH + 12;
    const cmpH = 88;
    const metricsY = cmpY + cmpH + 12;
    const metricsH = 68;
    const totalH = metricsY + metricsH + 20;

    const svg = createAtelierCanvas(W, totalH, `Container With Most Water: ${badgeText}`);

    // Local translucent water gradients scoped by unique ID
    const uid = nextSvgUid();
    const defs = svg.querySelector("defs") || svg.appendChild(svgEl("defs"));

    const addGrad = (id, cTop, oTop, cBot, oBot) => {
        const g = svgEl("linearGradient", { id, x1: "0%", y1: "0%", x2: "0%", y2: "100%" });
        g.appendChild(svgEl("stop", { offset: "0%", "stop-color": cTop, "stop-opacity": oTop }));
        g.appendChild(svgEl("stop", { offset: "100%", "stop-color": cBot, "stop-opacity": oBot }));
        defs.appendChild(g);
    };
    const waterTealId = `c11-teal-${uid}`;
    const waterBestId = `c11-best-${uid}`;
    const waterWinId = `c11-win-${uid}`;
    addGrad(waterTealId, PALETTE.tealBright, "0.30", PALETTE.teal, "0.09");
    addGrad(waterBestId, PALETTE.brassBright, "0.32", PALETTE.teal, "0.12");
    addGrad(waterWinId, PALETTE.emerald, "0.32", PALETTE.teal, "0.12");

    // 1. Header pill (no problem title or subtitle inside SVG)
    drawAtelierHeader(svg, {
        title: "",
        subtitle: "",
        badgeText,
        badgeTone,
        badgeIcon,
        width: W,
    });

    // 2. Elevation & Container Card
    const n = height.length;
    const maxH = Math.max(1, ...height);
    const cardTone = phase === "done" ? PALETTE.emerald : improved ? PALETTE.brass : PALETTE.border;
    drawCard(svg, 32, chartY, 856, chartH, cardTone, phase === "done" || improved ? 1.7 : 1.4);

    // Card top row
    svg.appendChild(
        svgEl(
            "text",
            {
                x: 52,
                y: chartY + 20,
                fill: PALETTE.text,
                "font-family": FONT_MONO,
                "font-size": 14.5,
                "font-weight": 700,
                "dominant-baseline": "central",
            },
            "height"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            {
                x: 112,
                y: chartY + 20,
                fill: PALETTE.textSubtle,
                "font-family": FONT_UI,
                "font-size": 11.5,
                "dominant-baseline": "central",
            },
            `(n = ${n})`
        )
    );

    // Legend on top-right
    let lxCursor = 540;
    lxCursor = drawLegendSwatch(svg, lxCursor, chartY + 20, PALETTE.brass, "left");
    lxCursor = drawLegendSwatch(svg, lxCursor, chartY + 20, PALETTE.teal, "right");
    lxCursor = drawLegendSwatch(svg, lxCursor, chartY + 20, "rgba(77, 184, 172, 0.45)", "water");
    drawLegendSwatch(svg, lxCursor, chartY + 20, PALETTE.brassBright, "bestArea", true);

    // Plot area geometry
    const plotLeft = 82;
    const plotRight = 856;
    const plotW = plotRight - plotLeft;
    const plotTop = chartY + 72;
    const baseY = chartY + 244;
    const plotH = baseY - plotTop;

    const hToY = (h) => baseY - (h / maxH) * plotH;
    const step = plotW / Math.max(1, n);
    const barW = Math.max(10, Math.min(34, step * 0.56));
    const cxOf = (idx) => plotLeft + (idx + 0.5) * step;

    // Subtle horizontal gridlines & Y ticks
    const tickValues = [...new Set([0, Math.round(maxH * 0.5), maxH])];
    for (const tv of tickValues) {
        const gy = hToY(tv);
        svg.appendChild(
            svgEl("line", {
                x1: plotLeft - 4,
                y1: gy,
                x2: plotRight + 4,
                y2: gy,
                stroke: tv === 0 ? PALETTE.borderStrong : PALETTE.border,
                "stroke-width": tv === 0 ? 1.5 : 1,
                "stroke-dasharray": tv === 0 ? null : "4 5",
            })
        );
        const tickStr = formatNum(tv);
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: plotLeft - 11,
                    y: gy,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(tickStr, 38, 10, 8, true),
                    "text-anchor": "end",
                    "dominant-baseline": "central",
                },
                tickStr
            )
        );
    }

    // Best container dashed outline behind active water (when distinct from active container)
    const hasBest = bestLeft >= 0 && bestRight > bestLeft;
    const activeSameAsBest = hasBest && phase !== "done" && left === bestLeft && right === bestRight;
    let deferredBestBadge = null;
    if (hasBest && !activeSameAsBest && phase !== "done") {
        const bx0 = cxOf(bestLeft);
        const bx1 = cxOf(bestRight);
        const byTop = hToY(bestMinH);
        const bh = Math.max(2, baseY - byTop);
        svg.appendChild(
            svgEl("rect", {
                x: bx0,
                y: byTop,
                width: bx1 - bx0,
                height: bh,
                fill: PALETTE.brass,
                "fill-opacity": 0.06,
                stroke: PALETTE.brass,
                "stroke-width": 1.6,
                "stroke-dasharray": "6 4",
                rx: 3,
            })
        );
        const bestBadgeTxt = `BEST ${formatNum(bestArea)}`;
        const bbW = Math.max(76, Math.min(138, estTextWidth(bestBadgeTxt, 9.8, true) + 18));
        const bbCx = Math.max(plotLeft + bbW / 2, Math.min(plotRight - bbW / 2, (bx0 + bx1) / 2));
        const bbCy = Math.max(plotTop - 16, byTop - 12);
        deferredBestBadge = { cx: bbCx, cy: bbCy, w: bbW, text: bestBadgeTxt };
    }

    // Active / final shaded translucent water rectangle between left & right walls
    const spanLeft = phase === "done" ? bestLeft : left;
    const spanRight = phase === "done" ? bestRight : right;
    const spanH = phase === "done" ? bestMinH : curMinH;
    const spanArea = phase === "done" ? bestArea : curArea;

    let activeWaterTopY = baseY;
    let activePillBox = null;

    if (spanLeft >= 0 && spanRight > spanLeft) {
        const x0 = cxOf(spanLeft);
        const x1 = cxOf(spanRight);
        const wy = hToY(spanH);
        const wh = baseY - wy;
        activeWaterTopY = wy;

        const isWin = phase === "done";
        const gradId = isWin ? waterWinId : improved ? waterBestId : waterTealId;
        const strokeCol = isWin ? PALETTE.emerald : improved ? PALETTE.brassBright : PALETTE.tealBright;
        const glowCol = isWin ? PALETTE.emeraldGlow : improved ? PALETTE.brassGlow : PALETTE.tealGlow;

        if (wh > 0) {
            if (isWin || improved) {
                svg.appendChild(
                    svgEl("rect", {
                        x: x0 - 2,
                        y: wy - 2,
                        width: x1 - x0 + 4,
                        height: wh + 2,
                        fill: "none",
                        stroke: glowCol,
                        "stroke-width": 5,
                        rx: 2,
                    })
                );
            }
            svg.appendChild(
                svgEl("rect", {
                    x: x0,
                    y: wy,
                    width: x1 - x0,
                    height: wh,
                    fill: `url(#${gradId})`,
                    stroke: strokeCol,
                    "stroke-width": isWin || improved ? 2 : 1.4,
                    rx: 1,
                })
            );
            // Bright meniscus line on top edge of water
            svg.appendChild(
                svgEl("line", {
                    x1: x0,
                    y1: wy,
                    x2: x1,
                    y2: wy,
                    stroke: strokeCol,
                    "stroke-width": 2.4,
                    "stroke-linecap": "round",
                })
            );
        } else {
            svg.appendChild(
                svgEl("line", {
                    x1: x0,
                    y1: baseY - 1,
                    x2: x1,
                    y2: baseY - 1,
                    stroke: PALETTE.crimsonBright,
                    "stroke-width": 2,
                    "stroke-dasharray": "4 3",
                })
            );
        }

        // Area pill centered inside water (if tall enough) or floating cleanly above waterline
        const areaText = isWin
            ? `MAX ${formatNum(spanArea)}`
            : improved
              ? `NEW BEST ${formatNum(spanArea)}`
              : `${formatNum(spanH)}×${width} = ${formatNum(spanArea)}`;
        const pW = Math.max(88, Math.min(200, Math.ceil(estTextWidth(areaText, 10.6, true) + 22)));
        const pH = 22;
        const pCx = Math.max(plotLeft + pW / 2, Math.min(plotRight - pW / 2, (x0 + x1) / 2));
        const pCy = wh >= 38 ? wy + wh / 2 : Math.max(plotTop - 16, wy - 16);

        activePillBox = { cx: pCx, cy: pCy, w: pW, h: pH };
        if (deferredBestBadge) {
            const clashX = Math.abs(deferredBestBadge.cx - pCx) < (deferredBestBadge.w + pW) / 2 + 6;
            const clashY = Math.abs(deferredBestBadge.cy - pCy) < 22;
            const badgeCy = clashX && clashY ? Math.max(chartY + 42, deferredBestBadge.cy - 22) : deferredBestBadge.cy;
            drawPill(svg, deferredBestBadge.cx, badgeCy, deferredBestBadge.w, 19, deferredBestBadge.text, {
                fill: PALETTE.brassBg,
                border: PALETTE.brass,
                fg: PALETTE.brassBright,
                fontFamily: FONT_MONO,
                fontSize: 9.8,
                fontWeight: 700,
                dashed: "3 2",
            });
        }
        drawPill(svg, pCx, pCy, pW, pH, areaText, {
            fill: isWin ? PALETTE.emeraldBg : improved ? PALETTE.brassBg : PALETTE.tealBg,
            border: strokeCol,
            fg: isWin ? PALETTE.emerald : improved ? PALETTE.brassBright : PALETTE.tealBright,
            fontFamily: FONT_MONO,
            fontSize: 10.6,
            fontWeight: 700,
            icon: isWin || improved ? "check" : null,
            iconScale: 0.78,
        });

        // Subtle width span bracket just above the baseline or waterline when init/step
        if (phase !== "init" && x1 - x0 >= 44) {
            const bracketY = wy > plotTop + 26 && !activePillBox ? wy - 14 : baseY - 11;
            if (wh < 42 || wh >= 68) {
                const labelTxt = `w = ${spanRight - spanLeft}`;
                const bW = estTextWidth(labelTxt, 9.2, true) + 10;
                const midX = (x0 + x1) / 2;
                if (x1 - x0 > bW + 18) {
                    svg.appendChild(
                        svgEl("line", { x1: x0 + 6, y1: bracketY, x2: midX - bW / 2 - 2, y2: bracketY, stroke: strokeCol, "stroke-width": 1, "stroke-opacity": 0.65 })
                    );
                    svg.appendChild(
                        svgEl("line", { x1: midX + bW / 2 + 2, y1: bracketY, x2: x1 - 6, y2: bracketY, stroke: strokeCol, "stroke-width": 1, "stroke-opacity": 0.65 })
                    );
                    svg.appendChild(
                        svgEl(
                            "text",
                            {
                                x: midX,
                                y: bracketY,
                                fill: strokeCol,
                                "font-family": FONT_MONO,
                                "font-size": 9.2,
                                "font-weight": 600,
                                "text-anchor": "middle",
                                "dominant-baseline": "central",
                            },
                            labelTxt
                        )
                    );
                }
            }
        }
    }

    // Elevation Bars
    for (let idx = 0; idx < n; idx += 1) {
        const val = height[idx];
        const cx = cxOf(idx);
        const bh = Math.max(val === 0 ? 3 : 6, (val / maxH) * plotH);
        const bx = cx - barW / 2;
        const by = baseY - bh;

        const isWinWall = phase === "done" && (idx === bestLeft || idx === bestRight);
        const isLeftWall = phase !== "done" && idx === left;
        const isRightWall = phase !== "done" && idx === right;
        const isBestWall = hasBest && (idx === bestLeft || idx === bestRight);
        const isOutside = phase === "done" ? !isWinWall : idx < left || idx > right;

        let fill = "#233040";
        let stroke = PALETTE.borderStrong;
        let sw = 1.2;
        let valColor = PALETTE.textMuted;

        if (isWinWall) {
            svg.appendChild(svgEl("rect", { x: bx - 3, y: by - 3, width: barW + 6, height: bh + 3, rx: 6, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 3.5 }));
            fill = PALETTE.emeraldBg;
            stroke = PALETTE.emerald;
            sw = 2.2;
            valColor = PALETTE.emerald;
        } else if (isLeftWall) {
            svg.appendChild(svgEl("rect", { x: bx - 3, y: by - 3, width: barW + 6, height: bh + 3, rx: 6, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 3.5 }));
            fill = PALETTE.brassBg;
            stroke = PALETTE.brassBright;
            sw = 2.1;
            valColor = PALETTE.brassBright;
        } else if (isRightWall) {
            svg.appendChild(svgEl("rect", { x: bx - 3, y: by - 3, width: barW + 6, height: bh + 3, rx: 6, fill: "none", stroke: PALETTE.tealGlow, "stroke-width": 3.5 }));
            fill = PALETTE.tealBg;
            stroke = PALETTE.tealBright;
            sw = 2.1;
            valColor = PALETTE.tealBright;
        } else if (isBestWall) {
            fill = "#2a2319";
            stroke = PALETTE.brass;
            sw = 1.5;
            valColor = PALETTE.brassBright;
        } else if (isOutside) {
            fill = "#141d27";
            stroke = "#202c3b";
            sw = 1;
            valColor = PALETTE.textSubtle;
        }

        svg.appendChild(
            svgEl("rect", {
                x: bx,
                y: by,
                width: barW,
                height: bh,
                rx: Math.min(4, barW / 4),
                fill,
                stroke,
                "stroke-width": sw,
            })
        );

        // Bar height value label right above cap (avoid colliding with activePillBox)
        const valStr = formatNum(val);
        let labelY = by - 9;
        if (activePillBox) {
            const overlapsX = Math.abs(cx - activePillBox.cx) < activePillBox.w / 2 + 12;
            const overlapsY = Math.abs(labelY - activePillBox.cy) < activePillBox.h / 2 + 7;
            if (overlapsX && overlapsY) {
                labelY = bh >= 24 ? by + 13 : by - 22;
            }
        }
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: cx,
                    y: Math.max(chartY + 42, labelY),
                    fill: valColor,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(valStr, Math.max(18, step - 4), 10.5, 7.6, true),
                    "font-weight": isLeftWall || isRightWall || isWinWall ? 700 : 600,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                valStr
            )
        );

        // Index label below baseline
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: cx,
                    y: baseY + 14,
                    fill: isWinWall ? PALETTE.emerald : isLeftWall ? PALETTE.brassBright : isRightWall ? PALETTE.tealBright : PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": n <= 14 ? 10.2 : 9,
                    "font-weight": isLeftWall || isRightWall || isWinWall ? 700 : 500,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                String(idx)
            )
        );
    }

    // Re-draw horizontal dashed waterline ticks gently over bars only when needed
    if (phase === "check" && activeWaterTopY < baseY) {
        svg.appendChild(
            svgEl("circle", { cx: cxOf(left), cy: activeWaterTopY, r: 3.4, fill: improved ? PALETTE.brassBright : PALETTE.tealBright })
        );
        svg.appendChild(
            svgEl("circle", { cx: cxOf(right), cy: activeWaterTopY, r: 3.4, fill: improved ? PALETTE.brassBright : PALETTE.tealBright })
        );
    }

    // Pointer pills below baseline (non-overlapping with tick connectors)
    const pillLaneY = baseY + 42;
    if (spanLeft >= 0 && spanRight > spanLeft) {
        const isWin = phase === "done";
        const lLabel = isWin ? `bestL=${bestLeft}` : phase === "check" && leftIsShorter ? `left=${left} ++` : `left=${left}`;
        const rLabel = isWin ? `bestR=${bestRight}` : phase === "check" && !leftIsShorter ? `-- right=${right}` : `right=${right}`;
        const lW = Math.max(66, Math.ceil(estTextWidth(lLabel, 10, true) + 20));
        const rW = Math.max(66, Math.ceil(estTextWidth(rLabel, 10, true) + 20));
        const { lx, rx } = resolvePointerX(cxOf(spanLeft), cxOf(spanRight), lW, rW, plotLeft - 14, plotRight + 14);

        // Connector stems
        svg.appendChild(
            svgEl("line", {
                x1: cxOf(spanLeft),
                y1: baseY + 23,
                x2: lx,
                y2: pillLaneY - 12,
                stroke: isWin ? PALETTE.emerald : PALETTE.brass,
                "stroke-width": 1.3,
            })
        );
        svg.appendChild(
            svgEl("line", {
                x1: cxOf(spanRight),
                y1: baseY + 23,
                x2: rx,
                y2: pillLaneY - 12,
                stroke: isWin ? PALETTE.emerald : PALETTE.teal,
                "stroke-width": 1.3,
            })
        );

        drawPill(svg, lx, pillLaneY, lW, 22, lLabel, {
            fill: isWin ? PALETTE.emeraldBg : PALETTE.brassBg,
            border: isWin ? PALETTE.emerald : PALETTE.brassBright,
            fg: isWin ? PALETTE.emerald : PALETTE.brassBright,
            fontFamily: FONT_MONO,
            fontSize: 10,
            fontWeight: 700,
        });
        drawPill(svg, rx, pillLaneY, rW, 22, rLabel, {
            fill: isWin ? PALETTE.emeraldBg : PALETTE.tealBg,
            border: isWin ? PALETTE.emerald : PALETTE.tealBright,
            fg: isWin ? PALETTE.emerald : PALETTE.tealBright,
            fontFamily: FONT_MONO,
            fontSize: 10,
            fontWeight: 700,
        });
    }

    // 3. Active Comparison & Greedy Rule Narration Card
    const cmpBorder = phase === "done" ? PALETTE.emerald : improved ? PALETTE.brass : PALETTE.border;
    drawCard(svg, 32, cmpY, 856, cmpH, cmpBorder, phase === "done" || improved ? 1.6 : 1.3);

    svg.appendChild(
        svgEl(
            "text",
            {
                x: 52,
                y: cmpY + 20,
                fill: PALETTE.textMuted,
                "font-family": FONT_UI,
                "font-size": 10.5,
                "font-weight": 700,
                "letter-spacing": "0.06em",
                "dominant-baseline": "central",
            },
            phase === "init" ? "TWO-POINTER INITIALIZATION" : phase === "done" ? "CONVERGED — OPTIMAL CONTAINER" : "ACTIVE COMPARISON"
        )
    );

    if (phase === "init") {
        const initEq = `area = min(h[l], h[r]) × (r - l)   |   start at [${left}, ${right}], width = ${width}`;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: 52,
                    y: cmpY + 49,
                    fill: PALETTE.text,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(initEq, 536, 13, 9.5, true),
                    "font-weight": 600,
                    "dominant-baseline": "central",
                },
                initEq
            )
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: 52,
                    y: cmpY + 70,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_UI,
                    "font-size": 11.2,
                    "dominant-baseline": "central",
                },
                "Each step evaluates the current walls, updates bestArea, and moves the shorter wall inward."
            )
        );
        drawPill(svg, 756, cmpY + cmpH / 2, 224, 38, "GREEDY: MOVE SHORTER", {
            fill: PALETTE.cardInner,
            border: PALETTE.borderStrong,
            fg: PALETTE.brassBright,
            fontFamily: FONT_MONO,
            fontSize: 10.4,
            fontWeight: 700,
        });
    } else if (phase === "done") {
        const winEq = hasBest
            ? `bestArea = min(${formatNum(height[bestLeft])}, ${formatNum(height[bestRight])}) × (${bestRight} - ${bestLeft}) = ${formatNum(bestArea)}`
            : `bestArea = 0  (no non-zero container height)`;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: 52,
                    y: cmpY + 49,
                    fill: PALETTE.emerald,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(winEq, 540, 13.5, 9.5, true),
                    "font-weight": 700,
                    "dominant-baseline": "central",
                },
                winEq
            )
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: 52,
                    y: cmpY + 70,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_UI,
                    "font-size": 11.2,
                    "dominant-baseline": "central",
                },
                hasBest
                    ? `Pointers met at index ${left}. Best container spans [${bestLeft}, ${bestRight}].`
                    : `Pointers met at index ${left}. All candidate containers have area 0.`
            )
        );
        drawPill(svg, 756, cmpY + cmpH / 2, 220, 40, `RETURN ${formatNum(bestArea)}`, {
            fill: PALETTE.emeraldBg,
            border: PALETTE.emerald,
            fg: PALETTE.emerald,
            fontFamily: FONT_MONO,
            fontSize: 12.5,
            fontWeight: 700,
            icon: "check",
        });
    } else {
        const lh = height[left];
        const rh = height[right];
        const prevBest = improved ? snap.prevBestArea : bestArea;
        const cmpOp = improved ? ">" : "≤";
        const eqText = `area = min(${formatNum(lh)}, ${formatNum(rh)}) × (${right} - ${left}) = ${formatNum(curArea)}  ${cmpOp}  best(${formatNum(prevBest)})`;
        const eqEl = svgEl("text", {
            x: 52,
            y: cmpY + 49,
            "font-family": FONT_MONO,
            "font-size": fitFontSize(eqText, 536, 13, 9.2, true),
            "font-weight": 700,
            "dominant-baseline": "central",
        });
        eqEl.appendChild(svgEl("tspan", { fill: PALETTE.textMuted }, `min(${formatNum(lh)}, ${formatNum(rh)}) × ${width} = `));
        eqEl.appendChild(svgEl("tspan", { fill: improved ? PALETTE.brassBright : PALETTE.tealBright }, formatNum(curArea)));
        eqEl.appendChild(svgEl("tspan", { fill: PALETTE.textSubtle }, `  ${cmpOp}  best ${formatNum(prevBest)}`));
        svg.appendChild(eqEl);

        const whyTxt = leftIsShorter
            ? `h[${left}]=${formatNum(lh)} < h[${right}]=${formatNum(rh)}: keeping left can only shrink width`
            : `h[${right}]=${formatNum(rh)} ≤ h[${left}]=${formatNum(lh)}: keeping right can only shrink width`;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: 52,
                    y: cmpY + 70,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_UI,
                    "font-size": fitFontSize(whyTxt, 536, 11, 8.8, false),
                    "dominant-baseline": "central",
                },
                whyTxt
            )
        );

        // Right-side move decision box
        const moveTone = leftIsShorter ? TONES.brass : TONES.teal;
        drawCard(svg, 616, cmpY + 18, 252, 52, moveTone.border, 1.4, moveTone.fill, 10);
        const moveTitle = leftIsShorter ? `MOVE LEFT:  ${left} → ${left + 1}` : `MOVE RIGHT:  ${right} → ${right - 1}`;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: 742,
                    y: cmpY + 36,
                    fill: moveTone.fg,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(moveTitle, 224, 11.8, 9.2, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                moveTitle
            )
        );
        const moveSub = leftIsShorter ? "++left  (shorter wall)" : "--right  (shorter / tied wall)";
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: 742,
                    y: cmpY + 56,
                    fill: PALETTE.textMuted,
                    "font-family": FONT_MONO,
                    "font-size": 10,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                moveSub
            )
        );
        drawVectorIcon(svg, 636, cmpY + 44, leftIsShorter ? "right" : "left", moveTone.fg, 0.9);
    }

    // 4. Bottom 3 Metric Cards
    const mW = 276;
    const mGap = 14;
    const mX0 = 32;

    const drawMetric = (x, label, value, sub, borderCol, valCol, fillCol = PALETTE.card) => {
        drawCard(svg, x, metricsY, mW, metricsH, borderCol, borderCol === PALETTE.border ? 1.3 : 1.7, fillCol, 11);
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: x + 18,
                    y: metricsY + 18,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_UI,
                    "font-size": 10,
                    "font-weight": 700,
                    "letter-spacing": "0.07em",
                    "dominant-baseline": "central",
                },
                label
            )
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: x + 18,
                    y: metricsY + 41,
                    fill: valCol,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(value, mW - 36, 19.5, 11.5, true),
                    "font-weight": 700,
                    "dominant-baseline": "central",
                },
                value
            )
        );
        if (sub) {
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: x + mW - 16,
                        y: metricsY + 18,
                        fill: PALETTE.textMuted,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(sub, 146, 9.8, 8.2, true),
                        "text-anchor": "end",
                        "dominant-baseline": "central",
                    },
                    sub
                )
            );
        }
    };

    const curValStr = phase === "init" ? "—" : phase === "done" ? formatNum(bestArea) : formatNum(curArea);
    const curSubStr = phase === "init" ? "ready" : phase === "done" ? "winning" : `${formatNum(curMinH)} × ${width}`;
    drawMetric(
        mX0,
        "CURRENT AREA",
        curValStr,
        curSubStr,
        phase === "check" && !improved ? PALETTE.teal : PALETTE.border,
        phase === "init" ? PALETTE.textSubtle : phase === "done" ? PALETTE.emerald : PALETTE.tealBright
    );

    const bestPairSub = hasBest ? `[${bestLeft}, ${bestRight}]` : "none yet";
    drawMetric(
        mX0 + mW + mGap,
        "BEST AREA",
        formatNum(bestArea),
        bestPairSub,
        phase === "done" ? PALETTE.emerald : improved ? PALETTE.brass : PALETTE.border,
        phase === "done" ? PALETTE.emerald : improved || bestArea > 0 ? PALETTE.brassBright : PALETTE.textMuted,
        phase === "done" ? PALETTE.emeraldBg : improved ? PALETTE.brassBg : PALETTE.card
    );

    const ptrVal = phase === "done" ? `met @ ${left}` : `l = ${left}, r = ${right}`;
    const ptrSub = phase === "done" ? "done" : `w = ${right - left}`;
    drawMetric(
        mX0 + (mW + mGap) * 2,
        "POINTERS",
        ptrVal,
        ptrSub,
        PALETTE.border,
        PALETTE.text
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
                    host.appendChild(renderContainerSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 11,
    title: "11. Container With Most Water — Two-Pointer Trace",
    subtitle:
        "Starts with `left = 0` and `right = n - 1`, computing area and moving the shorter wall inward to maximize `bestArea`.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { height: [1, 8, 6, 2, 5, 4, 8, 3, 7] } },
        { name: "Two Lines", input: { height: [1, 1] } },
        { name: "Symmetric", input: { height: [4, 3, 2, 1, 4] } },
    ],
    fields: [
        {
            key: "height",
            label: "height (non-negative integers)",
            type: "array",
            placeholder: "1, 8, 6, 2, 5, 4, 8, 3, 7",
        },
    ],
    code: [
        "int left = 0, right = height.size() - 1, bestArea = 0;",
        "while (left < right) {",
        "    if (height[left] < height[right]) {",
        "        bestArea = max(bestArea, height[left] * (right - left));",
        "        ++left;",
        "    } else {",
        "        bestArea = max(bestArea, height[right] * (right - left));",
        "        --right;",
        "    }",
        "}",
        "return bestArea;",
    ],
    trace(input) {
        const height = input?.height;
        if (!Array.isArray(height) || height.length < 2) {
            throw new Error("height must contain at least 2 integers.");
        }
        if (height.length > 20) {
            throw new Error("Please enter at most 20 heights.");
        }
        if (!height.every((h) => Number.isInteger(h) && h >= 0)) {
            throw new Error("All heights must be non-negative integers.");
        }

        const steps = [];
        let left = 0;
        let right = height.length - 1;
        let bestArea = 0;
        let bestLeft = -1;
        let bestRight = -1;
        let bestMinH = 0;

        steps.push(
            makeStep(
                `Initialize \`left = 0\`, \`right = ${right}\`, \`bestArea = 0\``,
                `Start at the widest container \`[0, ${right}]\` and greedily move the shorter wall inward.`,
                0,
                { left, right, bestArea },
                {
                    height,
                    left,
                    right,
                    bestLeft,
                    bestRight,
                    bestArea,
                    prevBestArea: 0,
                    bestMinH,
                    curArea: 0,
                    curMinH: Math.min(height[left], height[right]),
                    width: right - left,
                    improved: false,
                    leftIsShorter: height[left] < height[right],
                    phase: "init",
                    badgeText: "TWO POINTERS",
                    badgeTone: "neutral",
                    badgeIcon: null,
                }
            )
        );

        while (left < right) {
            const width = right - left;
            const leftIsShorter = height[left] < height[right];
            const minH = leftIsShorter ? height[left] : height[right];
            const curArea = minH * width;
            const prevBestArea = bestArea;
            const improved = curArea > bestArea;
            if (improved) {
                bestArea = curArea;
                bestLeft = left;
                bestRight = right;
                bestMinH = minH;
            }

            const moveNote = leftIsShorter
                ? `\`height[left] = ${height[left]} < height[right] = ${height[right]}\`, so advance \`++left\` → ${left + 1}.`
                : `\`height[right] = ${height[right]} <= height[left] = ${height[left]}\`, so move \`--right\` → ${right - 1}.`;

            steps.push(
                makeStep(
                    `Check \`[${left}, ${right}]\`: area = ${minH} × ${width} = ${curArea}`,
                    (improved ? `New best \`bestArea = ${bestArea}\`. ` : `Keep \`bestArea = ${bestArea}\`. `) + moveNote,
                    leftIsShorter ? 3 : 6,
                    { left, right, width, curArea, bestArea },
                    {
                        height,
                        left,
                        right,
                        bestLeft,
                        bestRight,
                        bestArea,
                        prevBestArea,
                        bestMinH,
                        curArea,
                        curMinH: minH,
                        width,
                        improved,
                        leftIsShorter,
                        phase: "check",
                        badgeText: improved ? "NEW BEST" : leftIsShorter ? "MOVE LEFT" : "MOVE RIGHT",
                        badgeTone: improved ? "brass" : leftIsShorter ? "neutral" : "teal",
                        badgeIcon: improved ? "check" : leftIsShorter ? "right" : "left",
                    }
                )
            );

            if (leftIsShorter) left += 1;
            else right -= 1;
        }

        steps.push(
            makeStep(
                `Return \`bestArea = ${bestArea}\``,
                bestLeft >= 0
                    ? `Pointers met at index \`${left}\`. Best container is \`[${bestLeft}, ${bestRight}]\` storing \`${bestArea}\` water.`
                    : `Pointers met at index \`${left}\`. No container stores positive water, so return \`0\`.`,
                10,
                { bestLeft, bestRight, bestArea },
                {
                    height,
                    left,
                    right,
                    bestLeft,
                    bestRight,
                    bestArea,
                    prevBestArea: bestArea,
                    bestMinH,
                    curArea: bestArea,
                    curMinH: bestMinH,
                    width: bestLeft >= 0 ? bestRight - bestLeft : 0,
                    improved: false,
                    leftIsShorter: false,
                    phase: "done",
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                }
            )
        );

        Object.assign(steps.at(-1), { result: bestArea, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
