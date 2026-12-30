/**
 * Interactive atelier SVG visualization for LeetCode #121: Best Time to Buy and Sell Stock.
 * Grounded strictly in `0/121. Best Time to Buy and Sell Stock.md`:
 *   - int bestProfit = 0;
 *   - int minPrice = INT_MAX;
 *   - for (int price : prices) {
 *       minPrice = min(minPrice, price);
 *       bestProfit = max(bestProfit, price - minPrice);
 *     }
 *   - return bestProfit;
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
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

function renderStock1Svg(snap) {
    const { prices } = snap;
    const n = prices.length;
    const width = 920;

    const chartCardY = 58;
    const chartCardH = 228;
    const midY = chartCardY + chartCardH + 12;
    const midH = 176;
    const returnY = midY + midH + 12;
    const totalH = returnY + 66 + 22;

    const svg = createAtelierCanvas(width, totalH, `Best Time to Buy and Sell Stock state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "121. Buy & Sell Stock",
        subtitle: "|  Single transaction  |  Running minimum",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width,
    });

    // 1. Top Card: Price Curve & Profit Geometry
    drawCard(svg, 32, chartCardY, 856, chartCardH);
    svg.appendChild(
        svgEl(
            "text",
            { x: 52, y: chartCardY + 18, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 15, "font-weight": 700, "dominant-baseline": "central" },
            "prices"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            { x: 112, y: chartCardY + 18, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 12, "dominant-baseline": "central" },
            `(n = ${n} days)`
        )
    );

    const legendX = 868;
    drawPill(svg, legendX - 110, chartCardY + 18, 96, 22, "bestProfit", {
        fill: PALETTE.emeraldBg,
        border: PALETTE.emerald,
        fg: PALETTE.emerald,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
        fontWeight: 600,
    });
    drawPill(svg, legendX - 214, chartCardY + 18, 92, 22, "minPrice", {
        fill: PALETTE.brassBg,
        border: PALETTE.brass,
        fg: PALETTE.brassBright,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
        fontWeight: 600,
    });

    const plotLeft = 86;
    const plotRight = 852;
    const plotTop = chartCardY + 56;
    const plotBottom = chartCardY + chartCardH - 36;
    const plotW = plotRight - plotLeft;
    const plotH = plotBottom - plotTop;

    const minVal = Math.min(...prices);
    const maxVal = Math.max(...prices);
    const span = Math.max(1, maxVal - minVal);
    const yPad = Math.max(0.5, span * 0.14);
    const yLo = Math.max(0, minVal - yPad);
    const yHi = maxVal + yPad;
    const yRange = Math.max(1, yHi - yLo);

    const mapX = (i) => (n === 1 ? (plotLeft + plotRight) / 2 : plotLeft + (i * plotW) / (n - 1));
    const mapY = (v) => plotBottom - ((v - yLo) / yRange) * plotH;

    // Horizontal subtle grid lines
    const ticks = 4;
    for (let t = 0; t <= ticks; t += 1) {
        const frac = t / ticks;
        const val = yLo + frac * yRange;
        const y = mapY(val);
        svg.appendChild(
            svgEl("line", {
                x1: plotLeft,
                y1: y,
                x2: plotRight,
                y2: y,
                stroke: PALETTE.border,
                "stroke-width": 1,
                "stroke-dasharray": t === 0 ? null : "3 4",
            })
        );
        const lbl = Number.isInteger(Math.round(val)) && Math.abs(val - Math.round(val)) < 0.05 ? String(Math.round(val)) : val.toFixed(1);
        svg.appendChild(
            svgEl(
                "text",
                { x: plotLeft - 10, y, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" },
                lbl
            )
        );
    }

    const pts = prices.map((p, i) => [mapX(i), mapY(p)]);

    // Full muted curve underneath
    if (n > 1) {
        const futureD = pts.map((pt, i) => `${i === 0 ? "M" : "L"} ${pt[0]} ${pt[1]}`).join(" ");
        svg.appendChild(
            svgEl("path", { d: futureD, fill: "none", stroke: PALETTE.borderStrong, "stroke-width": 2, "stroke-dasharray": "4 4", "stroke-linecap": "round", "stroke-linejoin": "round" })
        );
    }

    // Visited curve
    const visitedEnd = snap.dayIdx === null ? -1 : snap.dayIdx;
    if (visitedEnd >= 1) {
        const visPts = pts.slice(0, visitedEnd + 1);
        const visD = visPts.map((pt, i) => `${i === 0 ? "M" : "L"} ${pt[0]} ${pt[1]}`).join(" ");
        const areaD = `${visD} L ${visPts[visPts.length - 1][0]} ${plotBottom} L ${visPts[0][0]} ${plotBottom} Z`;
        svg.appendChild(svgEl("path", { d: areaD, fill: PALETTE.indigo, "fill-opacity": 0.08 }));
        svg.appendChild(
            svgEl("path", { d: visD, fill: "none", stroke: PALETTE.indigo, "stroke-width": 2.6, "stroke-linecap": "round", "stroke-linejoin": "round" })
        );
    }

    // Dashed minPrice baseline
    if (snap.minPriceIdx !== null) {
        const minY = mapY(snap.minPrice);
        svg.appendChild(
            svgEl("line", {
                x1: pts[snap.minPriceIdx][0],
                y1: minY,
                x2: visitedEnd >= snap.minPriceIdx ? pts[visitedEnd][0] : plotRight,
                y2: minY,
                stroke: PALETTE.brass,
                "stroke-width": 1.6,
                "stroke-dasharray": "6 4",
                "stroke-opacity": 0.85,
            })
        );
    }

    // Best profit buy -> sell connector arc (if > 0)
    if (snap.bestProfit > 0 && snap.bestBuyIdx !== null && snap.bestSellIdx !== null) {
        const pBuy = pts[snap.bestBuyIdx];
        const pSell = pts[snap.bestSellIdx];
        const midX = (pBuy[0] + pSell[0]) / 2;
        const ctrlY = Math.max(plotTop - 16, Math.min(pBuy[1], pSell[1]) - 30);
        const d = `M ${pBuy[0]} ${pBuy[1]} Q ${midX} ${ctrlY} ${pSell[0]} ${pSell[1]}`;
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 7, "stroke-linecap": "round" }));
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.emerald, "stroke-width": 2.4, "stroke-linecap": "round" }));
        const apex = quadBezierPoint(pBuy, [midX, ctrlY], pSell, 0.5);
        const lbl = `+${snap.bestProfit}`;
        drawPill(svg, apex[0], Math.max(plotTop - 8, apex[1]), Math.max(46, estTextWidth(lbl, 10.5, true) + 18), 20, lbl, {
            fill: PALETTE.emeraldBg,
            border: PALETTE.emerald,
            fg: PALETTE.emerald,
            fontFamily: FONT_MONO,
            fontSize: 10.5,
            fontWeight: 700,
        });
    }

    // Active day vertical profit span from minPrice to price
    if (snap.dayIdx !== null && snap.minPriceIdx !== null) {
        const curPt = pts[snap.dayIdx];
        const minY = mapY(snap.minPrice);
        if (snap.candidateProfit > 0) {
            const spanColor = snap.updatedBest ? PALETTE.emerald : PALETTE.teal;
            svg.appendChild(
                svgEl("line", {
                    x1: curPt[0],
                    y1: minY,
                    x2: curPt[0],
                    y2: curPt[1],
                    stroke: spanColor,
                    "stroke-width": 4,
                    "stroke-linecap": "round",
                    "stroke-opacity": 0.72,
                })
            );
            const spanLabel = `+${snap.candidateProfit}`;
            const labelX = curPt[0] + (curPt[0] > plotRight - 64 ? -32 : 32);
            const labelY = (minY + curPt[1]) / 2;
            drawPill(svg, labelX, labelY, Math.max(44, estTextWidth(spanLabel, 10, true) + 16), 19, spanLabel, {
                fill: snap.updatedBest ? PALETTE.emeraldBg : PALETTE.tealBg,
                border: spanColor,
                fg: snap.updatedBest ? PALETTE.emerald : PALETTE.tealBright,
                fontFamily: FONT_MONO,
                fontSize: 10,
                fontWeight: 700,
            });
        }
    }

    // Draw nodes & X-axis labels
    const labelStep = n > 16 ? 2 : 1;
    const nodeR = n > 16 ? 4.5 : 6;
    for (let i = 0; i < n; i += 1) {
        const [px, py] = pts[i];
        const isActive = snap.dayIdx === i;
        const isMin = snap.minPriceIdx === i;
        const isBestSell = snap.bestProfit > 0 && snap.bestSellIdx === i;
        const isBestBuy = snap.bestProfit > 0 && snap.bestBuyIdx === i;
        const isVisited = visitedEnd >= i;

        let fill = isVisited ? PALETTE.indigo : PALETTE.cardInner;
        let stroke = isVisited ? PALETTE.text : PALETTE.borderStrong;
        let r = nodeR;

        if (isActive) {
            const t = TONES[snap.activeTone] || TONES.brass;
            svg.appendChild(svgEl("circle", { cx: px, cy: py, r: r + 7, fill: t.glow, "fill-opacity": 0.55 }));
            fill = t.border;
            stroke = t.fg;
            r += 2;
        } else if (isBestSell) {
            svg.appendChild(svgEl("circle", { cx: px, cy: py, r: r + 5, fill: PALETTE.emeraldGlow, "fill-opacity": 0.6 }));
            fill = PALETTE.emerald;
            stroke = PALETTE.text;
        } else if (isMin || isBestBuy) {
            svg.appendChild(svgEl("circle", { cx: px, cy: py, r: r + 5, fill: PALETTE.brassGlow, "fill-opacity": 0.6 }));
            fill = PALETTE.brassBright;
            stroke = PALETTE.brass;
        }

        svg.appendChild(svgEl("circle", { cx: px, cy: py, r, fill, stroke, "stroke-width": 1.6 }));

        // Value label (skip alternate if dense and not special)
        const showVal = n <= 16 || isActive || isMin || isBestSell || isBestBuy || i % 2 === 0;
        if (showVal) {
            const above = py > plotTop + 26;
            const valY = above ? py - (r + 12) : py + (r + 13);
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: px,
                        y: valY,
                        fill: isActive ? PALETTE.text : isVisited ? PALETTE.textMuted : PALETTE.textSubtle,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(String(prices[i]), 36, 11, 8.5, true),
                        "font-weight": isActive || isMin || isBestSell ? 700 : 500,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    String(prices[i])
                )
            );
        }

        // Day index label
        if (i % labelStep === 0 || isActive || i === n - 1) {
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: px,
                        y: plotBottom + 18,
                        fill: isActive ? PALETTE.brassBright : isVisited ? PALETTE.textMuted : PALETTE.textSubtle,
                        "font-family": FONT_MONO,
                        "font-size": 10,
                        "font-weight": isActive ? 700 : 400,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    `d${i}`
                )
            );
        }
    }

    // 2. Middle Left Card: CURRENT STEP EVALUATION
    drawCard(svg, 32, midY, 420, midH, snap.updatedBest ? PALETTE.emerald : snap.updatedMin ? PALETTE.brass : PALETTE.border, snap.updatedBest || snap.updatedMin ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "STEP EVALUATION")
    );

    const boxY = midY + 40;
    drawCard(svg, 50, boxY, 178, 36, PALETTE.border, 1.2, PALETTE.cardInner, 8);
    drawCard(svg, 240, boxY, 194, 36, PALETTE.border, 1.2, PALETTE.cardInner, 8);

    const dayTxt = snap.dayIdx !== null ? `day = ${snap.dayIdx}` : "day = -";
    const priceTxt = snap.dayIdx !== null ? `price = ${prices[snap.dayIdx]}` : "price = -";
    svg.appendChild(svgEl("text", { x: 139, y: boxY + 18, fill: snap.dayIdx !== null ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, dayTxt));
    svg.appendChild(svgEl("text", { x: 337, y: boxY + 18, fill: snap.dayIdx !== null ? PALETTE.text : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(priceTxt, 176, 14, 10, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, priceTxt));

    const formulaY = midY + 90;
    const minStr = snap.minPrice === Infinity ? "INT_MAX" : String(snap.minPrice);
    const fBorder = snap.updatedBest ? PALETTE.emerald : snap.updatedMin ? PALETTE.brass : PALETTE.border;
    drawCard(svg, 50, formulaY, 384, 42, fBorder, 1.3, PALETTE.cardInner, 8);
    const formulaText = snap.dayIdx !== null
        ? `price - minPrice = ${prices[snap.dayIdx]} - ${minStr} = ${snap.candidateProfit}`
        : "bestProfit = max(bestProfit, price - minPrice)";
    svg.appendChild(
        svgEl(
            "text",
            {
                x: 242,
                y: formulaY + 21,
                fill: snap.updatedBest ? PALETTE.emerald : snap.dayIdx !== null ? PALETTE.text : PALETTE.textSubtle,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(formulaText, 360, 13.5, 9.5, true),
                "font-weight": 700,
                "text-anchor": "middle",
                "dominant-baseline": "central",
            },
            formulaText
        )
    );

    svg.appendChild(
        svgEl(
            "text",
            {
                x: 52,
                y: midY + 154,
                fill: snap.actionColor,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(snap.actionText, 384, 11.5, 9, true),
                "dominant-baseline": "central",
            },
            snap.actionText
        )
    );

    // 3. Middle Right Card: RUNNING TRACKER
    drawCard(svg, 468, midY, 420, midH, snap.updatedBest ? PALETTE.emerald : PALETTE.border, snap.updatedBest ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 488, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RUNNING TRACKER")
    );

    const rows = [
        {
            label: "minPrice",
            sub: snap.minPriceIdx !== null ? `day ${snap.minPriceIdx}` : "initial",
            val: minStr,
            tone: "brass",
            highlight: snap.updatedMin,
            tag: snap.updatedMin ? "NEW LOW" : "kept",
        },
        {
            label: "price - minPrice",
            sub: "sell today",
            val: snap.dayIdx !== null ? String(snap.candidateProfit) : "-",
            tone: snap.candidateProfit > 0 ? "teal" : "neutral",
            highlight: snap.candidateProfit > 0 && !snap.updatedBest,
            tag: snap.dayIdx === null ? "ready" : snap.candidateProfit > 0 ? "profit" : "0",
        },
        {
            label: "bestProfit",
            sub: snap.bestProfit > 0 ? `d${snap.bestBuyIdx} -> d${snap.bestSellIdx}` : "no gain yet",
            val: String(snap.bestProfit),
            tone: snap.bestProfit > 0 ? "emerald" : "neutral",
            highlight: snap.updatedBest,
            tag: snap.updatedBest ? "NEW BEST" : "kept",
        },
    ];

    rows.forEach((r, idx) => {
        const ry = midY + 38 + idx * 43;
        const t = TONES[r.tone] || TONES.neutral;
        drawCard(svg, 486, ry, 384, 36, r.highlight ? t.border : PALETTE.border, r.highlight ? 1.6 : 1.1, r.highlight ? t.fill : PALETTE.cardInner, 8);
        svg.appendChild(svgEl("text", { x: 500, y: ry + 18, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "dominant-baseline": "central" }, r.label));
        svg.appendChild(svgEl("text", { x: 642, y: ry + 18, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" }, r.sub));
        svg.appendChild(svgEl("text", { x: 760, y: ry + 18, fill: r.highlight ? t.fg : PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(r.val, 80, 15, 10, true), "font-weight": 700, "text-anchor": "end", "dominant-baseline": "central" }, r.val));
        drawPill(svg, 818, ry + 18, 86, 20, r.tag, {
            fill: r.highlight ? t.glow : PALETTE.card,
            border: r.highlight ? t.border : PALETTE.borderStrong,
            fg: r.highlight ? t.fg : PALETTE.textSubtle,
            fontFamily: FONT_UI,
            fontSize: 9.5,
            fontWeight: 700,
        });
    });

    // 4. Bottom Card: RETURN
    const retCy = returnY + 33;
    const isDone = snap.resultState === "done";
    drawCard(svg, 32, returnY, 856, 66, isDone ? PALETTE.emerald : PALETTE.border, isDone ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 114, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "dominant-baseline": "central" }, "maxProfit(prices)"));

    drawPill(svg, 390, retCy, 128, 38, String(snap.bestProfit), {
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
        svgEl(
            "text",
            { x: 868, y: retCy, fill: isDone ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(snap.returnRight, 380, 12, 9, true), "text-anchor": "end", "dominant-baseline": "central" },
            snap.returnRight
        )
    );

    if (snap.dayIdx !== null && snap.minPriceIdx !== null && snap.minPriceIdx !== snap.dayIdx && snap.updatedMin) {
        drawVectorIcon(svg, pts[snap.dayIdx][0], pts[snap.dayIdx][1] - 24, "down", PALETTE.brassBright, 0.72);
    }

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
                    host.appendChild(renderStock1Svg(snap));
                },
            },
        ],
    };
}

export default {
    id: 121,
    title: "121. Best Time to Buy and Sell Stock — Running Minimum",
    subtitle: "Tracks the lowest buy price `minPrice` so far and updates `bestProfit = max(bestProfit, price - minPrice)` in one $O(n)$ pass.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { prices: [7, 1, 5, 3, 6, 4] } },
        { name: "Strictly Falling", input: { prices: [7, 6, 4, 3, 1] } },
        { name: "Late Dip, Late Peak", input: { prices: [5, 8, 2, 9, 4] } },
        { name: "Flat & Rebound", input: { prices: [4, 4, 2, 2, 6, 3] } },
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
        "int bestProfit = 0;",
        "int minPrice = INT_MAX;",
        "",
        "for (int price : prices) {",
        "    minPrice = min(minPrice, price);",
        "    bestProfit = max(bestProfit, price - minPrice);",
        "}",
        "",
        "return bestProfit;",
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

        const steps = [];
        let bestProfit = 0;
        let minPrice = Infinity;
        let minPriceIdx = null;
        let bestBuyIdx = null;
        let bestSellIdx = null;

        steps.push(
            makeStep(
                "Initialize `bestProfit = 0`, `minPrice = INT_MAX`",
                "Track the cheapest buy price seen so far and test selling on every day.",
                {
                    prices,
                    dayIdx: null,
                    minPrice,
                    minPriceIdx,
                    bestProfit,
                    bestBuyIdx,
                    bestSellIdx,
                    candidateProfit: 0,
                    updatedMin: false,
                    updatedBest: false,
                    badgeText: "SINGLE PASS",
                    badgeTone: "neutral",
                    badgeIcon: null,
                    activeTone: "brass",
                    actionText: "Ready to scan prices from day 0",
                    actionColor: PALETTE.textMuted,
                    resultState: "pending",
                    returnRight: "O(n) time  |  O(1) space",
                }
            )
        );

        for (let i = 0; i < prices.length; i += 1) {
            const price = prices[i];
            const prevMin = minPrice;
            let updatedMin = false;
            if (price < minPrice) {
                minPrice = price;
                minPriceIdx = i;
                updatedMin = true;
            }

            const candidateProfit = price - minPrice;
            let updatedBest = false;
            if (candidateProfit > bestProfit) {
                bestProfit = candidateProfit;
                bestBuyIdx = minPriceIdx;
                bestSellIdx = i;
                updatedBest = true;
            }

            const badgeText = updatedBest ? "NEW BEST" : updatedMin ? "NEW LOW" : candidateProfit > 0 ? "SCAN" : "NO GAIN";
            const badgeTone = updatedBest ? "emerald" : updatedMin ? "brass" : candidateProfit > 0 ? "teal" : "neutral";
            const badgeIcon = updatedBest ? "check" : updatedMin ? "down" : null;
            const actionText = updatedBest
                ? `Updated bestProfit = ${bestProfit} (buy d${bestBuyIdx} at ${prices[bestBuyIdx]}, sell d${i} at ${price})`
                : updatedMin
                  ? `Updated minPrice: ${prevMin === Infinity ? "INT_MAX" : prevMin} -> ${minPrice}`
                  : `Kept bestProfit = ${bestProfit} (${candidateProfit} <= ${bestProfit})`;
            const actionColor = updatedBest ? PALETTE.emerald : updatedMin ? PALETTE.brassBright : PALETTE.textMuted;

            steps.push(
                makeStep(
                    `Day ${i}: price = ${price}${updatedBest ? ` (new best ${bestProfit})` : updatedMin ? ` (new low ${minPrice})` : ""}`,
                    actionText,
                    {
                        prices,
                        dayIdx: i,
                        minPrice,
                        minPriceIdx,
                        bestProfit,
                        bestBuyIdx,
                        bestSellIdx,
                        candidateProfit,
                        updatedMin,
                        updatedBest,
                        badgeText,
                        badgeTone,
                        badgeIcon,
                        activeTone: badgeTone,
                        actionText,
                        actionColor,
                        resultState: "pending",
                        returnRight: `visited ${i + 1} / ${prices.length} days`,
                    }
                )
            );
        }

        const returnSummary =
            bestProfit > 0
                ? `Buy day ${bestBuyIdx} (${prices[bestBuyIdx]}) -> Sell day ${bestSellIdx} (${prices[bestSellIdx]})`
                : "No profitable transaction possible";

        steps.push(
            makeStep(
                `Return bestProfit = ${bestProfit}`,
                returnSummary,
                {
                    prices,
                    dayIdx: prices.length - 1,
                    minPrice,
                    minPriceIdx,
                    bestProfit,
                    bestBuyIdx,
                    bestSellIdx,
                    candidateProfit: prices[prices.length - 1] - minPrice,
                    updatedMin: false,
                    updatedBest: bestProfit > 0,
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    activeTone: bestProfit > 0 ? "emerald" : "neutral",
                    actionText: returnSummary,
                    actionColor: bestProfit > 0 ? PALETTE.emerald : PALETTE.textMuted,
                    resultState: "done",
                    returnRight: returnSummary,
                }
            )
        );

        Object.assign(steps.at(-1), { result: bestProfit, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
