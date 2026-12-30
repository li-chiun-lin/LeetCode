/**
 * Bespoke obsidian atelier SVG stage for LeetCode #188: Best Time to Buy and Sell Stock IV.
 * Grounded strictly in `0/188. Best Time to Buy and Sell Stock IV.md`:
 *   - Valley-peak scanning into (buyIdx, sellEnd) where sellEnd is one past the peak
 *   - pendingPairs stack of active pairs
 *   - Close pairs when prices[buyIdx] < prices[top.first] -> push (topPeak - topBuy) to profitHeap
 *   - Merge pairs when prices[top.second - 1] <= prices[sellEnd - 1] -> push (topPeak - newBuy) to profitHeap, buyIdx = top.first
 *   - Flush remaining stack to profitHeap, then sum top k values into totalProfit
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

function renderStockSvg(snap) {
    const chartY = 58;
    const chartH = 224;
    const midY = chartY + chartH + 12;
    const midH = 166;
    const retY = midY + midH + 12;
    const retH = 68;
    const totalH = retY + retH + 22;

    const svg = createAtelierCanvas(920, totalH, `Stock IV state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "188. Best Time to Buy & Sell Stock IV",
        subtitle: `|  k = ${snap.k}  |  Valley-peak stack + max-heap`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Top Card: Price Line Chart
    drawCard(svg, 32, chartY, 856, chartH);
    svg.appendChild(svgEl("text", { x: 52, y: chartY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "prices"));
    svg.appendChild(svgEl("text", { x: 112, y: chartY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" }, `(${snap.prices.length} days)`));

    if (snap.activeSeg) {
        const [v, p] = snap.activeSeg;
        const lbl = `segment [${v}..${p}]  +${snap.prices[p] - snap.prices[v]}`;
        drawPill(svg, 772, chartY + 20, Math.max(150, Math.ceil(estTextWidth(lbl, 10, true) + 22)), 22, lbl, {
            fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 10, fontWeight: 700,
        });
    }

    const prices = snap.prices;
    const n = prices.length;
    const minP = Math.min(...prices);
    const maxP = Math.max(...prices);
    const rangeP = Math.max(1, maxP - minP);

    const padL = 74;
    const padR = 60;
    const padT = 46;
    const padB = 34;
    const plotW = 856 - padL - padR;
    const plotH = chartH - padT - padB;
    const ptX = (i) => 32 + padL + (n === 1 ? plotW / 2 : (i / (n - 1)) * plotW);
    const ptY = (val) => chartY + padT + (1 - (val - minP) / rangeP) * plotH;

    // Horizontal grid lines
    for (let g = 0; g <= 3; g += 1) {
        const gv = minP + (rangeP * (3 - g)) / 3;
        const gy = chartY + padT + (g / 3) * plotH;
        svg.appendChild(svgEl("line", { x1: 32 + padL, y1: gy, x2: 888 - padR, y2: gy, stroke: PALETTE.border, "stroke-width": 1, "stroke-dasharray": "3 4" }));
        svg.appendChild(svgEl("text", { x: 32 + padL - 10, y: gy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "end", "dominant-baseline": "central" }, String(Math.round(gv))));
    }

    // Highlight pendingPairs bands on chart
    snap.stack.forEach((pair) => {
        const x1 = ptX(pair.buyIdx);
        const x2 = ptX(pair.sellEnd - 1);
        svg.appendChild(svgEl("rect", { x: x1, y: chartY + padT - 4, width: Math.max(4, x2 - x1), height: plotH + 8, rx: 4, fill: PALETTE.tealGlow, "fill-opacity": 0.42, stroke: PALETTE.teal, "stroke-width": 1, "stroke-dasharray": "3 3" }));
    });

    // Active valley-peak highlight
    if (snap.activeSeg) {
        const [v, p] = snap.activeSeg;
        const x1 = ptX(v);
        const x2 = ptX(p);
        svg.appendChild(svgEl("rect", { x: x1, y: chartY + padT - 6, width: Math.max(6, x2 - x1), height: plotH + 12, rx: 5, fill: PALETTE.brassGlow, "fill-opacity": 0.45, stroke: PALETTE.brassBright, "stroke-width": 1.6 }));
    }

    // Price polyline
    if (n > 1) {
        const d = prices.map((p, i) => `${i === 0 ? "M" : "L"} ${ptX(i).toFixed(1)} ${ptY(p).toFixed(1)}`).join(" ");
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.indigo, "stroke-width": 2.4, "stroke-linecap": "round", "stroke-linejoin": "round" }));
    }

    // Price points
    prices.forEach((val, i) => {
        const x = ptX(i);
        const y = ptY(val);
        const isBuy = snap.activeSeg && snap.activeSeg[0] === i;
        const isSell = snap.activeSeg && snap.activeSeg[1] === i;
        const dotColor = isBuy ? PALETTE.brassBright : isSell ? PALETTE.emerald : PALETTE.text;
        const r = isBuy || isSell ? 6.5 : 4.2;
        if (isBuy || isSell) {
            svg.appendChild(svgEl("circle", { cx: x, cy: y, r: r + 4, fill: "none", stroke: isBuy ? PALETTE.brassGlow : PALETTE.emeraldGlow, "stroke-width": 3.5 }));
        }
        svg.appendChild(svgEl("circle", { cx: x, cy: y, r, fill: dotColor, stroke: PALETTE.bg, "stroke-width": 1.4 }));
        svg.appendChild(svgEl("text", { x, y: chartY + chartH - 14, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.2, "text-anchor": "middle", "dominant-baseline": "central" }, String(i)));
        if (n <= 14 || isBuy || isSell) {
            svg.appendChild(svgEl("text", { x, y: y - 12, fill: isBuy ? PALETTE.brassBright : isSell ? PALETTE.emerald : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 9.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(val)));
        }
    });

    // Middle Left Card: pendingPairs Stack
    drawCard(svg, 32, midY, 420, midH);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "pendingPairs"));
    svg.appendChild(svgEl("text", { x: 164, y: midY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" }, "(stack)"));
    drawPill(svg, 396, midY + 20, 74, 21, `size = ${snap.stack.length}`, {
        fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 10, fontWeight: 600,
    });

    if (snap.stack.length === 0) {
        svg.appendChild(svgEl("text", { x: 242, y: midY + 96, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" }, "empty stack"));
    } else {
        const shown = snap.stack.slice(-4);
        shown.forEach((pair, idx) => {
            const sy = midY + 46 + idx * 29;
            const isTop = idx === shown.length - 1;
            const peakIdx = pair.sellEnd - 1;
            const gain = prices[peakIdx] - prices[pair.buyIdx];
            drawCard(svg, 50, sy, 384, 24, isTop ? PALETTE.teal : PALETTE.borderStrong, isTop ? 1.8 : 1.1, isTop ? PALETTE.tealBg : PALETTE.cardInner, 6);
            const txt = `[${pair.buyIdx}..${peakIdx}]  ${prices[pair.buyIdx]} -> ${prices[peakIdx]}  (+${gain})`;
            svg.appendChild(svgEl("text", { x: 64, y: sy + 12, fill: isTop ? PALETTE.tealBright : PALETTE.text, "font-family": FONT_MONO, "font-size": 10.8, "font-weight": 700, "dominant-baseline": "central" }, txt));
            if (isTop) {
                svg.appendChild(svgEl("text", { x: 422, y: sy + 12, fill: PALETTE.tealBright, "font-family": FONT_UI, "font-size": 9, "font-weight": 700, "text-anchor": "end", "dominant-baseline": "central" }, "TOP"));
            }
        });
    }

    // Middle Right Card: profitHeap (Max-Heap)
    drawCard(svg, 468, midY, 420, midH, snap.done ? PALETTE.emerald : PALETTE.border, snap.done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 488, y: midY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "profitHeap"));
    svg.appendChild(svgEl("text", { x: 584, y: midY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" }, "(max-heap)"));
    drawPill(svg, 830, midY + 20, 80, 21, `size = ${snap.heap.length}`, {
        fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 10, fontWeight: 600,
    });

    const sortedHeap = [...snap.heap].sort((a, b) => b - a);
    const chosen = snap.chosenProfits || [];
    if (sortedHeap.length === 0 && chosen.length === 0) {
        svg.appendChild(svgEl("text", { x: 678, y: midY + 96, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" }, "empty heap"));
    } else {
        const items = [
            ...chosen.map((v) => ({ v, state: "chosen" })),
            ...sortedHeap.map((v, i) => ({ v, state: i === 0 && snap.pickingPhase ? "top" : "queued" })),
        ].slice(0, 12);
        const perRow = 4;
        const pw = 88;
        const pg = 8;
        items.forEach((it, idx) => {
            const r = Math.floor(idx / perRow);
            const c = idx % perRow;
            const px = 486 + c * (pw + pg) + pw / 2;
            const py = midY + 58 + r * 36;
            const fill = it.state === "chosen" ? PALETTE.emeraldBg : it.state === "top" ? PALETTE.brassBg : PALETTE.indigoBg;
            const border = it.state === "chosen" ? PALETTE.emerald : it.state === "top" ? PALETTE.brassBright : PALETTE.indigo;
            const fg = it.state === "chosen" ? PALETTE.emerald : it.state === "top" ? PALETTE.brassBright : PALETTE.text;
            drawPill(svg, px, py, pw, 26, `+${it.v}`, { fill, border, fg, fontFamily: FONT_MONO, fontSize: 12, fontWeight: 700, icon: it.state === "chosen" ? "check" : null, iconScale: 0.72 });
        });
    }

    // Bottom Card: totalProfit Return
    const retCy = retY + retH / 2;
    drawCard(svg, 32, retY, 856, retH, snap.done ? PALETTE.emerald : PALETTE.border, snap.done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "TOTAL PROFIT"));
    drawPill(svg, 266, retCy, 154, 38, String(snap.totalProfit), {
        fill: snap.done ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: snap.done ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.done ? PALETTE.emerald : PALETTE.brassBright,
        fontFamily: FONT_MONO,
        fontSize: 19,
        fontWeight: 700,
        icon: snap.done ? "check" : null,
    });
    svg.appendChild(
        svgEl("text", { x: 868, y: retCy, fill: snap.statusColor || PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(snap.statusText, 490, 11.5, 9, true), "text-anchor": "end", "dominant-baseline": "central" }, snap.statusText)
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
                    host.appendChild(renderStockSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 188,
    title: "188. Best Time to Buy and Sell Stock IV",
    subtitle:
        "Decomposes `prices` into valley-peak segments on `pendingPairs`, pushes merge/split gains to `profitHeap`, and sums the top `k`.",
    stageOnly: true,
    presets: [
        { name: "Example 2", input: { k: 2, prices: [3, 2, 6, 5, 0, 3] } },
        { name: "Merge vs Split", input: { k: 2, prices: [1, 4, 2, 7, 5, 9] } },
        { name: "Example 1", input: { k: 2, prices: [2, 4, 1] } },
        { name: "Descending", input: { k: 3, prices: [9, 7, 5, 3, 1] } },
    ],
    fields: [
        {
            key: "k",
            label: "k (max transactions)",
            type: "number",
            placeholder: "2",
        },
        {
            key: "prices",
            label: "prices (comma-separated integers)",
            type: "array",
            placeholder: "3, 2, 6, 5, 0, 3",
        },
    ],
    code: [
        "int maxProfit(int k, vector<int>& prices) {",
        "    int n = prices.size(), totalProfit = 0, buyIdx = 0, sellEnd = 0;",
        "    priority_queue<int> profitHeap;",
        "    stack<pair<int, int>> pendingPairs;",
        "    while (sellEnd < n) {",
        "        buyIdx = sellEnd;",
        "        while (buyIdx < n - 1 && prices[buyIdx] >= prices[buyIdx + 1]) ++buyIdx;",
        "        sellEnd = buyIdx + 1;",
        "        while (sellEnd < n && prices[sellEnd - 1] <= prices[sellEnd]) ++sellEnd;",
        "        while (pendingPairs.size() && prices[buyIdx] < prices[pendingPairs.top().first]) {",
        "            profitHeap.push(prices[pendingPairs.top().second - 1] - prices[pendingPairs.top().first]);",
        "            pendingPairs.pop();",
        "        }",
        "        while (pendingPairs.size() && prices[pendingPairs.top().second - 1] <= prices[sellEnd - 1]) {",
        "            profitHeap.push(prices[pendingPairs.top().second - 1] - prices[buyIdx]);",
        "            buyIdx = pendingPairs.top().first;",
        "            pendingPairs.pop();",
        "        }",
        "        pendingPairs.push({buyIdx, sellEnd});",
        "    }",
        "    while (pendingPairs.size()) {",
        "        profitHeap.push(prices[pendingPairs.top().second - 1] - prices[pendingPairs.top().first]);",
        "        pendingPairs.pop();",
        "    }",
        "    for (int i = 0; i < k && profitHeap.size(); ++i) {",
        "        totalProfit += profitHeap.top();",
        "        profitHeap.pop();",
        "    }",
        "    return totalProfit;",
        "}",
    ],
    randomInput() {
        const k = 1 + Math.floor(Math.random() * 3);
        const len = 6 + Math.floor(Math.random() * 5);
        const prices = Array.from({ length: len }, () => Math.floor(Math.random() * 15));
        return { k, prices };
    },
    trace(input) {
        const k = input?.k;
        const prices = input?.prices;
        if (!Number.isInteger(k) || k < 0 || k > 20) {
            throw new Error("k must be an integer between 0 and 20.");
        }
        if (!Array.isArray(prices) || prices.length < 1 || prices.length > 20) {
            throw new Error("prices must contain between 1 and 20 integers.");
        }
        if (!prices.every((p) => Number.isInteger(p) && p >= 0)) {
            throw new Error("All prices must be non-negative integers.");
        }

        const n = prices.length;
        const pendingPairs = [];
        const profitHeap = [];
        const chosenProfits = [];
        let totalProfit = 0;
        let buyIdx = 0;
        let sellEnd = 0;
        const steps = [];

        const snap = (extra) => ({
            k,
            prices,
            stack: pendingPairs.map((p) => ({ ...p })),
            heap: profitHeap.slice(),
            chosenProfits: chosenProfits.slice(),
            totalProfit,
            activeSeg: null,
            pickingPhase: false,
            done: false,
            badgeText: "INIT",
            badgeTone: "neutral",
            badgeIcon: null,
            statusText: `k = ${k}  |  pendingPairs + profitHeap`,
            statusColor: PALETTE.textMuted,
            ...extra,
        });

        steps.push(
            makeStep(
                "Initialize stack and max-heap",
                "Scan prices for local valley-peak pairs; merge when profitable and extract top k gains.",
                snap({})
            )
        );

        while (sellEnd < n) {
            buyIdx = sellEnd;
            while (buyIdx < n - 1 && prices[buyIdx] >= prices[buyIdx + 1]) buyIdx += 1;

            sellEnd = buyIdx + 1;
            while (sellEnd < n && prices[sellEnd - 1] <= prices[sellEnd]) sellEnd += 1;

            const peakIdx = sellEnd - 1;
            steps.push(
                makeStep(
                    `Found segment [${buyIdx}..${peakIdx}]`,
                    `Valley price ${prices[buyIdx]} at day ${buyIdx}, peak price ${prices[peakIdx]} at day ${peakIdx} (+${prices[peakIdx] - prices[buyIdx]}).`,
                    snap({
                        activeSeg: [buyIdx, peakIdx],
                        badgeText: "VALLEY-PEAK",
                        badgeTone: "brass",
                        badgeIcon: "up_right",
                        statusText: `buy=${prices[buyIdx]} (d${buyIdx}), peak=${prices[peakIdx]} (d${peakIdx})`,
                        statusColor: PALETTE.brassBright,
                    })
                )
            );

            while (pendingPairs.length && prices[buyIdx] < prices[pendingPairs[pendingPairs.length - 1].buyIdx]) {
                const top = pendingPairs.pop();
                const gain = prices[top.sellEnd - 1] - prices[top.buyIdx];
                profitHeap.push(gain);
                steps.push(
                    makeStep(
                        `Close [${top.buyIdx}..${top.sellEnd - 1}] -> heap (+${gain})`,
                        `New valley (${prices[buyIdx]}) < stacked buy (${prices[top.buyIdx]}), so finalize stacked pair.`,
                        snap({
                            activeSeg: [buyIdx, peakIdx],
                            badgeText: "CLOSE PAIR",
                            badgeTone: "indigo",
                            badgeIcon: "right",
                            statusText: `profitHeap.push(${prices[top.sellEnd - 1]} - ${prices[top.buyIdx]} = ${gain})`,
                            statusColor: PALETTE.indigo,
                        })
                    )
                );
            }

            while (pendingPairs.length && prices[pendingPairs[pendingPairs.length - 1].sellEnd - 1] <= prices[peakIdx]) {
                const top = pendingPairs.pop();
                const splitGain = prices[top.sellEnd - 1] - prices[buyIdx];
                profitHeap.push(splitGain);
                const oldBuy = buyIdx;
                buyIdx = top.buyIdx;
                steps.push(
                    makeStep(
                        `Merge with [${top.buyIdx}..${top.sellEnd - 1}], push split +${splitGain}`,
                        `New peak (${prices[peakIdx]}) >= stacked peak (${prices[top.sellEnd - 1]}). Push split gain (${prices[top.sellEnd - 1]} - ${prices[oldBuy]} = ${splitGain}) and extend buyIdx to ${buyIdx}.`,
                        snap({
                            activeSeg: [buyIdx, peakIdx],
                            badgeText: "MERGE",
                            badgeTone: "teal",
                            badgeIcon: "check",
                            statusText: `split +${splitGain} -> heap; merged [${buyIdx}..${peakIdx}]`,
                            statusColor: PALETTE.tealBright,
                        })
                    )
                );
            }

            pendingPairs.push({ buyIdx, sellEnd });
            steps.push(
                makeStep(
                    `Push [${buyIdx}..${peakIdx}] onto pendingPairs`,
                    `Active transaction interval now on top of stack (gain +${prices[peakIdx] - prices[buyIdx]}).`,
                    snap({
                        activeSeg: [buyIdx, peakIdx],
                        badgeText: "STACK PUSH",
                        badgeTone: "teal",
                        badgeIcon: "down",
                        statusText: `pendingPairs.push({${buyIdx}, ${sellEnd}})`,
                        statusColor: PALETTE.tealBright,
                    })
                )
            );
        }

        while (pendingPairs.length) {
            const top = pendingPairs.pop();
            const gain = prices[top.sellEnd - 1] - prices[top.buyIdx];
            profitHeap.push(gain);
            steps.push(
                makeStep(
                    `Flush [${top.buyIdx}..${top.sellEnd - 1}] -> heap (+${gain})`,
                    `Push remaining stacked pair profit into profitHeap.`,
                    snap({
                        badgeText: "FLUSH",
                        badgeTone: "indigo",
                        badgeIcon: "right",
                        statusText: `profitHeap.push(${gain})  |  stack left = ${pendingPairs.length}`,
                        statusColor: PALETTE.indigo,
                    })
                )
            );
        }

        // Sum top k from max-heap
        for (let i = 0; i < k && profitHeap.length > 0; i += 1) {
            profitHeap.sort((a, b) => a - b);
            const best = profitHeap.pop();
            chosenProfits.push(best);
            totalProfit += best;
            steps.push(
                makeStep(
                    `Pick #${i + 1}/${k}: +${best} -> total = ${totalProfit}`,
                    `Pop maximum profit contribution ${best} from profitHeap.`,
                    snap({
                        pickingPhase: true,
                        badgeText: `PICK ${i + 1}/${k}`,
                        badgeTone: "emerald",
                        badgeIcon: "check",
                        statusText: `totalProfit += ${best}  =>  ${totalProfit}`,
                        statusColor: PALETTE.emerald,
                    })
                )
            );
        }

        steps.push(
            makeStep(
                `Complete: maxProfit = ${totalProfit}`,
                `Summed the top ${chosenProfits.length} contribution${chosenProfits.length === 1 ? "" : "s"} for at most k = ${k} transactions.`,
                snap({
                    done: true,
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    statusText: `return ${totalProfit}  (chosen: [${chosenProfits.join(", ")}])`,
                    statusColor: PALETTE.emerald,
                })
            )
        );

        Object.assign(steps.at(-1), { result: totalProfit, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
