/**
 * Interactive obsidian atelier SVG visualization for LeetCode #42: Trapping Rain Water.
 * Grounded strictly in `0/42. Trapping Rain Water.md`:
 *   - Pass 1: prefix leftMax[i] = max(height[i], leftMax[i - 1])
 *   - Pass 2: suffix rightMax[i] = max(height[i], rightMax[i + 1])
 *   - Pass 3: for interior bars i = 1 .. n - 2:
 *       totalWater += min(leftMax[i], rightMax[i]) - height[i]
 *   - return totalWater.
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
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

function drawLegendItem(svg, x, y, color, label, dashed = false) {
    if (dashed) {
        svg.appendChild(
            svgEl("line", {
                x1: x,
                y1: y,
                x2: x + 14,
                y2: y,
                stroke: color,
                "stroke-width": 2,
                "stroke-dasharray": "4 2.5",
            })
        );
    } else {
        svg.appendChild(svgEl("rect", { x, y: y - 5, width: 10, height: 10, rx: 2.5, fill: color }));
    }
    svg.appendChild(
        svgEl(
            "text",
            {
                x: x + (dashed ? 19 : 14),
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
    return x + (dashed ? 19 : 14) + estTextWidth(label, 10.2, false) + 13;
}

function renderTrapSvg(snap) {
    const {
        height,
        leftMax,
        rightMax,
        leftArgMax,
        rightArgMax,
        trapped,
        phase,
        activeIdx,
        addedWater,
        totalWater,
        badgeText,
        badgeTone,
        badgeIcon,
    } = snap;

    const W = 920;
    const chartY = 58;
    const chartH = 318;
    const arrY = chartY + chartH + 12;
    const arrH = 110;
    const sumY = arrY + arrH + 12;
    const sumH = 82;
    const totalH = sumY + sumH + 20;

    const svg = createAtelierCanvas(W, totalH, `Trapping Rain Water: ${badgeText}`);

    const uid = nextSvgUid();
    const defs = svg.querySelector("defs") || svg.appendChild(svgEl("defs"));

    const addGrad = (id, cTop, oTop, cBot, oBot) => {
        const g = svgEl("linearGradient", { id, x1: "0%", y1: "0%", x2: "0%", y2: "100%" });
        g.appendChild(svgEl("stop", { offset: "0%", "stop-color": cTop, "stop-opacity": oTop }));
        g.appendChild(svgEl("stop", { offset: "100%", "stop-color": cBot, "stop-opacity": oBot }));
        defs.appendChild(g);
    };
    const waterGradId = `t42-water-${uid}`;
    const waterNewId = `t42-new-${uid}`;
    const waterDoneId = `t42-done-${uid}`;
    addGrad(waterGradId, "#62b6ff", "0.52", PALETTE.teal, "0.28");
    addGrad(waterNewId, "#7de2d8", "0.78", "#4d9fe8", "0.46");
    addGrad(waterDoneId, PALETTE.emerald, "0.48", PALETTE.teal, "0.32");

    // 1. Header pill only
    drawAtelierHeader(svg, {
        title: "",
        subtitle: "",
        badgeText,
        badgeTone,
        badgeIcon,
        width: W,
    });

    const n = height.length;
    const maxH = Math.max(1, ...height);

    // 2. Main Elevation & Stacked Water Chart Card
    const cardOutline = phase === "done" ? PALETTE.emerald : phase === "water" && addedWater > 0 ? PALETTE.teal : PALETTE.border;
    drawCard(svg, 32, chartY, 856, chartH, cardOutline, phase === "done" ? 1.7 : 1.4);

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

    let lgX = 504;
    lgX = drawLegendItem(svg, lgX, chartY + 20, "#3a4c61", "wall");
    lgX = drawLegendItem(svg, lgX, chartY + 20, "#52a8e6", "water");
    lgX = drawLegendItem(svg, lgX, chartY + 20, PALETTE.brassBright, "leftMax", true);
    drawLegendItem(svg, lgX, chartY + 20, PALETTE.indigo, "rightMax", true);

    // Plot coordinates
    const plotLeft = 82;
    const plotRight = 856;
    const plotW = plotRight - plotLeft;
    const plotTop = chartY + 76;
    const baseY = chartY + 248;
    const plotH = baseY - plotTop;

    const hToY = (h) => baseY - (h / maxH) * plotH;
    const step = plotW / Math.max(1, n);
    const barW = Math.max(14, Math.min(48, step * 0.78));
    const cxOf = (idx) => plotLeft + (idx + 0.5) * step;

    // Horizontal gridlines & Y ticks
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

    // Determine bounding walls for dashed level indicators
    const hasLeftLevel = phase === "left" || phase === "water";
    const hasRightLevel = phase === "right" || phase === "water";
    const focusIdx = activeIdx !== null ? activeIdx : 0;

    // Render stone elevation bars + stacked trapped water columns
    for (let idx = 0; idx < n; idx += 1) {
        const h = height[idx];
        const w = trapped[idx] || 0;
        const cx = cxOf(idx);
        const bx = cx - barW / 2;
        const bh = h > 0 ? Math.max(4, (h / maxH) * plotH) : 0;
        const barTop = baseY - bh;

        const isActive = activeIdx === idx;
        const isLeftPeak = phase === "water" && leftArgMax[activeIdx] === idx;
        const isRightPeak = phase === "water" && rightArgMax[activeIdx] === idx;

        // Elevation bar
        let bFill = "#243242";
        let bStroke = PALETTE.borderStrong;
        let bSw = 1.2;

        if (isActive && phase === "water") {
            bFill = "#2b3b4e";
            bStroke = PALETTE.tealBright;
            bSw = 1.9;
        } else if (isLeftPeak) {
            bFill = PALETTE.brassBg;
            bStroke = PALETTE.brassBright;
            bSw = 1.8;
        } else if (isRightPeak) {
            bFill = PALETTE.indigoBg;
            bStroke = PALETTE.indigo;
            bSw = 1.8;
        } else if (phase === "left") {
            bStroke = PALETTE.brass;
            bSw = 1.3;
        } else if (phase === "right") {
            bStroke = PALETTE.indigo;
            bSw = 1.3;
        }

        if (bh > 0) {
            svg.appendChild(
                svgEl("rect", {
                    x: bx,
                    y: barTop,
                    width: barW,
                    height: bh,
                    rx: 2,
                    fill: bFill,
                    stroke: bStroke,
                    "stroke-width": bSw,
                })
            );
        } else {
            // Subtle floor tick for zero-height bar
            svg.appendChild(
                svgEl("line", {
                    x1: bx + 2,
                    y1: baseY - 1,
                    x2: bx + barW - 2,
                    y2: baseY - 1,
                    stroke: isActive ? PALETTE.tealBright : PALETTE.borderStrong,
                    "stroke-width": 2,
                })
            );
        }

        // Stacked blue/teal trapped water column directly atop bar
        if (w > 0) {
            const wh = (w / maxH) * plotH;
            const wy = barTop - wh;
            const isNew = phase === "water" && isActive;
            const gradId = phase === "done" ? waterDoneId : isNew ? waterNewId : waterGradId;
            const wBorder = phase === "done" ? PALETTE.emerald : isNew ? PALETTE.tealBright : "#66b8ff";

            if (isNew) {
                svg.appendChild(
                    svgEl("rect", {
                        x: bx - 2.5,
                        y: wy - 2.5,
                        width: barW + 5,
                        height: wh + 2.5,
                        rx: 3,
                        fill: "none",
                        stroke: PALETTE.tealGlow,
                        "stroke-width": 4,
                    })
                );
            }

            svg.appendChild(
                svgEl("rect", {
                    x: bx + 0.5,
                    y: wy,
                    width: Math.max(4, barW - 1),
                    height: wh,
                    fill: `url(#${gradId})`,
                    stroke: wBorder,
                    "stroke-width": isNew ? 1.8 : 1.2,
                })
            );

            // Unit segment dividers inside water column (stacked water bricks effect)
            if (w <= 12 && wh / w >= 7) {
                for (let u = 1; u < w; u += 1) {
                    const uy = barTop - (u / maxH) * plotH;
                    svg.appendChild(
                        svgEl("line", {
                            x1: bx + 2,
                            y1: uy,
                            x2: bx + barW - 2,
                            y2: uy,
                            stroke: wBorder,
                            "stroke-width": 0.9,
                            "stroke-opacity": 0.45,
                        })
                    );
                }
            }

            // Crisp top waterline shimmer
            svg.appendChild(
                svgEl("line", {
                    x1: bx,
                    y1: wy,
                    x2: bx + barW,
                    y2: wy,
                    stroke: isNew ? "#b8f7f0" : wBorder,
                    "stroke-width": 2,
                    "stroke-linecap": "round",
                })
            );

            // Water amount label above column
            if (isNew || (phase === "done" && barW >= 20)) {
                const wTxt = `+${formatNum(w)}`;
                if (isNew) {
                    const pW = Math.max(36, Math.ceil(estTextWidth(wTxt, 10.2, true) + 14));
                    drawPill(svg, cx, Math.max(plotTop - 16, wy - 14), pW, 19, wTxt, {
                        fill: PALETTE.tealBg,
                        border: PALETTE.tealBright,
                        fg: PALETTE.tealBright,
                        fontFamily: FONT_MONO,
                        fontSize: 10.2,
                        fontWeight: 700,
                    });
                } else {
                    svg.appendChild(
                        svgEl(
                            "text",
                            {
                                x: cx,
                                y: Math.max(plotTop - 10, wy - 9),
                                fill: PALETTE.emerald,
                                "font-family": FONT_MONO,
                                "font-size": fitFontSize(wTxt, Math.max(20, step - 2), 9.8, 7.5, true),
                                "font-weight": 700,
                                "text-anchor": "middle",
                                "dominant-baseline": "central",
                            },
                            wTxt
                        )
                    );
                }
            }
        }

        // Height label inside tall bar or subtly above bar when no water / passes 1-2
        const hStr = formatNum(h);
        if (bh >= 18) {
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: cx,
                        y: baseY - bh / 2,
                        fill: isLeftPeak ? PALETTE.brassBright : isRightPeak ? PALETTE.indigo : PALETTE.textMuted,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(hStr, Math.max(12, barW - 4), 10, 7.5, true),
                        "font-weight": 600,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    hStr
                )
            );
        } else if (w === 0 && (phase === "left" || phase === "right" || phase === "done")) {
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: cx,
                        y: barTop - 8,
                        fill: PALETTE.textSubtle,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(hStr, Math.max(14, step - 4), 9.2, 7.2, true),
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    hStr
                )
            );
        }

        // Index label below baseline
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: cx,
                    y: baseY + 14,
                    fill: isActive ? PALETTE.tealBright : isLeftPeak ? PALETTE.brassBright : isRightPeak ? PALETTE.indigo : PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": n <= 14 ? 10.2 : 9,
                    "font-weight": isActive || isLeftPeak || isRightPeak ? 700 : 500,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                String(idx)
            )
        );
    }

    // Horizontal dashed level indicators for leftMax & rightMax
    if (hasLeftLevel || hasRightLevel) {
        let lmVal = null;
        let rmVal = null;
        let lmY = null;
        let rmY = null;

        if (phase === "left") {
            lmVal = leftMax[n - 1];
            lmY = hToY(lmVal);
            svg.appendChild(
                svgEl("line", {
                    x1: plotLeft,
                    y1: lmY,
                    x2: plotRight,
                    y2: lmY,
                    stroke: PALETTE.brassBright,
                    "stroke-width": 2,
                    "stroke-dasharray": "7 4",
                })
            );
            drawPill(svg, plotLeft + 54, Math.max(plotTop - 16, lmY - 12), 104, 19, `leftMax = ${formatNum(lmVal)}`, {
                fill: PALETTE.brassBg,
                border: PALETTE.brassBright,
                fg: PALETTE.brassBright,
                fontFamily: FONT_MONO,
                fontSize: 9.6,
                fontWeight: 700,
            });
        } else if (phase === "right") {
            rmVal = rightMax[0];
            rmY = hToY(rmVal);
            svg.appendChild(
                svgEl("line", {
                    x1: plotLeft,
                    y1: rmY,
                    x2: plotRight,
                    y2: rmY,
                    stroke: PALETTE.indigo,
                    "stroke-width": 2,
                    "stroke-dasharray": "7 4",
                })
            );
            drawPill(svg, plotRight - 56, Math.max(plotTop - 16, rmY - 12), 108, 19, `rightMax = ${formatNum(rmVal)}`, {
                fill: PALETTE.indigoBg,
                border: PALETTE.indigo,
                fg: PALETTE.indigo,
                fontFamily: FONT_MONO,
                fontSize: 9.6,
                fontWeight: 700,
            });
        } else if (phase === "water" && activeIdx !== null) {
            lmVal = leftMax[focusIdx];
            rmVal = rightMax[focusIdx];
            lmY = hToY(lmVal);
            rmY = hToY(rmVal);
            const leftLimits = lmVal <= rmVal;
            const splitX = cxOf(focusIdx);

            // Left-side dashed line (0 .. i)
            svg.appendChild(
                svgEl("line", {
                    x1: plotLeft,
                    y1: lmY,
                    x2: splitX,
                    y2: lmY,
                    stroke: PALETTE.brassBright,
                    "stroke-width": leftLimits ? 2.4 : 1.5,
                    "stroke-dasharray": "7 4",
                    "stroke-opacity": leftLimits ? 1 : 0.72,
                })
            );
            // Right-side dashed line (i .. n - 1)
            svg.appendChild(
                svgEl("line", {
                    x1: splitX,
                    y1: rmY,
                    x2: plotRight,
                    y2: rmY,
                    stroke: PALETTE.indigo,
                    "stroke-width": !leftLimits ? 2.4 : 1.5,
                    "stroke-dasharray": "7 4",
                    "stroke-opacity": !leftLimits ? 1 : 0.72,
                })
            );

            // Anchor dots at peak bars and active index split
            svg.appendChild(svgEl("circle", { cx: cxOf(leftArgMax[focusIdx]), cy: lmY, r: 3.6, fill: PALETTE.brassBright }));
            svg.appendChild(svgEl("circle", { cx: cxOf(rightArgMax[focusIdx]), cy: rmY, r: 3.6, fill: PALETTE.indigo }));
            svg.appendChild(
                svgEl("line", {
                    x1: splitX,
                    y1: Math.min(lmY, rmY),
                    x2: splitX,
                    y2: Math.max(lmY, rmY),
                    stroke: PALETTE.textSubtle,
                    "stroke-width": 1,
                    "stroke-dasharray": "2 3",
                })
            );

            const lTxt = `leftMax=${formatNum(lmVal)}${leftLimits ? " *" : ""}`;
            const rTxt = `rightMax=${formatNum(rmVal)}${!leftLimits ? " *" : ""}`;
            const lPW = Math.max(88, Math.ceil(estTextWidth(lTxt, 9.4, true) + 16));
            const rPW = Math.max(92, Math.ceil(estTextWidth(rTxt, 9.4, true) + 16));
            drawPill(svg, plotLeft + lPW / 2, Math.max(plotTop - 16, lmY - 12), lPW, 18, lTxt, {
                fill: PALETTE.brassBg,
                border: PALETTE.brassBright,
                fg: PALETTE.brassBright,
                fontFamily: FONT_MONO,
                fontSize: 9.4,
                fontWeight: leftLimits ? 700 : 600,
                dashed: leftLimits ? null : "3 2",
            });
            drawPill(svg, plotRight - rPW / 2, Math.max(plotTop - 16, rmY - 12), rPW, 18, rTxt, {
                fill: PALETTE.indigoBg,
                border: PALETTE.indigo,
                fg: PALETTE.indigo,
                fontFamily: FONT_MONO,
                fontSize: 9.4,
                fontWeight: !leftLimits ? 700 : 600,
                dashed: !leftLimits ? null : "3 2",
            });
        }
    }

    // Active index pointer pill in top lane (Pass 3)
    if (phase === "water" && activeIdx !== null) {
        const ax = cxOf(activeIdx);
        const topBarY = hToY(height[activeIdx] + (trapped[activeIdx] || 0));
        // Subtle vertical focus line
        svg.appendChild(
            svgEl("line", {
                x1: ax,
                y1: chartY + 47,
                x2: ax,
                y2: Math.max(chartY + 52, topBarY - (addedWater > 0 ? 25 : 4)),
                stroke: PALETTE.tealBright,
                "stroke-width": 1.2,
                "stroke-dasharray": "3 3",
                "stroke-opacity": 0.55,
            })
        );
        drawPill(svg, Math.max(plotLeft + 26, Math.min(plotRight - 26, ax)), chartY + 37, 52, 18, `i = ${activeIdx}`, {
            fill: PALETTE.tealBg,
            border: PALETTE.tealBright,
            fg: PALETTE.tealBright,
            fontFamily: FONT_MONO,
            fontSize: 9.8,
            fontWeight: 700,
        });
    }

    // Bottom pointer lane: left & right bounding peak pointer pills
    const pLaneY = baseY + 42;
    if (phase === "water" && activeIdx !== null) {
        const lIdx = leftArgMax[activeIdx];
        const rIdx = rightArgMax[activeIdx];
        const lLabel = `left=${lIdx}`;
        const rLabel = `right=${rIdx}`;
        const lW = Math.max(60, Math.ceil(estTextWidth(lLabel, 9.8, true) + 18));
        const rW = Math.max(64, Math.ceil(estTextWidth(rLabel, 9.8, true) + 18));
        const { lx, rx } = resolvePointerX(cxOf(lIdx), cxOf(rIdx), lW, rW, plotLeft - 14, plotRight + 14);

        svg.appendChild(svgEl("line", { x1: cxOf(lIdx), y1: baseY + 23, x2: lx, y2: pLaneY - 11, stroke: PALETTE.brass, "stroke-width": 1.2 }));
        svg.appendChild(svgEl("line", { x1: cxOf(rIdx), y1: baseY + 23, x2: rx, y2: pLaneY - 11, stroke: PALETTE.indigo, "stroke-width": 1.2 }));

        drawPill(svg, lx, pLaneY, lW, 20, lLabel, {
            fill: PALETTE.brassBg,
            border: PALETTE.brassBright,
            fg: PALETTE.brassBright,
            fontFamily: FONT_MONO,
            fontSize: 9.8,
            fontWeight: 700,
        });
        drawPill(svg, rx, pLaneY, rW, 20, rLabel, {
            fill: PALETTE.indigoBg,
            border: PALETTE.indigo,
            fg: PALETTE.indigo,
            fontFamily: FONT_MONO,
            fontSize: 9.8,
            fontWeight: 700,
        });
    } else if (phase === "left") {
        drawPill(svg, plotLeft + 92, pLaneY, 184, 20, "PASS 1: left → right", {
            fill: PALETTE.brassBg,
            border: PALETTE.brass,
            fg: PALETTE.brassBright,
            fontFamily: FONT_MONO,
            fontSize: 9.8,
            fontWeight: 700,
        });
    } else if (phase === "right") {
        drawPill(svg, plotRight - 92, pLaneY, 184, 20, "PASS 2: right → left", {
            fill: PALETTE.indigoBg,
            border: PALETTE.indigo,
            fg: PALETTE.indigo,
            fontFamily: FONT_MONO,
            fontSize: 9.8,
            fontWeight: 700,
        });
    } else if (phase === "done") {
        drawPill(svg, (plotLeft + plotRight) / 2, pLaneY, 210, 20, `ALL ${n} COLUMNS COMPLETE`, {
            fill: PALETTE.emeraldBg,
            border: PALETTE.emerald,
            fg: PALETTE.emerald,
            fontFamily: FONT_MONO,
            fontSize: 9.8,
            fontWeight: 700,
            icon: "check",
            iconScale: 0.72,
        });
    }

    // 3. Aligned Prefix/Suffix/Trapped Array Strip Card
    drawCard(svg, 32, arrY, 856, arrH, PALETTE.border, 1.3);
    const rows = [
        {
            label: "leftMax",
            color: PALETTE.brassBright,
            bgActive: PALETTE.brassBg,
            borderActive: PALETTE.brassBright,
            values: phase === "left" || phase === "right" || phase === "water" || phase === "done" ? leftMax : null,
            y: arrY + 13,
        },
        {
            label: "rightMax",
            color: PALETTE.indigo,
            bgActive: PALETTE.indigoBg,
            borderActive: PALETTE.indigo,
            values: phase === "right" || phase === "water" || phase === "done" ? rightMax : null,
            y: arrY + 43,
        },
        {
            label: "water",
            color: phase === "done" ? PALETTE.emerald : PALETTE.tealBright,
            bgActive: phase === "done" ? PALETTE.emeraldBg : PALETTE.tealBg,
            borderActive: phase === "done" ? PALETTE.emerald : PALETTE.tealBright,
            values: trapped,
            y: arrY + 73,
            showDashForZero: phase === "left" || phase === "right",
        },
    ];
    const rowH = 24;
    const cellGap = n <= 10 ? 4 : 2;
    const cellW = Math.max(18, step - cellGap);

    for (const row of rows) {
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: plotLeft - 11,
                    y: row.y + rowH / 2,
                    fill: row.color,
                    "font-family": FONT_MONO,
                    "font-size": 10.2,
                    "font-weight": 700,
                    "text-anchor": "end",
                    "dominant-baseline": "central",
                },
                row.label
            )
        );

        for (let idx = 0; idx < n; idx += 1) {
            const cx = cxOf(idx);
            const x = cx - cellW / 2;
            const isColActive = activeIdx === idx && phase === "water";
            const isPopulated = row.values !== null && !(row.showDashForZero);
            const rawVal = isPopulated ? row.values[idx] : null;
            const isPositiveWater = row.label === "water" && rawVal > 0;
            const isEdgeLocked = row.label === "water" && (idx === 0 || idx === n - 1);

            let cFill = PALETTE.cardInner;
            let cStroke = PALETTE.border;
            let cFg = PALETTE.textSubtle;
            let cSw = 1;

            if (isColActive) {
                cFill = row.bgActive;
                cStroke = row.borderActive;
                cFg = row.color;
                cSw = 1.6;
            } else if (isPositiveWater) {
                cFill = phase === "done" ? PALETTE.emeraldBg : PALETTE.tealBg;
                cStroke = phase === "done" ? PALETTE.emerald : PALETTE.teal;
                cFg = phase === "done" ? PALETTE.emerald : PALETTE.tealBright;
                cSw = 1.2;
            } else if (isPopulated) {
                cFg = row.label === "water" && isEdgeLocked ? PALETTE.textSubtle : PALETTE.textMuted;
            }

            svg.appendChild(
                svgEl("rect", {
                    x,
                    y: row.y,
                    width: cellW,
                    height: rowH,
                    rx: 5,
                    fill: cFill,
                    stroke: cStroke,
                    "stroke-width": cSw,
                })
            );
            const txt = !isPopulated ? "·" : row.label === "water" && isEdgeLocked && phase !== "done" ? "0" : formatNum(rawVal);
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: cx,
                        y: row.y + rowH / 2,
                        fill: cFg,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(txt, cellW - 6, 10.6, 7.6, true),
                        "font-weight": isColActive || isPositiveWater ? 700 : 500,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    txt
                )
            );
        }
    }

    // 4. Bottom Summary Strip: Formula | Added This Step | Running Total
    const fW = 446;
    const aW = 192;
    const tW = 192;
    const gap = 13;

    // Formula Card
    const fBorder = phase === "water" && addedWater > 0 ? PALETTE.teal : phase === "done" ? PALETTE.emerald : PALETTE.border;
    drawCard(svg, 32, sumY, fW, sumH, fBorder, phase === "water" || phase === "done" ? 1.5 : 1.3);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: 50,
                y: sumY + 19,
                fill: PALETTE.textSubtle,
                "font-family": FONT_UI,
                "font-size": 10,
                "font-weight": 700,
                "letter-spacing": "0.07em",
                "dominant-baseline": "central",
            },
            "TRAPPED WATER FORMULA"
        )
    );

    if (phase === "water" && activeIdx !== null) {
        const lm = leftMax[activeIdx];
        const rm = rightMax[activeIdx];
        const sideMax = Math.min(lm, rm);
        const h = height[activeIdx];
        const eq = `max(0, sideMax - height[${activeIdx}]) = max(0, ${formatNum(sideMax)} - ${formatNum(h)}) = ${formatNum(addedWater)}`;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: 50,
                    y: sumY + 43,
                    fill: addedWater > 0 ? PALETTE.tealBright : PALETTE.text,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(eq, fW - 36, 12.2, 8.8, true),
                    "font-weight": 700,
                    "dominant-baseline": "central",
                },
                eq
            )
        );
        const sideSub = `sideMax = min(leftMax[${activeIdx}], rightMax[${activeIdx}]) = min(${formatNum(lm)}, ${formatNum(rm)}) = ${formatNum(sideMax)}`;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: 50,
                    y: sumY + 64,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(sideSub, fW - 36, 10, 8.2, true),
                    "dominant-baseline": "central",
                },
                sideSub
            )
        );
    } else if (phase === "left") {
        svg.appendChild(
            svgEl("text", { x: 50, y: sumY + 43, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 12.2, "font-weight": 700, "dominant-baseline": "central" }, "leftMax[i] = max(height[i], leftMax[i - 1])")
        );
        svg.appendChild(
            svgEl("text", { x: 50, y: sumY + 64, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" }, "Pass 1: tallest wall at or to the left of every index.")
        );
    } else if (phase === "right") {
        svg.appendChild(
            svgEl("text", { x: 50, y: sumY + 43, fill: PALETTE.indigo, "font-family": FONT_MONO, "font-size": 12.2, "font-weight": 700, "dominant-baseline": "central" }, "rightMax[i] = max(height[i], rightMax[i + 1])")
        );
        svg.appendChild(
            svgEl("text", { x: 50, y: sumY + 64, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" }, "Pass 2: tallest wall at or to the right of every index.")
        );
    } else {
        svg.appendChild(
            svgEl("text", { x: 50, y: sumY + 43, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": 12.2, "font-weight": 700, "dominant-baseline": "central" }, "sum max(0, min(leftMax[i], rightMax[i]) - height[i])")
        );
        svg.appendChild(
            svgEl(
                "text",
                { x: 50, y: sumY + 64, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" },
                n <= 2 ? "Fewer than 3 bars cannot trap water." : `Completed all interior bars (i = 1 .. ${n - 2}).`
            )
        );
    }

    // Added This Step Card
    const aX = 32 + fW + gap;
    drawCard(svg, aX, sumY, aW, sumH, addedWater > 0 && phase === "water" ? PALETTE.teal : PALETTE.border, addedWater > 0 && phase === "water" ? 1.6 : 1.3, addedWater > 0 && phase === "water" ? PALETTE.tealBg : PALETTE.card);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: aX + 18,
                y: sumY + 19,
                fill: PALETTE.textSubtle,
                "font-family": FONT_UI,
                "font-size": 10,
                "font-weight": 700,
                "letter-spacing": "0.07em",
                "dominant-baseline": "central",
            },
            phase === "water" ? `ADDED @ i = ${activeIdx}` : "PASS"
        )
    );
    const addedVal = phase === "water" ? `+${formatNum(addedWater)}` : phase === "left" ? "1 / 3" : phase === "right" ? "2 / 3" : "3 / 3";
    svg.appendChild(
        svgEl(
            "text",
            {
                x: aX + 18,
                y: sumY + 49,
                fill: phase === "water" ? (addedWater > 0 ? PALETTE.tealBright : PALETTE.textMuted) : phase === "left" ? PALETTE.brassBright : phase === "right" ? PALETTE.indigo : PALETTE.emerald,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(addedVal, aW - 36, 22, 12, true),
                "font-weight": 700,
                "dominant-baseline": "central",
            },
            addedVal
        )
    );
    if (phase === "water" && addedWater > 0) {
        drawVectorIcon(svg, aX + aW - 22, sumY + 49, "up_right", PALETTE.tealBright, 0.95);
    }

    // Running Total Water Card
    const tX = aX + aW + gap;
    drawCard(svg, tX, sumY, tW, sumH, phase === "done" ? PALETTE.emerald : totalWater > 0 ? PALETTE.brass : PALETTE.border, phase === "done" ? 1.8 : 1.3, phase === "done" ? PALETTE.emeraldBg : PALETTE.card);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: tX + 18,
                y: sumY + 19,
                fill: PALETTE.textSubtle,
                "font-family": FONT_UI,
                "font-size": 10,
                "font-weight": 700,
                "letter-spacing": "0.07em",
                "dominant-baseline": "central",
            },
            "TOTAL WATER"
        )
    );
    const totalStr = formatNum(totalWater);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: tX + 18,
                y: sumY + 49,
                fill: phase === "done" ? PALETTE.emerald : totalWater > 0 ? PALETTE.brassBright : PALETTE.textMuted,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(totalStr, tW - 36, 22, 12, true),
                "font-weight": 700,
                "dominant-baseline": "central",
            },
            totalStr
        )
    );
    if (phase === "done") {
        drawVectorIcon(svg, tX + tW - 22, sumY + 49, "check", PALETTE.emerald, 1.05);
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
                    host.appendChild(renderTrapSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 42,
    title: "42. Trapping Rain Water",
    subtitle:
        "Builds prefix `leftMax` and suffix `rightMax` arrays, then sums `min(leftMax[i], rightMax[i]) - height[i]` across interior bars.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { height: [0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1] } },
        { name: "Example 2", input: { height: [4, 2, 0, 3, 2, 5] } },
        { name: "Simple Basin", input: { height: [2, 0, 2] } },
        { name: "Monotonic", input: { height: [3, 2, 1] } },
    ],
    fields: [
        { key: "height", label: "height (non-negative ints, 1 to 16)", type: "array", placeholder: "0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1" },
    ],
    code: [
        "int trap(vector<int>& height) {",
        "    int n = height.size(), totalWater = 0;",
        "    vector<int> leftMax(n), rightMax(n);",
        "    leftMax[0] = height[0];",
        "    for (int i = 1; i < n; ++i)",
        "        leftMax[i] = max(height[i], leftMax[i - 1]);",
        "    rightMax[n - 1] = height[n - 1];",
        "    for (int i = n - 2; i >= 0; --i)",
        "        rightMax[i] = max(height[i], rightMax[i + 1]);",
        "    for (int i = 1; i < n - 1; ++i)",
        "        totalWater += min(leftMax[i], rightMax[i]) - height[i];",
        "    return totalWater;",
        "}",
    ],
    trace(input) {
        const raw = input?.height;
        if (!Array.isArray(raw) || raw.length < 1 || raw.length > 16 || !raw.every((x) => Number.isInteger(x) && x >= 0)) {
            throw new Error("height must contain 1 to 16 non-negative integers.");
        }

        const height = [...raw];
        const n = height.length;
        const leftMax = new Array(n).fill(0);
        const rightMax = new Array(n).fill(0);
        const leftArgMax = new Array(n).fill(0);
        const rightArgMax = new Array(n).fill(n - 1);
        const steps = [];

        leftMax[0] = height[0];
        leftArgMax[0] = 0;
        for (let i = 1; i < n; i += 1) {
            if (height[i] >= leftMax[i - 1]) {
                leftMax[i] = height[i];
                leftArgMax[i] = i;
            } else {
                leftMax[i] = leftMax[i - 1];
                leftArgMax[i] = leftArgMax[i - 1];
            }
        }

        steps.push(
            makeStep(
                "Pass 1: computed prefix `leftMax`",
                "Each `leftMax[i]` stores the tallest bar at or to the left of `i`.",
                5,
                { n },
                {
                    height,
                    leftMax: [...leftMax],
                    rightMax: [...rightMax],
                    leftArgMax: [...leftArgMax],
                    rightArgMax: [...rightArgMax],
                    trapped: new Array(n).fill(0),
                    phase: "left",
                    activeIdx: null,
                    addedWater: 0,
                    totalWater: 0,
                    badgeText: "PASS 1: LEFTMAX",
                    badgeTone: "brass",
                    badgeIcon: "right",
                }
            )
        );

        rightMax[n - 1] = height[n - 1];
        rightArgMax[n - 1] = n - 1;
        for (let i = n - 2; i >= 0; i -= 1) {
            if (height[i] >= rightMax[i + 1]) {
                rightMax[i] = height[i];
                rightArgMax[i] = i;
            } else {
                rightMax[i] = rightMax[i + 1];
                rightArgMax[i] = rightArgMax[i + 1];
            }
        }

        steps.push(
            makeStep(
                "Pass 2: computed suffix `rightMax`",
                "Each `rightMax[i]` stores the tallest bar at or to the right of `i`.",
                8,
                { n },
                {
                    height,
                    leftMax: [...leftMax],
                    rightMax: [...rightMax],
                    leftArgMax: [...leftArgMax],
                    rightArgMax: [...rightArgMax],
                    trapped: new Array(n).fill(0),
                    phase: "right",
                    activeIdx: null,
                    addedWater: 0,
                    totalWater: 0,
                    badgeText: "PASS 2: RIGHTMAX",
                    badgeTone: "indigo",
                    badgeIcon: "left",
                }
            )
        );

        let totalWater = 0;
        const trapped = new Array(n).fill(0);
        for (let i = 1; i < n - 1; i += 1) {
            const sideMax = Math.min(leftMax[i], rightMax[i]);
            const water = Math.max(0, sideMax - height[i]);
            trapped[i] = water;
            totalWater += water;

            steps.push(
                makeStep(
                    `\`i = ${i}\`: \`min(${leftMax[i]}, ${rightMax[i]}) - ${height[i]} = ${water}\` (\`totalWater = ${totalWater}\`)`,
                    water > 0
                        ? `Traps \`${water}\` unit(s) of water above bar \`i = ${i}\`.`
                        : "Bar reaches its bounding wall height, so 0 water trapped here.",
                    10,
                    { i, sideMax, water, totalWater },
                    {
                        height,
                        leftMax: [...leftMax],
                        rightMax: [...rightMax],
                        leftArgMax: [...leftArgMax],
                        rightArgMax: [...rightArgMax],
                        trapped: [...trapped],
                        phase: "water",
                        activeIdx: i,
                        addedWater: water,
                        totalWater,
                        badgeText: water > 0 ? `+${water} WATER` : "0 WATER",
                        badgeTone: water > 0 ? "teal" : "neutral",
                        badgeIcon: water > 0 ? "up_right" : null,
                    }
                )
            );
        }

        steps.push(
            makeStep(
                `Return \`totalWater = ${totalWater}\``,
                `Total trapped rain water across all bars is \`${totalWater}\`.`,
                11,
                { totalWater },
                {
                    height,
                    leftMax: [...leftMax],
                    rightMax: [...rightMax],
                    leftArgMax: [...leftArgMax],
                    rightArgMax: [...rightArgMax],
                    trapped: [...trapped],
                    phase: "done",
                    activeIdx: null,
                    addedWater: 0,
                    totalWater,
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                }
            )
        );

        Object.assign(steps.at(-1), { result: totalWater, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
