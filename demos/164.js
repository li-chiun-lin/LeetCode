/**
 * Interactive obsidian atelier SVG visualization for LeetCode #164:
 * Maximum Gap.
 * Grounded strictly in `0/164. Maximum Gap.md`:
 *   - if (nums.size() < 2) return 0;
 *   - sort(begin(nums), end(nums), greater<>());
 *   - int currentGap = 0, maxGap = 0;
 *   - for (int i = 1; i < nums.size(); ++i) { currentGap = nums[i - 1] - nums[i]; maxGap = max(maxGap, currentGap); }
 *   - return maxGap;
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

function randInt(lo, hi) {
    return lo + Math.floor(Math.random() * (hi - lo + 1));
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
                    host.appendChild(renderMaxGapSvg(snap));
                },
            },
        ],
    };
}

function renderMaxGapSvg(snap) {
    const { values, phase, scanIdx, currentGap, maxGap, bestIdx, gaps, isNewBest, done } = snap;
    const n = values.length;
    const width = 920;
    const chartY = 60;
    const chartH = 248;
    const midY = chartY + chartH + 14;
    const midH = 166;
    const retY = midY + midH + 12;
    const totalH = retY + 66 + 22;

    const svg = createAtelierCanvas(width, totalH, `Maximum Gap: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "164. Maximum Gap",
        subtitle: `|  n = ${n}  |  Descending sort + adjacent scan`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Top Card: Bar Chart
    drawCard(svg, 32, chartY, 856, chartH);
    const chartTitle = phase === "unsorted" ? "INPUT ARRAY (UNSORTED)" : "SORTED DESCENDING (nums[i - 1] >= nums[i])";
    svg.appendChild(svgEl("text", { x: 52, y: chartY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, chartTitle));

    const plotX = 64;
    const plotW = 792;
    const baseY = chartY + chartH - 36;
    const topY = chartY + 58;
    const maxBarH = baseY - topY;

    const minVal = n > 0 ? Math.min(...values) : 0;
    const maxVal = n > 0 ? Math.max(...values) : 1;
    const span = Math.max(1, maxVal - minVal);
    const barHOf = (v) => (maxVal === minVal ? Math.round(maxBarH * 0.55) : Math.round(22 + ((v - minVal) / span) * (maxBarH - 24)));

    const stepW = n > 0 ? plotW / n : plotW;
    const barW = Math.max(18, Math.min(68, stepW - 18));

    svg.appendChild(svgEl("line", { x1: 52, y1: baseY, x2: 868, y2: baseY, stroke: PALETTE.borderStrong, "stroke-width": 1.3 }));

    const bars = values.map((v, i) => {
        const cx = plotX + stepW * i + stepW / 2;
        const h = barHOf(v);
        return { cx, y: baseY - h, h, v, i };
    });

    bars.forEach((b) => {
        const isCurrPair = scanIdx !== null && (b.i === scanIdx || b.i === scanIdx - 1);
        const isBestPair = bestIdx !== null && (b.i === bestIdx || b.i === bestIdx - 1);

        let fill = phase === "unsorted" ? PALETTE.cardInner : PALETTE.indigoBg;
        let border = phase === "unsorted" ? PALETTE.borderStrong : PALETTE.indigo;
        let bw = 1.4;

        if (done && isBestPair) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            bw = 2.3;
        } else if (isCurrPair) {
            fill = isNewBest ? PALETTE.emeraldBg : PALETTE.brassBg;
            border = isNewBest ? PALETTE.emerald : PALETTE.brassBright;
            bw = 2.2;
        } else if (isBestPair && !done) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            bw = 1.6;
        }

        svg.appendChild(svgEl("rect", { x: b.cx - barW / 2, y: b.y, width: barW, height: b.h, rx: 6, fill, stroke: border, "stroke-width": bw }));
        const valStr = String(b.v);
        svg.appendChild(svgEl("text", { x: b.cx, y: b.y - 11, fill: isCurrPair ? border : done && isBestPair ? PALETTE.emerald : PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(valStr, barW + 14, 12.5, 8.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, valStr));
        svg.appendChild(svgEl("text", { x: b.cx, y: baseY + 14, fill: isCurrPair ? border : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, `i=${b.i}`));
    });

    // Vertical gap caliper between active pair (i-1, i) or best pair on done
    const caliperIdx = done ? bestIdx : scanIdx;
    if (caliperIdx !== null && caliperIdx >= 1 && caliperIdx < n) {
        const leftB = bars[caliperIdx - 1];
        const rightB = bars[caliperIdx];
        const calX = (leftB.cx + rightB.cx) / 2;
        const yHi = Math.min(leftB.y, rightB.y);
        const yLo = Math.max(leftB.y, rightB.y);
        const col = done || isNewBest ? PALETTE.emerald : PALETTE.brassBright;
        const gapVal = values[caliperIdx - 1] - values[caliperIdx];

        svg.appendChild(svgEl("line", { x1: leftB.cx + barW / 2, y1: yHi, x2: calX + 4, y2: yHi, stroke: col, "stroke-width": 1.3, "stroke-dasharray": "3 3" }));
        svg.appendChild(svgEl("line", { x1: calX - 4, y1: yLo, x2: rightB.cx - barW / 2, y2: yLo, stroke: col, "stroke-width": 1.3, "stroke-dasharray": "3 3" }));
        svg.appendChild(svgEl("line", { x1: calX, y1: yHi, x2: calX, y2: yLo, stroke: col, "stroke-width": 2.4, "stroke-linecap": "round" }));
        svg.appendChild(svgEl("circle", { cx: calX, cy: yHi, r: 3.2, fill: col }));
        svg.appendChild(svgEl("circle", { cx: calX, cy: yLo, r: 3.2, fill: col }));

        const pillY = Math.max(chartY + 42, (yHi + yLo) / 2);
        const gapLbl = `Δ=${gapVal}`;
        drawPill(svg, calX, pillY, Math.max(54, gapLbl.length * 8 + 18), 20, gapLbl, {
            fill: done || isNewBest ? PALETTE.emeraldBg : PALETTE.brassBg,
            border: col,
            fg: col,
            fontFamily: FONT_MONO,
            fontSize: 10.5,
        });
    }

    // Middle Left Card: Difference Formula
    drawCard(svg, 32, midY, 408, midH, isNewBest || done ? PALETTE.emerald : PALETTE.border, isNewBest || done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "ADJACENT DIFFERENCE"));

    drawCard(svg, 50, midY + 40, 372, 40, PALETTE.border, 1.2, PALETTE.cardInner, 8);
    const diffExpr = scanIdx !== null ? `currentGap = ${values[scanIdx - 1]} - ${values[scanIdx]} = ${currentGap}` : n < 2 ? "nums.size() < 2 -> return 0" : phase === "unsorted" ? "sort(begin(nums), end(nums), greater<>())" : "currentGap = nums[i - 1] - nums[i]";
    svg.appendChild(svgEl("text", { x: 236, y: midY + 60, fill: scanIdx !== null ? PALETTE.text : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(diffExpr, 352, 12.2, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, diffExpr));

    drawCard(svg, 50, midY + 90, 372, 38, isNewBest || done ? PALETTE.emerald : PALETTE.border, 1.4, isNewBest || done ? PALETTE.emeraldBg : PALETTE.cardInner, 8);
    const maxExpr = `maxGap = max(${snap.prevMaxGap ?? maxGap}, ${currentGap ?? 0}) -> ${maxGap}`;
    svg.appendChild(svgEl("text", { x: 236, y: midY + 109, fill: isNewBest || done ? PALETTE.emerald : PALETTE.brassBright, "font-family": FONT_MONO, "font-size": fitFontSize(maxExpr, 352, 12.5, 9.2, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, maxExpr));

    svg.appendChild(svgEl("text", { x: 52, y: midY + 146, fill: snap.actionColor, "font-family": FONT_MONO, "font-size": fitFontSize(snap.actionText, 368, 10.8, 8.5, true), "dominant-baseline": "central" }, snap.actionText));

    // Middle Right Card: Gap History Bars
    drawCard(svg, 460, midY, 428, midH);
    svg.appendChild(svgEl("text", { x: 480, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RECORDED GAPS"));
    svg.appendChild(svgEl("text", { x: 868, y: midY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" }, `${gaps.length} / ${Math.max(0, n - 1)}`));

    if (gaps.length === 0) {
        svg.appendChild(svgEl("text", { x: 674, y: midY + 92, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" }, n < 2 ? "no adjacent pairs" : "waiting for scan..."));
    } else {
        const visibleGaps = gaps.length <= 6 ? gaps : gaps.slice(-6);
        const maxRef = Math.max(1, ...gaps.map((g) => g.gap));
        const rowH = 18;
        const rowGap = 3;
        const startY = midY + 38;
        visibleGaps.forEach((g, rIdx) => {
            const ry = startY + rIdx * (rowH + rowGap);
            const isBest = g.i === bestIdx && g.gap === maxGap;
            const isCur = g.i === scanIdx;
            const lbl = `[${g.i - 1},${g.i}]`;
            svg.appendChild(svgEl("text", { x: 480, y: ry + rowH / 2, fill: isBest ? PALETTE.emerald : isCur ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "dominant-baseline": "central" }, lbl));
            const trackX = 532;
            const trackW = 266;
            svg.appendChild(svgEl("rect", { x: trackX, y: ry + 2, width: trackW, height: rowH - 4, rx: 4, fill: PALETTE.cardInner, stroke: PALETTE.border, "stroke-width": 1 }));
            const fw = Math.max(3, (g.gap / maxRef) * (trackW - 2));
            if (g.gap > 0) {
                svg.appendChild(svgEl("rect", { x: trackX + 1, y: ry + 3, width: fw, height: rowH - 6, rx: 3, fill: isBest ? PALETTE.emerald : isCur ? PALETTE.brassBright : PALETTE.indigo }));
            }
            svg.appendChild(svgEl("text", { x: 868, y: ry + rowH / 2, fill: isBest ? PALETTE.emerald : PALETTE.text, "font-family": FONT_MONO, "font-size": 10.5, "font-weight": 700, "text-anchor": "end", "dominant-baseline": "central" }, String(g.gap)));
        });
    }

    // Bottom Return Card
    const retCy = retY + 33;
    drawCard(svg, 32, retY, 856, 66, done ? PALETTE.emerald : PALETTE.border, done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 118, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "dominant-baseline": "central" }, "maximumGap(nums)"));

    drawPill(svg, 418, retCy, 134, 36, done ? String(maxGap) : `best: ${maxGap}`, {
        fill: done ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: done ? PALETTE.emerald : PALETTE.borderStrong,
        fg: done ? PALETTE.emerald : PALETTE.textSubtle,
        icon: done ? "check" : null,
        fontFamily: FONT_MONO,
        fontSize: 16,
        strokeWidth: 1.6,
    });
    const rightNote = done && bestIdx !== null ? `pair: ${values[bestIdx - 1]} - ${values[bestIdx]} = ${maxGap}` : done ? "nums.size() < 2 -> 0" : "O(n log n) sort + O(n) scan";
    svg.appendChild(svgEl("text", { x: 868, y: retCy, fill: done ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(rightNote, 320, 11.5, 8.8, true), "text-anchor": "end", "dominant-baseline": "central" }, rightNote));

    return svg;
}

export default {
    id: 164,
    title: "164. Maximum Gap — Descending Sort & Scan",
    subtitle: "Sorts `nums` descending with `greater<>()` and scans adjacent differences `nums[i - 1] - nums[i]`.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { nums: [3, 6, 9, 1] } },
        { name: "Wide Middle Gap", input: { nums: [1, 100, 3, 2, 99, 102] } },
        { name: "All Duplicates", input: { nums: [5, 5, 5, 5] } },
        { name: "Single Element", input: { nums: [10] } },
    ],
    fields: [
        { key: "nums", label: "nums (comma-separated integers)", type: "array", placeholder: "3, 6, 9, 1" },
    ],
    code: [
        "if (nums.size() < 2)",
        "    return 0;",
        "",
        "sort(begin(nums), end(nums), greater<>());",
        "",
        "int currentGap = 0;",
        "int maxGap = 0;",
        "",
        "for (int i = 1; i < nums.size(); ++i) {",
        "    currentGap = nums[i - 1] - nums[i];",
        "    maxGap = max(maxGap, currentGap);",
        "}",
        "",
        "return maxGap;",
    ],
    randomInput() {
        const len = randInt(4, 10);
        return { nums: Array.from({ length: len }, () => randInt(1, 60)) };
    },
    trace(input) {
        const nums = input?.nums;
        if (!Array.isArray(nums) || !nums.every((x) => Number.isInteger(x))) {
            throw new Error("nums must be a comma-separated list of integers.");
        }
        if (nums.length > 20) {
            throw new Error("Please enter at most 20 elements in nums.");
        }

        const steps = [];
        if (nums.length < 2) {
            steps.push(
                makeStep(
                    "Fewer than 2 elements: return 0",
                    "Guard `nums.size() < 2` exits immediately with `0`.",
                    {
                        values: [...nums], phase: "unsorted", scanIdx: null,
                        currentGap: 0, maxGap: 0, prevMaxGap: 0, bestIdx: null,
                        gaps: [], isNewBest: false, done: true,
                        badgeText: "RETURN 0", badgeTone: "emerald", badgeIcon: "check",
                        actionText: "No adjacent pair exists -> return 0", actionColor: PALETTE.emerald,
                    }
                )
            );
            Object.assign(steps.at(-1), { result: 0, computationComplete: true, playbackTruncated: false });
            return steps;
        }

        steps.push(
            makeStep(
                "Input array before sorting",
                "Unsorted values cannot reveal successive sorted gaps directly.",
                {
                    values: [...nums], phase: "unsorted", scanIdx: null,
                    currentGap: null, maxGap: 0, prevMaxGap: 0, bestIdx: null,
                    gaps: [], isNewBest: false, done: false,
                    badgeText: "UNSORTED", badgeTone: "neutral", badgeIcon: null,
                    actionText: "Next: sort(begin(nums), end(nums), greater<>())", actionColor: PALETTE.textMuted,
                }
            )
        );

        const sorted = [...nums].sort((a, b) => b - a);
        steps.push(
            makeStep(
                "Sort `nums` in descending order",
                "Every adjacent difference `nums[i - 1] - nums[i]` is now guaranteed non-negative.",
                {
                    values: sorted, phase: "sorted", scanIdx: null,
                    currentGap: 0, maxGap: 0, prevMaxGap: 0, bestIdx: null,
                    gaps: [], isNewBest: false, done: false,
                    badgeText: "SORTED DESC", badgeTone: "indigo", badgeIcon: "right",
                    actionText: "Initialize currentGap = 0, maxGap = 0", actionColor: PALETTE.indigo,
                }
            )
        );

        let maxGap = 0;
        let bestIdx = 1;
        const gaps = [];

        for (let i = 1; i < sorted.length; i += 1) {
            const currentGap = sorted[i - 1] - sorted[i];
            const prevMaxGap = maxGap;
            const isNewBest = i === 1 ? currentGap > 0 : currentGap > maxGap;
            if (currentGap > maxGap) {
                maxGap = currentGap;
                bestIdx = i;
            }
            gaps.push({ i, gap: currentGap });

            steps.push(
                makeStep(
                    `i = ${i}: ${sorted[i - 1]} - ${sorted[i]} = ${currentGap}`,
                    isNewBest ? `New maximum gap found: updated maxGap from ${prevMaxGap} to ${maxGap}.` : `maxGap remains ${maxGap} (${currentGap} <= ${prevMaxGap}).`,
                    {
                        values: sorted, phase: "sorted", scanIdx: i,
                        currentGap, maxGap, prevMaxGap, bestIdx,
                        gaps: [...gaps], isNewBest, done: false,
                        badgeText: isNewBest ? "NEW MAX" : "SCAN",
                        badgeTone: isNewBest ? "emerald" : "brass",
                        badgeIcon: isNewBest ? "check" : "right",
                        actionText: isNewBest ? `maxGap updated: ${prevMaxGap} -> ${maxGap}` : `keep maxGap = ${maxGap}`,
                        actionColor: isNewBest ? PALETTE.emerald : PALETTE.brassBright,
                    }
                )
            );
        }

        steps.push(
            makeStep(
                `Complete: return maxGap = ${maxGap}`,
                `Checked all ${sorted.length - 1} adjacent pairs in descending order.`,
                {
                    values: sorted, phase: "sorted", scanIdx: null,
                    currentGap: sorted[bestIdx - 1] - sorted[bestIdx], maxGap, prevMaxGap: maxGap, bestIdx,
                    gaps: [...gaps], isNewBest: false, done: true,
                    badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                    actionText: `return maxGap -> ${maxGap}`, actionColor: PALETTE.emerald,
                }
            )
        );

        Object.assign(steps.at(-1), { result: maxGap, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
