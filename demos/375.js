/**
 * Interactive obsidian atelier SVG visualization for LeetCode #375:
 * Guess Number Higher or Lower II.
 * Grounded strictly in `0/375. Guess Number Higher or Lower II.md`:
 *   - dfs(start, end, dp)
 *   - if (start >= end) return 0;
 *   - if (dp[start][end]) return dp[start][end];
 *   - bestCost = min(bestCost, guess + max(dfs(start, guess - 1), dfs(guess + 1, end)))
 *   - return dp[start][end] = bestCost;
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    TONES,
    createAtelierCanvas,
    drawAtelierHeader,
    drawCard,
    drawPill,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

const MAX_STEPS = 178;

function render375Svg(snap) {
    const { n, start, end, guess, leftCost, rightCost, worstCost, bestCost, trials, dp, stack, memoHit, done } = snap;
    const topCardH = 196;
    const midY = 58 + topCardH + 14;
    const tableSize = Math.min(256, Math.max(198, n * 31 + 52));
    const midH = Math.max(230, tableSize + 18);
    const footerY = midY + midH + 14;
    const totalH = footerY + 60 + 22;

    const svg = createAtelierCanvas(920, totalH, `375. Guess Number Higher or Lower II: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "375. Guess Number II",
        subtitle: `|  n = ${n}  |  Minimax Memoized DP`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Top Card: Active interval [start .. end] and minimax split
    drawCard(svg, 32, 58, 856, topCardH, done ? PALETTE.emerald : memoHit ? PALETTE.teal : PALETTE.border, done || memoHit ? 1.8 : 1.4);
    const headerRange = start !== null && end !== null ? `[${start} .. ${end}]` : `[1 .. ${n}]`;
    svg.appendChild(svgEl("text", { x: 52, y: 78, fill: PALETTE.text, "font-family": FONT_UI, "font-size": 12, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "ACTIVE INTERVAL"));
    svg.appendChild(svgEl("text", { x: 176, y: 78, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "dominant-baseline": "central" }, `dfs(${start ?? 1}, ${end ?? n})`));

    // Mini call-stack depth indicator on top right
    const depthText = `stack depth = ${stack.length}`;
    drawPill(svg, 804, 78, 128, 22, depthText, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10,
    });

    // Draw numbers 1..n tiles showing active interval + left/right split
    const gap = n <= 6 ? 12 : 7;
    const tileW = Math.min(72, Math.floor((808 - (n - 1) * gap) / n));
    const tileH = 44;
    const totalW = n * tileW + (n - 1) * gap;
    const ox = (920 - totalW) / 2;
    const ty = 132;

    for (let v = 1; v <= n; v += 1) {
        const tx = ox + (v - 1) * (tileW + gap);
        const cx = tx + tileW / 2;
        const inActive = start !== null && end !== null && v >= start && v <= end;
        const isGuess = guess === v;
        const isLeftSub = inActive && guess !== null && v < guess;
        const isRightSub = inActive && guess !== null && v > guess;

        let fill = PALETTE.cardInner;
        let border = PALETTE.border;
        let fg = PALETTE.textSubtle;
        let bw = 1.1;

        if (isGuess) {
            svg.appendChild(svgEl("rect", { x: tx - 3.5, y: ty - 3.5, width: tileW + 7, height: tileH + 7, rx: 11, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 4 }));
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            bw = 2.1;
        } else if (isLeftSub) {
            fill = PALETTE.indigoBg;
            border = PALETTE.indigo;
            fg = PALETTE.text;
            bw = 1.4;
        } else if (isRightSub) {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.text;
            bw = 1.4;
        } else if (done) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 1.4;
        } else if (inActive) {
            fill = PALETTE.indigoBg;
            border = memoHit ? PALETTE.teal : PALETTE.borderStrong;
            fg = PALETTE.text;
            bw = 1.4;
        }

        svg.appendChild(svgEl("rect", { x: tx, y: ty, width: tileW, height: tileH, rx: 8, fill, stroke: border, "stroke-width": bw }));
        svg.appendChild(
            svgEl(
                "text",
                { x: cx, y: ty + tileH / 2, fill: fg, "font-family": FONT_MONO, "font-size": 15, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" },
                String(v)
            )
        );
        if (isGuess) {
            drawPill(svg, cx, ty - 18, Math.max(46, tileW), 17, `pay ${v}`, {
                fill: PALETTE.brassBg,
                border: PALETTE.brass,
                fg: PALETTE.brassBright,
                fontFamily: FONT_MONO,
                fontSize: 9.2,
            });
        }
    }

    // Arcs for left and right subinterval worst-case costs
    if (guess !== null && start !== null && end !== null) {
        const gx = ox + (guess - 1) * (tileW + gap) + tileW / 2;
        if (guess > start) {
            const lx0 = ox + (start - 1) * (tileW + gap) + tileW / 2;
            const lx1 = ox + (guess - 2) * (tileW + gap) + tileW / 2;
            const lMid = [(lx0 + lx1) / 2, ty + tileH + 26];
            const isWorse = leftCost >= rightCost;
            const stroke = isWorse ? PALETTE.crimson : PALETTE.indigo;
            svg.appendChild(svgEl("path", { d: `M ${gx - 8} ${ty + tileH + 2} Q ${(gx + lMid[0]) / 2} ${ty + tileH + 28} ${lMid[0]} ${ty + tileH + 14}`, fill: "none", stroke, "stroke-width": isWorse ? 2.2 : 1.4, "stroke-dasharray": isWorse ? null : "4 3" }));
            drawPill(svg, Math.max(96, lMid[0]), ty + tileH + 34, 108, 20, `left = ${leftCost}`, {
                fill: isWorse ? PALETTE.crimsonBg : PALETTE.indigoBg,
                border: stroke,
                fg: isWorse ? PALETTE.crimsonBright : PALETTE.indigo,
                fontFamily: FONT_MONO,
                fontSize: 10,
            });
        }
        if (guess < end) {
            const rx0 = ox + guess * (tileW + gap) + tileW / 2;
            const rx1 = ox + (end - 1) * (tileW + gap) + tileW / 2;
            const rMid = [(rx0 + rx1) / 2, ty + tileH + 26];
            const isWorse = rightCost > leftCost;
            const stroke = isWorse ? PALETTE.crimson : PALETTE.teal;
            svg.appendChild(svgEl("path", { d: `M ${gx + 8} ${ty + tileH + 2} Q ${(gx + rMid[0]) / 2} ${ty + tileH + 28} ${rMid[0]} ${ty + tileH + 14}`, fill: "none", stroke, "stroke-width": isWorse ? 2.2 : 1.4, "stroke-dasharray": isWorse ? null : "4 3" }));
            drawPill(svg, Math.min(824, rMid[0]), ty + tileH + 34, 112, 20, `right = ${rightCost}`, {
                fill: isWorse ? PALETTE.crimsonBg : PALETTE.tealBg,
                border: stroke,
                fg: isWorse ? PALETTE.crimsonBright : PALETTE.tealBright,
                fontFamily: FONT_MONO,
                fontSize: 10,
            });
        }
        // Highlight worst-case equation centered below
        const eq = `${guess} + max(${leftCost}, ${rightCost}) = ${worstCost}`;
        drawPill(svg, 460, ty + tileH + 54, Math.max(198, Math.ceil(eq.length * 7.2 + 24)), 22, eq, {
            fill: PALETTE.brassBg,
            border: PALETTE.brass,
            fg: PALETTE.brassBright,
            fontFamily: FONT_MONO,
            fontSize: 10.5,
        });
    } else if (done) {
        drawPill(svg, 460, ty + tileH + 34, 240, 26, `Guaranteed win cost: dp[1][${n}] = ${dp[1][n]}`, {
            fill: PALETTE.emeraldBg,
            border: PALETTE.emerald,
            fg: PALETTE.emerald,
            fontFamily: FONT_MONO,
            fontSize: 11,
            icon: "check",
        });
    } else {
        svg.appendChild(svgEl("text", { x: 460, y: ty + tileH + 34, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "middle", "dominant-baseline": "central" }, headerRange + (memoHit ? "  (cached in dp table)" : "")));
    }

    // Middle Left Card: 2D Memo Table dp[start][end]
    drawCard(svg, 32, midY, 444, midH);
    svg.appendChild(svgEl("text", { x: 50, y: midY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 13.5, "font-weight": 700, "dominant-baseline": "central" }, "dp[start][end]"));
    svg.appendChild(svgEl("text", { x: 174, y: midY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10.5, "dominant-baseline": "central" }, "(minimax table)"));

    const cellGap = 4;
    const cellSize = Math.min(36, Math.floor((360 - (n - 1) * cellGap) / n));
    const gridW = n * cellSize + (n - 1) * cellGap;
    const gx0 = 32 + (444 - gridW) / 2 + 12;
    const gy0 = midY + 56;

    for (let k = 1; k <= n; k += 1) {
        const cx = gx0 + (k - 1) * (cellSize + cellGap) + cellSize / 2;
        const cy = gy0 + (k - 1) * (cellSize + cellGap) + cellSize / 2;
        svg.appendChild(svgEl("text", { x: cx, y: gy0 - 12, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" }, String(k)));
        svg.appendChild(svgEl("text", { x: gx0 - 14, y: cy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "end", "dominant-baseline": "central" }, String(k)));
    }

    for (let r = 1; r <= n; r += 1) {
        for (let c = 1; c <= n; c += 1) {
            const x = gx0 + (c - 1) * (cellSize + cellGap);
            const y = gy0 + (r - 1) * (cellSize + cellGap);
            const isCur = start === r && end === c;
            const val = dp[r]?.[c] || 0;
            const isBase = r >= c;

            let fill = PALETTE.cardInner;
            let border = PALETTE.border;
            let fg = PALETTE.borderStrong;
            let text = "-";
            let bw = 1.0;

            if (isBase) {
                text = r === c ? "0" : "";
                fg = r === c ? PALETTE.textSubtle : PALETTE.border;
                border = r === c ? PALETTE.border : "transparent";
                fill = r === c ? PALETTE.card : "transparent";
            } else if (isCur) {
                fill = memoHit ? PALETTE.tealBg : PALETTE.brassBg;
                border = memoHit ? PALETTE.teal : PALETTE.brass;
                fg = memoHit ? PALETTE.tealBright : PALETTE.brassBright;
                bw = 1.9;
                text = val > 0 ? String(val) : "?";
            } else if (val > 0) {
                fill = done && r === 1 && c === n ? PALETTE.emeraldBg : PALETTE.emeraldBg;
                border = done && r === 1 && c === n ? PALETTE.emerald : PALETTE.emeraldGlow;
                fg = PALETTE.emerald;
                bw = done && r === 1 && c === n ? 2.0 : 1.2;
                text = String(val);
            }

            if (text !== "" || !isBase) {
                svg.appendChild(svgEl("rect", { x, y, width: cellSize, height: cellSize, rx: 5, fill, stroke: border, "stroke-width": bw }));
                svg.appendChild(
                    svgEl(
                        "text",
                        { x: x + cellSize / 2, y: y + cellSize / 2, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(text, cellSize - 6, 11.5, 8.2, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" },
                        text
                    )
                );
            }
        }
    }

    // Middle Right Card: Trial Cost Bars & Call Stack
    drawCard(svg, 492, midY, 396, midH);
    svg.appendChild(svgEl("text", { x: 510, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "CANDIDATE GUESSES"));
    const bestLabel = bestCost !== null && bestCost < Infinity ? `best = ${bestCost}` : "best = inf";
    drawPill(svg, 828, midY + 20, 88, 20, bestLabel, {
        fill: PALETTE.emeraldBg,
        border: PALETTE.emerald,
        fg: PALETTE.emerald,
        fontFamily: FONT_MONO,
        fontSize: 10,
    });

    if (trials.length === 0) {
        svg.appendChild(svgEl("text", { x: 690, y: midY + 96, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "middle", "dominant-baseline": "central" }, done ? `Final answer dp[1][${n}] = ${dp[1][n]}` : "No guesses evaluated in this frame yet."));
    } else {
        const maxVal = Math.max(1, ...trials.map((t) => t.cost));
        const chartX = 516;
        const chartW = 348;
        const barBaseY = midY + midH - 64;
        const maxBarH = midH - 118;
        const bGap = 8;
        const bW = Math.min(44, Math.floor((chartW - (trials.length - 1) * bGap) / trials.length));
        const totalBW = trials.length * bW + (trials.length - 1) * bGap;
        const bx0 = chartX + (chartW - totalBW) / 2;

        for (let i = 0; i < trials.length; i += 1) {
            const tr = trials[i];
            const bh = Math.max(10, Math.round((tr.cost / maxVal) * maxBarH));
            const bx = bx0 + i * (bW + bGap);
            const by = barBaseY - bh;
            const isBest = tr.cost === bestCost;
            const isCurG = tr.guess === guess;
            const fill = isBest ? PALETTE.emeraldBg : isCurG ? PALETTE.brassBg : PALETTE.indigoBg;
            const border = isBest ? PALETTE.emerald : isCurG ? PALETTE.brass : PALETTE.indigo;
            const fg = isBest ? PALETTE.emerald : isCurG ? PALETTE.brassBright : PALETTE.textMuted;

            svg.appendChild(svgEl("rect", { x: bx, y: by, width: bW, height: bh, rx: 5, fill, stroke: border, "stroke-width": isBest || isCurG ? 1.8 : 1.2 }));
            svg.appendChild(svgEl("text", { x: bx + bW / 2, y: by - 9, fill: fg, "font-family": FONT_MONO, "font-size": 10.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(tr.cost)));
            svg.appendChild(svgEl("text", { x: bx + bW / 2, y: barBaseY + 13, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, `x=${tr.guess}`));
        }
    }

    // Active recursion stack summary inside right card bottom
    const stackStr = stack.length > 0 ? stack.slice(-4).map(([s, e]) => `[${s},${e}]`).join(" > ") : "empty";
    drawCard(svg, 510, midY + midH - 36, 360, 24, PALETTE.border, 1, PALETTE.cardInner, 6);
    svg.appendChild(svgEl("text", { x: 522, y: midY + midH - 24, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(`call: ${stackStr}`, 338, 10, 8.2, true), "dominant-baseline": "central" }, `call: ${stackStr}`));

    // Bottom Footer Card
    const fCy = footerY + 30;
    drawCard(svg, 32, footerY, 856, 60, done ? PALETTE.emerald : PALETTE.border, done ? 1.8 : 1.4);
    const tone = TONES[snap.badgeTone] || TONES.neutral;
    svg.appendChild(svgEl("text", { x: 52, y: fCy, fill: tone.fg, "font-family": FONT_MONO, "font-size": fitFontSize(snap.footerText, 610, 12, 9, true), "font-weight": 700, "dominant-baseline": "central" }, snap.footerText));
    svg.appendChild(svgEl("text", { x: 868, y: fCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" }, "O(n^3) time  |  O(n^2) space"));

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
                    host.appendChild(render375Svg(snap));
                },
            },
        ],
    };
}

function cloneDp(dp) {
    return dp.map((row) => row.slice());
}

export default {
    id: 375,
    title: "375. Guess Number Higher or Lower II",
    subtitle: "Top-down minimax DP minimizing `guess + max(dfs(start, guess - 1), dfs(guess + 1, end))`.",
    stageOnly: true,
    presets: [
        { name: "n = 4", input: { n: 4 } },
        { name: "n = 5", input: { n: 5 } },
        { name: "n = 6", input: { n: 6 } },
        { name: "n = 1 (Base)", input: { n: 1 } },
    ],
    fields: [
        { key: "n", label: "n (1..8)", type: "number", min: 1, max: 8, placeholder: "5" },
    ],
    code: [
        "int dfs(int start, int end, vector<vector<int>>& dp) {",
        "    if (start >= end) return 0;",
        "    if (dp[start][end]) return dp[start][end];",
        "    int bestCost = INT_MAX;",
        "    for (int guess = start; guess <= end; ++guess) {",
        "        int worstCost = guess + max(dfs(start, guess - 1, dp), dfs(guess + 1, end, dp));",
        "        bestCost = min(bestCost, worstCost);",
        "    }",
        "    return dp[start][end] = bestCost;",
        "}",
        "int getMoneyAmount(int n) {",
        "    vector<vector<int>> dp(n + 1, vector<int>(n + 1));",
        "    return dfs(1, n, dp);",
        "}",
    ],
    randomInput() {
        return { n: 2 + Math.floor(Math.random() * 6) };
    },
    trace(input) {
        const n = input?.n;
        if (!Number.isInteger(n) || n < 1 || n > 8) {
            throw new Error("n must be an integer between 1 and 8 for clear minimax table display.");
        }

        const dp = Array.from({ length: n + 1 }, () => Array(n + 1).fill(0));
        const steps = [];
        const stack = [];
        let playbackTruncated = false;
        const pushStep = (s) => {
            if (steps.length < MAX_STEPS - 1) steps.push(s);
            else playbackTruncated = true;
        };

        pushStep(
            makeStep(
                `Initialize dp[${n + 1}][${n + 1}] = 0`,
                `Solve dfs(1, ${n}, dp) with memoization.`,
                12,
                { n },
                {
                    n, start: 1, end: n, guess: null, leftCost: 0, rightCost: 0, worstCost: null, bestCost: null,
                    trials: [], dp: cloneDp(dp), stack: [], memoHit: false, done: false,
                    badgeText: "READY", badgeTone: "neutral", badgeIcon: null,
                    footerText: `Starting getMoneyAmount(${n}) -> dfs(1, ${n}, dp)`,
                }
            )
        );

        function dfs(start, end) {
            if (start >= end) return 0;
            if (dp[start][end]) {
                return dp[start][end];
            }

            stack.push([start, end]);
            let bestCost = Infinity;
            const trials = [];

            for (let guess = start; guess <= end; guess += 1) {
                const leftCost = dfs(start, guess - 1);
                const rightCost = dfs(guess + 1, end);
                const worstCost = guess + Math.max(leftCost, rightCost);
                if (worstCost < bestCost) bestCost = worstCost;
                trials.push({ guess, cost: worstCost });

                if (steps.length >= MAX_STEPS - 40) {
                    playbackTruncated = true;
                } else {
                    pushStep(
                        makeStep(
                            `[${start}..${end}] guess ${guess}: cost ${worstCost}`,
                            `${guess} + max(${leftCost}, ${rightCost}) = ${worstCost}; bestCost = ${bestCost}.`,
                            6,
                            { start, end, guess, leftCost, rightCost, worstCost, bestCost },
                            {
                                n, start, end, guess, leftCost, rightCost, worstCost, bestCost,
                                trials: trials.slice(), dp: cloneDp(dp), stack: stack.slice(), memoHit: false, done: false,
                                badgeText: `TRY x=${guess}`, badgeTone: "brass", badgeIcon: null,
                                footerText: `dfs(${start}, ${end}): guess=${guess} -> ${worstCost}, bestCost=${bestCost}`,
                            }
                        )
                    );
                }
            }

            dp[start][end] = bestCost;
            pushStep(
                makeStep(
                    `Memoize dp[${start}][${end}] = ${bestCost}`,
                    `Optimal worst-case guarantee over [${start}..${end}] is ${bestCost}.`,
                    8,
                    { start, end, bestCost },
                    {
                        n, start, end, guess: null, leftCost: 0, rightCost: 0, worstCost: null, bestCost,
                        trials: trials.slice(), dp: cloneDp(dp), stack: stack.slice(), memoHit: true, done: false,
                        badgeText: `STORE ${bestCost}`, badgeTone: "teal", badgeIcon: "check",
                        footerText: `dp[${start}][${end}] = ${bestCost}`,
                    }
                )
            );
            stack.pop();
            return bestCost;
        }

        const ans = dfs(1, n);
        steps.push(
            makeStep(
                `Return dp[1][${n}] = ${ans}`,
                `Minimum money required to guarantee a win for n = ${n} is ${ans}.`,
                12,
                { n, answer: ans },
                {
                    n, start: 1, end: n, guess: null, leftCost: 0, rightCost: 0, worstCost: null, bestCost: ans,
                    trials: [], dp: cloneDp(dp), stack: [], memoHit: false, done: true,
                    badgeText: `RETURN ${ans}`, badgeTone: "emerald", badgeIcon: "check",
                    footerText: `return dfs(1, ${n}, dp) = ${ans}`,
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result: ans, computationComplete: true, playbackTruncated });
        return steps;
    },
};
