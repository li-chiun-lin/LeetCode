/**
 * Interactive atelier SVG visualization for LeetCode #122: Best Time to Buy and Sell Stock II.
 * Grounded strictly in `0/122. Best Time to Buy and Sell Stock II.md`:
 *   - int totalProfit = 0;
 *   - int dailyDiff = 0;
 *   - for (int day = 1; day < prices.size(); ++day) {
 *       dailyDiff = prices[day] - prices[day - 1];
 *       totalProfit += max(dailyDiff, 0);
 *     }
 *   - return totalProfit;
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    createAtelierCanvas,
    drawAtelierHeader,
    drawCard,
    drawPill,
    estTextWidth,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function renderStock2Svg(snap) {
    const { prices, diffs } = snap;
    const n = prices.length;
    const width = 920;

    const chartCardY = 58;
    const chartCardH = 224;
    const midY = chartCardY + chartCardH + 12;
    const midH = 180;
    const returnY = midY + midH + 12;
    const totalH = returnY + 66 + 22;

    const svg = createAtelierCanvas(width, totalH, `Best Time to Buy and Sell Stock II state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "122. Buy & Sell Stock II",
        subtitle: "|  Unlimited transactions  |  Greedy positive slopes",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width,
    });

    // 1. Top Card: Price Curve with Emerald Rising Segments
    drawCard(svg, 32, chartCardY, 856, chartCardH);
    svg.appendChild(
        svgEl("text", { x: 52, y: chartCardY + 18, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 15, "font-weight": 700, "dominant-baseline": "central" }, "prices")
    );
    svg.appendChild(
        svgEl("text", { x: 112, y: chartCardY + 18, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 12, "dominant-baseline": "central" }, `(n = ${n} days)`)
    );

    drawPill(svg, 868 - 54, chartCardY + 18, 108, 22, "gain (+diff)", {
        fill: PALETTE.emeraldBg,
        border: PALETTE.emerald,
        fg: PALETTE.emerald,
        fontFamily: FONT_MONO,
        fontSize: 10,
        fontWeight: 600,
    });
    drawPill(svg, 868 - 170, chartCardY + 18, 108, 22, "skip (<= 0)", {
        fill: PALETTE.crimsonBg,
        border: PALETTE.crimson,
        fg: PALETTE.crimsonBright,
        fontFamily: FONT_MONO,
        fontSize: 10,
        fontWeight: 600,
    });

    const plotLeft = 86;
    const plotRight = 852;
    const plotTop = chartCardY + 54;
    const plotBottom = chartCardY + chartCardH - 36;
    const plotW = plotRight - plotLeft;
    const plotH = plotBottom - plotTop;

    const minVal = Math.min(...prices);
    const maxVal = Math.max(...prices);
    const span = Math.max(1, maxVal - minVal);
    const yPad = Math.max(0.5, span * 0.16);
    const yLo = Math.max(0, minVal - yPad);
    const yHi = maxVal + yPad;
    const yRange = Math.max(1, yHi - yLo);

    const mapX = (i) => (n === 1 ? (plotLeft + plotRight) / 2 : plotLeft + (i * plotW) / (n - 1));
    const mapY = (v) => plotBottom - ((v - yLo) / yRange) * plotH;

    for (let t = 0; t <= 4; t += 1) {
        const val = yLo + (t / 4) * yRange;
        const y = mapY(val);
        svg.appendChild(
            svgEl("line", { x1: plotLeft, y1: y, x2: plotRight, y2: y, stroke: PALETTE.border, "stroke-width": 1, "stroke-dasharray": t === 0 ? null : "3 4" })
        );
        const lbl = Math.abs(val - Math.round(val)) < 0.05 ? String(Math.round(val)) : val.toFixed(1);
        svg.appendChild(
            svgEl("text", { x: plotLeft - 10, y, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" }, lbl)
        );
    }

    const pts = prices.map((p, i) => [mapX(i), mapY(p)]);
    const activeDay = snap.dayIdx; // 1..n-1 or null

    for (let i = 1; i < n; i += 1) {
        const p0 = pts[i - 1];
        const p1 = pts[i];
        const d = diffs[i - 1];
        const isDoneSeg = activeDay !== null && i <= activeDay;
        const isCurrent = activeDay === i;

        if (!isDoneSeg) {
            svg.appendChild(
                svgEl("line", { x1: p0[0], y1: p0[1], x2: p1[0], y2: p1[1], stroke: PALETTE.borderStrong, "stroke-width": 2, "stroke-dasharray": "4 4", "stroke-linecap": "round" })
            );
        } else if (d > 0) {
            if (isCurrent) {
                svg.appendChild(svgEl("line", { x1: p0[0], y1: p0[1], x2: p1[0], y2: p1[1], stroke: PALETTE.emeraldGlow, "stroke-width": 10, "stroke-linecap": "round" }));
            }
            svg.appendChild(svgEl("line", { x1: p0[0], y1: p0[1], x2: p1[0], y2: p1[1], stroke: PALETTE.emerald, "stroke-width": isCurrent ? 3.8 : 3, "stroke-linecap": "round" }));
            if (n <= 14 || isCurrent) {
                const mx = (p0[0] + p1[0]) / 2;
                const my = (p0[1] + p1[1]) / 2 - 14;
                const txt = `+${d}`;
                drawPill(svg, mx, Math.max(plotTop - 6, my), Math.max(36, estTextWidth(txt, 9.8, true) + 12), 18, txt, {
                    fill: PALETTE.emeraldBg,
                    border: PALETTE.emerald,
                    fg: PALETTE.emerald,
                    fontFamily: FONT_MONO,
                    fontSize: 9.8,
                    fontWeight: 700,
                    strokeWidth: isCurrent ? 1.6 : 1.1,
                });
            }
        } else {
            if (isCurrent) {
                svg.appendChild(svgEl("line", { x1: p0[0], y1: p0[1], x2: p1[0], y2: p1[1], stroke: PALETTE.crimsonGlow, "stroke-width": 9, "stroke-linecap": "round" }));
            }
            svg.appendChild(
                svgEl("line", { x1: p0[0], y1: p0[1], x2: p1[0], y2: p1[1], stroke: isCurrent ? PALETTE.crimsonBright : PALETTE.crimson, "stroke-width": isCurrent ? 3 : 2, "stroke-dasharray": "5 4", "stroke-linecap": "round" })
            );
        }
    }

    const labelStep = n > 16 ? 2 : 1;
    for (let i = 0; i < n; i += 1) {
        const [px, py] = pts[i];
        const isCur = activeDay === i;
        const isPrev = activeDay !== null && activeDay - 1 === i;
        const isVisited = activeDay !== null && i <= activeDay;

        let fill = isVisited ? PALETTE.indigo : PALETTE.cardInner;
        let stroke = isVisited ? PALETTE.text : PALETTE.borderStrong;
        let r = n > 16 ? 4.5 : 5.8;

        if (isCur) {
            const isGain = snap.dailyDiff > 0;
            svg.appendChild(svgEl("circle", { cx: px, cy: py, r: r + 7, fill: isGain ? PALETTE.emeraldGlow : PALETTE.crimsonGlow, "fill-opacity": 0.6 }));
            fill = isGain ? PALETTE.emerald : PALETTE.crimson;
            stroke = isGain ? PALETTE.emerald : PALETTE.crimsonBright;
            r += 1.8;
        } else if (isPrev) {
            fill = PALETTE.brassBright;
            stroke = PALETTE.brass;
        }

        svg.appendChild(svgEl("circle", { cx: px, cy: py, r, fill, stroke, "stroke-width": 1.6 }));

        if (n <= 16 || isCur || isPrev || i % 2 === 0) {
            const valY = py > plotTop + 26 ? py - (r + 12) : py + (r + 13);
            svg.appendChild(
                svgEl("text", { x: px, y: valY, fill: isCur ? PALETTE.text : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 10.5, "font-weight": isCur ? 700 : 500, "text-anchor": "middle", "dominant-baseline": "central" }, String(prices[i]))
            );
        }

        if (i % labelStep === 0 || isCur || i === n - 1) {
            svg.appendChild(
                svgEl("text", { x: px, y: plotBottom + 18, fill: isCur ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "font-weight": isCur ? 700 : 400, "text-anchor": "middle", "dominant-baseline": "central" }, `d${i}`)
            );
        }
    }

    // 2. Middle Left Card: DAILY DIFFERENCE
    const isGain = snap.dailyDiff !== null && snap.dailyDiff > 0;
    const isSkip = snap.dailyDiff !== null && snap.dailyDiff <= 0;
    drawCard(svg, 32, midY, 404, midH, isGain ? PALETTE.emerald : isSkip ? PALETTE.crimson : PALETTE.border, isGain || isSkip ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "DAILY DIFFERENCE")
    );

    const rowY = midY + 40;
    drawCard(svg, 50, rowY, 174, 34, PALETTE.border, 1.2, PALETTE.cardInner, 8);
    drawCard(svg, 236, rowY, 182, 34, PALETTE.border, 1.2, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: 137, y: rowY + 17, fill: activeDay !== null ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 13.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, activeDay !== null ? `d${activeDay - 1} -> d${activeDay}` : "day = -"));
    svg.appendChild(svgEl("text", { x: 327, y: rowY + 17, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 13.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `total = ${snap.totalProfit}`));

    const diffBoxY = midY + 86;
    drawCard(svg, 50, diffBoxY, 368, 40, isGain ? PALETTE.emerald : isSkip ? PALETTE.crimson : PALETTE.border, 1.4, isGain ? PALETTE.emeraldBg : isSkip ? PALETTE.crimsonBg : PALETTE.cardInner, 8);
    const diffStr = activeDay !== null
        ? `dailyDiff = ${prices[activeDay]} - ${prices[activeDay - 1]} = ${snap.dailyDiff > 0 ? `+${snap.dailyDiff}` : snap.dailyDiff}`
        : "dailyDiff = prices[day] - prices[day - 1]";
    svg.appendChild(
        svgEl("text", { x: 234, y: diffBoxY + 20, fill: isGain ? PALETTE.emerald : isSkip ? PALETTE.crimsonBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(diffStr, 346, 13, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, diffStr)
    );

    const clampTxt = activeDay !== null ? `max(${snap.dailyDiff}, 0) = ${Math.max(snap.dailyDiff, 0)}` : "totalProfit += max(dailyDiff, 0)";
    svg.appendChild(svgEl("text", { x: 52, y: midY + 150, fill: isGain ? PALETTE.emerald : isSkip ? PALETTE.crimsonBright : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 12, "font-weight": 600, "dominant-baseline": "central" }, clampTxt));

    drawPill(svg, 348, midY + 150, 128, 24, isGain ? "CAPTURED" : isSkip ? "CLAMP TO 0" : "READY", {
        fill: isGain ? PALETTE.emeraldGlow : isSkip ? PALETTE.crimsonGlow : PALETTE.cardInner,
        border: isGain ? PALETTE.emerald : isSkip ? PALETTE.crimson : PALETTE.borderStrong,
        fg: isGain ? PALETTE.emerald : isSkip ? PALETTE.crimsonBright : PALETTE.textSubtle,
        icon: isGain ? "check" : isSkip ? "cross" : null,
        fontSize: 10,
    });

    // 3. Middle Right Card: DELTA BAR CHART
    drawCard(svg, 452, midY, 436, midH, PALETTE.border, 1.4);
    svg.appendChild(
        svgEl("text", { x: 472, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "DELTA BARS (day 1..n-1)")
    );
    drawPill(svg, 816, midY + 20, 110, 22, `sum = ${snap.totalProfit}`, {
        fill: PALETTE.emeraldBg,
        border: PALETTE.emerald,
        fg: PALETTE.emerald,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
        fontWeight: 700,
    });

    const barLeft = 476;
    const barRight = 868;
    const barTop = midY + 48;
    const barBottom = midY + midH - 28;
    const zeroY = (barTop + barBottom) / 2;
    const maxAbsDiff = Math.max(1, ...diffs.map((d) => Math.abs(d)));
    const halfH = (barBottom - barTop) / 2 - 4;

    svg.appendChild(svgEl("line", { x1: barLeft, y1: zeroY, x2: barRight, y2: zeroY, stroke: PALETTE.borderStrong, "stroke-width": 1.2 }));

    if (diffs.length === 0) {
        svg.appendChild(
            svgEl("text", { x: (barLeft + barRight) / 2, y: zeroY - 12, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" }, "Only 1 day — no adjacent pairs")
        );
    } else {
        const slotW = (barRight - barLeft) / diffs.length;
        const bw = Math.max(6, Math.min(34, slotW * 0.68));
        diffs.forEach((d, idx) => {
            const day = idx + 1;
            const cx = barLeft + slotW * (idx + 0.5);
            const h = (Math.abs(d) / maxAbsDiff) * halfH;
            const isSeen = activeDay !== null && day <= activeDay;
            const isCur = activeDay === day;

            let fill = PALETTE.cardInner;
            let stroke = PALETTE.border;
            if (isSeen && d > 0) {
                fill = isCur ? PALETTE.emerald : PALETTE.emeraldBg;
                stroke = PALETTE.emerald;
            } else if (isSeen && d < 0) {
                fill = isCur ? PALETTE.crimson : PALETTE.crimsonBg;
                stroke = PALETTE.crimson;
            } else if (isSeen && d === 0) {
                fill = PALETTE.borderStrong;
                stroke = PALETTE.borderStrong;
            }

            if (d === 0) {
                svg.appendChild(svgEl("rect", { x: cx - bw / 2, y: zeroY - 2, width: bw, height: 4, rx: 2, fill, stroke, "stroke-width": 1 }));
            } else {
                const y = d > 0 ? zeroY - h : zeroY;
                svg.appendChild(svgEl("rect", { x: cx - bw / 2, y, width: bw, height: Math.max(4, h), rx: 3, fill, stroke, "stroke-width": isCur ? 1.8 : 1.2 }));
            }

            if (diffs.length <= 12 || isCur) {
                const vLbl = d > 0 ? `+${d}` : String(d);
                const ly = d >= 0 ? zeroY - Math.max(4, h) - 10 : zeroY + Math.max(4, h) + 10;
                svg.appendChild(
                    svgEl("text", { x: cx, y: ly, fill: !isSeen ? PALETTE.textSubtle : d > 0 ? PALETTE.emerald : d < 0 ? PALETTE.crimsonBright : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 9, "font-weight": isCur ? 700 : 500, "text-anchor": "middle", "dominant-baseline": "central" }, vLbl)
                );
            }
            if (diffs.length <= 14 || isCur || idx % 2 === 0) {
                svg.appendChild(
                    svgEl("text", { x: cx, y: barBottom + 12, fill: isCur ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9, "text-anchor": "middle", "dominant-baseline": "central" }, `d${day}`)
                );
            }
        });
    }

    // 4. Bottom Card: RETURN
    const retCy = returnY + 33;
    const isDone = snap.resultState === "done";
    drawCard(svg, 32, returnY, 856, 66, isDone ? PALETTE.emerald : PALETTE.border, isDone ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 114, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "dominant-baseline": "central" }, "maxProfit(prices)"));

    drawPill(svg, 390, retCy, 128, 38, String(snap.totalProfit), {
        fill: isDone ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: isDone ? PALETTE.emerald : PALETTE.borderStrong,
        fg: isDone ? PALETTE.emerald : PALETTE.text,
        fontFamily: FONT_MONO,
        fontSize: 19,
        fontWeight: 700,
        icon: isDone ? "check" : null,
        strokeWidth: 1.6,
    });

    svg.appendChild(
        svgEl("text", { x: 868, y: retCy, fill: isDone ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(snap.returnRight, 380, 12, 9, true), "text-anchor": "end", "dominant-baseline": "central" }, snap.returnRight)
    );

    return svg;
}

function makeStep(title, note, snap) {
    return {
        title,
        note,
        views: [
            {
                type: "custom",
                frameless: true,
                render(host) {
                    host.appendChild(renderStock2Svg(snap));
                },
            },
        ],
    };
}

export default {
    id: 122,
    title: "122. Best Time to Buy and Sell Stock II — Greedy Slopes",
    subtitle: "Sums every positive day-over-day increase `max(prices[day] - prices[day - 1], 0)` in one $O(n)$ pass.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { prices: [7, 1, 5, 3, 6, 4] } },
        { name: "Strictly Rising", input: { prices: [1, 2, 3, 4, 5] } },
        { name: "Strictly Falling", input: { prices: [7, 6, 4, 3, 1] } },
        { name: "Choppy Swings", input: { prices: [3, 7, 2, 6, 6, 9, 4] } },
    ],
    fields: [
        {
            key: "prices",
            label: "prices (comma-separated non-negative integers)",
            type: "array",
            placeholder: "7, 1, 5, 3, 6, 4",
        },
    ],
    code: [
        "int totalProfit = 0;",
        "int dailyDiff = 0;",
        "",
        "for (int day = 1; day < prices.size(); ++day) {",
        "    dailyDiff = prices[day] - prices[day - 1];",
        "    totalProfit += max(dailyDiff, 0);",
        "}",
        "",
        "return totalProfit;",
    ],
    randomInput() {
        const len = 6 + Math.floor(Math.random() * 5);
        const prices = Array.from({ length: len }, () => 1 + Math.floor(Math.random() * 20));
        return { prices };
    },
    trace(input) {
        const prices = input?.prices;
        if (!Array.isArray(prices) || prices.length < 1) {
            throw new Error("prices must contain at least 1 non-negative integer.");
        }
        if (prices.length > 24) {
            throw new Error("Please enter at most 24 prices for clear chart layout.");
        }
        if (!prices.every((p) => Number.isInteger(p) && p >= 0 && p <= 10000)) {
            throw new Error("All prices must be integers between 0 and 10000.");
        }

        const diffs = [];
        for (let i = 1; i < prices.length; i += 1) {
            diffs.push(prices[i] - prices[i - 1]);
        }

        const steps = [];
        let totalProfit = 0;
        let gainsCount = 0;

        steps.push(
            makeStep(
                "Initialize `totalProfit = 0`, `dailyDiff = 0`",
                "Every upward day-over-day step contributes directly to the maximum profit.",
                {
                    prices,
                    diffs,
                    dayIdx: null,
                    dailyDiff: null,
                    totalProfit: 0,
                    badgeText: "GREEDY PASS",
                    badgeTone: "neutral",
                    badgeIcon: null,
                    resultState: "pending",
                    returnRight: "O(n) time  |  O(1) space",
                }
            )
        );

        for (let day = 1; day < prices.length; day += 1) {
            const dailyDiff = prices[day] - prices[day - 1];
            const gain = Math.max(dailyDiff, 0);
            totalProfit += gain;
            if (gain > 0) gainsCount += 1;

            steps.push(
                makeStep(
                    `Day ${day}: ${prices[day]} - ${prices[day - 1]} = ${dailyDiff > 0 ? `+${dailyDiff}` : dailyDiff}`,
                    gain > 0 ? `Positive gain +${gain} captured; totalProfit = ${totalProfit}.` : `Non-positive diff clamped to 0; totalProfit remains ${totalProfit}.`,
                    {
                        prices,
                        diffs,
                        dayIdx: day,
                        dailyDiff,
                        totalProfit,
                        badgeText: gain > 0 ? `GAIN +${gain}` : "SKIPPED",
                        badgeTone: gain > 0 ? "emerald" : "crimson",
                        badgeIcon: gain > 0 ? "check" : "cross",
                        resultState: "pending",
                        returnRight: `${gainsCount} positive ${gainsCount === 1 ? "step" : "steps"} captured`,
                    }
                )
            );
        }

        const summary = `${gainsCount} upward ${gainsCount === 1 ? "step" : "steps"} summed to ${totalProfit}`;
        steps.push(
            makeStep(
                `Return totalProfit = ${totalProfit}`,
                summary,
                {
                    prices,
                    diffs,
                    dayIdx: prices.length > 1 ? prices.length - 1 : null,
                    dailyDiff: prices.length > 1 ? diffs[diffs.length - 1] : null,
                    totalProfit,
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    resultState: "done",
                    returnRight: summary,
                }
            )
        );

        Object.assign(steps.at(-1), { result: totalProfit, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
