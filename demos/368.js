/**
 * Interactive obsidian atelier SVG stage for LeetCode #368: Largest Divisible Subset.
 * Grounded strictly in `0/368. Largest Divisible Subset.md`:
 *   - sort(nums.begin(), nums.end())
 *   - dp[i] = {length, prevIndex}, initialized to {1, i}
 *   - For i = 1..n-1, j = 0..i-1: if (nums[i] % nums[j] == 0 && dp[i].first < dp[j].first + 1)
 *   - Track maxIndex, reconstruct backwards, then reverse(result).
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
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

function renderDivisibleSvg(snap) {
    const {
        nums,
        dp,
        activeI,
        activeJ,
        maxIndex,
        arcKind,
        chainSet,
        chainEdges,
        result,
        badgeText,
        badgeTone,
        badgeIcon,
        evalText,
        evalColor,
        phase,
    } = snap;

    const n = nums.length;
    const totalH = 540;
    const svg = createAtelierCanvas(920, totalH, `Largest Divisible Subset: ${badgeText}`);

    drawAtelierHeader(svg, {
        title: "368. Largest Divisible Subset",
        subtitle: `|  n = ${n}  |  Sort + DP chain reconstruction`,
        badgeText,
        badgeTone,
        badgeIcon,
    });

    // Top Card: Sorted nums + Divisibility Arcs
    const topY = 58;
    const topH = 200;
    drawCard(svg, 32, topY, 856, topH);
    svg.appendChild(
        svgEl("text", { x: 52, y: topY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, phase === "unsorted" ? "INPUT nums" : "SORTED nums  (every divisor sits to the left)")
    );
    drawPill(svg, 804, topY + 20, 128, 22, `maxLen = ${dp[maxIndex]?.len ?? 1}`, {
        fill: phase === "done" ? PALETTE.emeraldBg : PALETTE.brassBg,
        border: phase === "done" ? PALETTE.emerald : PALETTE.brass,
        fg: phase === "done" ? PALETTE.emerald : PALETTE.brassBright,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
        fontWeight: 700,
    });

    const gap = n <= 8 ? 18 : n <= 11 ? 10 : 6;
    const tileW = Math.min(82, Math.floor((808 - Math.max(0, n - 1) * gap) / Math.max(1, n)));
    const tileH = 50;
    const totalRowW = n * tileW + Math.max(0, n - 1) * gap;
    const startX = (920 - totalRowW) / 2;
    const tileY = topY + 114;

    const tileCenters = Array.from({ length: n }, (_, idx) => startX + idx * (tileW + gap) + tileW / 2);

    // Draw reconstructed chain edges first (emerald solid arcs)
    if (chainEdges && chainEdges.length > 0) {
        for (const [fromIdx, toIdx] of chainEdges) {
            const p0 = [tileCenters[fromIdx], tileY - 2];
            const p2 = [tileCenters[toIdx], tileY - 2];
            const span = Math.abs(p2[0] - p0[0]);
            const arcLift = Math.min(72, 28 + span * 0.14);
            const p1 = [(p0[0] + p2[0]) / 2, tileY - arcLift];
            const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
            svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 6.5, "stroke-linecap": "round" }));
            svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.emerald, "stroke-width": 2.4, "stroke-linecap": "round" }));
            drawArrowhead(svg, quadBezierPoint(p0, p1, p2, 0.85), p2, PALETTE.emerald, 8, 4.4);
        }
    }

    // Active test arc (j -> i)
    if (activeI !== null && activeJ !== null && arcKind) {
        const p0 = [tileCenters[activeJ], tileY - 2];
        const p2 = [tileCenters[activeI], tileY - 2];
        const span = Math.abs(p2[0] - p0[0]);
        const arcLift = Math.min(78, 34 + span * 0.14);
        const p1 = [(p0[0] + p2[0]) / 2, tileY - arcLift];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        const arcColor = arcKind === "extend" ? PALETTE.emerald : arcKind === "divisible" ? PALETTE.teal : PALETTE.crimson;
        const dashed = arcKind === "miss" ? "5 4" : null;
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: arcColor, "stroke-width": arcKind === "extend" ? 2.8 : 1.9, "stroke-dasharray": dashed, "stroke-linecap": "round" }));
        drawArrowhead(svg, quadBezierPoint(p0, p1, p2, 0.86), p2, arcColor, 8.2, 4.5);

        const lbl = arcKind === "miss"
            ? `${nums[activeI]} % ${nums[activeJ]} = ${nums[activeI] % nums[activeJ]}`
            : `${nums[activeI]} % ${nums[activeJ]} == 0`;
        const apex = quadBezierPoint(p0, p1, p2, 0.5);
        const pw = Math.max(82, Math.min(148, Math.ceil(estTextWidth(lbl, 9.8, true) + 18)));
        drawPill(svg, Math.max(80 + pw / 2, Math.min(840 - pw / 2, apex[0])), Math.max(topY + 42, apex[1]), pw, 19, lbl, {
            fill: arcKind === "extend" ? PALETTE.emeraldBg : arcKind === "divisible" ? PALETTE.tealBg : PALETTE.crimsonBg,
            border: arcColor,
            fg: arcKind === "extend" ? PALETTE.emerald : arcKind === "divisible" ? PALETTE.tealBright : PALETTE.crimsonBright,
            fontFamily: FONT_MONO,
            fontSize: 9.8,
            fontWeight: 700,
        });
    }

    // Draw nums tiles
    for (let idx = 0; idx < n; idx += 1) {
        const tx = startX + idx * (tileW + gap);
        const cx = tileCenters[idx];
        const inChain = chainSet && chainSet.has(idx);
        const isI = idx === activeI;
        const isJ = idx === activeJ;

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.3;

        if (inChain) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.1;
        } else if (isI) {
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            bw = 2.1;
        } else if (isJ) {
            const c = arcKind === "extend" ? PALETTE.emerald : arcKind === "divisible" ? PALETTE.teal : PALETTE.crimson;
            const bg = arcKind === "extend" ? PALETTE.emeraldBg : arcKind === "divisible" ? PALETTE.tealBg : PALETTE.crimsonBg;
            const fgC = arcKind === "extend" ? PALETTE.emerald : arcKind === "divisible" ? PALETTE.tealBright : PALETTE.crimsonBright;
            fill = bg;
            border = c;
            fg = fgC;
            bw = 2.0;
        }

        drawCard(svg, tx, tileY, tileW, tileH, border, bw, fill, 9);
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: cx,
                    y: tileY + tileH / 2,
                    fill: fg,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(String(nums[idx]), tileW - 10, n <= 8 ? 19 : 14, 9, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                String(nums[idx])
            )
        );
        svg.appendChild(
            svgEl("text", { x: cx, y: tileY + tileH + 15, fill: isI ? PALETTE.brassBright : isJ ? fg : inChain ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, isI ? `i=${idx}` : isJ ? `j=${idx}` : String(idx))
        );
    }

    // Middle Card: DP Table (length bars + prev pointers)
    const dpY = 272;
    const dpH = 172;
    drawCard(svg, 32, dpY, 856, dpH);
    svg.appendChild(
        svgEl("text", { x: 52, y: dpY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "DP STATE  dp[i] = { len, prev }")
    );
    svg.appendChild(
        svgEl("text", { x: 868, y: dpY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" }, `maxIndex = ${maxIndex}  (nums[${maxIndex}] = ${nums[maxIndex]})`)
    );

    const maxLenObserved = Math.max(1, ...dp.map((d) => d.len));
    const barBaseY = dpY + 124;
    const barMaxH = 74;

    for (let idx = 0; idx < n; idx += 1) {
        const tx = startX + idx * (tileW + gap);
        const cx = tileCenters[idx];
        const entry = dp[idx];
        const inChain = chainSet && chainSet.has(idx);
        const isMax = idx === maxIndex;
        const isI = idx === activeI;
        const bh = Math.max(18, Math.round((entry.len / maxLenObserved) * barMaxH));
        const by = barBaseY - bh;

        const barFill = inChain ? PALETTE.emeraldBg : isMax ? PALETTE.brassBg : isI ? PALETTE.tealBg : PALETTE.indigoBg;
        const barStroke = inChain ? PALETTE.emerald : isMax ? PALETTE.brass : isI ? PALETTE.teal : PALETTE.borderStrong;

        drawCard(svg, tx, by, tileW, bh, barStroke, isMax || inChain || isI ? 1.8 : 1.2, barFill, 6);
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: cx,
                    y: by + bh / 2,
                    fill: inChain ? PALETTE.emerald : isMax ? PALETTE.brassBright : isI ? PALETTE.tealBright : PALETTE.text,
                    "font-family": FONT_MONO,
                    "font-size": 13,
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                String(entry.len)
            )
        );

        svg.appendChild(
            svgEl(
                "text",
                {
                    x: cx,
                    y: barBaseY + 16,
                    fill: entry.prev === idx ? PALETTE.textSubtle : inChain ? PALETTE.emerald : PALETTE.textMuted,
                    "font-family": FONT_MONO,
                    "font-size": 9.5,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                entry.prev === idx ? "root" : `<-${entry.prev}`
            )
        );

        if (isMax) {
            svg.appendChild(
                svgEl("text", { x: cx, y: barBaseY + 32, fill: PALETTE.brassBright, "font-family": FONT_UI, "font-size": 8.8, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "MAX")
            );
        }
    }

    // Bottom Card: Evaluation + Result
    const retY = 456;
    const retCy = retY + 32;
    drawCard(svg, 32, retY, 856, 64, phase === "done" ? PALETTE.emerald : PALETTE.border, phase === "done" ? 1.8 : 1.4);

    svg.appendChild(
        svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, phase === "done" ? "RESULT" : "TRACE")
    );

    const resStr = result && result.length > 0 ? `{ ${result.join(", ")} }` : "{ ... }";
    const resPillW = Math.max(120, Math.min(280, Math.ceil(estTextWidth(resStr, 13, true) + 34)));
    drawPill(svg, 128 + resPillW / 2, retCy, resPillW, 34, resStr, {
        fill: phase === "done" ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: phase === "done" ? PALETTE.emerald : PALETTE.borderStrong,
        fg: phase === "done" ? PALETTE.emerald : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 13,
        fontWeight: 700,
        icon: phase === "done" ? "check" : null,
    });

    svg.appendChild(
        svgEl("text", { x: 868, y: retCy, fill: evalColor, "font-family": FONT_MONO, "font-size": fitFontSize(evalText, 400, 11.5, 8.8, true), "text-anchor": "end", "dominant-baseline": "central" }, evalText)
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
                    host.appendChild(renderDivisibleSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 368,
    title: "368. Largest Divisible Subset — Sort & DP Chain",
    subtitle:
        "Sorts `nums`, fills `dp[i] = {len, prev}` by checking `nums[i] % nums[j] == 0`, and reconstructs the longest chain.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { nums: [1, 2, 3] } },
        { name: "Example 2", input: { nums: [1, 2, 4, 8] } },
        { name: "Two Chains", input: { nums: [3, 4, 16, 8, 9, 27] } },
        { name: "Mixed Primes", input: { nums: [5, 9, 18, 54, 108, 540, 90, 180, 360] } },
    ],
    fields: [
        { key: "nums", label: "nums (distinct positive integers)", type: "array", placeholder: "1, 2, 4, 8" },
    ],
    code: [
        "sort(nums.begin(), nums.end());",
        "int n = nums.size();",
        "vector<pair<int, int>> dp(n);",
        "dp[0] = {1, 0};",
        "int maxIndex = 0;",
        "for (int i = 1; i < n; ++i) {",
        "    dp[i] = {1, i};",
        "    for (int j = 0; j < i; ++j) {",
        "        if (nums[i] % nums[j] == 0 && dp[i].first < dp[j].first + 1)",
        "            dp[i] = {dp[j].first + 1, j};",
        "    }",
        "    if (dp[maxIndex].first < dp[i].first) maxIndex = i;",
        "}",
        "// Backtrack from maxIndex and reverse(result.begin(), result.end());",
    ],
    randomInput() {
        const set = new Set();
        const pool = [1, 2, 3, 4, 5, 6, 8, 9, 10, 12, 15, 16, 18, 20, 24, 27, 30, 32, 36, 48, 54];
        const count = 4 + Math.floor(Math.random() * 5);
        while (set.size < count) {
            set.add(pool[Math.floor(Math.random() * pool.length)]);
        }
        return { nums: [...set] };
    },
    trace(input) {
        const rawNums = input?.nums;
        if (!Array.isArray(rawNums) || rawNums.length === 0) {
            throw new Error("nums must contain at least 1 positive integer.");
        }
        if (rawNums.length > 14) {
            throw new Error("Please enter at most 14 integers for clear visualization.");
        }
        if (!rawNums.every((x) => Number.isInteger(x) && x > 0)) {
            throw new Error("All elements in nums must be positive integers.");
        }

        const orig = rawNums.slice();
        const nums = rawNums.slice().sort((a, b) => a - b);
        const n = nums.length;
        const dp = Array.from({ length: n }, (_, i) => ({ len: 1, prev: i }));
        const cloneDp = () => dp.map((d) => ({ len: d.len, prev: d.prev }));
        const steps = [];
        let maxIndex = 0;

        steps.push(
            makeStep(
                "Input array before sorting",
                "Sorting guarantees every divisor of nums[i] appears at an index j < i.",
                {
                    nums: orig, dp: cloneDp(), activeI: null, activeJ: null, maxIndex: 0,
                    arcKind: null, chainSet: new Set(), chainEdges: [], result: [],
                    badgeText: "UNSORTED", badgeTone: "neutral", badgeIcon: null,
                    evalText: `O(n^2) time  |  O(n) space`, evalColor: PALETTE.textSubtle, phase: "unsorted",
                }
            )
        );

        steps.push(
            makeStep(
                "Sort nums and initialize dp[0] = {1, 0}",
                `Sorted order: [${nums.join(", ")}]. Every element forms at least a subset of size 1.`,
                {
                    nums, dp: cloneDp(), activeI: 0, activeJ: null, maxIndex: 0,
                    arcKind: null, chainSet: new Set(), chainEdges: [], result: [],
                    badgeText: "SORTED", badgeTone: "indigo", badgeIcon: null,
                    evalText: `dp[0] = {1, 0}`, evalColor: PALETTE.indigo, phase: "dp",
                }
            )
        );

        for (let i = 1; i < n; i += 1) {
            dp[i] = { len: 1, prev: i };
            for (let j = 0; j < i; j += 1) {
                const divides = nums[i] % nums[j] === 0;
                const improves = divides && dp[i].len < dp[j].len + 1;
                if (improves) {
                    dp[i] = { len: dp[j].len + 1, prev: j };
                }

                const arcKind = improves ? "extend" : divides ? "divisible" : "miss";
                const evalText = improves
                    ? `${nums[i]} % ${nums[j]} == 0 -> dp[${i}] = {${dp[i].len}, ${j}}`
                    : divides
                      ? `${nums[i]} % ${nums[j]} == 0 (no improvement: ${dp[j].len + 1} <= ${dp[i].len})`
                      : `${nums[i]} % ${nums[j]} = ${nums[i] % nums[j]} != 0`;
                const evalColor = improves ? PALETTE.emerald : divides ? PALETTE.tealBright : PALETTE.crimsonBright;

                steps.push(
                    makeStep(
                        `i=${i} (${nums[i]}), j=${j} (${nums[j]}): ${improves ? "extend" : divides ? "skip" : "no"}`,
                        evalText,
                        {
                            nums, dp: cloneDp(), activeI: i, activeJ: j, maxIndex,
                            arcKind, chainSet: new Set(), chainEdges: [], result: [],
                            badgeText: improves ? "EXTEND DP" : divides ? "DIVISIBLE" : "NOT DIVISIBLE",
                            badgeTone: improves ? "emerald" : divides ? "teal" : "crimson",
                            badgeIcon: improves ? "check" : divides ? null : "cross",
                            evalText, evalColor, phase: "dp",
                        }
                    )
                );
            }

            if (dp[maxIndex].len < dp[i].len) {
                maxIndex = i;
            }
        }

        // Backtrack to reconstruct result
        const chainIndices = [];
        let cur = maxIndex;
        while (dp[cur].prev !== cur) {
            chainIndices.push(cur);
            cur = dp[cur].prev;
        }
        chainIndices.push(cur);
        chainIndices.reverse();

        const chainSet = new Set(chainIndices);
        const chainEdges = [];
        for (let k = 0; k < chainIndices.length - 1; k += 1) {
            chainEdges.push([chainIndices[k], chainIndices[k + 1]]);
        }
        const result = chainIndices.map((idx) => nums[idx]);

        steps.push(
            makeStep(
                `Reconstructed subset: { ${result.join(", ")} }`,
                `Backtracked from maxIndex = ${maxIndex} (length ${result.length}) and reversed.`,
                {
                    nums, dp: cloneDp(), activeI: null, activeJ: null, maxIndex,
                    arcKind: null, chainSet, chainEdges, result,
                    badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                    evalText: `Largest divisible subset length = ${result.length}`, evalColor: PALETTE.emerald, phase: "done",
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result, computationComplete: true });
        return steps;
    },
};
