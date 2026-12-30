/**
 * Interactive atelier SVG visualization for LeetCode #123: Best Time to Buy and Sell Stock III.
 * Grounded strictly in `0/123. Best Time to Buy and Sell Stock III.md`:
 *   - int firstBuy = -prices[0];
 *   - int firstSell = 0;
 *   - int secondBuy = firstSell - prices[0];
 *   - int secondSell = 0;
 *   - for (int day = 1; day < prices.size(); ++day) {
 *       firstBuy = max(firstBuy, -prices[day]);
 *       firstSell = max(firstSell, firstBuy + prices[day]);
 *       secondBuy = max(secondBuy, firstSell - prices[day]);
 *       secondSell = max(secondSell, secondBuy + prices[day]);
 *     }
 *   - return secondSell;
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
    fitFontSize,
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

function fmtSigned(v) {
    return v > 0 ? `+${v}` : String(v);
}

function renderStock3Svg(snap) {
    const { prices } = snap;
    const n = prices.length;
    const width = 920;

    const chartCardY = 58;
    const chartCardH = 196;
    const machineY = chartCardY + chartCardH + 12;
    const machineH = 196;
    const returnY = machineY + machineH + 12;
    const totalH = returnY + 66 + 22;

    const svg = createAtelierCanvas(width, totalH, `Best Time to Buy and Sell Stock III state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "123. Buy & Sell Stock III",
        subtitle: "|  At most 2 transactions  |  4-state DP",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width,
    });

    // 1. Top Card: Price Curve + Witness Transaction Arcs
    drawCard(svg, 32, chartCardY, 856, chartCardH);
    svg.appendChild(svgEl("text", { x: 52, y: chartCardY + 18, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 15, "font-weight": 700, "dominant-baseline": "central" }, "prices"));
    svg.appendChild(svgEl("text", { x: 112, y: chartCardY + 18, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 12, "dominant-baseline": "central" }, `(n = ${n} days)`));

    if (snap.dayIdx !== null) {
        drawPill(svg, 868 - 78, chartCardY + 18, 156, 22, `day ${snap.dayIdx}: price = ${prices[snap.dayIdx]}`, {
            fill: PALETTE.brassBg,
            border: PALETTE.brass,
            fg: PALETTE.brassBright,
            fontFamily: FONT_MONO,
            fontSize: 10.5,
            fontWeight: 700,
        });
    }

    const plotLeft = 86;
    const plotRight = 852;
    const plotTop = chartCardY + 52;
    const plotBottom = chartCardY + chartCardH - 32;
    const plotW = plotRight - plotLeft;
    const plotH = plotBottom - plotTop;

    const minVal = Math.min(...prices);
    const maxVal = Math.max(...prices);
    const span = Math.max(1, maxVal - minVal);
    const yLo = Math.max(0, minVal - span * 0.16);
    const yHi = maxVal + span * 0.18;
    const yRange = Math.max(1, yHi - yLo);
    const mapX = (i) => (n === 1 ? (plotLeft + plotRight) / 2 : plotLeft + (i * plotW) / (n - 1));
    const mapY = (v) => plotBottom - ((v - yLo) / yRange) * plotH;

    for (let t = 0; t <= 3; t += 1) {
        const val = yLo + (t / 3) * yRange;
        const y = mapY(val);
        svg.appendChild(svgEl("line", { x1: plotLeft, y1: y, x2: plotRight, y2: y, stroke: PALETTE.border, "stroke-width": 1, "stroke-dasharray": t === 0 ? null : "3 4" }));
        svg.appendChild(svgEl("text", { x: plotLeft - 10, y, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "end", "dominant-baseline": "central" }, String(Math.round(val))));
    }

    const pts = prices.map((p, i) => [mapX(i), mapY(p)]);
    if (n > 1) {
        svg.appendChild(svgEl("path", { d: pts.map((pt, i) => `${i === 0 ? "M" : "L"} ${pt[0]} ${pt[1]}`).join(" "), fill: "none", stroke: PALETTE.borderStrong, "stroke-width": 2, "stroke-dasharray": "4 4", "stroke-linecap": "round" }));
    }
    const visEnd = snap.dayIdx === null ? 0 : snap.dayIdx;
    if (visEnd >= 1) {
        svg.appendChild(svgEl("path", { d: pts.slice(0, visEnd + 1).map((pt, i) => `${i === 0 ? "M" : "L"} ${pt[0]} ${pt[1]}`).join(" "), fill: "none", stroke: PALETTE.indigo, "stroke-width": 2.4, "stroke-linecap": "round" }));
    }

    // Draw witness trade arcs from secondSell
    const tradePalette = [PALETTE.teal, PALETTE.emerald];
    (snap.s2Trades || []).forEach((tr, idx) => {
        if (tr.buy >= tr.sell) return;
        const p0 = pts[tr.buy];
        const p2 = pts[tr.sell];
        const p1 = [(p0[0] + p2[0]) / 2, Math.max(plotTop - 16, Math.min(p0[1], p2[1]) - 26)];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        const col = tradePalette[idx % tradePalette.length];
        const glow = idx === 0 ? PALETTE.tealGlow : PALETTE.emeraldGlow;
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: glow, "stroke-width": 7, "stroke-linecap": "round" }));
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: col, "stroke-width": 2.4, "stroke-linecap": "round" }));
        const apex = quadBezierPoint(p0, p1, p2, 0.5);
        const gain = prices[tr.sell] - prices[tr.buy];
        drawPill(svg, apex[0], Math.max(plotTop - 7, apex[1]), 48, 17, `T${idx + 1}:+${gain}`, {
            fill: idx === 0 ? PALETTE.tealBg : PALETTE.emeraldBg,
            border: col,
            fg: idx === 0 ? PALETTE.tealBright : PALETTE.emerald,
            fontFamily: FONT_MONO,
            fontSize: 9,
            fontWeight: 700,
        });
    });

    // Active day vertical cursor line
    if (snap.dayIdx !== null) {
        const ax = pts[snap.dayIdx][0];
        svg.appendChild(svgEl("line", { x1: ax, y1: plotTop - 4, x2: ax, y2: plotBottom, stroke: PALETTE.brass, "stroke-width": 1.4, "stroke-dasharray": "4 4", "stroke-opacity": 0.7 }));
    }

    for (let i = 0; i < n; i += 1) {
        const [px, py] = pts[i];
        const isCur = snap.dayIdx === i;
        const isVisited = i <= visEnd;
        let fill = isVisited ? PALETTE.indigo : PALETTE.cardInner;
        let stroke = isVisited ? PALETTE.text : PALETTE.borderStrong;
        let r = n > 14 ? 4.5 : 5.5;
        if (isCur) {
            svg.appendChild(svgEl("circle", { cx: px, cy: py, r: r + 6.5, fill: PALETTE.brassGlow, "fill-opacity": 0.65 }));
            fill = PALETTE.brassBright;
            stroke = PALETTE.brass;
            r += 1.6;
        }
        svg.appendChild(svgEl("circle", { cx: px, cy: py, r, fill, stroke, "stroke-width": 1.5 }));
        if (n <= 15 || isCur || i % 2 === 0) {
            svg.appendChild(
                svgEl("text", { x: px, y: py > plotTop + 22 ? py - (r + 11) : py + (r + 12), fill: isCur ? PALETTE.brassBright : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 10, "font-weight": isCur ? 700 : 500, "text-anchor": "middle", "dominant-baseline": "central" }, String(prices[i]))
            );
            svg.appendChild(
                svgEl("text", { x: px, y: plotBottom + 16, fill: isCur ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "font-weight": isCur ? 700 : 400, "text-anchor": "middle", "dominant-baseline": "central" }, `d${i}`)
            );
        }
    }

    // 2. Middle Card: 4-STATE TRANSACTION MACHINE
    drawCard(svg, 32, machineY, 856, machineH);
    svg.appendChild(
        svgEl("text", { x: 52, y: machineY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "4-STATE TRANSACTION MACHINE")
    );
    svg.appendChild(
        svgEl("text", { x: 868, y: machineY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "end", "dominant-baseline": "central" }, snap.dayIdx === 0 ? "Initialized on day 0" : `Updated in order on day ${snap.dayIdx}`)
    );

    const cardW = 178;
    const cardH = 128;
    const gap = 36;
    const startX = (width - (4 * cardW + 3 * gap)) / 2;
    const nodeY = machineY + 42;

    const states = [
        { key: "firstBuy", role: "HOLD 1", tone: "brass", val: snap.b1, prev: snap.prev?.b1, cand: snap.cand?.b1, updated: snap.updated?.b1, expr: snap.dayIdx === 0 ? `-p[0]` : `max(b1, -${prices[snap.dayIdx]})` },
        { key: "firstSell", role: "CASH 1", tone: "teal", val: snap.s1, prev: snap.prev?.s1, cand: snap.cand?.s1, updated: snap.updated?.s1, expr: snap.dayIdx === 0 ? `0` : `max(s1, b1+${prices[snap.dayIdx]})` },
        { key: "secondBuy", role: "HOLD 2", tone: "indigo", val: snap.b2, prev: snap.prev?.b2, cand: snap.cand?.b2, updated: snap.updated?.b2, expr: snap.dayIdx === 0 ? `s1 - p[0]` : `max(b2, s1-${prices[snap.dayIdx]})` },
        { key: "secondSell", role: "CASH 2", tone: "emerald", val: snap.s2, prev: snap.prev?.s2, cand: snap.cand?.s2, updated: snap.updated?.s2, expr: snap.dayIdx === 0 ? `0` : `max(s2, b2+${prices[snap.dayIdx]})` },
    ];

    const edgeLabels = snap.dayIdx === 0
        ? [`+${prices[0]}`, `-${prices[0]}`, `+${prices[0]}`]
        : [`+${prices[snap.dayIdx]}`, `-${prices[snap.dayIdx]}`, `+${prices[snap.dayIdx]}`];

    states.forEach((st, idx) => {
        const x = startX + idx * (cardW + gap);
        const t = TONES[st.tone];
        if (st.updated) {
            svg.appendChild(svgEl("rect", { x: x - 3.5, y: nodeY - 3.5, width: cardW + 7, height: cardH + 7, rx: 14, fill: "none", stroke: t.glow, "stroke-width": 4 }));
        }
        drawCard(svg, x, nodeY, cardW, cardH, st.updated ? t.border : PALETTE.borderStrong, st.updated ? 2 : 1.3, st.updated ? t.fill : PALETTE.cardInner, 11);

        drawPill(svg, x + cardW / 2, nodeY + 18, 74, 18, st.role, {
            fill: t.fill,
            border: t.border,
            fg: t.fg,
            fontFamily: FONT_UI,
            fontSize: 9.2,
            fontWeight: 700,
        });

        svg.appendChild(svgEl("text", { x: x + cardW / 2, y: nodeY + 38, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 11.5, "font-weight": 600, "text-anchor": "middle", "dominant-baseline": "central" }, st.key));
        svg.appendChild(svgEl("text", { x: x + cardW / 2, y: nodeY + 67, fill: st.updated ? t.fg : PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(fmtSigned(st.val), cardW - 22, 26, 16, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(st.val)));

        const cmpStr = snap.dayIdx === 0 ? st.expr : `(${st.prev}, ${st.cand})`;
        svg.appendChild(svgEl("text", { x: x + cardW / 2, y: nodeY + 92, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(cmpStr, cardW - 18, 10, 8.2, true), "text-anchor": "middle", "dominant-baseline": "central" }, cmpStr));

        const statusTxt = snap.dayIdx === 0 ? "INIT" : st.updated ? "UPDATED" : "kept";
        drawPill(svg, x + cardW / 2, nodeY + 112, 78, 18, statusTxt, {
            fill: st.updated ? t.glow : PALETTE.card,
            border: st.updated ? t.border : PALETTE.border,
            fg: st.updated ? t.fg : PALETTE.textSubtle,
            fontFamily: FONT_UI,
            fontSize: 8.8,
            fontWeight: 700,
        });

        if (idx < 3) {
            const ax0 = x + cardW + 3;
            const ax1 = x + cardW + gap - 3;
            const ay = nodeY + cardH / 2;
            drawArrowSegment(svg, [ax0, ay], [ax1, ay], PALETTE.borderStrong, { width: 1.8, headLen: 7, headHalfW: 4 });
            svg.appendChild(
                svgEl("text", { x: (ax0 + ax1) / 2, y: ay - 12, fill: idx % 2 === 0 ? PALETTE.tealBright : PALETTE.crimsonBright, "font-family": FONT_MONO, "font-size": 9.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, edgeLabels[idx])
            );
        }
    });

    // 3. Bottom Card: RETURN
    const retCy = returnY + 33;
    const isDone = snap.resultState === "done";
    drawCard(svg, 32, returnY, 856, 66, isDone ? PALETTE.emerald : PALETTE.border, isDone ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 114, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "dominant-baseline": "central" }, "secondSell"));

    drawPill(svg, 390, retCy, 128, 38, String(snap.s2), {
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
        svgEl("text", { x: 868, y: retCy, fill: isDone ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(snap.returnRight, 390, 11.8, 9, true), "text-anchor": "end", "dominant-baseline": "central" }, snap.returnRight)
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
                    host.appendChild(renderStock3Svg(snap));
                },
            },
        ],
    };
}

function formatTrades(trades, prices) {
    const real = trades.filter((t) => t.buy < t.sell);
    if (real.length === 0) return "No profitable trade";
    return real.map((t, idx) => `T${idx + 1}: d${t.buy}(${prices[t.buy]})->d${t.sell}(${prices[t.sell]})`).join("  |  ");
}

export default {
    id: 123,
    title: "123. Best Time to Buy and Sell Stock III — Two-Transaction DP",
    subtitle: "Tracks four progressive balance states `firstBuy`, `firstSell`, `secondBuy`, `secondSell` in one $O(n)$ pass.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { prices: [3, 3, 5, 0, 0, 3, 1, 4] } },
        { name: "Strictly Rising", input: { prices: [1, 2, 3, 4, 5] } },
        { name: "Strictly Falling", input: { prices: [7, 6, 4, 3, 1] } },
        { name: "Double Peak", input: { prices: [2, 6, 1, 5, 3, 8] } },
    ],
    fields: [
        {
            key: "prices",
            label: "prices (comma-separated non-negative integers)",
            type: "array",
            placeholder: "3, 3, 5, 0, 0, 3, 1, 4",
        },
    ],
    code: [
        "int firstBuy = -prices[0];",
        "int firstSell = 0;",
        "int secondBuy = firstSell - prices[0];",
        "int secondSell = 0;",
        "",
        "for (int day = 1; day < prices.size(); ++day) {",
        "    firstBuy = max(firstBuy, -prices[day]);",
        "    firstSell = max(firstSell, firstBuy + prices[day]);",
        "",
        "    secondBuy = max(secondBuy, firstSell - prices[day]);",
        "    secondSell = max(secondSell, secondBuy + prices[day]);",
        "}",
        "",
        "return secondSell;",
    ],
    randomInput() {
        const len = 6 + Math.floor(Math.random() * 4);
        const prices = Array.from({ length: len }, () => 1 + Math.floor(Math.random() * 15));
        return { prices };
    },
    trace(input) {
        const prices = input?.prices;
        if (!Array.isArray(prices) || prices.length < 1) {
            throw new Error("prices must contain at least 1 non-negative integer.");
        }
        if (prices.length > 20) {
            throw new Error("Please enter at most 20 prices for clear state layout.");
        }
        if (!prices.every((p) => Number.isInteger(p) && p >= 0 && p <= 10000)) {
            throw new Error("All prices must be integers between 0 and 10000.");
        }

        let b1 = -prices[0];
        let s1 = 0;
        let b2 = s1 - prices[0];
        let s2 = 0;

        // Witness trades for visual arcs only (does not alter DP math)
        let b1Day = 0;
        let s1Trades = [];
        let b2Trades = [];
        let b2BuyDay = 0;
        let s2Trades = [];

        const steps = [];
        steps.push(
            makeStep(
                `Initialize states on day 0 (price = ${prices[0]})`,
                `firstBuy = ${b1}, firstSell = 0, secondBuy = ${b2}, secondSell = 0.`,
                {
                    prices,
                    dayIdx: 0,
                    b1,
                    s1,
                    b2,
                    s2,
                    prev: { b1, s1, b2, s2 },
                    cand: { b1, s1, b2, s2 },
                    updated: { b1: false, s1: false, b2: false, s2: false },
                    s2Trades: [],
                    badgeText: "DAY 0 INIT",
                    badgeTone: "neutral",
                    badgeIcon: null,
                    resultState: "pending",
                    returnRight: "O(n) time  |  O(1) space",
                }
            )
        );

        for (let day = 1; day < prices.length; day += 1) {
            const p = prices[day];
            const prev = { b1, s1, b2, s2 };

            const candB1 = -p;
            const updB1 = candB1 > b1;
            if (updB1) {
                b1 = candB1;
                b1Day = day;
            }

            const candS1 = b1 + p;
            const updS1 = candS1 > s1;
            if (updS1) {
                s1 = candS1;
                s1Trades = [{ buy: b1Day, sell: day }];
            }

            const candB2 = s1 - p;
            const updB2 = candB2 > b2;
            if (updB2) {
                b2 = candB2;
                b2Trades = s1Trades.slice();
                b2BuyDay = day;
            }

            const candS2 = b2 + p;
            const updS2 = candS2 > s2;
            if (updS2) {
                s2 = candS2;
                s2Trades = [...b2Trades, { buy: b2BuyDay, sell: day }];
            }

            const changed = [];
            if (updB1) changed.push("firstBuy");
            if (updS1) changed.push("firstSell");
            if (updB2) changed.push("secondBuy");
            if (updS2) changed.push("secondSell");

            steps.push(
                makeStep(
                    `Day ${day} (price = ${p}): ${changed.length ? `updated ${changed.join(", ")}` : "all states kept"}`,
                    changed.length ? `States improved: ${changed.join(", ")}. Current secondSell = ${s2}.` : `No state improved on day ${day}.`,
                    {
                        prices,
                        dayIdx: day,
                        b1,
                        s1,
                        b2,
                        s2,
                        prev,
                        cand: { b1: candB1, s1: candS1, b2: candB2, s2: candS2 },
                        updated: { b1: updB1, s1: updS1, b2: updB2, s2: updS2 },
                        s2Trades: s2Trades.slice(),
                        badgeText: updS2 ? "NEW BEST" : changed.length ? "UPDATED" : "KEPT",
                        badgeTone: updS2 ? "emerald" : changed.length ? "teal" : "neutral",
                        badgeIcon: updS2 ? "check" : null,
                        resultState: "pending",
                        returnRight: formatTrades(s2Trades, prices),
                    }
                )
            );
        }

        const finalSummary = formatTrades(s2Trades, prices);
        steps.push(
            makeStep(
                `Return secondSell = ${s2}`,
                finalSummary,
                {
                    prices,
                    dayIdx: prices.length - 1,
                    b1,
                    s1,
                    b2,
                    s2,
                    prev: { b1, s1, b2, s2 },
                    cand: { b1, s1, b2, s2 },
                    updated: { b1: false, s1: false, b2: false, s2: s2 > 0 },
                    s2Trades: s2Trades.slice(),
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    resultState: "done",
                    returnRight: finalSummary,
                }
            )
        );

        Object.assign(steps.at(-1), { result: s2, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
