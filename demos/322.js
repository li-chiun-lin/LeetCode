/**
 * Bespoke obsidian atelier SVG module for LeetCode #322: Coin Change.
 * Grounded strictly in `0/322. Coin Change.md`:
 *   - vector<vector<long>> dp(n + 1, vector<long>(amount + 1, INT_MAX));
 *   - for (int i = 0; i <= n; ++i) dp[i][0] = 0;
 *   - if (coin <= j) dp[i][j] = min(dp[i - 1][j], dp[i][j - coin] + 1);
 *     else dp[i][j] = dp[i - 1][j];
 *   - return dp[n][amount] == INT_MAX ? -1 : dp[n][amount];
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

const INF = Number.MAX_SAFE_INTEGER;

function fmtDp(val) {
    return val >= INF ? "∞" : String(val);
}

function selectColumns(amount, activeJ, takeJ) {
    if (amount <= 14) {
        return Array.from({ length: amount + 1 }, (_, j) => ({ kind: "col", j }));
    }
    const mustShow = new Set([0, amount]);
    if (activeJ !== null) {
        for (let d = -2; d <= 2; d += 1) {
            const c = activeJ + d;
            if (c >= 0 && c <= amount) mustShow.add(c);
        }
    } else {
        for (let c = 0; c <= Math.min(amount, 8); c += 1) mustShow.add(c);
    }
    if (takeJ !== null && takeJ >= 0 && takeJ <= amount) {
        mustShow.add(takeJ);
    }
    const sorted = [...mustShow].sort((a, b) => a - b);
    const cols = [];
    for (let idx = 0; idx < sorted.length; idx += 1) {
        if (idx > 0 && sorted[idx] - sorted[idx - 1] > 1) {
            cols.push({ kind: "gap" });
        }
        cols.push({ kind: "col", j: sorted[idx] });
    }
    return cols;
}

function renderSvg(snap) {
    const { coins, amount, dp } = snap;
    const n = coins.length;
    const cols = selectColumns(amount, snap.activeJ, snap.takeJ);

    const coinCardY = 58;
    const coinCardH = 88;
    const dpCardY = coinCardY + coinCardH + 14;
    const rowCount = n + 1;
    const cellH = rowCount >= 6 ? 35 : 40;
    const headerRowH = 26;
    const dpCardH = 52 + headerRowH + rowCount * cellH + 20;
    const retY = dpCardY + dpCardH + 14;
    const retH = 92;
    const totalH = retY + retH + 22;

    const svg = createAtelierCanvas(920, totalH, `Coin Change 2D DP state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "322. Coin Change",
        subtitle: `|  amount = ${amount}  |  2D complete knapsack DP`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 1. Coins Card
    drawCard(svg, 32, coinCardY, 856, coinCardH);
    svg.appendChild(svgEl("text", { x: 52, y: coinCardY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "coins"));
    svg.appendChild(svgEl("text", { x: 102, y: coinCardY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" }, `(n = ${n}, unlimited supply)`));

    const cGap = 14;
    const cW = Math.min(78, Math.floor((792 - (n - 1) * cGap) / Math.max(1, n)));
    const cH = 38;
    const cStartX = (920 - (n * cW + Math.max(0, n - 1) * cGap)) / 2;
    const cY = coinCardY + 38;

    coins.forEach((cVal, idx) => {
        const x = cStartX + idx * (cW + cGap);
        const isActive = snap.activeI !== null && idx === snap.activeI - 1;
        const isPast = snap.activeI !== null && idx < snap.activeI - 1;
        drawCard(
            svg,
            x,
            cY,
            cW,
            cH,
            isActive ? PALETTE.brass : isPast ? PALETTE.border : PALETTE.borderStrong,
            isActive ? 2.1 : 1.3,
            isActive ? PALETTE.brassBg : PALETTE.cardInner,
            10
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: x + cW / 2,
                    y: cY + cH / 2,
                    fill: isActive ? PALETTE.brassBright : isPast ? PALETTE.textSubtle : PALETTE.text,
                    "font-family": FONT_MONO,
                    "font-size": 15,
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                cVal
            )
        );
    });

    // 2. DP Table Card
    drawCard(svg, 32, dpCardY, 856, dpCardH, snap.isDone ? (snap.result === -1 ? PALETTE.crimson : PALETTE.emerald) : PALETTE.border, snap.isDone ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: dpCardY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "dp[i][j]"));
    svg.appendChild(svgEl("text", { x: 132, y: dpCardY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.2, "dominant-baseline": "central" }, "min coins using first i coins for amount j"));

    const rowHdrW = 104;
    const tblX = 48 + rowHdrW;
    const tblW = 824 - rowHdrW;
    const colUnits = cols.reduce((acc, c) => acc + (c.kind === "gap" ? 0.55 : 1), 0);
    const unitW = tblW / Math.max(1, colUnits);

    const colXMap = new Map();
    const colMeta = [];
    let curX = tblX;
    cols.forEach((c) => {
        const w = c.kind === "gap" ? unitW * 0.55 : unitW;
        if (c.kind === "col") colXMap.set(c.j, { x: curX, w, cx: curX + w / 2 });
        colMeta.push({ ...c, x: curX, w, cx: curX + w / 2 });
        curX += w;
    });

    const hdrY = dpCardY + 42;
    colMeta.forEach((c) => {
        const lbl = c.kind === "gap" ? "…" : `${c.j}`;
        const isActCol = c.kind === "col" && c.j === snap.activeJ;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: c.cx,
                    y: hdrY + headerRowH / 2,
                    fill: isActCol ? PALETTE.brassBright : PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 11,
                    "font-weight": isActCol ? 700 : 500,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                lbl
            )
        );
    });

    const gridY0 = hdrY + headerRowH;
    const cellCenter = (i, j) => {
        const cm = colXMap.get(j);
        if (!cm) return null;
        return [cm.cx, gridY0 + i * cellH + cellH / 2];
    };

    for (let i = 0; i <= n; i += 1) {
        const ry = gridY0 + i * cellH;
        const isActRow = snap.activeI === i;
        const rowLbl = i === 0 ? "i=0 (∅)" : `i=${i} (c=${coins[i - 1]})`;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: 48 + rowHdrW - 10,
                    y: ry + cellH / 2,
                    fill: isActRow ? PALETTE.brassBright : PALETTE.textMuted,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(rowLbl, rowHdrW - 14, 11, 8.8, true),
                    "font-weight": isActRow ? 700 : 500,
                    "text-anchor": "end",
                    "dominant-baseline": "central",
                },
                rowLbl
            )
        );

        colMeta.forEach((c) => {
            if (c.kind === "gap") {
                svg.appendChild(svgEl("text", { x: c.cx, y: ry + cellH / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "middle", "dominant-baseline": "central" }, "…"));
                return;
            }
            const j = c.j;
            const val = dp[i][j];
            const isTarget = snap.activeI === i && snap.activeJ === j;
            const isSkipSrc = snap.activeI !== null && i === snap.activeI - 1 && j === snap.activeJ;
            const isTakeSrc = snap.activeI === i && snap.takeJ !== null && j === snap.takeJ;
            const isAnsCell = snap.isDone && i === n && j === amount;
            const isBaseZero = j === 0 && snap.baseDone;

            let fill = PALETTE.cardInner;
            let border = PALETTE.border;
            let fg = val >= INF ? PALETTE.textSubtle : PALETTE.text;
            let bw = 1;

            if (isAnsCell) {
                fill = val >= INF ? PALETTE.crimsonBg : PALETTE.emeraldBg;
                border = val >= INF ? PALETTE.crimson : PALETTE.emerald;
                fg = val >= INF ? PALETTE.crimsonBright : PALETTE.emerald;
                bw = 2.2;
            } else if (isTarget) {
                fill = snap.winner === "take" ? PALETTE.tealBg : PALETTE.brassBg;
                border = snap.winner === "take" ? PALETTE.tealBright : PALETTE.brassBright;
                fg = snap.winner === "take" ? PALETTE.tealBright : PALETTE.brassBright;
                bw = 2.1;
            } else if (isTakeSrc) {
                fill = snap.winner === "take" ? PALETTE.emeraldBg : PALETTE.tealBg;
                border = snap.winner === "take" ? PALETTE.emerald : PALETTE.teal;
                fg = snap.winner === "take" ? PALETTE.emerald : PALETTE.tealBright;
                bw = 1.7;
            } else if (isSkipSrc) {
                fill = snap.winner === "skip" ? PALETTE.emeraldBg : PALETTE.indigoBg;
                border = snap.winner === "skip" ? PALETTE.emerald : PALETTE.indigo;
                fg = snap.winner === "skip" ? PALETTE.emerald : PALETTE.indigo;
                bw = 1.7;
            } else if (isBaseZero) {
                fill = PALETTE.tealBg;
                border = PALETTE.borderStrong;
                fg = PALETTE.tealBright;
            }

            svg.appendChild(svgEl("rect", { x: c.x + 2, y: ry + 2, width: c.w - 4, height: cellH - 4, rx: 6, fill, stroke: border, "stroke-width": bw }));
            const txt = fmtDp(val);
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: c.cx,
                        y: ry + cellH / 2,
                        fill: fg,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(txt, c.w - 10, 12.5, 9, true),
                        "font-weight": isTarget || isAnsCell || isTakeSrc || isSkipSrc ? 700 : 500,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    txt
                )
            );
        });
    }

    // 3. Top-layer dependency arrows
    if (snap.activeI !== null && snap.activeJ !== null) {
        const dst = cellCenter(snap.activeI, snap.activeJ);
        const skipPt = cellCenter(snap.activeI - 1, snap.activeJ);
        if (dst && skipPt) {
            const col = snap.winner === "skip" ? PALETTE.emerald : PALETTE.indigo;
            const p0 = [skipPt[0], skipPt[1] + cellH / 2 - 4];
            const p2 = [dst[0], dst[1] - cellH / 2 + 2];
            svg.appendChild(svgEl("line", { x1: p0[0], y1: p0[1], x2: p2[0], y2: p2[1], stroke: col, "stroke-width": 2.2 }));
            drawArrowhead(svg, p0, p2, col, 6.5, 3.8);
        }
        if (snap.takeJ !== null && dst) {
            const takePt = cellCenter(snap.activeI, snap.takeJ);
            const col = snap.winner === "take" ? PALETTE.emerald : PALETTE.brass;
            if (takePt) {
                const p0 = [takePt[0], takePt[1] - cellH / 2 + 4];
                const p2 = [dst[0] - 6, dst[1] - cellH / 2 + 4];
                const arch = Math.min(26, 12 + Math.abs(p2[0] - p0[0]) * 0.08);
                const p1 = [(p0[0] + p2[0]) / 2, p0[1] - arch];
                const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
                svg.appendChild(svgEl("path", { d, fill: "none", stroke: col, "stroke-width": 2.3, "stroke-linecap": "round" }));
                drawArrowhead(svg, quadBezierPoint(p0, p1, p2, 0.8), p2, col, 6.8, 3.9);
                const apex = quadBezierPoint(p0, p1, p2, 0.5);
                drawPill(svg, apex[0], apex[1] - 6, 30, 14, "+1", {
                    fill: PALETTE.bg,
                    border: col,
                    fg: col,
                    fontFamily: FONT_MONO,
                    fontSize: 8.6,
                });
            }
        }
    }

    // 4. Bottom Return Card
    drawCard(svg, 32, retY, 856, retH, snap.isDone ? (snap.result === -1 ? PALETTE.crimson : PALETTE.emerald) : PALETTE.border, snap.isDone ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: retY + 26, fill: snap.formulaColor || PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(snap.formulaText, 816, 12.2, 9, true), "dominant-baseline": "central" }, snap.formulaText)
    );
    svg.appendChild(svgEl("line", { x1: 52, y1: retY + 46, x2: 868, y2: retY + 46, stroke: PALETTE.border, "stroke-width": 1 }));
    svg.appendChild(svgEl("text", { x: 52, y: retY + 69, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));

    const retVal = snap.isDone ? String(snap.result) : "?";
    const retTone = !snap.isDone ? "neutral" : snap.result === -1 ? "crimson" : "emerald";
    const retColors =
        retTone === "emerald"
            ? { fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald }
            : retTone === "crimson"
              ? { fill: PALETTE.crimsonBg, border: PALETTE.crimson, fg: PALETTE.crimsonBright }
              : { fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textSubtle };
    const pillW = Math.max(96, Math.ceil(estTextWidth(retVal, 16, true) + 46));
    drawPill(svg, 120 + pillW / 2, retY + 69, pillW, 30, retVal, {
        ...retColors,
        fontFamily: FONT_MONO,
        fontSize: 16,
        icon: !snap.isDone ? null : snap.result === -1 ? "cross" : "check",
        iconScale: 0.85,
    });
    svg.appendChild(
        svgEl("text", { x: 868, y: retY + 69, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "end", "dominant-baseline": "central" }, "O(n · amount) time  |  O(n · amount) space")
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
                    host.appendChild(renderSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 322,
    title: "322. Coin Change — 2D Complete Knapsack DP",
    subtitle:
        "Fills `dp[i][j] = min(dp[i - 1][j], dp[i][j - coin] + 1)`, reading row `i` for unlimited reuse of each denomination.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { coins: [1, 2, 5], amount: 11 } },
        { name: "Impossible (-1)", input: { coins: [2], amount: 3 } },
        { name: "Zero Amount", input: { coins: [1], amount: 0 } },
        { name: "Greedy Fails", input: { coins: [1, 3, 4], amount: 6 } },
    ],
    fields: [
        { key: "coins", label: "coins (positive ints, up to 6)", type: "array", placeholder: "1, 2, 5" },
        { key: "amount", label: "amount (0–24)", type: "number", min: 0, max: 24, placeholder: "11" },
    ],
    code: [
        "int n = coins.size();",
        "vector<vector<long>> dp(n + 1, vector<long>(amount + 1, INT_MAX));",
        "for (int i = 0; i <= n; ++i)",
        "    dp[i][0] = 0;",
        "for (int i = 1; i <= n; ++i) {",
        "    int coin = coins[i - 1];",
        "    for (int j = 1; j <= amount; ++j) {",
        "        if (coin <= j)",
        "            dp[i][j] = min(dp[i - 1][j], dp[i][j - coin] + 1);",
        "        else",
        "            dp[i][j] = dp[i - 1][j];",
        "    }",
        "}",
        "return dp[n][amount] == INT_MAX ? -1 : dp[n][amount];",
    ],
    randomInput() {
        const count = 3 + Math.floor(Math.random() * 2);
        const set = new Set([1]);
        while (set.size < count) {
            set.add(2 + Math.floor(Math.random() * 6));
        }
        const coins = [...set].sort((a, b) => a - b);
        const amount = 5 + Math.floor(Math.random() * 9);
        return { coins, amount };
    },
    trace(input) {
        const coins = input?.coins;
        const amount = input?.amount;
        if (!Array.isArray(coins) || coins.length < 1 || coins.length > 6) {
            throw new Error("coins must contain 1 to 6 positive integers.");
        }
        if (!coins.every((c) => Number.isInteger(c) && c > 0)) {
            throw new Error("All coin denominations must be positive integers.");
        }
        if (!Number.isInteger(amount) || amount < 0 || amount > 24) {
            throw new Error("amount must be an integer between 0 and 24.");
        }

        const n = coins.length;
        const dp = Array.from({ length: n + 1 }, () => new Array(amount + 1).fill(INF));
        const cloneDp = () => dp.map((row) => [...row]);
        const steps = [];

        steps.push(
            makeStep(
                "Initialize dp table with INT_MAX (∞)",
                `Allocate (${n + 1}) × (${amount + 1}) table filled with \`INT_MAX\`.`,
                {
                    coins, amount, dp: cloneDp(),
                    baseDone: false, activeI: null, activeJ: null, takeJ: null, winner: null, isDone: false, result: null,
                    badgeText: "INIT", badgeTone: "neutral", badgeIcon: null,
                    formulaText: "dp[i][j] = INT_MAX  (unreachable until proven otherwise)", formulaColor: PALETTE.textMuted,
                }
            )
        );

        for (let i = 0; i <= n; i += 1) dp[i][0] = 0;
        steps.push(
            makeStep(
                "Base case: dp[i][0] = 0",
                "Amount 0 always needs 0 coins for every row `i = 0..n`.",
                {
                    coins, amount, dp: cloneDp(),
                    baseDone: true, activeI: null, activeJ: null, takeJ: null, winner: null, isDone: false, result: null,
                    badgeText: "BASE CASE", badgeTone: "teal", badgeIcon: "check",
                    formulaText: "for (int i = 0; i <= n; ++i) dp[i][0] = 0;", formulaColor: PALETTE.tealBright,
                }
            )
        );

        for (let i = 1; i <= n; i += 1) {
            const coin = coins[i - 1];
            for (let j = 1; j <= amount; j += 1) {
                const skipVal = dp[i - 1][j];
                if (coin <= j) {
                    const prevTake = dp[i][j - coin];
                    const takeVal = prevTake >= INF ? INF : prevTake + 1;
                    const best = Math.min(skipVal, takeVal);
                    dp[i][j] = best;
                    const winner = takeVal < skipVal ? "take" : "skip";
                    const fText = `dp[${i}][${j}] = min(skip=${fmtDp(skipVal)}, take=${fmtDp(prevTake)}+1=${fmtDp(takeVal)}) = ${fmtDp(best)}`;
                    steps.push(
                        makeStep(
                            `i=${i} (coin=${coin}), j=${j}: ${winner === "take" ? "take" : "skip"} -> ${fmtDp(best)}`,
                            fText,
                            {
                                coins, amount, dp: cloneDp(),
                                baseDone: true, activeI: i, activeJ: j, takeJ: j - coin, winner, isDone: false, result: null,
                                badgeText: winner === "take" ? "TAKE COIN" : "SKIP COIN", badgeTone: winner === "take" ? "teal" : "indigo", badgeIcon: null,
                                formulaText: fText, formulaColor: winner === "take" ? PALETTE.tealBright : PALETTE.indigo,
                            }
                        )
                    );
                } else {
                    dp[i][j] = skipVal;
                    const fText = `coin (${coin}) > j (${j})  ==>  dp[${i}][${j}] = dp[${i - 1}][${j}] = ${fmtDp(skipVal)}`;
                    steps.push(
                        makeStep(
                            `i=${i} (coin=${coin}), j=${j}: coin too large -> ${fmtDp(skipVal)}`,
                            fText,
                            {
                                coins, amount, dp: cloneDp(),
                                baseDone: true, activeI: i, activeJ: j, takeJ: null, winner: "skip", isDone: false, result: null,
                                badgeText: "SKIP COIN", badgeTone: "indigo", badgeIcon: null,
                                formulaText: fText, formulaColor: PALETTE.indigo,
                            }
                        )
                    );
                }
            }
        }

        const result = dp[n][amount] >= INF ? -1 : dp[n][amount];
        steps.push(
            makeStep(
                result === -1 ? "Complete: impossible -> return -1" : `Complete: return ${result}`,
                result === -1
                    ? `\`dp[${n}][${amount}]\` remained \`INT_MAX\`, so no combination sums to ${amount}.`
                    : `Minimum coins to make amount ${amount} is \`dp[${n}][${amount}] = ${result}\`.`,
                {
                    coins, amount, dp: cloneDp(),
                    baseDone: true, activeI: null, activeJ: null, takeJ: null, winner: null, isDone: true, result,
                    badgeText: result === -1 ? "IMPOSSIBLE" : "COMPLETE", badgeTone: result === -1 ? "crimson" : "emerald", badgeIcon: result === -1 ? "cross" : "check",
                    formulaText: result === -1 ? `dp[${n}][${amount}] == INT_MAX  ==>  return -1` : `dp[${n}][${amount}] = ${result}  ==>  return ${result}`,
                    formulaColor: result === -1 ? PALETTE.crimsonBright : PALETTE.emerald,
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result, computationComplete: true });
        return steps;
    },
};
