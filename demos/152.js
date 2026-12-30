/**
 * Interactive atelier SVG visualization for LeetCode #152: Maximum Product Subarray.
 * Grounded strictly in `0/152. Maximum Product Subarray.md`:
 *   - maxProd, minProd, bestProd initialized to nums[0]
 *   - candFromMax = maxProd * nums[i], candFromMin = minProd * nums[i]
 *   - extendedMax = max(candFromMax, candFromMin), extendedMin = min(candFromMax, candFromMin)
 *   - maxProd = max(extendedMax, nums[i]), minProd = min(extendedMin, nums[i])
 *   - bestProd = max(bestProd, maxProd)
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
    svgEl,
} from "../site/atelier_svg.js";

function computeTileLayout(n, cardY) {
    const gap = n <= 8 ? 14 : 8;
    const maxW = 808;
    const tileW = Math.min(86, Math.floor((maxW - (n - 1) * gap) / n));
    const tileH = 54;
    const totalW = n * tileW + (n - 1) * gap;
    const sx = (920 - totalW) / 2;
    const y0 = cardY + 58;
    const tiles = Array.from({ length: n }, (_, i) => {
        const x = sx + i * (tileW + gap);
        return { x, y: y0, w: tileW, h: tileH, cx: x + tileW / 2, cy: y0 + tileH / 2 };
    });
    return { tiles, cardH: 162 };
}

function renderMaxProdSvg(snap) {
    const { nums, i, phase } = snap;
    const n = nums.length;
    const topY = 58;
    const { tiles, cardH: topH } = computeTileLayout(n, topY);

    const midY = topY + topH + 14;
    const midH = 214;
    const retY = midY + midH + 14;
    const retH = 68;
    const totalH = retY + retH + 22;

    const svg = createAtelierCanvas(920, totalH, `Maximum Product Subarray: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "152. Max Product Subarray",
        subtitle: "|  Track maxProd & minProd across sign flips",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Top Card: nums array + best span
    drawCard(svg, 32, topY, 856, topH);
    svg.appendChild(svgEl("text", { x: 52, y: topY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14.5, "font-weight": 700, "dominant-baseline": "central" }, "nums"));
    svg.appendChild(svgEl("text", { x: 100, y: topY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" }, `(n = ${n})`));

    if (snap.isNegFlip) {
        drawPill(svg, 780, topY + 20, 174, 22, "NEGATIVE: SIGN FLIP", {
            fill: PALETTE.crimsonBg, border: PALETTE.crimson, fg: PALETTE.crimsonBright, fontFamily: FONT_UI, fontSize: 9.8, fontWeight: 700,
        });
    } else if (snap.isZeroReset) {
        drawPill(svg, 780, topY + 20, 174, 22, "ZERO: PRODUCT RESET", {
            fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_UI, fontSize: 9.8, fontWeight: 700,
        });
    } else {
        drawPill(svg, 790, topY + 20, 152, 22, `bestProd = ${snap.bestProd}`, {
            fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 11, fontWeight: 700,
        });
    }

    // Highlight current best subarray bracket behind tiles
    if (snap.bestSpan) {
        const [bl, br] = snap.bestSpan;
        const bx = tiles[bl].x - 5;
        const bw = tiles[br].x + tiles[br].w + 5 - bx;
        svg.appendChild(svgEl("rect", {
            x: bx, y: tiles[bl].y - 5, width: bw, height: tiles[bl].h + 10, rx: 12,
            fill: phase === "done" ? PALETTE.emeraldGlow : "none",
            "fill-opacity": phase === "done" ? "0.28" : "0",
            stroke: PALETTE.emerald, "stroke-width": phase === "done" ? 2.2 : 1.5,
            "stroke-dasharray": phase === "done" ? null : "5 4",
        }));
        drawPill(svg, bx + bw / 2, tiles[bl].y + tiles[bl].h + 33, Math.max(82, Math.min(130, bw)), 18, `best [${bl}..${br}]`, {
            fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 9.5, fontWeight: 700,
        });
    }

    for (let idx = 0; idx < n; idx += 1) {
        const t = tiles[idx];
        const v = nums[idx];
        const isActive = i === idx;
        const inCurMax = snap.maxSpan && idx >= snap.maxSpan[0] && idx <= snap.maxSpan[1] && phase !== "done";
        const inBest = snap.bestSpan && idx >= snap.bestSpan[0] && idx <= snap.bestSpan[1] && phase === "done";

        let fill = PALETTE.cardInner;
        let border = idx <= (snap.visitedUpTo ?? 0) ? PALETTE.borderStrong : PALETTE.border;
        let fg = idx <= (snap.visitedUpTo ?? 0) ? PALETTE.text : PALETTE.textSubtle;
        let bw = 1.3;

        if (inBest) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.1;
        } else if (isActive) {
            fill = v < 0 ? PALETTE.crimsonBg : PALETTE.brassBg;
            border = v < 0 ? PALETTE.crimson : PALETTE.brass;
            fg = v < 0 ? PALETTE.crimsonBright : PALETTE.brassBright;
            bw = 2.1;
        } else if (inCurMax) {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
            bw = 1.5;
        }

        svg.appendChild(svgEl("rect", { x: t.x, y: t.y, width: t.w, height: t.h, rx: 9, fill, stroke: border, "stroke-width": bw }));
        svg.appendChild(svgEl("text", {
            x: t.cx, y: t.cy, fill: fg, "font-family": FONT_MONO,
            "font-size": fitFontSize(String(v), t.w - 10, n <= 8 ? 19 : 14, 9.5, true),
            "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central",
        }, String(v)));

        svg.appendChild(svgEl("text", {
            x: t.cx, y: t.y + t.h + 12,
            fill: isActive ? fg : PALETTE.textSubtle,
            "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central",
        }, `i=${idx}`));

        if (isActive && phase !== "done") {
            drawPill(svg, t.cx, t.y - 19, 48, 18, `i = ${idx}`, {
                fill, border, fg, fontFamily: FONT_MONO, fontSize: 9.8, fontWeight: 700,
            });
            drawVectorIcon(svg, t.cx, t.y - 6, "down", border, 0.72);
        }
    }

    // Middle Left Card: Exact C++ Step Equations
    drawCard(svg, 32, midY, 450, midH, snap.isNegFlip ? PALETTE.crimson : PALETTE.border, 1.5);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "PRODUCT TRANSITION"));

    if (snap.stepMath) {
        const m = snap.stepMath;
        const rows = [
            { label: "candFromMax", expr: `${m.prevMax} × ${m.val} = ${m.candFromMax}`, color: PALETTE.brassBright, y: midY + 42 },
            { label: "candFromMin", expr: `${m.prevMin} × ${m.val} = ${m.candFromMin}`, color: PALETTE.indigo, y: midY + 78 },
            { label: "extendedMax / Min", expr: `max=${m.extendedMax}  |  min=${m.extendedMin}`, color: PALETTE.tealBright, y: midY + 116 },
        ];
        rows.forEach((r) => {
            drawCard(svg, 50, r.y, 414, 30, PALETTE.border, 1.1, PALETTE.cardInner, 7);
            svg.appendChild(svgEl("text", { x: 64, y: r.y + 15, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "dominant-baseline": "central" }, r.label));
            svg.appendChild(svgEl("text", { x: 450, y: r.y + 15, fill: r.color, "font-family": FONT_MONO, "font-size": fitFontSize(r.expr, 232, 12.5, 9, true), "font-weight": 700, "text-anchor": "end", "dominant-baseline": "central" }, r.expr));
        });

        // Final maxProd / minProd with extend vs restart pills
        const boxY = midY + 156;
        drawCard(svg, 50, boxY, 200, 42, PALETTE.teal, 1.5, PALETTE.tealBg, 8);
        svg.appendChild(svgEl("text", { x: 62, y: boxY + 13, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 9.8, "dominant-baseline": "central" }, "maxProd"));
        svg.appendChild(svgEl("text", { x: 62, y: boxY + 29, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": fitFontSize(String(m.newMax), 100, 15, 9.5, true), "font-weight": 700, "dominant-baseline": "central" }, String(m.newMax)));
        drawPill(svg, 208, boxY + 21, 70, 19, m.maxRestart ? "RESTART" : "EXTEND", {
            fill: m.maxRestart ? PALETTE.brassBg : PALETTE.cardInner, border: m.maxRestart ? PALETTE.brass : PALETTE.teal, fg: m.maxRestart ? PALETTE.brassBright : PALETTE.tealBright, fontSize: 8.5,
        });

        drawCard(svg, 264, boxY, 200, 42, PALETTE.indigo, 1.5, PALETTE.indigoBg, 8);
        svg.appendChild(svgEl("text", { x: 276, y: boxY + 13, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 9.8, "dominant-baseline": "central" }, "minProd"));
        svg.appendChild(svgEl("text", { x: 276, y: boxY + 29, fill: PALETTE.indigo, "font-family": FONT_MONO, "font-size": fitFontSize(String(m.newMin), 100, 15, 9.5, true), "font-weight": 700, "dominant-baseline": "central" }, String(m.newMin)));
        drawPill(svg, 422, boxY + 21, 70, 19, m.minRestart ? "RESTART" : "EXTEND", {
            fill: m.minRestart ? PALETTE.brassBg : PALETTE.cardInner, border: m.minRestart ? PALETTE.brass : PALETTE.indigo, fg: m.minRestart ? PALETTE.brassBright : PALETTE.indigo, fontSize: 8.5,
        });
    } else {
        drawCard(svg, 50, midY + 46, 414, 140, PALETTE.border, 1.2, PALETTE.cardInner, 9);
        svg.appendChild(svgEl("text", { x: 257, y: midY + 94, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 13, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `maxProd = minProd = bestProd = ${snap.maxProd}`));
        svg.appendChild(svgEl("text", { x: 257, y: midY + 124, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" }, "Seeded from nums[0]; loop begins at i = 1."));
    }

    // Middle Right Card: DP History Table
    drawCard(svg, 498, midY, 390, midH);
    svg.appendChild(svgEl("text", { x: 518, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "DP STATE HISTORY"));
    const hdrY = midY + 42;
    svg.appendChild(svgEl("text", { x: 536, y: hdrY, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "idx"));
    svg.appendChild(svgEl("text", { x: 598, y: hdrY, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "val"));
    svg.appendChild(svgEl("text", { x: 682, y: hdrY, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 10, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "maxProd"));
    svg.appendChild(svgEl("text", { x: 768, y: hdrY, fill: PALETTE.indigo, "font-family": FONT_MONO, "font-size": 10, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "minProd"));
    svg.appendChild(svgEl("text", { x: 844, y: hdrY, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": 10, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "best"));

    const maxRows = 6;
    const hist = snap.history;
    const sliceStart = Math.max(0, hist.length - maxRows);
    const visible = hist.slice(sliceStart);
    visible.forEach((row, rIdx) => {
        const ry = midY + 56 + rIdx * 24;
        const isCur = row.idx === i;
        svg.appendChild(svgEl("rect", {
            x: 514, y: ry, width: 358, height: 21, rx: 5,
            fill: isCur ? PALETTE.brassBg : PALETTE.cardInner,
            stroke: isCur ? PALETTE.brass : PALETTE.border,
            "stroke-width": isCur ? 1.3 : 0.9,
        }));
        svg.appendChild(svgEl("text", { x: 536, y: ry + 10.5, fill: isCur ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, String(row.idx)));
        svg.appendChild(svgEl("text", { x: 598, y: ry + 10.5, fill: row.val < 0 ? PALETTE.crimsonBright : PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(String(row.val), 48, 10.5, 8.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(row.val)));
        svg.appendChild(svgEl("text", { x: 682, y: ry + 10.5, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": fitFontSize(String(row.maxProd), 70, 10.5, 8.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(row.maxProd)));
        svg.appendChild(svgEl("text", { x: 768, y: ry + 10.5, fill: PALETTE.indigo, "font-family": FONT_MONO, "font-size": fitFontSize(String(row.minProd), 70, 10.5, 8.5, true), "text-anchor": "middle", "dominant-baseline": "central" }, String(row.minProd)));
        svg.appendChild(svgEl("text", { x: 844, y: ry + 10.5, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": fitFontSize(String(row.bestProd), 62, 10.5, 8.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(row.bestProd)));
    });
    if (sliceStart > 0) {
        svg.appendChild(svgEl("text", { x: 868, y: midY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "end", "dominant-baseline": "central" }, `(showing last ${maxRows})`));
    }

    // Bottom Card: Return bestProd
    const retCy = retY + retH / 2;
    drawCard(svg, 32, retY, 856, retH, phase === "done" ? PALETTE.emerald : PALETTE.border, phase === "done" ? 1.9 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 118, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "dominant-baseline": "central" }, "bestProd"));

    const pillTxt = String(snap.bestProd);
    const pillW = Math.max(96, Math.min(200, Math.ceil(estTextWidth(pillTxt, 17, true) + 46)));
    drawPill(svg, 260 + pillW / 2, retCy, pillW, 38, pillTxt, {
        fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald,
        fontFamily: FONT_MONO, fontSize: 17, fontWeight: 700, icon: phase === "done" ? "check" : null,
    });

    const rightNote = snap.bestSpan
        ? `subarray [${snap.bestSpan[0]}..${snap.bestSpan[1]}]: ${nums.slice(snap.bestSpan[0], snap.bestSpan[1] + 1).join(" × ")}`
        : "O(n) time  |  O(1) space";
    svg.appendChild(svgEl("text", {
        x: 868, y: retCy,
        fill: phase === "done" ? PALETTE.emerald : PALETTE.textSubtle,
        "font-family": FONT_MONO,
        "font-size": fitFontSize(rightNote, 390, 11.5, 9, true),
        "text-anchor": "end",
        "dominant-baseline": "central",
    }, rightNote));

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
                    host.appendChild(renderMaxProdSvg(snap));
                },
            },
        ],
    };
}

function randomInput() {
    const n = 4 + Math.floor(Math.random() * 5);
    const nums = Array.from({ length: n }, () => Math.floor(Math.random() * 9) - 4);
    if (nums.every((x) => x === 0)) nums[0] = -2;
    return { nums };
}

export default {
    id: 152,
    title: "152. Maximum Product Subarray",
    subtitle: "Tracks both `maxProd` and `minProd` at every index so negative flips and zero resets are handled in $O(n)$ time and $O(1)$ space.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { nums: [2, 3, -2, 4] } },
        { name: "Double Negative", input: { nums: [-2, 3, -4] } },
        { name: "Zero Reset", input: { nums: [-2, 0, -1] } },
        { name: "Flip & Reset", input: { nums: [2, -5, -2, -4, 3] } },
    ],
    fields: [
        {
            key: "nums",
            label: "nums (comma-separated integers)",
            type: "array",
            placeholder: "2, 3, -2, 4",
        },
    ],
    code: [
        "int maxProd = nums[0];",
        "int minProd = nums[0];",
        "int bestProd = nums[0];",
        "",
        "for (int i = 1; i < nums.size(); ++i) {",
        "    int candFromMax = maxProd * nums[i];",
        "    int candFromMin = minProd * nums[i];",
        "    int extendedMax = max(candFromMax, candFromMin);",
        "    int extendedMin = min(candFromMax, candFromMin);",
        "    maxProd = max(extendedMax, nums[i]);",
        "    minProd = min(extendedMin, nums[i]);",
        "    bestProd = max(bestProd, maxProd);",
        "}",
        "return bestProd;",
    ],
    randomInput,
    trace(input) {
        const nums = input?.nums;
        if (!Array.isArray(nums) || nums.length < 1) {
            throw new Error("nums must contain at least 1 integer.");
        }
        if (nums.length > 14) {
            throw new Error("Please enter at most 14 elements for clear visualization.");
        }
        if (!nums.every((x) => Number.isInteger(x) && Math.abs(x) <= 100)) {
            throw new Error("All elements in nums must be integers between -100 and 100.");
        }

        let maxProd = nums[0];
        let minProd = nums[0];
        let bestProd = nums[0];
        let maxSpan = [0, 0];
        let minSpan = [0, 0];
        let bestSpan = [0, 0];
        const history = [{ idx: 0, val: nums[0], maxProd, minProd, bestProd }];
        const steps = [];

        steps.push(makeStep("Initialize from nums[0]", `maxProd = minProd = bestProd = ${nums[0]}.`, {
            nums, i: 0, visitedUpTo: 0, phase: "init",
            badgeText: "INIT", badgeTone: "neutral", badgeIcon: null,
            maxProd, minProd, bestProd, maxSpan: [...maxSpan], bestSpan: [...bestSpan],
            isNegFlip: false, isZeroReset: false, stepMath: null,
            history: [...history],
        }));

        for (let i = 1; i < nums.length; i += 1) {
            const val = nums[i];
            const prevMax = maxProd;
            const prevMin = minProd;
            const prevMaxSpan = [...maxSpan];
            const prevMinSpan = [...minSpan];

            const candFromMax = prevMax * val;
            const candFromMin = prevMin * val;
            if (!Number.isSafeInteger(candFromMax) || !Number.isSafeInteger(candFromMin)) {
                throw new Error("Intermediate product exceeded safe integer range; use smaller numbers.");
            }
            const extendedMax = Math.max(candFromMax, candFromMin);
            const extendedMin = Math.min(candFromMax, candFromMin);

            const maxRestart = val > extendedMax;
            const minRestart = val < extendedMin;

            maxProd = Math.max(extendedMax, val);
            minProd = Math.min(extendedMin, val);

            maxSpan = maxRestart
                ? [i, i]
                : (candFromMax >= candFromMin ? [prevMaxSpan[0], i] : [prevMinSpan[0], i]);
            minSpan = minRestart
                ? [i, i]
                : (candFromMax <= candFromMin ? [prevMaxSpan[0], i] : [prevMinSpan[0], i]);

            const improved = maxProd > bestProd;
            if (improved) {
                bestProd = maxProd;
                bestSpan = [...maxSpan];
            }

            history.push({ idx: i, val, maxProd, minProd, bestProd });

            const isNegFlip = val < 0;
            const isZeroReset = val === 0;
            steps.push(makeStep(
                `i = ${i} (nums[${i}] = ${val}): maxProd=${maxProd}, minProd=${minProd}`,
                improved
                    ? `New global bestProd = ${bestProd} from subarray [${bestSpan[0]}..${bestSpan[1]}].`
                    : (isNegFlip ? "Negative value flipped the roles of maxProd and minProd." : isZeroReset ? "Zero reset running product candidates." : `bestProd remains ${bestProd}.`),
                {
                    nums, i, visitedUpTo: i, phase: improved ? "best" : "scan",
                    badgeText: improved ? "NEW BEST" : isNegFlip ? "SIGN FLIP" : isZeroReset ? "ZERO RESET" : "UPDATE",
                    badgeTone: improved ? "emerald" : isNegFlip ? "crimson" : isZeroReset ? "brass" : "teal",
                    badgeIcon: improved ? "check" : "right",
                    maxProd, minProd, bestProd, maxSpan: [...maxSpan], bestSpan: [...bestSpan],
                    isNegFlip, isZeroReset,
                    stepMath: { prevMax, prevMin, val, candFromMax, candFromMin, extendedMax, extendedMin, newMax: maxProd, newMin: minProd, maxRestart, minRestart },
                    history: [...history],
                }
            ));
        }

        steps.push(makeStep(`Return ${bestProd}`, `Optimal contiguous subarray is nums[${bestSpan[0]}..${bestSpan[1]}] with product ${bestProd}.`, {
            nums, i: null, visitedUpTo: nums.length - 1, phase: "done",
            badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
            maxProd, minProd, bestProd, maxSpan: [...maxSpan], bestSpan: [...bestSpan],
            isNegFlip: false, isZeroReset: false, stepMath: null,
            history: [...history],
        }));

        Object.assign(steps.at(-1), { result: bestProd, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
