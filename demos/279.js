/**
 * Interactive atelier SVG stage for LeetCode #279: Perfect Squares.
 * Grounded strictly in `0/279. Perfect Squares.md`:
 *   - vector<unsigned int> dp(n + 1, INT_MAX);
 *   - dp[0] = 0;
 *   - for (int i = 1; i <= n; ++i)
 *   -     for (int root = 1, square = 1; square <= i; ++root, square = root * root)
 *   -         dp[i] = min(dp[i], dp[i - square] + 1);
 *   - return dp[n];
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

function computeDpLayout(count, cardY) {
    const perRow = count <= 14 ? count : Math.ceil(count / 2);
    const rows = Math.ceil(count / perRow);
    const gap = perRow <= 8 ? 10 : perRow <= 13 ? 6 : 5;
    const cellW = Math.min(72, Math.floor((808 - (perRow - 1) * gap) / perRow));
    const cellH = rows === 1 ? 58 : 48;
    const rowGap = rows === 1 ? 0 : 48;

    const cells = [];
    for (let r = 0; r < rows; r += 1) {
        const start = r * perRow;
        const end = Math.min(count, start + perRow);
        const rowLen = end - start;
        const totalW = rowLen * cellW + (rowLen - 1) * gap;
        const startX = (920 - totalW) / 2;
        const y = cardY + 62 + r * (cellH + rowGap);
        for (let idx = start; idx < end; idx += 1) {
            const x = startX + (idx - start) * (cellW + gap);
            cells.push({ x, y, w: cellW, h: cellH, cx: x + cellW / 2, cy: y + cellH / 2, row: r });
        }
    }

    const cardH = 62 + rows * cellH + (rows - 1) * rowGap + 38;
    return { cells, cardH, rows };
}

function renderSquaresSvg(snap) {
    const { n, dp } = snap;
    const width = 920;
    const dpCardY = 58;
    const { cells, cardH: dpCardH } = computeDpLayout(n + 1, dpCardY);
    const midY = dpCardY + dpCardH + 12;
    const midH = 128;
    const retY = midY + midH + 12;
    const retH = 66;
    const totalH = retY + retH + 22;

    const svg = createAtelierCanvas(width, totalH, `Perfect Squares DP state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "279. Perfect Squares",
        subtitle: `|  n = ${n}  |  Complete knapsack 1D DP`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width,
    });

    // Top Card: DP table
    drawCard(svg, 32, dpCardY, 856, dpCardH);
    svg.appendChild(svgEl("text", { x: 52, y: dpCardY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14.5, "font-weight": 700, "dominant-baseline": "central" }, "dp[0..n]"));
    svg.appendChild(svgEl("text", { x: 136, y: dpCardY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" }, "minimum count of squares summing to i"));

    if (snap.i !== null) {
        drawPill(svg, 816, dpCardY + 20, 114, 23, `i = ${snap.i} / ${n}`, {
            fill: PALETTE.brassBg,
            border: PALETTE.brass,
            fg: PALETTE.brassBright,
            fontFamily: FONT_MONO,
            fontSize: 10.5,
            fontWeight: 700,
        });
    } else if (snap.done) {
        drawPill(svg, 816, dpCardY + 20, 114, 23, `dp[${n}] = ${dp[n]}`, {
            fill: PALETTE.emeraldBg,
            border: PALETTE.emerald,
            fg: PALETTE.emerald,
            fontFamily: FONT_MONO,
            fontSize: 10.5,
            fontWeight: 700,
        });
    }

    const pathSet = new Set(snap.reconNodes || []);

    for (let idx = 0; idx <= n; idx += 1) {
        const c = cells[idx];
        const val = dp[idx];
        const valStr = val === null ? "∞" : String(val);
        const isTarget = snap.i === idx;
        const isFrom = snap.from === idx;
        const isFinalPath = snap.done && pathSet.has(idx);
        const isSolved = val !== null;

        let fill = PALETTE.cardInner;
        let border = PALETTE.border;
        let fg = PALETTE.textSubtle;
        let bw = 1.2;

        if (isFinalPath) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.1;
        } else if (isTarget) {
            svg.appendChild(svgEl("rect", { x: c.x - 3, y: c.y - 3, width: c.w + 6, height: c.h + 6, rx: 10, fill: "none", stroke: snap.improved ? PALETTE.emeraldGlow : PALETTE.brassGlow, "stroke-width": 3.5 }));
            fill = snap.improved ? PALETTE.emeraldBg : PALETTE.brassBg;
            border = snap.improved ? PALETTE.emerald : PALETTE.brass;
            fg = snap.improved ? PALETTE.emerald : PALETTE.brassBright;
            bw = 2.1;
        } else if (isFrom) {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
            bw = 1.9;
        } else if (idx === 0) {
            fill = PALETTE.indigoBg;
            border = PALETTE.indigo;
            fg = PALETTE.indigo;
            bw = 1.4;
        } else if (isSolved) {
            fill = PALETTE.card;
            border = PALETTE.borderStrong;
            fg = PALETTE.text;
        }

        svg.appendChild(svgEl("rect", { x: c.x, y: c.y, width: c.w, height: c.h, rx: 8, fill, stroke: border, "stroke-width": bw }));
        svg.appendChild(svgEl("text", { x: c.cx, y: c.cy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(valStr, c.w - 8, 17, 10, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, valStr));
        svg.appendChild(svgEl("text", { x: c.cx, y: c.y + c.h + 13, fill: isTarget || isFrom || isFinalPath ? fg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" }, String(idx)));
    }

    // Active transition bezier arc
    if (snap.from !== null && snap.i !== null && !snap.done) {
        const cf = cells[snap.from];
        const ct = cells[snap.i];
        const col = snap.improved ? PALETTE.emerald : PALETTE.crimson;
        const glow = snap.improved ? PALETTE.emeraldGlow : PALETTE.crimsonGlow;
        const p0 = [cf.cx, cf.y - 2];
        const p2 = [ct.cx, ct.y - 2];
        const sameRow = cf.row === ct.row;
        const arch = sameRow ? Math.min(34, 16 + Math.abs(ct.cx - cf.cx) * 0.08) : 26;
        const p1 = [(p0[0] + p2[0]) / 2, sameRow ? Math.min(p0[1], p2[1]) - arch : (p0[1] + p2[1]) / 2 - 12];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;

        if (snap.improved) {
            svg.appendChild(svgEl("path", { d, fill: "none", stroke: glow, "stroke-width": 6, "stroke-linecap": "round" }));
        }
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: col, "stroke-width": snap.improved ? 2.4 : 1.7, "stroke-dasharray": snap.improved ? null : "5 4", "stroke-linecap": "round" }));
        drawArrowhead(svg, quadBezierPoint(p0, p1, p2, 0.85), p2, col, 7.5, 4.2);

        const midPt = quadBezierPoint(p0, p1, p2, 0.5);
        const lbl = `+${snap.square} (${snap.root}²)`;
        drawPill(svg, Math.max(82, Math.min(838, midPt[0])), Math.max(dpCardY + 42, midPt[1] - 4), Math.max(68, estTextWidth(lbl, 9.5, true) + 14), 17, lbl, {
            fill: snap.improved ? PALETTE.emeraldBg : PALETTE.crimsonBg,
            border: col,
            fg: snap.improved ? PALETTE.emerald : PALETTE.crimsonBright,
            fontFamily: FONT_MONO,
            fontSize: 9.2,
            fontWeight: 700,
        });
    }

    // Reconstructed optimal decomposition arcs on final step
    if (snap.done && snap.reconEdges && snap.reconEdges.length > 0) {
        snap.reconEdges.forEach((edge) => {
            const cf = cells[edge.from];
            const ct = cells[edge.to];
            const p0 = [cf.cx, cf.y - 2];
            const p2 = [ct.cx, ct.y - 2];
            const sameRow = cf.row === ct.row;
            const p1 = [(p0[0] + p2[0]) / 2, sameRow ? Math.min(p0[1], p2[1]) - 26 : (p0[1] + p2[1]) / 2];
            const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
            svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 6, "stroke-linecap": "round" }));
            svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.emerald, "stroke-width": 2.3, "stroke-linecap": "round" }));
            drawArrowhead(svg, quadBezierPoint(p0, p1, p2, 0.85), p2, PALETTE.emerald, 7.5, 4.2);
            const mp = quadBezierPoint(p0, p1, p2, 0.5);
            drawPill(svg, mp[0], Math.max(dpCardY + 42, mp[1] - 4), 46, 16, `+${edge.sq}`, {
                fill: PALETTE.emeraldBg,
                border: PALETTE.emerald,
                fg: PALETTE.emerald,
                fontFamily: FONT_MONO,
                fontSize: 9,
                fontWeight: 700,
            });
        });
    }

    // Middle Card: Squares Palette & Recurrence
    drawCard(svg, 32, midY, 856, midH, snap.improved ? PALETTE.emerald : PALETTE.border, snap.improved ? 1.7 : 1.4);

    // Left: Candidate squares chips
    svg.appendChild(svgEl("text", { x: 52, y: midY + 22, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "AVAILABLE SQUARES"));
    const maxRoot = Math.max(1, Math.floor(Math.sqrt(n)));
    for (let r = 1; r <= maxRoot; r += 1) {
        const sq = r * r;
        const cx = 78 + (r - 1) * 64;
        const cy = midY + 68;
        if (cx > 395) break;
        const isActive = snap.root === r;
        const usable = snap.i !== null ? sq <= snap.i : true;
        drawCard(
            svg,
            cx - 26,
            cy - 22,
            52,
            44,
            isActive ? (snap.improved ? PALETTE.emerald : PALETTE.brass) : usable ? PALETTE.borderStrong : PALETTE.border,
            isActive ? 2 : 1.2,
            isActive ? (snap.improved ? PALETTE.emeraldBg : PALETTE.brassBg) : usable ? PALETTE.cardInner : PALETTE.bg,
            8
        );
        svg.appendChild(svgEl("text", { x: cx, y: cy - 6, fill: isActive ? (snap.improved ? PALETTE.emerald : PALETTE.brassBright) : usable ? PALETTE.text : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(sq)));
        svg.appendChild(svgEl("text", { x: cx, y: cy + 12, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, `${r}²`));
    }
    svg.appendChild(svgEl("text", { x: 52, y: midY + 108, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.2, "dominant-baseline": "central" }, `square <= i  (${maxRoot} square${maxRoot === 1 ? "" : "s"} <= ${n})`));

    // Right: Transition formula
    const eqX = 434;
    const eqW = 434;
    drawCard(svg, eqX, midY + 16, eqW, 96, snap.improved ? PALETTE.emerald : snap.from !== null ? PALETTE.crimson : PALETTE.border, 1.4, snap.improved ? PALETTE.emeraldBg : PALETTE.cardInner, 10);
    svg.appendChild(svgEl("text", { x: eqX + 18, y: midY + 38, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RECURRENCE: dp[i] = min(dp[i], dp[i - square] + 1)"));
    svg.appendChild(svgEl("text", { x: eqX + 18, y: midY + 64, fill: snap.improved ? PALETTE.emerald : snap.from !== null ? PALETTE.text : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(snap.eqLine, eqW - 36, 13.5, 9.8, true), "font-weight": 700, "dominant-baseline": "central" }, snap.eqLine));
    svg.appendChild(svgEl("text", { x: eqX + 18, y: midY + 90, fill: snap.improved ? PALETTE.emerald : snap.from !== null ? PALETTE.crimsonBright : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(snap.subLine, eqW - 36, 11.2, 9, true), "dominant-baseline": "central" }, snap.subLine));

    // Bottom Return Card
    const retCy = retY + retH / 2;
    drawCard(svg, 32, retY, 856, retH, snap.done ? PALETTE.emerald : PALETTE.border, snap.done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 118, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "dominant-baseline": "central" }, `numSquares(${n})`));
    drawPill(svg, 360, retCy, 116, 36, snap.done ? `${dp[n]}` : dp[n] === null ? "pending" : String(dp[n]), {
        fill: snap.done ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: snap.done ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.done ? PALETTE.emerald : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: snap.done ? 17 : 12.5,
        fontWeight: 700,
        icon: snap.done ? "check" : null,
        iconScale: 0.9,
    });
    svg.appendChild(svgEl("text", { x: 866, y: retCy, fill: snap.done ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(snap.footerRight, 410, 11.8, 9, true), "text-anchor": "end", "dominant-baseline": "central" }, snap.footerRight));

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
                    host.appendChild(renderSquaresSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 279,
    title: "279. Perfect Squares — Complete Knapsack 1D DP",
    subtitle:
        "Computes `dp[i] = min(dp[i], dp[i - root*root] + 1)` bottom-up in $O(n\\sqrt{n})$ time and $O(n)$ space.",
    stageOnly: true,
    presets: [
        { name: "Example 1 (n = 12)", input: { n: 12 } },
        { name: "Example 2 (n = 13)", input: { n: 13 } },
        { name: "Four Squares (n = 7)", input: { n: 7 } },
        { name: "Two Squares (n = 18)", input: { n: 18 } },
    ],
    fields: [
        { key: "n", label: "n (positive integer, 1–28)", type: "number", placeholder: "12" },
    ],
    code: [
        "vector<unsigned int> dp(n + 1, INT_MAX);",
        "dp[0] = 0;",
        "",
        "for (int i = 1; i <= n; ++i) {",
        "    for (int root = 1, square = 1; square <= i; ++root, square = root * root) {",
        "        dp[i] = min(dp[i], dp[i - square] + 1);",
        "    }",
        "}",
        "return dp[n];",
    ],
    randomInput() {
        return { n: 4 + Math.floor(Math.random() * 20) };
    },
    trace(input) {
        const n = input?.n;
        if (!Number.isInteger(n) || n < 1 || n > 28) {
            throw new Error("n must be an integer between 1 and 28 for clear DP visualization.");
        }

        const dp = new Array(n + 1).fill(null);
        const parentSq = new Array(n + 1).fill(0);
        dp[0] = 0;

        const steps = [];
        steps.push(
            makeStep(
                "Initialize dp[0] = 0",
                `Fill dp[1..${n}] with INT_MAX (∞) and set base case dp[0] = 0.`,
                {
                    n, dp: [...dp], i: null, from: null, root: null, square: null,
                    improved: false, done: false,
                    badgeText: "BASE CASE", badgeTone: "indigo", badgeIcon: null,
                    eqLine: "dp[0] = 0;  dp[1..n] = ∞",
                    subLine: "Ready to iterate i = 1 .. n",
                    footerRight: "O(n√n) time  |  O(n) space",
                }
            )
        );

        let checks = 0;
        for (let i = 1; i <= n; i += 1) {
            for (let root = 1, square = 1; square <= i; root += 1, square = root * root) {
                const prev = dp[i];
                const from = i - square;
                const cand = dp[from] + 1;
                const improved = prev === null || cand < prev;
                if (improved) {
                    dp[i] = cand;
                    parentSq[i] = square;
                }
                checks += 1;

                if (steps.length < 176) {
                    const prevStr = prev === null ? "∞" : String(prev);
                    steps.push(
                        makeStep(
                            `i = ${i}, square = ${square} (${improved ? "update" : "keep"})`,
                            improved
                                ? `dp[${from}] + 1 = ${cand} < ${prevStr}, so dp[${i}] updates to ${cand}.`
                                : `dp[${from}] + 1 = ${cand} >= ${prevStr}, keep dp[${i}] = ${prevStr}.`,
                            {
                                n, dp: [...dp], i, from, root, square,
                                improved, done: false,
                                badgeText: improved ? "RELAXED" : "NO CHANGE",
                                badgeTone: improved ? "emerald" : "neutral",
                                badgeIcon: improved ? "check" : null,
                                eqLine: `dp[${i}] = min(${prevStr}, dp[${from}] + 1 = ${cand}) -> ${dp[i]}`,
                                subLine: improved ? `Updated dp[${i}] using +${square} (${root}²)` : `Kept existing dp[${i}] = ${prevStr}`,
                                footerRight: `transitions checked: ${checks}`,
                            }
                        )
                    );
                }
            }
        }

        // Reconstruct one optimal sum of squares from parentSq
        const terms = [];
        const reconNodes = [n];
        const reconEdges = [];
        let cur = n;
        while (cur > 0 && parentSq[cur] > 0) {
            const sq = parentSq[cur];
            terms.push(sq);
            reconEdges.push({ from: cur - sq, to: cur, sq });
            cur -= sq;
            reconNodes.push(cur);
        }
        const sumText = `${n} = ${terms.join(" + ")}`;

        steps.push(
            makeStep(
                `Complete: return dp[${n}] = ${dp[n]}`,
                `Optimal decomposition: ${sumText} (${dp[n]} perfect square${dp[n] === 1 ? "" : "s"}).`,
                {
                    n, dp: [...dp], i: null, from: null, root: null, square: null,
                    improved: true, done: true, reconNodes, reconEdges,
                    badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                    eqLine: sumText,
                    subLine: `Minimum count: ${dp[n]} square${dp[n] === 1 ? "" : "s"}`,
                    footerRight: `${sumText}  |  ${checks} checks`,
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result: dp[n], computationComplete: true });
        if (checks > steps.length - 2) steps[steps.length - 1].playbackTruncated = true;
        return steps;
    },
};
