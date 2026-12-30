/**
 * Interactive obsidian atelier SVG visualization for LeetCode #377:
 * Combination Sum IV.
 * Grounded strictly in `0/377. Combination Sum IV.md`:
 *   - vector<unsigned int> dp(target + 1); dp[0] = 1;
 *   - sort(nums.begin(), nums.end());
 *   - for (int sum = 1; sum <= target; ++sum)
 *   -     for (int i = 0; i < nums.size(); ++i)
 *   -         if (sum >= nums[i]) dp[sum] += dp[sum - nums[i]];
 *   - return dp[target];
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
    estTextWidth,
    fitFontSize,
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

const MAX_STEPS = 178;

function render377Svg(snap) {
    const { nums, target, dp, sumIdx, iIdx, usable, addedVal, oldVal, examples, done, sorted } = snap;
    const n = nums.length;
    const paletteH = 82;
    const dpY = 58 + paletteH + 14;
    const wrap = target + 1 > 11;
    const dpH = wrap ? 228 : 168;
    const botY = dpY + dpH + 14;
    const botH = 92;
    const totalH = botY + botH + 22;

    const svg = createAtelierCanvas(920, totalH, `377. Combination Sum IV: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "377. Combination Sum IV",
        subtitle: `|  target = ${target}  |  Ordered-Sum 1D DP`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Top Card: Sorted nums Palette
    drawCard(svg, 32, 58, 856, paletteH);
    svg.appendChild(svgEl("text", { x: 52, y: 80, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "dominant-baseline": "central" }, sorted ? "sorted nums" : "nums"));
    svg.appendChild(svgEl("text", { x: 146, y: 80, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10.5, "dominant-baseline": "central" }, "(distinct positive steps)"));

    const pGap = 10;
    const pW = Math.min(72, Math.floor((660 - (n - 1) * pGap) / Math.max(1, n)));
    const pTotal = n * pW + (n - 1) * pGap;
    const px0 = 868 - pTotal;
    for (let k = 0; k < n; k += 1) {
        const isActive = iIdx === k;
        const tone = isActive ? (usable ? TONES.teal : TONES.crimson) : TONES.neutral;
        drawPill(svg, px0 + k * (pW + pGap) + pW / 2, 99, pW, 30, String(nums[k]), {
            fill: isActive ? tone.fill : PALETTE.cardInner,
            border: isActive ? tone.border : PALETTE.borderStrong,
            fg: isActive ? tone.fg : PALETTE.text,
            fontFamily: FONT_MONO,
            fontSize: 13.5,
            strokeWidth: isActive ? 2.0 : 1.2,
        });
        if (isActive) {
            svg.appendChild(
                svgEl(
                    "text",
                    { x: px0 + k * (pW + pGap) + pW / 2, y: 124, fill: tone.fg, "font-family": FONT_MONO, "font-size": 9.2, "text-anchor": "middle", "dominant-baseline": "central" },
                    usable ? "<= sum" : "> sum"
                )
            );
        }
    }

    // Middle Card: 1D DP Table dp[0 .. target]
    drawCard(svg, 32, dpY, 856, dpH, done ? PALETTE.emerald : PALETTE.border, done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: dpY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 13, "font-weight": 700, "dominant-baseline": "central" }, "dp[0 .. target]"));
    svg.appendChild(svgEl("text", { x: 186, y: dpY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10.5, "dominant-baseline": "central" }, "(number of ordered sequences summing to index)"));

    const count = target + 1;
    const perRow = wrap ? Math.ceil(count / 2) : count;
    const tGap = perRow <= 8 ? 10 : 6;
    const tileW = Math.min(72, Math.floor((808 - (perRow - 1) * tGap) / perRow));
    const tileH = 48;
    const rowPitch = 78;
    const coords = [];

    for (let s = 0; s < count; s += 1) {
        const r = Math.floor(s / perRow);
        const c = s % perRow;
        const rowLen = Math.min(perRow, count - r * perRow);
        const rW = rowLen * tileW + (rowLen - 1) * tGap;
        const startX = (920 - rW) / 2;
        const tx = startX + c * (tileW + tGap);
        const ty = dpY + 72 + r * rowPitch;
        coords.push({ x: tx, y: ty, cx: tx + tileW / 2, cy: ty + tileH / 2, row: r });

        const isDst = sumIdx === s;
        const isSrc = usable && iIdx !== null && sumIdx !== null && s === sumIdx - nums[iIdx];
        const isFinal = done && s === target;

        let fill = PALETTE.cardInner;
        let border = dp[s] > 0 ? PALETTE.borderStrong : PALETTE.border;
        let fg = dp[s] > 0 ? PALETTE.text : PALETTE.textSubtle;
        let bw = 1.2;

        if (isFinal) {
            svg.appendChild(svgEl("rect", { x: tx - 3.5, y: ty - 3.5, width: tileW + 7, height: tileH + 7, rx: 11, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4 }));
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.2;
        } else if (isDst) {
            svg.appendChild(svgEl("rect", { x: tx - 3, y: ty - 3, width: tileW + 6, height: tileH + 6, rx: 11, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 3.5 }));
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            bw = 2.0;
        } else if (isSrc) {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
            bw = 1.9;
        } else if (s === 0) {
            fill = PALETTE.indigoBg;
            border = PALETTE.indigo;
            fg = PALETTE.indigo;
            bw = 1.4;
        }

        svg.appendChild(svgEl("rect", { x: tx, y: ty, width: tileW, height: tileH, rx: 8, fill, stroke: border, "stroke-width": bw }));
        const valStr = String(dp[s]);
        svg.appendChild(
            svgEl(
                "text",
                { x: tx + tileW / 2, y: ty + tileH / 2, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(valStr, tileW - 8, 15, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" },
                valStr
            )
        );
        svg.appendChild(
            svgEl("text", { x: tx + tileW / 2, y: ty + tileH + 14, fill: isDst ? PALETTE.brassBright : isSrc ? PALETTE.tealBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "font-weight": isDst || isSrc ? 700 : 400, "text-anchor": "middle", "dominant-baseline": "central" }, String(s))
        );
    }

    // Dependency arc from dp[sum - nums[i]] to dp[sum]
    if (usable && iIdx !== null && sumIdx !== null && !done) {
        const srcIdx = sumIdx - nums[iIdx];
        const a = coords[srcIdx];
        const b = coords[sumIdx];
        if (a && b) {
            const p0 = [a.cx, a.y - 2];
            const p2 = [b.cx, b.y - 2];
            const sameRow = a.row === b.row;
            const p1 = sameRow ? [(p0[0] + p2[0]) / 2, a.y - 34] : [(p0[0] + p2[0]) / 2, (a.y + b.y) / 2 - 12];
            const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
            svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.tealGlow, "stroke-width": 6, "stroke-linecap": "round" }));
            svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.tealBright, "stroke-width": 2.2, "stroke-linecap": "round" }));
            drawArrowhead(svg, quadBezierPoint(p0, p1, p2, 0.84), p2, PALETTE.tealBright, 8.5, 4.4);
            const apex = quadBezierPoint(p0, p1, p2, 0.5);
            const lbl = `+${nums[iIdx]} (+${addedVal})`;
            const lw = Math.max(78, Math.ceil(estTextWidth(lbl, 9.8, true) + 18));
            drawPill(svg, Math.max(72, Math.min(848, apex[0])), apex[1] - 4, lw, 19, lbl, {
                fill: PALETTE.tealBg,
                border: PALETTE.teal,
                fg: PALETTE.tealBright,
                fontFamily: FONT_MONO,
                fontSize: 9.8,
            });
        }
    }

    // Bottom Split: Formula + Sample Ordered Sequences
    drawCard(svg, 32, botY, 418, botH, done ? PALETTE.emerald : PALETTE.border, done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: botY + 22, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "TRANSITION"));
    const tone = TONES[snap.badgeTone] || TONES.neutral;
    svg.appendChild(svgEl("text", { x: 52, y: botY + 50, fill: tone.fg, "font-family": FONT_MONO, "font-size": fitFontSize(snap.formulaText, 382, 12.2, 9, true), "font-weight": 700, "dominant-baseline": "central" }, snap.formulaText));
    svg.appendChild(svgEl("text", { x: 52, y: botY + 72, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "dominant-baseline": "central" }, oldVal !== null ? `old = ${oldVal}  |  new = ${dp[sumIdx]}` : "O(n log n + target * n) time  |  O(target) space"));

    drawCard(svg, 470, botY, 418, botH, done ? PALETTE.emerald : PALETTE.border, done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 490, y: botY + 22, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, `ORDERED SEQUENCES (${done ? `sum = ${target}` : sumIdx !== null ? `sum = ${sumIdx}` : "sum = 0"})`));
    const exText = examples.length > 0 ? examples.join("   ") : "(none yet)";
    svg.appendChild(svgEl("text", { x: 490, y: botY + 54, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(exText, 380, 11.2, 8.8, true), "dominant-baseline": "central" }, exText));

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
                    host.appendChild(render377Svg(snap));
                },
            },
        ],
    };
}

function buildSampleSequences(nums, target, maxPerSum = 4) {
    const seqs = Array.from({ length: target + 1 }, () => []);
    seqs[0] = ["[]"];
    for (let s = 1; s <= target; s += 1) {
        const list = [];
        for (const v of nums) {
            if (s >= v) {
                for (const prev of seqs[s - v]) {
                    const inner = prev === "[]" ? String(v) : `${prev.slice(1, -1)},${v}`;
                    list.push(`[${inner}]`);
                    if (list.length >= maxPerSum) break;
                }
            }
            if (list.length >= maxPerSum) break;
        }
        seqs[s] = list;
    }
    return seqs;
}

export default {
    id: 377,
    title: "377. Combination Sum IV",
    subtitle: "Counts ordered sequences summing to `target` with `dp[sum] += dp[sum - nums[i]]`.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { nums: [1, 2, 3], target: 4 } },
        { name: "Example 2", input: { nums: [9], target: 3 } },
        { name: "Unsorted Input", input: { nums: [3, 1, 2], target: 5 } },
        { name: "Target 8", input: { nums: [2, 3, 5], target: 8 } },
    ],
    fields: [
        { key: "nums", label: "nums (1..8 distinct positive ints)", type: "array", placeholder: "1, 2, 3" },
        { key: "target", label: "target (0..15)", type: "number", min: 0, max: 15, placeholder: "4" },
    ],
    code: [
        "vector<unsigned int> dp(target + 1);",
        "dp[0] = 1;",
        "sort(nums.begin(), nums.end());",
        "for (int sum = 1; sum <= target; ++sum)",
        "    for (int i = 0; i < nums.size(); ++i)",
        "        if (sum >= nums[i])",
        "            dp[sum] += dp[sum - nums[i]];",
        "return dp[target];",
    ],
    randomInput() {
        const count = 2 + Math.floor(Math.random() * 3);
        const set = new Set();
        while (set.size < count) {
            set.add(1 + Math.floor(Math.random() * 6));
        }
        const nums = [...set];
        const target = 3 + Math.floor(Math.random() * 8);
        return { nums, target };
    },
    trace(input) {
        const rawNums = input?.nums;
        const target = input?.target;
        if (!Array.isArray(rawNums) || rawNums.length < 1 || rawNums.length > 8) {
            throw new Error("nums must contain 1 to 8 distinct positive integers.");
        }
        if (!rawNums.every((x) => Number.isInteger(x) && x > 0)) {
            throw new Error("All values in nums must be positive integers.");
        }
        if (new Set(rawNums).size !== rawNums.length) {
            throw new Error("nums must contain distinct integers.");
        }
        if (!Number.isInteger(target) || target < 0 || target > 15) {
            throw new Error("target must be an integer between 0 and 15.");
        }

        const nums = rawNums.slice();
        const dp = Array(target + 1).fill(0);
        dp[0] = 1;
        const steps = [];
        let playbackTruncated = false;
        const pushStep = (s) => {
            if (steps.length < MAX_STEPS - 1) steps.push(s);
            else playbackTruncated = true;
        };

        pushStep(
            makeStep(
                "Initialize dp[0] = 1",
                "There is 1 way to form sum 0: choose no elements.",
                1,
                { target, "dp[0]": 1 },
                {
                    nums: nums.slice(), target, dp: dp.slice(), sumIdx: 0, iIdx: null,
                    usable: false, addedVal: 0, oldVal: null, examples: ["[]"], done: false, sorted: false,
                    badgeText: "INIT", badgeTone: "indigo", badgeIcon: null,
                    formulaText: "dp[0] = 1;  (empty sequence)",
                }
            )
        );

        nums.sort((a, b) => a - b);
        const samples = buildSampleSequences(nums, target, 4);

        pushStep(
            makeStep(
                `Sort nums -> [${nums.join(", ")}]`,
                "Sorting orders step transitions from smallest to largest.",
                2,
                { nums: `[${nums.join(", ")}]` },
                {
                    nums: nums.slice(), target, dp: dp.slice(), sumIdx: null, iIdx: null,
                    usable: false, addedVal: 0, oldVal: null, examples: ["[]"], done: false, sorted: true,
                    badgeText: "SORT", badgeTone: "brass", badgeIcon: "right",
                    formulaText: `sort(nums) -> [${nums.join(", ")}]`,
                }
            )
        );

        for (let sum = 1; sum <= target; sum += 1) {
            for (let i = 0; i < nums.length; i += 1) {
                const stepVal = nums[i];
                if (sum >= stepVal) {
                    const oldVal = dp[sum];
                    const addedVal = dp[sum - stepVal];
                    dp[sum] += addedVal;
                    pushStep(
                        makeStep(
                            `sum=${sum}, nums[${i}]=${stepVal}: +${addedVal}`,
                            `dp[${sum}] += dp[${sum - stepVal}] (${addedVal}) -> ${dp[sum]}.`,
                            6,
                            { sum, i, "nums[i]": stepVal, "dp[sum]": dp[sum] },
                            {
                                nums: nums.slice(), target, dp: dp.slice(), sumIdx: sum, iIdx: i,
                                usable: true, addedVal, oldVal, examples: samples[sum].slice(), done: false, sorted: true,
                                badgeText: addedVal > 0 ? `+${addedVal}` : "+0", badgeTone: addedVal > 0 ? "teal" : "neutral", badgeIcon: addedVal > 0 ? "up_right" : null,
                                formulaText: `dp[${sum}] += dp[${sum - stepVal}] (${addedVal})`,
                            }
                        )
                    );
                } else {
                    pushStep(
                        makeStep(
                            `sum=${sum}, nums[${i}]=${stepVal}: skip`,
                            `Cannot use ${stepVal} because ${sum} < ${stepVal}.`,
                            5,
                            { sum, i, "nums[i]": stepVal },
                            {
                                nums: nums.slice(), target, dp: dp.slice(), sumIdx: sum, iIdx: i,
                                usable: false, addedVal: 0, oldVal: dp[sum], examples: samples[sum].slice(), done: false, sorted: true,
                                badgeText: "SKIP", badgeTone: "crimson", badgeIcon: "cross",
                                formulaText: `sum (${sum}) < nums[${i}] (${stepVal}) -> skip`,
                            }
                        )
                    );
                }
            }
        }

        const finalEx = samples[target].length > 0 ? samples[target].slice() : ["(none)"];
        if (dp[target] > finalEx.length) finalEx.push(`... (+${dp[target] - finalEx.length} more)`);
        steps.push(
            makeStep(
                `Return dp[${target}] = ${dp[target]}`,
                `Found ${dp[target]} ordered sequence(s) summing to ${target}.`,
                7,
                { target, answer: dp[target] },
                {
                    nums: nums.slice(), target, dp: dp.slice(), sumIdx: target, iIdx: null,
                    usable: false, addedVal: 0, oldVal: null, examples: finalEx, done: true, sorted: true,
                    badgeText: `RETURN ${dp[target]}`, badgeTone: "emerald", badgeIcon: "check",
                    formulaText: `return dp[${target}] = ${dp[target]};`,
                }
            )
        );
        Object.assign(steps[steps.length - 1], { result: dp[target] | 0, computationComplete: true, playbackTruncated });
        return steps;
    },
};
