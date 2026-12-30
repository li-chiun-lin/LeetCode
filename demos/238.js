/**
 * Interactive obsidian atelier SVG stage for LeetCode #238:
 * Product of Array Except Self.
 * Grounded strictly in `0/238. Product of Array Except Self.md`.
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    TONES,
    createAtelierCanvas,
    drawArrowhead,
    drawAtelierHeader,
    drawCard,
    drawPill,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

const STAGE_W = 920;
const STAGE_H = 548;

function drawArrayTrack(svg, { label, subLabel, vals, x0, y0, w, activeIdx, activeTone, accentFill, highlightIndices = new Set(), labelColor = PALETTE.text, prefixIdx = 0 }) {
    const count = vals.length;
    const gap = Math.max(5, Math.min(12, Math.floor(100 / Math.max(1, count))));
    const tileW = Math.min(72, Math.floor((w - 130 - (count - 1) * gap) / count));
    const tileH = 40;
    const startX = x0 + 114;
    const cy = y0 + tileH / 2;

    svg.appendChild(svgEl("text", { x: x0, y: cy - 6, fill: labelColor, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "dominant-baseline": "central" }, label));
    svg.appendChild(svgEl("text", { x: x0, y: cy + 10, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "dominant-baseline": "central" }, subLabel));

    const centers = [];
    for (let i = 0; i < count; i += 1) {
        const tx = startX + i * (tileW + gap);
        const val = vals[i];
        const isSet = val !== null && val !== undefined;
        const isActive = i === activeIdx;
        const isHl = highlightIndices.has(i);
        const tone = TONES[activeTone] || TONES.brass;

        let fill = isSet ? accentFill : PALETTE.cardInner;
        let border = isSet ? PALETTE.borderStrong : PALETTE.border;
        let fg = isSet ? PALETTE.text : PALETTE.textSubtle;
        let bw = 1.3;

        if (isActive) {
            svg.appendChild(svgEl("rect", { x: tx - 3, y: y0 - 3, width: tileW + 6, height: tileH + 6, rx: 10, fill: "none", stroke: tone.glow, "stroke-width": 3.5 }));
            fill = tone.fill;
            border = tone.border;
            fg = tone.fg;
            bw = 2.1;
        } else if (isHl) {
            fill = tone.fill;
            border = tone.border;
            fg = tone.fg;
            bw = 1.9;
        }

        svg.appendChild(svgEl("rect", { x: tx, y: y0, width: tileW, height: tileH, rx: 7, fill, stroke: border, "stroke-width": bw }));
        const str = isSet ? String(val) : "-";
        svg.appendChild(
            svgEl("text", { x: tx + tileW / 2, y: cy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(str, tileW - 10, 14, 8.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, str)
        );
        svg.appendChild(
            svgEl("text", { x: tx + tileW / 2, y: y0 + tileH + 11, fill: isActive || isHl ? tone.fg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9, "text-anchor": "middle", "dominant-baseline": "central" }, `${prefixIdx + i}`)
        );
        centers.push({ cx: tx + tileW / 2, top: y0, bottom: y0 + tileH, cy });
    }
    return centers;
}

function renderProductSvg(snap) {
    const { nums, prefix, suffix, result, runningProduct, activeI, phase, badgeText, badgeTone, badgeIcon, eqText, eqColor } = snap;
    const svg = createAtelierCanvas(STAGE_W, STAGE_H, `Product of Array Except Self: ${badgeText}`);

    drawAtelierHeader(svg, {
        title: "238. Product of Array Except Self",
        subtitle: "|  Prefix & suffix product arrays (no division)",
        badgeText,
        badgeTone,
        badgeIcon,
    });

    // Card 1: Input nums + runningProduct
    const c1Y = 60;
    const c1H = 104;
    drawCard(svg, 32, c1Y, 856, c1H, PALETTE.border, 1.4);
    const rpTone = phase === "prefix" ? "teal" : phase === "suffix" ? "indigo" : "brass";
    drawPill(svg, 782, c1Y + 18, 174, 24, `runningProduct = ${runningProduct}`, {
        fill: TONES[rpTone].fill,
        border: TONES[rpTone].border,
        fg: TONES[rpTone].fg,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
    });
    const numsPos = drawArrayTrack(svg, {
        label: "nums",
        subLabel: `n = ${nums.length}`,
        vals: nums,
        x0: 52,
        y0: c1Y + 38,
        w: 816,
        activeIdx: activeI,
        activeTone: phase === "prefix" ? "teal" : phase === "suffix" ? "indigo" : "brass",
        accentFill: PALETTE.cardInner,
        labelColor: PALETTE.text,
    });

    // Card 2: Prefix & Suffix tracks
    const c2Y = 178;
    const c2H = 186;
    drawCard(svg, 32, c2Y, 856, c2H, PALETTE.border, 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: c2Y + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "EXCLUSIVE PREFIX & SUFFIX PRODUCTS")
    );
    svg.appendChild(
        svgEl("text", { x: 868, y: c2Y + 18, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" }, "result[i] = prefix[i] * suffix[i + 1]")
    );

    const prePos = drawArrayTrack(svg, {
        label: "prefix",
        subLabel: `size = ${nums.length + 1}`,
        vals: prefix,
        x0: 52,
        y0: c2Y + 42,
        w: 816,
        activeIdx: phase === "prefix" && activeI !== null ? activeI + 1 : phase === "suffix" && activeI !== null ? activeI : null,
        activeTone: "teal",
        accentFill: "#122126",
        labelColor: PALETTE.tealBright,
    });

    const sufPos = drawArrayTrack(svg, {
        label: "suffix",
        subLabel: `size = ${nums.length + 1}`,
        vals: suffix,
        x0: 52,
        y0: c2Y + 114,
        w: 816,
        activeIdx: phase === "suffix" && activeI !== null ? activeI : null,
        highlightIndices: phase === "suffix" && activeI !== null ? new Set([activeI + 1]) : new Set(),
        activeTone: "indigo",
        accentFill: "#141d2c",
        labelColor: PALETTE.indigo,
    });

    // Card 3: Output result + formula bar
    const c3Y = 378;
    const c3H = 152;
    drawCard(svg, 32, c3Y, 856, c3H, phase === "done" ? PALETTE.emerald : PALETTE.border, phase === "done" ? 1.8 : 1.4);
    const resPos = drawArrayTrack(svg, {
        label: "result",
        subLabel: `size = ${nums.length}`,
        vals: result,
        x0: 52,
        y0: c3Y + 32,
        w: 816,
        activeIdx: phase === "suffix" ? activeI : null,
        activeTone: "emerald",
        accentFill: phase === "done" ? PALETTE.emeraldBg : "#13241f",
        labelColor: PALETTE.emerald,
    });

    drawCard(svg, 52, c3Y + 98, 816, 36, phase === "done" ? PALETTE.emerald : PALETTE.border, 1.2, PALETTE.cardInner, 8);
    svg.appendChild(
        svgEl("text", { x: 460, y: c3Y + 116, fill: eqColor, "font-family": FONT_MONO, "font-size": fitFontSize(eqText, 780, 12.5, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, eqText)
    );

    // Top-layer beams
    if (phase === "prefix" && activeI !== null) {
        const g = svgEl("g", { class: "pv-atelier-beam" });
        const from = numsPos[activeI];
        const to = prePos[activeI + 1];
        g.appendChild(svgEl("line", { x1: from.cx, y1: from.bottom + 2, x2: to.cx, y2: to.top - 5, stroke: PALETTE.tealGlow, "stroke-width": 6, "stroke-linecap": "round" }));
        g.appendChild(svgEl("line", { x1: from.cx, y1: from.bottom + 2, x2: to.cx, y2: to.top - 5, stroke: PALETTE.tealBright, "stroke-width": 2.2, "stroke-linecap": "round" }));
        drawArrowhead(g, [from.cx, from.bottom + 2], [to.cx, to.top - 2], PALETTE.tealBright, 7.5, 4.2);
        svg.appendChild(g);
    }

    if (phase === "suffix" && activeI !== null) {
        const g = svgEl("g", { class: "pv-atelier-beam" });
        const pNode = prePos[activeI];
        const sNode = sufPos[activeI + 1];
        const rNode = resPos[activeI];

        // Beam from prefix[i] down to result[i]
        g.appendChild(svgEl("path", { d: `M ${pNode.cx} ${pNode.bottom + 2} C ${pNode.cx - 24} ${sNode.cy}, ${rNode.cx - 20} ${rNode.top - 30}, ${rNode.cx - 6} ${rNode.top - 2}`, fill: "none", stroke: PALETTE.teal, "stroke-width": 2.2, "stroke-dasharray": "5 4", "stroke-linecap": "round" }));
        drawArrowhead(g, [rNode.cx - 10, rNode.top - 14], [rNode.cx - 6, rNode.top - 2], PALETTE.teal, 7, 3.8);

        // Beam from suffix[i+1] down to result[i]
        g.appendChild(svgEl("line", { x1: sNode.cx, y1: sNode.bottom + 2, x2: rNode.cx + 6, y2: rNode.top - 4, stroke: PALETTE.indigoGlow, "stroke-width": 6, "stroke-linecap": "round" }));
        g.appendChild(svgEl("line", { x1: sNode.cx, y1: sNode.bottom + 2, x2: rNode.cx + 6, y2: rNode.top - 4, stroke: PALETTE.indigo, "stroke-width": 2.2, "stroke-linecap": "round" }));
        drawArrowhead(g, [sNode.cx, sNode.bottom + 2], [rNode.cx + 6, rNode.top - 2], PALETTE.indigo, 7.5, 4.2);

        svg.appendChild(g);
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
                    host.appendChild(renderProductSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 238,
    title: "238. Product of Array Except Self",
    subtitle:
        "Builds exclusive `prefix` products left-to-right, then `suffix` products right-to-left while combining `prefix[i] * suffix[i + 1]`.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { nums: [1, 2, 3, 4] } },
        { name: "Single Zero", input: { nums: [-1, 1, 0, -3, 3] } },
        { name: "Two Zeros", input: { nums: [2, 0, 4, 0, 5] } },
        { name: "Negatives", input: { nums: [-2, 3, -4, 5] } },
    ],
    fields: [
        { key: "nums", label: "nums (comma-separated integers)", type: "array", placeholder: "1, 2, 3, 4" },
    ],
    code: [
        "int n = nums.size();",
        "vector<int> result(n);",
        "vector<int> prefix(n + 1);",
        "vector<int> suffix(n + 1);",
        "int runningProduct = 1;",
        "",
        "prefix[0] = 1;",
        "for (int i = 0; i < n; ++i) {",
        "    runningProduct *= nums[i];",
        "    prefix[i + 1] = runningProduct;",
        "}",
        "",
        "runningProduct = 1;",
        "suffix[n] = 1;",
        "for (int i = n - 1; i >= 0; --i) {",
        "    runningProduct *= nums[i];",
        "    suffix[i] = runningProduct;",
        "    result[i] = prefix[i] * suffix[i + 1];",
        "}",
        "return result;",
    ],
    randomInput() {
        const len = 4 + Math.floor(Math.random() * 4);
        const nums = Array.from({ length: len }, () => {
            const v = Math.floor(Math.random() * 9) - 3;
            return v === 0 && Math.random() < 0.6 ? 2 : v;
        });
        return { nums };
    },
    trace(input) {
        const nums = input?.nums;
        if (!Array.isArray(nums) || nums.length < 2) {
            throw new Error("nums must contain at least 2 integers.");
        }
        if (nums.length > 10) {
            throw new Error("Please enter at most 10 integers for clear display.");
        }
        if (!nums.every((v) => Number.isInteger(v))) {
            throw new Error("All elements in nums must be integers.");
        }

        const n = nums.length;
        const prefix = new Array(n + 1).fill(null);
        const suffix = new Array(n + 1).fill(null);
        const result = new Array(n).fill(null);
        const steps = [];

        prefix[0] = 1;
        let runningProduct = 1;

        steps.push(
            makeStep("Initialize prefix[0] = 1", "Set runningProduct = 1 and anchor the empty prefix product at index 0.", {
                nums,
                prefix: prefix.slice(),
                suffix: suffix.slice(),
                result: result.slice(),
                runningProduct,
                activeI: null,
                phase: "init",
                badgeText: "INIT",
                badgeTone: "neutral",
                badgeIcon: null,
                eqText: "prefix[0] = 1  |  ready for forward pass",
                eqColor: PALETTE.textMuted,
            })
        );

        for (let i = 0; i < n; i += 1) {
            const prev = runningProduct;
            runningProduct = Math.imul(runningProduct, nums[i]);
            prefix[i + 1] = runningProduct;
            steps.push(
                makeStep(`Prefix i = ${i}: prefix[${i + 1}] = ${runningProduct}`, `Multiply runningProduct (${prev}) by nums[${i}] (${nums[i]}).`, {
                    nums,
                    prefix: prefix.slice(),
                    suffix: suffix.slice(),
                    result: result.slice(),
                    runningProduct,
                    activeI: i,
                    phase: "prefix",
                    badgeText: "PREFIX PASS",
                    badgeTone: "teal",
                    badgeIcon: "right",
                    eqText: `prefix[${i + 1}] = ${prev} * ${nums[i]} = ${runningProduct}`,
                    eqColor: PALETTE.tealBright,
                })
            );
        }

        runningProduct = 1;
        suffix[n] = 1;
        steps.push(
            makeStep(`Reset runningProduct = 1, suffix[${n}] = 1`, "Anchor the empty suffix product on the right before scanning backward.", {
                nums,
                prefix: prefix.slice(),
                suffix: suffix.slice(),
                result: result.slice(),
                runningProduct,
                activeI: null,
                phase: "suffix",
                badgeText: "SUFFIX INIT",
                badgeTone: "indigo",
                badgeIcon: "left",
                eqText: `suffix[${n}] = 1  |  ready for backward pass`,
                eqColor: PALETTE.indigo,
            })
        );

        for (let i = n - 1; i >= 0; i -= 1) {
            const prev = runningProduct;
            runningProduct = Math.imul(runningProduct, nums[i]);
            suffix[i] = runningProduct;
            result[i] = Math.imul(prefix[i], suffix[i + 1]);
            steps.push(
                makeStep(
                    `Suffix & combine i = ${i}: result[${i}] = ${result[i]}`,
                    `suffix[${i}] = ${prev} * ${nums[i]} = ${runningProduct}, and result[${i}] = prefix[${i}] (${prefix[i]}) * suffix[${i + 1}] (${suffix[i + 1]}).`,
                    {
                        nums,
                        prefix: prefix.slice(),
                        suffix: suffix.slice(),
                        result: result.slice(),
                        runningProduct,
                        activeI: i,
                        phase: "suffix",
                        badgeText: "COMBINE",
                        badgeTone: "emerald",
                        badgeIcon: "left",
                        eqText: `result[${i}] = prefix[${i}] (${prefix[i]}) * suffix[${i + 1}] (${suffix[i + 1]}) = ${result[i]}`,
                        eqColor: PALETTE.emerald,
                    }
                )
            );
        }

        steps.push(
            makeStep(`Complete: [${result.join(", ")}]`, "All exclusive products computed in O(n) time without division.", {
                nums,
                prefix: prefix.slice(),
                suffix: suffix.slice(),
                result: result.slice(),
                runningProduct,
                activeI: null,
                phase: "done",
                badgeText: "COMPLETE",
                badgeTone: "emerald",
                badgeIcon: "check",
                eqText: `return [${result.join(", ")}]   |   O(n) time, O(n) extra space`,
                eqColor: PALETTE.emerald,
            })
        );

        Object.assign(steps.at(-1), { result, computationComplete: true });
        return steps;
    },
};
