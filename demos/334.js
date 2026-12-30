/**
 * Interactive atelier SVG visualization for LeetCode #334: Increasing Triplet Subsequence.
 * Grounded strictly in `0/334. Increasing Triplet Subsequence.md`:
 *   - int firstMin = INT_MAX, secondMin = INT_MAX;
 *   - if (firstMin >= nums[i]) firstMin = nums[i];
 *   - else if (secondMin >= nums[i]) secondMin = nums[i];
 *   - else return true;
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
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

function renderTripletSvg(snap) {
    const { nums, activeIdx, firstMin, secondMin, firstIdx, secondIdx, branch, witnessTriplet } = snap;
    const n = nums.length;
    const chartY = 58;
    const chartH = 228;

    const midY = chartY + chartH + 12;
    const midH = 148;

    const returnY = midY + midH + 12;
    const totalH = returnY + 64 + 22;

    const svg = createAtelierCanvas(920, totalH, `Increasing Triplet Subsequence state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "334. Increasing Triplet",
        subtitle: `|  Greedy thresholds  |  O(n) time, O(1) space`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 1. Elevation Bar Chart
    drawCard(svg, 32, chartY, 856, chartH, branch === "found" ? PALETTE.emerald : PALETTE.border, branch === "found" ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: chartY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "nums  ELEVATION  &  THRESHOLD LINES"));

    const minVal = Math.min(...nums, 0);
    const maxVal = Math.max(...nums, 1);
    const span = Math.max(1, maxVal - minVal);
    const plotX = 70;
    const plotW = 790;
    const plotTop = chartY + 46;
    const plotBottom = chartY + chartH - 34;
    const plotH = plotBottom - plotTop;
    const valToY = (v) => plotBottom - ((v - minVal) / span) * plotH;
    const zeroY = valToY(0);

    // Baseline
    svg.appendChild(svgEl("line", { x1: plotX - 10, y1: zeroY, x2: plotX + plotW, y2: zeroY, stroke: PALETTE.borderStrong, "stroke-width": 1.2 }));

    const gap = n <= 8 ? 18 : n <= 14 ? 10 : 5;
    const barW = Math.max(12, Math.min(62, Math.floor((plotW - (n - 1) * gap) / n)));
    const totalW = n * barW + (n - 1) * gap;
    const startX = plotX + (plotW - totalW) / 2;

    const barMeta = [];
    for (let i = 0; i < n; i += 1) {
        const val = nums[i];
        const x = startX + i * (barW + gap);
        const cx = x + barW / 2;
        const yVal = valToY(val);
        const topY = Math.min(yVal, zeroY);
        const h = Math.max(4, Math.abs(zeroY - yVal));
        const isActive = i === activeIdx;
        const isWitness = witnessTriplet && witnessTriplet.includes(i);
        const isFirst = i === firstIdx;
        const isSecond = i === secondIdx;

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.textMuted;
        let sw = 1.3;

        if (isWitness) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            sw = 2.1;
        } else if (isActive && branch === "first") {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
            sw = 2.1;
        } else if (isActive && branch === "second") {
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            sw = 2.1;
        } else if (isFirst) {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
            sw = 1.6;
        } else if (isSecond) {
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            sw = 1.6;
        } else if (activeIdx !== null && i < activeIdx) {
            fill = "#101721";
            border = PALETTE.border;
            fg = PALETTE.textSubtle;
        }

        drawCard(svg, x, topY, barW, h, border, sw, fill, 6);
        svg.appendChild(svgEl("text", { x: cx, y: topY - 10, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(String(val), barW + 10, 11.5, 8.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(val)));
        svg.appendChild(svgEl("text", { x: cx, y: plotBottom + 16, fill: isActive || isWitness ? fg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, `i=${i}`));
        barMeta.push({ cx, topY, val });
    }

    // Dashed threshold lines
    if (firstMin !== null) {
        const ly = valToY(firstMin);
        svg.appendChild(svgEl("line", { x1: plotX - 10, y1: ly, x2: plotX + plotW, y2: ly, stroke: PALETTE.teal, "stroke-width": 1.6, "stroke-dasharray": "6 4", opacity: "0.85" }));
        svg.appendChild(svgEl("text", { x: plotX - 14, y: ly, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 9.8, "font-weight": 700, "text-anchor": "end", "dominant-baseline": "central" }, `1st=${firstMin}`));
    }
    if (secondMin !== null) {
        const ly = valToY(secondMin);
        svg.appendChild(svgEl("line", { x1: plotX - 10, y1: ly, x2: plotX + plotW, y2: ly, stroke: PALETTE.brass, "stroke-width": 1.6, "stroke-dasharray": "6 4", opacity: "0.85" }));
        svg.appendChild(svgEl("text", { x: plotX - 14, y: ly, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 9.8, "font-weight": 700, "text-anchor": "end", "dominant-baseline": "central" }, `2nd=${secondMin}`));
    }

    // Witness arc on top when triplet is found
    if (witnessTriplet && witnessTriplet.length === 3) {
        const [a, b, c] = witnessTriplet;
        const pa = barMeta[a];
        const pb = barMeta[b];
        const pc = barMeta[c];
        const seg = (u, v) => {
            const p0 = [u.cx, u.topY - 2];
            const p2 = [v.cx, v.topY - 2];
            const p1 = [(p0[0] + p2[0]) / 2, Math.min(p0[1], p2[1]) - 22];
            const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
            svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 6, "stroke-linecap": "round" }));
            svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.emerald, "stroke-width": 2.4, "stroke-linecap": "round" }));
            const pt = quadBezierPoint(p0, p1, p2, 0.5);
            svg.appendChild(svgEl("circle", { cx: pt[0], cy: pt[1], r: 3, fill: PALETTE.emerald }));
        };
        seg(pa, pb);
        seg(pb, pc);
    }

    // 2. Middle Split: Threshold Slots | 3-Branch Decision Ladder
    const leftW = 398;
    const rightX = 32 + leftW + 16;
    const rightW = 442;

    drawCard(svg, 32, midY, leftW, midH);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "GREEDY THRESHOLDS"));

    const drawSlot = (sx, label, val, sub, colorBg, colorBorder, colorFg) => {
        drawCard(svg, sx, midY + 42, 160, 74, colorBorder, 1.6, colorBg, 10);
        svg.appendChild(svgEl("text", { x: sx + 80, y: midY + 60, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, label));
        const valText = val === null ? "INT_MAX" : String(val);
        svg.appendChild(svgEl("text", { x: sx + 80, y: midY + 84, fill: colorFg, "font-family": FONT_MONO, "font-size": fitFontSize(valText, 136, 19, 12, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, valText));
        svg.appendChild(svgEl("text", { x: sx + 80, y: midY + 105, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" }, sub));
    };

    drawSlot(54, "firstMin", firstMin, firstIdx !== null ? `set at i=${firstIdx}` : "unset", firstMin !== null ? PALETTE.tealBg : PALETTE.cardInner, firstMin !== null ? PALETTE.teal : PALETTE.borderStrong, firstMin !== null ? PALETTE.tealBright : PALETTE.textSubtle);
    svg.appendChild(svgEl("text", { x: 231, y: midY + 79, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 18, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "<"));
    drawSlot(248, "secondMin", secondMin, secondIdx !== null ? `set at i=${secondIdx}` : "unset", secondMin !== null ? PALETTE.brassBg : PALETTE.cardInner, secondMin !== null ? PALETTE.brass : PALETTE.borderStrong, secondMin !== null ? PALETTE.brassBright : PALETTE.textSubtle);

    svg.appendChild(svgEl("text", { x: 52, y: midY + 132, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10.5, "dominant-baseline": "central" }, snap.insightNote));

    drawCard(svg, rightX, midY, rightW, midH);
    svg.appendChild(svgEl("text", { x: rightX + 20, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "BRANCH EVALUATION"));

    const curValStr = activeIdx !== null ? String(nums[activeIdx]) : "nums[i]";
    const rows = [
        { key: "first", expr: `if (firstMin >= ${curValStr})`, act: "firstMin = nums[i]", color: PALETTE.teal, bg: PALETTE.tealBg, fg: PALETTE.tealBright },
        { key: "second", expr: `else if (secondMin >= ${curValStr})`, act: "secondMin = nums[i]", color: PALETTE.brass, bg: PALETTE.brassBg, fg: PALETTE.brassBright },
        { key: "found", expr: `else  (${curValStr} > secondMin)`, act: "return true;", color: PALETTE.emerald, bg: PALETTE.emeraldBg, fg: PALETTE.emerald },
    ];
    rows.forEach((r, idx) => {
        const ry = midY + 38 + idx * 33;
        const active = branch === r.key;
        drawCard(svg, rightX + 16, ry, rightW - 32, 27, active ? r.color : PALETTE.border, active ? 1.6 : 1.0, active ? r.bg : PALETTE.cardInner, 6);
        svg.appendChild(svgEl("text", { x: rightX + 28, y: ry + 13.5, fill: active ? r.fg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(r.expr, 240, 10.8, 8.6, true), "font-weight": active ? 700 : 500, "dominant-baseline": "central" }, r.expr));
        svg.appendChild(svgEl("text", { x: rightX + rightW - 26, y: ry + 13.5, fill: active ? r.fg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.2, "font-weight": active ? 700 : 500, "text-anchor": "end", "dominant-baseline": "central" }, r.act));
    });

    // 3. Return Card
    const retCy = returnY + 32;
    const isDone = branch === "found" || branch === "not_found";
    drawCard(svg, 32, returnY, 856, 64, branch === "found" ? PALETTE.emerald : branch === "not_found" ? PALETTE.crimson : PALETTE.border, isDone ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 118, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "dominant-baseline": "central" }, "increasingTriplet(nums)"));

    if (branch === "found") {
        drawPill(svg, 412, retCy, 134, 34, "true", { fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 16.5, fontWeight: 700, icon: "check" });
    } else if (branch === "not_found") {
        drawPill(svg, 412, retCy, 134, 34, "false", { fill: PALETTE.crimsonBg, border: PALETTE.crimson, fg: PALETTE.crimsonBright, fontFamily: FONT_MONO, fontSize: 16.5, fontWeight: 700, icon: "cross" });
    } else {
        drawPill(svg, 412, retCy, 134, 32, "scanning...", { fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textSubtle, fontFamily: FONT_MONO, fontSize: 12 });
    }

    svg.appendChild(
        svgEl("text", { x: 868, y: retCy, fill: branch === "found" ? PALETTE.emerald : branch === "not_found" ? PALETTE.crimsonBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(snap.footerRight, 355, 11.2, 8.8, true), "text-anchor": "end", "dominant-baseline": "central" }, snap.footerRight)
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
                    host.appendChild(renderTripletSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 334,
    title: "334. Increasing Triplet Subsequence — Two Thresholds",
    subtitle:
        "Tracks `firstMin` and `secondMin` in one $O(n)$ pass with $O(1)$ space; finding any element strictly larger than `secondMin` guarantees a valid triplet.",
    stageOnly: true,
    presets: [
        { name: "Subtle Reset", input: { nums: [20, 100, 10, 12, 5, 13] } },
        { name: "Simple Rising", input: { nums: [1, 2, 3, 4, 5] } },
        { name: "Strictly Decreasing", input: { nums: [5, 4, 3, 2, 1] } },
        { name: "Valley Peak", input: { nums: [2, 1, 5, 0, 4, 6] } },
    ],
    fields: [
        { key: "nums", label: "nums (comma-separated integers)", type: "array", placeholder: "20, 100, 10, 12, 5, 13" },
    ],
    code: [
        "int firstMin = INT_MAX;",
        "int secondMin = INT_MAX;",
        "",
        "for (int i = 0; i < nums.size(); ++i) {",
        "    if (firstMin >= nums[i]) {",
        "        firstMin = nums[i];",
        "    } else if (secondMin >= nums[i]) {",
        "        secondMin = nums[i];",
        "    } else {",
        "        return true;",
        "    }",
        "}",
        "",
        "return false;",
    ],
    randomInput() {
        const len = 6 + Math.floor(Math.random() * 6);
        const decreasing = Math.random() < 0.3;
        const nums = [];
        for (let i = 0; i < len; i += 1) {
            if (decreasing) {
                nums.push(25 - i * 3 + (Math.random() < 0.35 ? 1 : 0));
            } else {
                nums.push(Math.floor(Math.random() * 35) - 5);
            }
        }
        return { nums };
    },
    trace(input) {
        const nums = input?.nums;
        if (!Array.isArray(nums) || nums.length === 0) {
            throw new Error("nums must contain at least 1 integer.");
        }
        if (nums.length > 24) {
            throw new Error("Please enter at most 24 elements in nums.");
        }
        if (!nums.every((x) => Number.isInteger(x))) {
            throw new Error("All elements in nums must be integers.");
        }

        const steps = [];
        let firstMin = null;
        let secondMin = null;
        let firstIdx = null;
        let secondIdx = null;
        let secondPrevIdx = null;

        steps.push(
            makeStep("Initialize `firstMin = INT_MAX`, `secondMin = INT_MAX`", "Track the smallest first and second elements of a potential increasing triplet.", {
                nums, activeIdx: null, firstMin, secondMin, firstIdx, secondIdx,
                branch: "init", witnessTriplet: null,
                badgeText: "INITIALIZE", badgeTone: "neutral", badgeIcon: null,
                insightNote: "secondMin is only set after a smaller firstMin appeared earlier.",
                footerRight: `n = ${nums.length}`,
            })
        );

        for (let i = 0; i < nums.length; i += 1) {
            const val = nums[i];
            if (firstMin === null || firstMin >= val) {
                firstMin = val;
                firstIdx = i;
                const resetNote = secondMin !== null
                    ? `firstMin lowered to ${val}, but secondMin=${secondMin} still has an earlier partner.`
                    : `Smallest value seen so far is now ${val}.`;
                steps.push(
                    makeStep(`i = ${i}: update firstMin = ${val}`, resetNote, {
                        nums, activeIdx: i, firstMin, secondMin, firstIdx, secondIdx,
                        branch: "first", witnessTriplet: null,
                        badgeText: `firstMin = ${val}`, badgeTone: "teal", badgeIcon: "down",
                        insightNote: resetNote,
                        footerRight: `nums[${i}] = ${val} <= previous firstMin`,
                    })
                );
            } else if (secondMin === null || secondMin >= val) {
                secondMin = val;
                secondIdx = i;
                secondPrevIdx = firstIdx;
                steps.push(
                    makeStep(`i = ${i}: update secondMin = ${val}`, `Found pair (${nums[secondPrevIdx]}, ${val}) with indices (${secondPrevIdx}, ${i}).`, {
                        nums, activeIdx: i, firstMin, secondMin, firstIdx, secondIdx,
                        branch: "second", witnessTriplet: null,
                        badgeText: `secondMin = ${val}`, badgeTone: "brass", badgeIcon: "up_right",
                        insightNote: `Witness pair exists: nums[${secondPrevIdx}]=${nums[secondPrevIdx]} < nums[${i}]=${val}`,
                        footerRight: `nums[${i}] = ${val} > firstMin (${firstMin})`,
                    })
                );
            } else {
                const witness = [secondPrevIdx, secondIdx, i];
                steps.push(
                    makeStep(`Triplet found: return true`, `nums[${i}] = ${val} > secondMin (${secondMin}). Witness indices: (${witness[0]}, ${witness[1]}, ${witness[2]}) -> (${nums[witness[0]]}, ${nums[witness[1]]}, ${nums[witness[2]]}).`, {
                        nums, activeIdx: i, firstMin, secondMin, firstIdx, secondIdx,
                        branch: "found", witnessTriplet: witness,
                        badgeText: "TRIPLET FOUND", badgeTone: "emerald", badgeIcon: "check",
                        insightNote: `Witness: (${nums[witness[0]]}, ${nums[witness[1]]}, ${nums[witness[2]]}) at i=${witness.join(",")}`,
                        footerRight: `${nums[witness[0]]} < ${nums[witness[1]]} < ${nums[witness[2]]}`,
                    })
                );
                Object.assign(steps[steps.length - 1], { result: true, computationComplete: true });
                return steps;
            }
        }

        steps.push(
            makeStep("No triplet found: return false", `Finished scanning all ${nums.length} elements without seeing a value > secondMin.`, {
                nums, activeIdx: null, firstMin, secondMin, firstIdx, secondIdx,
                branch: "not_found", witnessTriplet: null,
                badgeText: "FALSE", badgeTone: "crimson", badgeIcon: "cross",
                insightNote: "No element exceeded secondMin.",
                footerRight: `Checked all ${nums.length} elements`,
            })
        );
        Object.assign(steps[steps.length - 1], { result: false, computationComplete: true });
        return steps;
    },
};
