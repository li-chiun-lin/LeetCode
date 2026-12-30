/**
 * Bespoke obsidian atelier SVG visualization for LeetCode #274: H-Index.
 * Grounded strictly in `0/274. H-Index.md`:
 *   int n = citations.size();
 *   int idx = n - 1;
 *   sort(citations.begin(), citations.end());
 *   while (idx >= 0 && citations[idx] > n - 1 - idx)
 *       --idx;
 *   return n - 1 - idx;
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    createAtelierCanvas,
    drawAtelierHeader,
    drawCard,
    drawPill,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function renderHIndexSvg(snap) {
    const {
        arr,
        n,
        idx,
        h,
        phase,
        badgeText,
        badgeTone,
        badgeIcon,
        actionText,
        actionColor,
    } = snap;

    const chartCardY = 60;
    const chartCardH = 296;
    const retY = chartCardY + chartCardH + 14;
    const totalH = retY + 76 + 18;

    const svg = createAtelierCanvas(920, totalH, `H-Index sorted citation chart: ${badgeText}`);

    drawAtelierHeader(svg, {
        title: "274. H-Index",
        subtitle: `|  n = ${n} papers  |  Sort ascending & scan right-to-left`,
        badgeText,
        badgeTone,
        badgeIcon,
    });

    // 1. Citation Histogram Card
    drawCard(svg, 32, chartCardY, 856, chartCardH, phase === "done" ? PALETTE.emerald : PALETTE.border, phase === "done" ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: chartCardY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, phase === "unsorted" ? "UNSORTED citations" : "SORTED citations  (ascending)")
    );
    drawPill(svg, 706, chartCardY + 20, 102, 20, "qualifies", { fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontSize: 9.5 });
    drawPill(svg, 816, chartCardY + 20, 98, 20, "checking idx", { fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontSize: 9.5 });

    const plotLeft = 82;
    const plotRight = 858;
    const plotTop = chartCardY + 56;
    const plotBottom = chartCardY + 248;
    const plotW = plotRight - plotLeft;
    const plotH = plotBottom - plotTop;
    const maxCite = Math.max(n, ...arr, 1);

    // Baseline & Y-axis ticks
    svg.appendChild(svgEl("line", { x1: plotLeft, y1: plotBottom, x2: plotRight, y2: plotBottom, stroke: PALETTE.borderStrong, "stroke-width": 1.5 }));
    svg.appendChild(svgEl("line", { x1: plotLeft, y1: plotTop, x2: plotLeft, y2: plotBottom, stroke: PALETTE.border, "stroke-width": 1.2 }));

    const tickStep = maxCite <= 8 ? 1 : maxCite <= 16 ? 2 : Math.ceil(maxCite / 6);
    for (let t = 0; t <= maxCite; t += tickStep) {
        const y = plotBottom - (t / maxCite) * plotH;
        svg.appendChild(svgEl("line", { x1: plotLeft - 4, y1: y, x2: plotRight, y2: y, stroke: PALETTE.border, "stroke-width": 0.8, "stroke-opacity": t === 0 ? 0 : 0.45 }));
        svg.appendChild(svgEl("text", { x: plotLeft - 10, y, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "end", "dominant-baseline": "central" }, String(t)));
    }

    const gap = n <= 8 ? 18 : n <= 14 ? 10 : 5;
    const barW = Math.min(72, Math.floor((plotW - 24 - (n - 1) * gap) / n));
    const totalBarsW = n * barW + (n - 1) * gap;
    const startX = plotLeft + (plotW - totalBarsW) / 2;

    // Highlight h x h square when done
    if (phase === "done" && h > 0) {
        const sqX = startX + (n - h) * (barW + gap) - 4;
        const sqW = h * barW + (h - 1) * gap + 8;
        const sqH = (h / maxCite) * plotH;
        const sqY = plotBottom - sqH;
        svg.appendChild(svgEl("rect", {
            x: sqX, y: sqY, width: sqW, height: sqH, rx: 6,
            fill: PALETTE.emerald, "fill-opacity": 0.08,
            stroke: PALETTE.emerald, "stroke-width": 1.6, "stroke-dasharray": "5 4",
        }));
        svg.appendChild(svgEl("text", {
            x: sqX + sqW / 2, y: Math.max(plotTop - 10, sqY - 11),
            fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": 10.5, "font-weight": 700,
            "text-anchor": "middle", "dominant-baseline": "central",
        }, `h = ${h} papers with ≥ ${h} citations`));
    }

    for (let i = 0; i < n; i += 1) {
        const val = arr[i];
        const barH = Math.max(val === 0 ? 4 : 10, (val / maxCite) * plotH);
        const x = startX + i * (barW + gap);
        const y = plotBottom - barH;
        const isQualified = phase !== "unsorted" && i > idx;
        const isCurrent = phase === "scan" && i === idx;
        const isStopBar = phase === "done" && i === idx;

        let fill = "#1e2e42";
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;

        if (isQualified) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
        } else if (isCurrent) {
            svg.appendChild(svgEl("rect", { x: x - 3, y: y - 3, width: barW + 6, height: barH + 6, rx: 8, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 3.5 }));
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
        } else if (isStopBar) {
            fill = PALETTE.crimsonBg;
            border = PALETTE.crimson;
            fg = PALETTE.crimsonBright;
        }

        svg.appendChild(svgEl("rect", { x, y, width: barW, height: barH, rx: 6, fill, stroke: border, "stroke-width": isCurrent || isQualified ? 1.8 : 1.2 }));

        // Value label above bar
        svg.appendChild(
            svgEl("text", { x: x + barW / 2, y: y - 10, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(String(val), barW + 6, 12, 8.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(val))
        );

        // Index label below axis
        svg.appendChild(
            svgEl("text", { x: x + barW / 2, y: plotBottom + 14, fill: isCurrent ? PALETTE.brassBright : isQualified ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, `[${i}]`)
        );

        if (isCurrent) {
            drawPill(svg, x + barW / 2, plotBottom + 33, Math.max(46, Math.min(60, barW)), 17, `idx=${i}`, {
                fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 9,
            });
        }
    }

    // Threshold line y = h (current count n - 1 - idx)
    if (phase !== "unsorted") {
        const threshVal = h;
        const threshY = plotBottom - (threshVal / maxCite) * plotH;
        const lineColor = phase === "done" ? PALETTE.emerald : PALETTE.teal;
        svg.appendChild(svgEl("line", { x1: plotLeft, y1: threshY, x2: plotRight, y2: threshY, stroke: lineColor, "stroke-width": 1.6, "stroke-dasharray": "7 4" }));
        drawPill(svg, plotLeft + 54, Math.max(plotTop + 8, threshY - 12), 92, 18, `h = ${threshVal}`, {
            fill: PALETTE.card, border: lineColor, fg: phase === "done" ? PALETTE.emerald : PALETTE.tealBright, fontFamily: FONT_MONO, fontSize: 9.5,
        });
    }

    // 2. Bottom Status & Return Card
    drawCard(svg, 32, retY, 856, 76, phase === "done" ? PALETTE.emerald : PALETTE.border, phase === "done" ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: retY + 26, fill: actionColor, "font-family": FONT_MONO, "font-size": fitFontSize(actionText, 570, 12.5, 9, true), "font-weight": 700, "dominant-baseline": "central" }, actionText)
    );
    svg.appendChild(
        svgEl("text", { x: 52, y: retY + 52, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "dominant-baseline": "central" }, `idx = ${idx}   |   n - 1 - idx = ${h}   |   O(n log n) time, O(1) aux space`)
    );

    const pillText = phase === "done" ? `return ${h}` : `h so far = ${h}`;
    drawPill(svg, 868 - 84, retY + 38, 168, 38, pillText, {
        fill: phase === "done" ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: phase === "done" ? PALETTE.emerald : PALETTE.borderStrong,
        fg: phase === "done" ? PALETTE.emerald : PALETTE.tealBright,
        fontFamily: FONT_MONO,
        fontSize: 15,
        fontWeight: 700,
        icon: phase === "done" ? "check" : null,
    });

    return svg;
}

function makeStep(title, note, vars, snap) {
    return {
        title,
        note,
        vars,
        views: [{ type: "custom", frameless: true, render(host) { host.appendChild(renderHIndexSvg(snap)); } }],
    };
}

export default {
    id: 274,
    title: "274. H-Index",
    subtitle: "Sorts `citations` ascending and walks `idx` down from `n - 1` while `citations[idx] > n - 1 - idx`.",
    stageOnly: true,
    presets: [
        { name: "Example 1 ([3,0,6,1,5])", input: { citations: [3, 0, 6, 1, 5] } },
        { name: "Example 2 ([1,3,1])", input: { citations: [1, 3, 1] } },
        { name: "All High ([10,8,5,4,3])", input: { citations: [10, 8, 5, 4, 3] } },
        { name: "All Zero ([0,0,0])", input: { citations: [0, 0, 0] } },
    ],
    fields: [
        {
            key: "citations",
            label: "citations (comma-separated non-negative integers)",
            type: "array",
            placeholder: "3, 0, 6, 1, 5",
        },
    ],
    randomInput() {
        const n = 4 + Math.floor(Math.random() * 8);
        const citations = Array.from({ length: n }, () => Math.floor(Math.random() * (n + 5)));
        return { citations };
    },
    code: [
        "int hIndex(vector<int>& citations) {",
        "    int n = citations.size();",
        "    int idx = n - 1;",
        "    sort(citations.begin(), citations.end());",
        "",
        "    while (idx >= 0 && citations[idx] > n - 1 - idx)",
        "        --idx;",
        "",
        "    return n - 1 - idx;",
        "}",
    ],
    trace(input) {
        const raw = input?.citations;
        if (!Array.isArray(raw) || raw.length < 1 || raw.length > 20) {
            throw new Error("citations must contain between 1 and 20 non-negative integers.");
        }
        if (!raw.every((x) => Number.isInteger(x) && x >= 0)) {
            throw new Error("All values in citations must be non-negative integers.");
        }

        const n = raw.length;
        const sorted = [...raw].sort((a, b) => a - b);
        const steps = [];

        steps.push(
            makeStep(
                `Unsorted input (${n} papers)`,
                "First sort `citations` in ascending order so the highest-cited papers sit at the right end.",
                { n, idx: n - 1 },
                {
                    arr: [...raw], n, idx: n - 1, h: 0, phase: "unsorted",
                    badgeText: "INPUT", badgeTone: "neutral", badgeIcon: null,
                    actionText: `sort(citations.begin(), citations.end());`,
                    actionColor: PALETTE.textMuted,
                }
            )
        );

        let idx = n - 1;
        steps.push(
            makeStep(
                `Sorted ascending; start at idx = ${idx}`,
                `Sorted array: [${sorted.join(", ")}]. Currently \`n - 1 - idx = 0\` papers confirmed.`,
                { idx, countSoFar: 0 },
                {
                    arr: sorted, n, idx, h: 0, phase: "scan",
                    badgeText: "SORTED", badgeTone: "teal", badgeIcon: "right",
                    actionText: `Check: citations[${idx}] (${sorted[idx]}) > ${n - 1 - idx} ?`,
                    actionColor: PALETTE.tealBright,
                }
            )
        );

        while (idx >= 0 && sorted[idx] > n - 1 - idx) {
            const countSoFar = n - 1 - idx;
            const nextCount = countSoFar + 1;
            const val = sorted[idx];
            steps.push(
                makeStep(
                    `citations[${idx}] = ${val} > ${countSoFar} -> --idx`,
                    `Paper at \`[${idx}]\` has \`${val}\` citations (strictly above \`${countSoFar}\`), so at least \`${nextCount}\` papers qualify. Decrement \`idx\` to \`${idx - 1}\`.`,
                    { idx, citations_idx: val, prevH: countSoFar, nextH: nextCount },
                    {
                        arr: sorted, n, idx, h: countSoFar, phase: "scan",
                        badgeText: `QUALIFIES (${nextCount})`, badgeTone: "brass", badgeIcon: "left",
                        actionText: `${val} > ${countSoFar} (true)  ->  include [${idx}], --idx to ${idx - 1}`,
                        actionColor: PALETTE.brassBright,
                    }
                )
            );
            idx -= 1;
        }

        const h = n - 1 - idx;
        const stopReason = idx < 0
            ? "idx reached -1 (every paper qualified!)"
            : `citations[${idx}] = ${sorted[idx]} <= ${h} (loop stops)`;

        steps.push(
            makeStep(
                `Return h-index = ${h}`,
                `${stopReason}. Return \`n - 1 - idx = ${n} - 1 - (${idx}) = ${h}\`.`,
                { idx, hIndex: h },
                {
                    arr: sorted, n, idx, h, phase: "done",
                    badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                    actionText: `${stopReason}  ->  return ${h}`,
                    actionColor: PALETTE.emerald,
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result: h, computationComplete: true });
        return steps;
    },
};
