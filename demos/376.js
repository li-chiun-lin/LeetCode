/**
 * Interactive obsidian atelier SVG visualization for LeetCode #376:
 * Wiggle Subsequence.
 * Grounded strictly in `0/376. Wiggle Subsequence.md`:
 *   - if (n < 2) return n;
 *   - vector<vector<int>> dp(2, vector<int>(n));
 *   - if (nums[j] < nums[i]) dp[0][i] = max(dp[0][i], dp[1][j] + 1);
 *   - else if (nums[i] < nums[j]) dp[1][i] = max(dp[1][i], dp[0][j] + 1);
 *   - return max(dp[0][n - 1], dp[1][n - 1]) + 1;
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    TONES,
    createAtelierCanvas,
    drawArrowSegment,
    drawArrowhead,
    drawAtelierHeader,
    drawCard,
    drawPill,
    fitFontSize,
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

const MAX_STEPS = 178;

function reconstructWigglePath(nums, dp) {
    const n = nums.length;
    if (n <= 1) return n === 1 ? [0] : [];
    let endType = dp[0][n - 1] >= dp[1][n - 1] ? 0 : 1; // 0=up, 1=down
    let cur = n - 1;
    const rev = [cur];
    while (cur >= 0 && dp[endType][cur] > 0) {
        const need = dp[endType][cur] - 1;
        const prevType = 1 - endType;
        let found = -1;
        for (let j = cur - 1; j >= 0; j -= 1) {
            const cond = endType === 0 ? nums[j] < nums[cur] : nums[cur] < nums[j];
            if (cond && dp[prevType][j] === need) {
                found = j;
                break;
            }
        }
        if (found === -1) break;
        rev.push(found);
        cur = found;
        endType = prevType;
    }
    return rev.reverse();
}

function render376Svg(snap) {
    const { nums, dp, iIdx, jIdx, direction, updated, done, bestPath } = snap;
    const n = nums.length;
    const chartH = 192;
    const tableY = 58 + chartH + 14;
    const tableH = 152;
    const footerY = tableY + tableH + 14;
    const totalH = footerY + 60 + 22;

    const svg = createAtelierCanvas(920, totalH, `376. Wiggle Subsequence: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "376. Wiggle Subsequence",
        subtitle: `|  n = ${n}  |  2 x n Alternating Transition DP`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Top Card: Wiggle Trajectory Sparkline
    drawCard(svg, 32, 58, 856, chartH, done ? PALETTE.emerald : PALETTE.border, done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: 78, fill: PALETTE.text, "font-family": FONT_UI, "font-size": 12, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "VALUE TRAJECTORY"));

    const minV = Math.min(...nums);
    const maxV = Math.max(...nums);
    const span = Math.max(1, maxV - minV);
    const plotX = 72;
    const plotW = 776;
    const plotTop = 104;
    const plotBot = 210;
    const nodePos = (idx) => {
        const x = n === 1 ? 460 : plotX + (idx / (n - 1)) * plotW;
        const y = span === 1 && minV === maxV ? (plotTop + plotBot) / 2 : plotBot - ((nums[idx] - minV) / span) * (plotBot - plotTop);
        return [x, y];
    };

    // Baseline faint polyline connecting all elements
    if (n > 1) {
        const pts = nums.map((_, idx) => nodePos(idx).join(",")).join(" ");
        svg.appendChild(svgEl("polyline", { points: pts, fill: "none", stroke: PALETTE.borderStrong, "stroke-width": 1.3, "stroke-dasharray": "4 4" }));
    }

    // Best reconstructed path beam on final step
    const pathSet = new Set(done ? bestPath : []);
    if (done && bestPath.length > 1) {
        for (let p = 1; p < bestPath.length; p += 1) {
            const p0 = nodePos(bestPath[p - 1]);
            const p1 = nodePos(bestPath[p]);
            const isUp = nums[bestPath[p]] > nums[bestPath[p - 1]];
            svg.appendChild(svgEl("line", { x1: p0[0], y1: p0[1], x2: p1[0], y2: p1[1], stroke: isUp ? PALETTE.tealGlow : PALETTE.crimsonGlow, "stroke-width": 7, "stroke-linecap": "round" }));
            svg.appendChild(svgEl("line", { x1: p0[0], y1: p0[1], x2: p1[0], y2: p1[1], stroke: isUp ? PALETTE.tealBright : PALETTE.crimsonBright, "stroke-width": 2.6, "stroke-linecap": "round" }));
        }
    }

    // Active comparison transition arrow j -> i
    if (jIdx !== null && iIdx !== null && !done) {
        const p0 = nodePos(jIdx);
        const p1 = nodePos(iIdx);
        const col = direction === "up" ? PALETTE.tealBright : direction === "down" ? PALETTE.crimsonBright : PALETTE.textSubtle;
        drawArrowSegment(svg, p0, p1, col, {
            width: updated ? 2.6 : 1.7,
            headLen: 8.5,
            headHalfW: 4.6,
            dashed: direction === "eq" ? "4 3" : null,
        });
    }

    // Nodes
    const nodeR = n <= 10 ? 15 : 12;
    for (let idx = 0; idx < n; idx += 1) {
        const [cx, cy] = nodePos(idx);
        const isI = iIdx === idx;
        const isJ = jIdx === idx;
        const onBest = pathSet.has(idx);

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.4;

        if (done && onBest) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.0;
        } else if (isI) {
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            bw = 2.2;
        } else if (isJ) {
            fill = PALETTE.indigoBg;
            border = PALETTE.indigo;
            fg = PALETTE.indigo;
            bw = 2.0;
        }

        svg.appendChild(svgEl("circle", { cx, cy, r: nodeR, fill, stroke: border, "stroke-width": bw }));
        svg.appendChild(
            svgEl(
                "text",
                { x: cx, y: cy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(String(nums[idx]), nodeR * 1.65, 11, 8, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" },
                String(nums[idx])
            )
        );
        svg.appendChild(
            svgEl("text", { x: cx, y: 232, fill: isI ? PALETTE.brassBright : isJ ? PALETTE.indigo : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, String(idx))
        );
    }

    // Middle Card: 2 x n DP Table
    drawCard(svg, 32, tableY, 856, tableH);
    const labelW = 114;
    const availW = 856 - labelW - 44;
    const cGap = n <= 10 ? 6 : 4;
    const cellW = Math.min(72, Math.floor((availW - (n - 1) * cGap) / n));
    const gridW = n * cellW + (n - 1) * cGap;
    const gx0 = 32 + labelW + 18 + (availW - gridW) / 2;
    const rowY0 = tableY + 42;
    const rowH = 38;
    const rowGap = 10;

    svg.appendChild(svgEl("text", { x: 50, y: tableY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "dominant-baseline": "central" }, "dp[2][n]"));
    svg.appendChild(svgEl("text", { x: 50, y: rowY0 + rowH / 2, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 11, "font-weight": 700, "dominant-baseline": "central" }, "dp[0] (up)"));
    svg.appendChild(svgEl("text", { x: 50, y: rowY0 + rowH + rowGap + rowH / 2, fill: PALETTE.crimsonBright, "font-family": FONT_MONO, "font-size": 11, "font-weight": 700, "dominant-baseline": "central" }, "dp[1] (down)"));

    for (let idx = 0; idx < n; idx += 1) {
        const cx = gx0 + idx * (cellW + cGap);
        svg.appendChild(svgEl("text", { x: cx + cellW / 2, y: tableY + 22, fill: iIdx === idx ? PALETTE.brassBright : jIdx === idx ? PALETTE.indigo : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(nums[idx])));

        for (let r = 0; r < 2; r += 1) {
            const ry = rowY0 + r * (rowH + rowGap);
            const isTarget = iIdx === idx && ((r === 0 && direction === "up") || (r === 1 && direction === "down"));
            const isSource = jIdx === idx && ((r === 1 && direction === "up") || (r === 0 && direction === "down"));
            const isFinalCell = done && idx === n - 1 && dp[r][n - 1] === Math.max(dp[0][n - 1], dp[1][n - 1]);

            let fill = PALETTE.cardInner;
            let border = PALETTE.border;
            let fg = dp[r][idx] > 0 ? PALETTE.text : PALETTE.textSubtle;
            let bw = 1.1;

            if (isFinalCell) {
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 2.0;
            } else if (isTarget && updated) {
                fill = r === 0 ? PALETTE.tealBg : PALETTE.crimsonBg;
                border = r === 0 ? PALETTE.teal : PALETTE.crimson;
                fg = r === 0 ? PALETTE.tealBright : PALETTE.crimsonBright;
                bw = 2.0;
            } else if (isTarget) {
                fill = PALETTE.brassBg;
                border = PALETTE.brass;
                fg = PALETTE.brassBright;
                bw = 1.7;
            } else if (isSource) {
                fill = PALETTE.indigoBg;
                border = PALETTE.indigo;
                fg = PALETTE.indigo;
                bw = 1.7;
            }

            svg.appendChild(svgEl("rect", { x: cx, y: ry, width: cellW, height: rowH, rx: 7, fill, stroke: border, "stroke-width": bw }));
            svg.appendChild(svgEl("text", { x: cx + cellW / 2, y: ry + rowH / 2, fill: fg, "font-family": FONT_MONO, "font-size": 13, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(dp[r][idx])));
        }
    }

    // Curved DP update arrow when direction is up or down
    if (jIdx !== null && iIdx !== null && (direction === "up" || direction === "down") && !done) {
        const srcRow = direction === "up" ? 1 : 0;
        const dstRow = direction === "up" ? 0 : 1;
        const p0 = [gx0 + jIdx * (cellW + cGap) + cellW / 2, rowY0 + srcRow * (rowH + rowGap) + rowH / 2];
        const p2 = [gx0 + iIdx * (cellW + cGap) + cellW / 2, rowY0 + dstRow * (rowH + rowGap) + rowH / 2];
        const p1 = [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2 + (direction === "up" ? -18 : 18)];
        const col = direction === "up" ? PALETTE.tealBright : PALETTE.crimsonBright;
        svg.appendChild(svgEl("path", { d: `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`, fill: "none", stroke: col, "stroke-width": updated ? 2.1 : 1.3, "stroke-dasharray": updated ? null : "4 3" }));
        drawArrowhead(svg, quadBezierPoint(p0, p1, p2, 0.8), p2, col, 7.5, 4);
    }

    // Bottom Footer Card
    const fCy = footerY + 30;
    drawCard(svg, 32, footerY, 856, 60, done ? PALETTE.emerald : PALETTE.border, done ? 1.8 : 1.4);
    const tone = TONES[snap.badgeTone] || TONES.neutral;
    svg.appendChild(svgEl("text", { x: 52, y: fCy, fill: tone.fg, "font-family": FONT_MONO, "font-size": fitFontSize(snap.footerText, 610, 12, 9, true), "font-weight": 700, "dominant-baseline": "central" }, snap.footerText));
    svg.appendChild(svgEl("text", { x: 868, y: fCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" }, "O(n^2) time  |  O(n) space"));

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
                    host.appendChild(render376Svg(snap));
                },
            },
        ],
    };
}

export default {
    id: 376,
    title: "376. Wiggle Subsequence",
    subtitle: "Tracks alternating edge counts in `dp[0][i]` (ending up) and `dp[1][i]` (ending down).",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { nums: [1, 7, 4, 9, 2, 5] } },
        { name: "Example 2", input: { nums: [1, 17, 5, 10, 13, 15, 10, 5, 16, 8] } },
        { name: "Monotonic", input: { nums: [1, 2, 3, 4, 5, 6] } },
        { name: "All Equal", input: { nums: [4, 4, 4, 4] } },
    ],
    fields: [
        { key: "nums", label: "nums (1..16 integers)", type: "array", placeholder: "1, 7, 4, 9, 2, 5" },
    ],
    code: [
        "int n = nums.size();",
        "if (n < 2) return n;",
        "vector<vector<int>> dp(2, vector<int>(n));",
        "for (int i = 1; i < n; ++i) {",
        "    for (int j = 0; j < i; ++j) {",
        "        if (nums[j] < nums[i])",
        "            dp[0][i] = max(dp[0][i], dp[1][j] + 1);",
        "        else if (nums[i] < nums[j])",
        "            dp[1][i] = max(dp[1][i], dp[0][j] + 1);",
        "    }",
        "}",
        "return max(dp[0][n - 1], dp[1][n - 1]) + 1;",
    ],
    randomInput() {
        const len = 4 + Math.floor(Math.random() * 6);
        const nums = Array.from({ length: len }, () => 1 + Math.floor(Math.random() * 18));
        return { nums };
    },
    trace(input) {
        const nums = input?.nums;
        if (!Array.isArray(nums) || nums.length < 1 || nums.length > 16) {
            throw new Error("nums must contain 1 to 16 integers.");
        }
        if (!nums.every((x) => Number.isInteger(x))) {
            throw new Error("All values in nums must be integers.");
        }

        const n = nums.length;
        const dp = [Array(n).fill(0), Array(n).fill(0)];
        const steps = [];
        let playbackTruncated = false;
        const pushStep = (s) => {
            if (steps.length < MAX_STEPS - 1) steps.push(s);
            else playbackTruncated = true;
        };

        if (n < 2) {
            steps.push(
                makeStep(
                    `Base case: return ${n}`,
                    `n = ${n} < 2, so the whole array is trivially a wiggle sequence.`,
                    1,
                    { n },
                    {
                        nums, dp: [dp[0].slice(), dp[1].slice()], iIdx: 0, jIdx: null,
                        direction: null, updated: false, done: true, bestPath: [0],
                        badgeText: `RETURN ${n}`, badgeTone: "emerald", badgeIcon: "check",
                        footerText: `n < 2  ->  return ${n}`,
                    }
                )
            );
            Object.assign(steps[steps.length - 1], { result: n, computationComplete: true });
            return steps;
        }

        pushStep(
            makeStep(
                `Initialize dp[2][${n}] = 0`,
                "dp[0][i] stores max up-ending edges; dp[1][i] stores max down-ending edges.",
                2,
                { n },
                {
                    nums, dp: [dp[0].slice(), dp[1].slice()], iIdx: null, jIdx: null,
                    direction: null, updated: false, done: false, bestPath: [],
                    badgeText: "READY", badgeTone: "neutral", badgeIcon: null,
                    footerText: `vector<vector<int>> dp(2, vector<int>(${n}));`,
                }
            )
        );

        for (let i = 1; i < n; i += 1) {
            for (let j = 0; j < i; j += 1) {
                if (nums[j] < nums[i]) {
                    const cand = dp[1][j] + 1;
                    const updated = cand > dp[0][i];
                    if (updated) dp[0][i] = cand;
                    pushStep(
                        makeStep(
                            `i=${i}, j=${j}: UP (${nums[j]} < ${nums[i]})`,
                            updated
                                ? `Updated dp[0][${i}] = dp[1][${j}] + 1 = ${cand}.`
                                : `Kept dp[0][${i}] = ${dp[0][i]} (candidate ${cand} not greater).`,
                            6,
                            { i, j, "dp[0][i]": dp[0][i], "dp[1][j]": dp[1][j] },
                            {
                                nums, dp: [dp[0].slice(), dp[1].slice()], iIdx: i, jIdx: j,
                                direction: "up", updated, done: false, bestPath: [],
                                badgeText: updated ? "UP UPDATE" : "UP CHECK", badgeTone: updated ? "teal" : "brass", badgeIcon: updated ? "up_right" : null,
                                footerText: `nums[${j}] (${nums[j]}) < nums[${i}] (${nums[i]}) -> dp[0][${i}] = max(..., ${cand}) = ${dp[0][i]}`,
                            }
                        )
                    );
                } else if (nums[i] < nums[j]) {
                    const cand = dp[0][j] + 1;
                    const updated = cand > dp[1][i];
                    if (updated) dp[1][i] = cand;
                    pushStep(
                        makeStep(
                            `i=${i}, j=${j}: DOWN (${nums[i]} < ${nums[j]})`,
                            updated
                                ? `Updated dp[1][${i}] = dp[0][${j}] + 1 = ${cand}.`
                                : `Kept dp[1][${i}] = ${dp[1][i]} (candidate ${cand} not greater).`,
                            8,
                            { i, j, "dp[1][i]": dp[1][i], "dp[0][j]": dp[0][j] },
                            {
                                nums, dp: [dp[0].slice(), dp[1].slice()], iIdx: i, jIdx: j,
                                direction: "down", updated, done: false, bestPath: [],
                                badgeText: updated ? "DOWN UPDATE" : "DOWN CHECK", badgeTone: updated ? "crimson" : "brass", badgeIcon: updated ? "down" : null,
                                footerText: `nums[${i}] (${nums[i]}) < nums[${j}] (${nums[j]}) -> dp[1][${i}] = max(..., ${cand}) = ${dp[1][i]}`,
                            }
                        )
                    );
                } else {
                    pushStep(
                        makeStep(
                            `i=${i}, j=${j}: equal (${nums[j]} == ${nums[i]})`,
                            "Strict alternation forbids zero difference; skip transition.",
                            5,
                            { i, j },
                            {
                                nums, dp: [dp[0].slice(), dp[1].slice()], iIdx: i, jIdx: j,
                                direction: "eq", updated: false, done: false, bestPath: [],
                                badgeText: "SKIP EQUAL", badgeTone: "neutral", badgeIcon: null,
                                footerText: `nums[${j}] == nums[${i}] (${nums[i]}) -> no alternating transition`,
                            }
                        )
                    );
                }
            }
        }

        const ans = Math.max(dp[0][n - 1], dp[1][n - 1]) + 1;
        const bestPath = reconstructWigglePath(nums, dp);
        steps.push(
            makeStep(
                `Return max(${dp[0][n - 1]}, ${dp[1][n - 1]}) + 1 = ${ans}`,
                `Longest alternating subsequence length is ${ans} (highlighted path uses indices [${bestPath.join(", ")}]).`,
                11,
                { "dp[0][n-1]": dp[0][n - 1], "dp[1][n-1]": dp[1][n - 1], answer: ans },
                {
                    nums, dp: [dp[0].slice(), dp[1].slice()], iIdx: n - 1, jIdx: null,
                    direction: null, updated: false, done: true, bestPath,
                    badgeText: `RETURN ${ans}`, badgeTone: "emerald", badgeIcon: "check",
                    footerText: `return max(dp[0][${n - 1}]=${dp[0][n - 1]}, dp[1][${n - 1}]=${dp[1][n - 1]}) + 1 = ${ans}`,
                }
            )
        );
        Object.assign(steps[steps.length - 1], { result: ans, computationComplete: true, playbackTruncated });
        return steps;
    },
};
