/**
 * Interactive obsidian atelier SVG visualization for LeetCode #343: Integer Break.
 * Grounded strictly in `0/343. Integer Break.md`:
 *   - vector<int> dp(n + 1); dp[1] = 1;
 *   - For i = 2..n:
 *       int half = i / 2;
 *       for j = 1..half:
 *           int candidate = max(j, dp[j]) * max(i - j, dp[i - j]);
 *           dp[i] = max(dp[i], candidate);
 *   - Return dp[n];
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

const MAX_STEPS = 180;
const W = 920;

function computeDpLayout(n, cardY) {
    const padX = 52;
    const availW = W - padX * 2;
    if (n <= 12) {
        const gap = n <= 8 ? 12 : 7;
        const tileW = Math.min(68, Math.floor((availW - (n - 1) * gap) / n));
        const tileH = 48;
        const totalW = n * tileW + (n - 1) * gap;
        const startX = (W - totalW) / 2;
        const y0 = cardY + 52;
        const tiles = [];
        for (let idx = 1; idx <= n; idx += 1) {
            const x = startX + (idx - 1) * (tileW + gap);
            tiles[idx] = { x, y: y0, w: tileW, h: tileH, cx: x + tileW / 2, cy: y0 + tileH / 2 };
        }
        return { tiles, cardH: 130, twoRows: false };
    }

    const perRow = Math.ceil(n / 2);
    const gap = 6;
    const tileW = Math.min(60, Math.floor((availW - (perRow - 1) * gap) / perRow));
    const tileH = 40;
    const rowGap = 24;
    const tiles = [];
    for (let r = 0; r < 2; r += 1) {
        const startIdx = 1 + r * perRow;
        const endIdx = Math.min(n, startIdx + perRow - 1);
        const count = endIdx - startIdx + 1;
        if (count <= 0) continue;
        const totalW = count * tileW + (count - 1) * gap;
        const startX = (W - totalW) / 2;
        const y0 = cardY + 46 + r * (tileH + rowGap);
        for (let idx = startIdx; idx <= endIdx; idx += 1) {
            const x = startX + (idx - startIdx) * (tileW + gap);
            tiles[idx] = { x, y: y0, w: tileW, h: tileH, cx: x + tileW / 2, cy: y0 + tileH / 2 };
        }
    }
    return { tiles, cardH: 130 + 52, twoRows: true };
}

function renderIntegerBreakSvg(snap) {
    const { n, dp, i, j, half, leftBest, rightBest, candidate, improved, done } = snap;
    const dpY = 58;
    const { tiles, cardH: dpH, twoRows } = computeDpLayout(n, dpY);
    const midY = dpY + dpH + 14;
    const midH = 200;
    const botY = midY + midH + 14;
    const botH = 66;
    const totalH = botY + botH + 22;

    const svg = createAtelierCanvas(W, totalH, `Integer Break state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "343. Integer Break",
        subtitle: `|  n = ${n}  |  DP split optimization`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 1. Top Card: dp[1..n]
    drawCard(svg, 32, dpY, W - 64, dpH);
    svg.appendChild(
        svgEl("text", { x: 52, y: dpY + 18, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "dp[1..n]")
    );
    svg.appendChild(
        svgEl("text", { x: 130, y: dpY + 18, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" }, "best product when breaking k into >= 2 parts")
    );

    const rIdx = i !== null && j !== null ? i - j : null;
    for (let idx = 1; idx <= n; idx += 1) {
        const t = tiles[idx];
        const isTarget = idx === i && !done;
        const isFinal = done && idx === n;
        const isLeftRef = idx === j && !done;
        const isRightRef = idx === rIdx && !done;
        const filled = dp[idx] > 0 || idx === 1;

        let fill = filled ? PALETTE.cardInner : PALETTE.bg;
        let border = filled ? PALETTE.borderStrong : PALETTE.border;
        let fg = filled ? PALETTE.text : PALETTE.textSubtle;
        let bw = 1.25;

        if (isFinal) {
            svg.appendChild(svgEl("rect", { x: t.x - 4, y: t.y - 4, width: t.w + 8, height: t.h + 8, rx: 11, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4 }));
            fill = PALETTE.emeraldBg; border = PALETTE.emerald; fg = PALETTE.emerald; bw = 2.1;
        } else if (isTarget) {
            fill = improved ? PALETTE.emeraldBg : PALETTE.indigoBg;
            border = improved ? PALETTE.emerald : PALETTE.indigo;
            fg = improved ? PALETTE.emerald : PALETTE.indigo;
            bw = 2.0;
        } else if (isLeftRef && isRightRef) {
            fill = PALETTE.brassBg; border = PALETTE.brass; fg = PALETTE.brassBright; bw = 1.9;
        } else if (isLeftRef) {
            fill = PALETTE.brassBg; border = PALETTE.brass; fg = PALETTE.brassBright; bw = 1.8;
        } else if (isRightRef) {
            fill = PALETTE.tealBg; border = PALETTE.teal; fg = PALETTE.tealBright; bw = 1.8;
        }

        svg.appendChild(svgEl("rect", { x: t.x, y: t.y, width: t.w, height: t.h, rx: twoRows ? 6 : 8, fill, stroke: border, "stroke-width": bw }));
        const vt = filled ? String(dp[idx]) : "-";
        svg.appendChild(
            svgEl("text", { x: t.cx, y: t.cy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(vt, t.w - 8, twoRows ? 13 : 16, 8.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, vt)
        );
        svg.appendChild(
            svgEl("text", { x: t.cx, y: t.y + t.h + 11, fill: isTarget || isFinal ? border : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9, "text-anchor": "middle", "dominant-baseline": "central" }, String(idx))
        );
    }

    // 2. Middle Card: Active Split Visualizer
    drawCard(svg, 32, midY, W - 64, midH, improved ? PALETTE.emerald : PALETTE.border, improved ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "SPLIT VISUALIZER")
    );

    if (i !== null && j !== null && !done) {
        const right = i - j;
        const hdrPill = `i = ${i}   |   j = ${j} / ${half}`;
        const pw = Math.max(150, Math.ceil(estTextWidth(hdrPill, 11, true) + 22));
        drawPill(svg, W - 52 - pw / 2, midY + 18, pw, 22, hdrPill, {
            fill: PALETTE.indigoBg, border: PALETTE.indigo, fg: PALETTE.indigo, fontFamily: FONT_MONO, fontSize: 11, fontWeight: 700,
        });

        // Segmented bar showing length i split into j and i - j
        const barX = 56;
        const barW = W - 112;
        const barY = midY + 46;
        const barH = 44;
        const leftW = Math.max(66, Math.round((barW * j) / i));
        const rightW = barW - leftW - 6;

        drawCard(svg, barX, barY, leftW, barH, PALETTE.brass, 1.8, PALETTE.brassBg, 8);
        svg.appendChild(
            svgEl("text", { x: barX + leftW / 2, y: barY + barH / 2, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `j = ${j}`)
        );

        drawCard(svg, barX + leftW + 6, barY, rightW, barH, PALETTE.teal, 1.8, PALETTE.tealBg, 8);
        svg.appendChild(
            svgEl("text", { x: barX + leftW + 6 + rightW / 2, y: barY + barH / 2, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `i - j = ${right}`)
        );

        // Two factor choice cards
        const cardW = 392;
        const fcY = midY + 106;
        const leftUseDp = dp[j] > j;
        drawCard(svg, 56, fcY, cardW, 56, PALETTE.brass, 1.4, PALETTE.cardInner, 9);
        svg.appendChild(
            svgEl("text", { x: 74, y: fcY + 19, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 11.5, "font-weight": 700, "dominant-baseline": "central" }, `max(j, dp[j]) = max(${j}, ${dp[j]}) = ${leftBest}`)
        );
        svg.appendChild(
            svgEl("text", { x: 74, y: fcY + 40, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" }, leftUseDp ? `uses broken subproblem dp[${j}]` : `keeps ${j} unsplit`)
        );

        const rightUseDp = dp[right] > right;
        const rx = W - 56 - cardW;
        drawCard(svg, rx, fcY, cardW, 56, PALETTE.teal, 1.4, PALETTE.cardInner, 9);
        svg.appendChild(
            svgEl("text", { x: rx + 18, y: fcY + 19, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 11.5, "font-weight": 700, "dominant-baseline": "central" }, `max(${right}, dp[${right}]) = max(${right}, ${dp[right]}) = ${rightBest}`)
        );
        svg.appendChild(
            svgEl("text", { x: rx + 18, y: fcY + 40, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" }, rightUseDp ? `uses broken subproblem dp[${right}]` : `keeps ${right} unsplit`)
        );

        // Candidate comparison line
        const line = `candidate = ${leftBest} × ${rightBest} = ${candidate}   vs   dp[${i}] = ${snap.prevDpI}   ->   dp[${i}] = ${dp[i]}`;
        svg.appendChild(
            svgEl("text", { x: W / 2, y: midY + 180, fill: improved ? PALETTE.emerald : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(line, W - 120, 12.5, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, line)
        );
    } else {
        drawCard(svg, 56, midY + 44, W - 112, 132, done ? PALETTE.emerald : PALETTE.border, 1.3, PALETTE.cardInner, 10);
        svg.appendChild(
            svgEl("text", { x: W / 2, y: midY + 98, fill: done ? PALETTE.emerald : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 16, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, done ? `dp[${n}] = ${dp[n]}` : "dp[1] = 1 initialized")
        );
        svg.appendChild(
            svgEl("text", { x: W / 2, y: midY + 128, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 12.5, "text-anchor": "middle", "dominant-baseline": "central" }, done ? `Maximum product for splitting ${n} into at least two positive integers.` : "For each i from 2 to n, check splits j in [1 .. floor(i / 2)].")
        );
    }

    // 3. Bottom Return Bar
    const retCy = botY + botH / 2;
    drawCard(svg, 32, botY, W - 64, botH, done ? PALETTE.emerald : PALETTE.border, done ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN")
    );
    svg.appendChild(
        svgEl("text", { x: 118, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "dominant-baseline": "central" }, `integerBreak(${n})`)
    );

    if (done) {
        drawPill(svg, 460, retCy, 134, 36, String(dp[n]), {
            fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 18, fontWeight: 700, icon: "check", strokeWidth: 1.6,
        });
    } else {
        drawPill(svg, 460, retCy, 134, 34, i !== null ? `dp[${i}] = ${dp[i]}` : "dp[1] = 1", {
            fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 13, fontWeight: 600,
        });
    }

    svg.appendChild(
        svgEl("text", { x: W - 52, y: retCy, fill: done ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "end", "dominant-baseline": "central" }, done ? `O(n²) time  |  O(n) space` : `best so far for i = ${i ?? 1}`)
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
                    host.appendChild(renderIntegerBreakSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 343,
    title: "343. Integer Break — Dynamic Programming",
    subtitle: "Tests each unique split `j` and `i - j` up to `half = i / 2`, choosing `max(k, dp[k])` on both sides.",
    stageOnly: true,
    presets: [
        { name: "Example 2 (n = 10)", input: { n: 10 } },
        { name: "Small (n = 6)", input: { n: 6 } },
        { name: "Base Case (n = 2)", input: { n: 2 } },
        { name: "Larger (n = 14)", input: { n: 14 } },
    ],
    fields: [
        {
            key: "n",
            label: "n (2 - 20)",
            type: "number",
            placeholder: "10",
        },
    ],
    code: [
        "int integerBreak(int n) {",
        "    vector<int> dp(n + 1);",
        "    dp[1] = 1;",
        "    for (int i = 2; i <= n; ++i) {",
        "        int half = i / 2;",
        "        for (int j = 1; j <= half; ++j) {",
        "            int candidate = max(j, dp[j]) * max(i - j, dp[i - j]);",
        "            dp[i] = max(dp[i], candidate);",
        "        }",
        "    }",
        "    return dp[n];",
        "}",
    ],
    randomInput() {
        return { n: 4 + Math.floor(Math.random() * 11) };
    },
    trace(input) {
        const n = input?.n;
        if (!Number.isInteger(n) || n < 2 || n > 20) {
            throw new Error("n must be an integer between 2 and 20.");
        }

        const dp = new Array(n + 1).fill(0);
        dp[1] = 1;
        const steps = [];
        let playbackTruncated = false;

        const push = (title, note, extra) => {
            if (steps.length >= MAX_STEPS) {
                playbackTruncated = true;
                return;
            }
            steps.push(
                makeStep(title, note, {
                    n,
                    dp: [...dp],
                    ...extra,
                })
            );
        };

        push("Initialize dp[1] = 1", `Allocated dp[0..${n}] and seeded dp[1] = 1.`, {
            badgeText: "INITIALIZE",
            badgeTone: "indigo",
            i: null,
            j: null,
            half: null,
            leftBest: null,
            rightBest: null,
            candidate: null,
            prevDpI: 0,
            improved: false,
            done: false,
        });

        for (let i = 2; i <= n; i += 1) {
            const half = Math.floor(i / 2);
            for (let j = 1; j <= half; j += 1) {
                const leftBest = Math.max(j, dp[j]);
                const rightBest = Math.max(i - j, dp[i - j]);
                const candidate = leftBest * rightBest;
                const prevDpI = dp[i];
                const improved = candidate > prevDpI;
                dp[i] = Math.max(dp[i], candidate);

                push(
                    improved ? `i=${i}, j=${j}: new best dp[${i}] = ${dp[i]}` : `i=${i}, j=${j}: candidate ${candidate} <= ${dp[i]}`,
                    `max(${j}, dp[${j}]) * max(${i - j}, dp[${i - j}]) = ${leftBest} * ${rightBest} = ${candidate}.`,
                    {
                        badgeText: improved ? "NEW BEST" : "CHECK SPLIT",
                        badgeTone: improved ? "emerald" : "neutral",
                        badgeIcon: improved ? "check" : null,
                        i,
                        j,
                        half,
                        leftBest,
                        rightBest,
                        candidate,
                        prevDpI,
                        improved,
                        done: false,
                    }
                );
            }
        }

        push(`Complete: return dp[${n}] = ${dp[n]}`, `Optimal product for breaking ${n} is ${dp[n]}.`, {
            badgeText: "COMPLETE",
            badgeTone: "emerald",
            badgeIcon: "check",
            i: n,
            j: null,
            half: Math.floor(n / 2),
            leftBest: null,
            rightBest: null,
            candidate: null,
            prevDpI: dp[n],
            improved: false,
            done: true,
        });

        Object.assign(steps[steps.length - 1], { result: dp[n], computationComplete: true, playbackTruncated });
        return steps;
    },
};
