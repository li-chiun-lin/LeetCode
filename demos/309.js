/**
 * Interactive obsidian atelier SVG visualization for LeetCode #309:
 * Best Time to Buy and Sell Stock with Cooldown.
 * Grounded strictly in `0/309. Best Time to Buy and Sell Stock with Cooldown.md`:
 *   - Top-down memoized recursion solve(prices, day, canBuy, memo)
 *   - Base case: if (day >= prices.size()) return 0;
 *   - Memo check: if (memo[day][canBuy]) return memo[day][canBuy];
 *   - skipProfit = solve(prices, day + 1, canBuy, memo)
 *   - canBuy ? (-prices[day] + solve(prices, day + 1, !canBuy, memo))
 *            : (prices[day] + solve(prices, day + 2, !canBuy, memo))
 *   - memo[day][canBuy] = max(skipProfit, tradeProfit)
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
    drawVectorIcon,
    estTextWidth,
    fitFontSize,
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

function renderCooldownSvg(snap) {
    const { prices } = snap;
    const n = prices.length;
    const totalH = 612;
    const svg = createAtelierCanvas(920, totalH, `Stock with Cooldown state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "309. Stock with Cooldown",
        subtitle: "|  Top-down memoized recursion",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 1. Top Card: Price Timeline Chart
    const chartY = 58;
    const chartH = 186;
    drawCard(svg, 32, chartY, 856, chartH);
    svg.appendChild(
        svgEl(
            "text",
            { x: 52, y: chartY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" },
            "prices"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            { x: 112, y: chartY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 12, "dominant-baseline": "central" },
            `(n = ${n} days)`
        )
    );

    const statePillText =
        snap.activeDay === null
            ? "FINAL"
            : snap.activeDay >= n
              ? `day = ${snap.activeDay} >= n`
              : snap.activeCanBuy
                ? `day = ${snap.activeDay}  |  canBuy = true`
                : `day = ${snap.activeDay}  |  canBuy = false`;
    const stateTone =
        snap.activeDay === null
            ? TONES.emerald
            : snap.activeDay >= n
              ? TONES.neutral
              : snap.activeCanBuy
                ? TONES.teal
                : TONES.brass;
    const statePillW = Math.max(150, Math.min(256, Math.ceil(estTextWidth(statePillText, 11, true) + 28)));
    drawPill(svg, 868 - statePillW / 2, chartY + 20, statePillW, 24, statePillText, {
        fill: stateTone.fill,
        border: stateTone.border,
        fg: stateTone.fg,
        fontFamily: FONT_MONO,
        fontSize: 11,
        fontWeight: 600,
    });

    const maxPrice = Math.max(1, ...prices);
    const slotCount = n + 1; // include sentinel day = n
    const plotLeft = 64;
    const plotRight = 856;
    const plotW = plotRight - plotLeft;
    const stepX = plotW / slotCount;
    const barBaseY = chartY + 148;
    const barMaxH = 82;
    const barW = Math.min(58, Math.max(26, stepX * 0.58));

    // Baseline
    svg.appendChild(
        svgEl("line", { x1: plotLeft - 10, y1: barBaseY, x2: plotRight + 8, y2: barBaseY, stroke: PALETTE.borderStrong, "stroke-width": 1.2 })
    );

    const dayCenters = [];
    const barTops = [];

    for (let d = 0; d <= n; d += 1) {
        const cx = plotLeft + (d + 0.5) * stepX;
        dayCenters.push(cx);

        const isActive = snap.activeDay === d;
        const isCooldownSkip = snap.cooldownDay === d;
        const isNextTarget = snap.targetDay === d;

        if (d < n) {
            const p = prices[d];
            const h = Math.max(16, (p / maxPrice) * barMaxH);
            const topY = barBaseY - h;
            barTops.push(topY);

            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let valFg = PALETTE.text;
            let bw = 1.4;

            if (isCooldownSkip) {
                fill = PALETTE.crimsonBg;
                border = PALETTE.crimson;
                valFg = PALETTE.crimsonBright;
                bw = 1.7;
            } else if (isActive) {
                const t = snap.activeCanBuy ? TONES.teal : TONES.brass;
                svg.appendChild(svgEl("rect", { x: cx - barW / 2 - 4, y: topY - 4, width: barW + 8, height: h + 8, rx: 10, fill: "none", stroke: t.glow, "stroke-width": 4 }));
                fill = t.fill;
                border = t.border;
                valFg = t.fg;
                bw = 2.1;
            } else if (isNextTarget) {
                fill = PALETTE.indigoBg;
                border = PALETTE.indigo;
                valFg = PALETTE.indigo;
                bw = 1.8;
            }

            svg.appendChild(
                svgEl("rect", {
                    x: cx - barW / 2,
                    y: topY,
                    width: barW,
                    height: h,
                    rx: 7,
                    fill,
                    stroke: border,
                    "stroke-width": bw,
                    "stroke-dasharray": isCooldownSkip ? "4 3" : null,
                })
            );

            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: cx,
                        y: topY - 11,
                        fill: valFg,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(String(p), barW + 12, 13, 9.5, true),
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    String(p)
                )
            );

            if (isCooldownSkip) {
                drawVectorIcon(svg, cx, topY + h / 2, "cross", PALETTE.crimsonBright, 1.05);
            }
        } else {
            // Sentinel day = n (base case >= size)
            const topY = barBaseY - 26;
            barTops.push(topY);
            svg.appendChild(
                svgEl("rect", {
                    x: cx - barW / 2,
                    y: topY,
                    width: barW,
                    height: 26,
                    rx: 7,
                    fill: isActive ? PALETTE.indigoBg : PALETTE.cardInner,
                    stroke: isActive ? PALETTE.indigo : PALETTE.border,
                    "stroke-width": 1.3,
                    "stroke-dasharray": "4 3",
                })
            );
            svg.appendChild(
                svgEl(
                    "text",
                    { x: cx, y: topY + 13, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" },
                    "END"
                )
            );
        }

        const dayLabel = d < n ? `d=${d}` : `d>=${n}`;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: cx,
                    y: barBaseY + 18,
                    fill: isActive ? PALETTE.brassBright : isCooldownSkip ? PALETTE.crimsonBright : PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 10.5,
                    "font-weight": isActive || isCooldownSkip ? 700 : 400,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                isCooldownSkip ? `d=${d} (cool)` : dayLabel
            )
        );
    }

    // Arc on price chart showing skip (+1), buy (+1), or sell cooldown jump (+2)
    if (snap.arcFrom !== null && snap.arcTo !== null && snap.arcFrom < n) {
        const clampedTo = Math.min(n, snap.arcTo);
        const p0 = [dayCenters[snap.arcFrom], barTops[snap.arcFrom] - 20];
        const p2 = [dayCenters[clampedTo], barTops[clampedTo] - 20];
        const ctrlY = Math.max(chartY + 34, Math.min(p0[1], p2[1]) - (snap.arcKind === "sell" ? 36 : 24));
        const p1 = [(p0[0] + p2[0]) / 2, ctrlY];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        const arcColor = snap.arcKind === "sell" ? PALETTE.brass : snap.arcKind === "buy" ? PALETTE.teal : PALETTE.indigo;
        const arcGlow = snap.arcKind === "sell" ? PALETTE.brassGlow : snap.arcKind === "buy" ? PALETTE.tealGlow : PALETTE.indigoGlow;
        const arcG = svgEl("g");
        arcG.appendChild(svgEl("path", { d, fill: "none", stroke: arcGlow, "stroke-width": 6, "stroke-linecap": "round" }));
        arcG.appendChild(
            svgEl("path", {
                d,
                fill: "none",
                stroke: arcColor,
                "stroke-width": 2.2,
                "stroke-linecap": "round",
                "stroke-dasharray": snap.arcKind === "skip" ? "5 4" : null,
            })
        );
        drawArrowhead(arcG, quadBezierPoint(p0, p1, p2, 0.85), p2, arcColor, 8, 4.4);
        const apex = quadBezierPoint(p0, p1, p2, 0.5);
        const label =
            snap.arcKind === "sell"
                ? `SELL +${prices[snap.arcFrom]} (jump d+2)`
                : snap.arcKind === "buy"
                  ? `BUY -${prices[snap.arcFrom]} (d+1)`
                  : "SKIP (d+1)";
        const pw = Math.max(90, Math.min(182, Math.ceil(estTextWidth(label, 9.8, true) + 20)));
        drawPill(arcG, Math.max(120 + pw / 2, Math.min(820 - pw / 2, apex[0])), apex[1], pw, 20, label, {
            fill: PALETTE.card,
            border: arcColor,
            fg: arcColor,
            fontFamily: FONT_MONO,
            fontSize: 9.8,
            fontWeight: 700,
        });
        svg.appendChild(arcG);
    }

    // 2. Middle Card: 2 x (n+1) Memo Table
    const memoY = 258;
    const memoH = 166;
    drawCard(svg, 32, memoY, 856, memoH);
    svg.appendChild(
        svgEl("text", { x: 52, y: memoY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "memo[day][canBuy]")
    );
    svg.appendChild(
        svgEl("text", { x: 204, y: memoY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" }, "0 = uncomputed sentinel  |  non-zero = cached profit")
    );

    const labelColW = 148;
    const gridX = 52 + labelColW;
    const gridW = 868 - gridX - 12;
    const cellGap = 8;
    const cellW = Math.min(86, Math.floor((gridW - (slotCount - 1) * cellGap) / slotCount));
    const cellH = 44;
    const totalGridW = slotCount * cellW + (slotCount - 1) * cellGap;
    const gridStartX = gridX + (gridW - totalGridW) / 2;

    const rows = [
        { key: 1, title: "canBuy = true", sub: "ready to buy (row 1)", color: PALETTE.tealBright },
        { key: 0, title: "canBuy = false", sub: "holding stock (row 0)", color: PALETTE.brassBright },
    ];

    const cellPos = {};

    rows.forEach((row, rIdx) => {
        const ry = memoY + 46 + rIdx * (cellH + 18);
        const rcy = ry + cellH / 2;
        svg.appendChild(
            svgEl("text", { x: 52, y: rcy - 7, fill: row.color, "font-family": FONT_MONO, "font-size": 11.5, "font-weight": 700, "dominant-baseline": "central" }, row.title)
        );
        svg.appendChild(
            svgEl("text", { x: 52, y: rcy + 9, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10, "dominant-baseline": "central" }, row.sub)
        );

        for (let d = 0; d <= n; d += 1) {
            const x = gridStartX + d * (cellW + cellGap);
            const cx = x + cellW / 2;
            const cy = ry + cellH / 2;
            cellPos[`${d}:${row.key}`] = { x, y: ry, w: cellW, h: cellH, cx, cy };

            const isActiveCell = snap.activeDay === d && snap.activeCanBuy === Boolean(row.key);
            const isMemoHit = snap.memoHit && isActiveCell;
            const isStoredNow = snap.storedKey === `${d}:${row.key}`;
            const isSkipSrc = snap.skipRefKey === `${d}:${row.key}`;
            const isTradeSrc = snap.tradeRefKey === `${d}:${row.key}`;
            const val = d < n ? snap.memo[d][row.key] : 0;

            let fill = PALETTE.cardInner;
            let border = d < n ? PALETTE.borderStrong : PALETTE.border;
            let fg = d < n ? (val > 0 ? PALETTE.text : PALETTE.textSubtle) : PALETTE.textSubtle;
            let bw = 1.3;

            if (isMemoHit || isStoredNow) {
                svg.appendChild(svgEl("rect", { x: x - 3, y: ry - 3, width: cellW + 6, height: cellH + 6, rx: 10, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 3.5 }));
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 2.0;
            } else if (isActiveCell) {
                const t = row.key === 1 ? TONES.teal : TONES.brass;
                fill = t.fill;
                border = t.border;
                fg = t.fg;
                bw = 2.0;
            } else if (isSkipSrc) {
                fill = PALETTE.indigoBg;
                border = PALETTE.indigo;
                fg = PALETTE.indigo;
                bw = 1.8;
            } else if (isTradeSrc) {
                fill = PALETTE.brassBg;
                border = PALETTE.brass;
                fg = PALETTE.brassBright;
                bw = 1.8;
            } else if (d < n && val > 0) {
                fill = PALETTE.indigoBg;
                border = PALETTE.borderStrong;
                fg = PALETTE.text;
            }

            svg.appendChild(
                svgEl("rect", {
                    x,
                    y: ry,
                    width: cellW,
                    height: cellH,
                    rx: 8,
                    fill,
                    stroke: border,
                    "stroke-width": bw,
                    "stroke-dasharray": d >= n ? "4 3" : null,
                })
            );

            const txt = d >= n ? "0" : val === 0 ? "0" : String(val);
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: cx,
                        y: cy - 3,
                        fill: fg,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(txt, cellW - 12, 15, 10, true),
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    txt
                )
            );
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: cx,
                        y: cy + 12,
                        fill: PALETTE.textSubtle,
                        "font-family": FONT_MONO,
                        "font-size": 8.6,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    d < n ? `d=${d}` : "base"
                )
            );
        }
    });

    // Dependency arrows inside memo table
    const drawCellLink = (fromKey, toKey, color, dashed) => {
        const a = cellPos[fromKey];
        const b = cellPos[toKey];
        if (!a || !b) return;
        const p0 = [a.cx, a.cy];
        const p2 = [b.x + 2, b.cy];
        const p1 = [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2 + (a.cy === b.cy ? -18 : 0)];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: color, "stroke-width": 1.8, "stroke-dasharray": dashed ? "4 3" : null, "stroke-linecap": "round" }));
        drawArrowhead(svg, quadBezierPoint(p0, p1, p2, 0.8), p2, color, 6.8, 3.6);
    };
    if (snap.activeDay !== null && snap.activeDay < n && (snap.skipRefKey || snap.tradeRefKey)) {
        const curKey = `${snap.activeDay}:${snap.activeCanBuy ? 1 : 0}`;
        if (snap.skipRefKey) drawCellLink(curKey, snap.skipRefKey, PALETTE.indigo, true);
        if (snap.tradeRefKey) drawCellLink(curKey, snap.tradeRefKey, PALETTE.brass, false);
    }

    // 3. Lower Card: Transition Breakdown + Call Stack
    const botY = 436;
    const botH = 88;
    drawCard(svg, 32, botY, 856, botH);

    // Left half: decision formula
    svg.appendChild(
        svgEl("text", { x: 52, y: botY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "CURRENT TRANSITION")
    );
    svg.appendChild(
        svgEl(
            "text",
            { x: 52, y: botY + 42, fill: snap.formulaColor || PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(snap.formulaText, 500, 12.5, 9.2, true), "font-weight": 600, "dominant-baseline": "central" },
            snap.formulaText
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            { x: 52, y: botY + 66, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(snap.subFormulaText || "", 500, 11, 8.8, true), "dominant-baseline": "central" },
            snap.subFormulaText || ""
        )
    );

    // Right half: active call stack pills
    svg.appendChild(
        svgEl("line", { x1: 568, y1: botY + 14, x2: 568, y2: botY + botH - 14, stroke: PALETTE.border, "stroke-width": 1.2 })
    );
    svg.appendChild(
        svgEl("text", { x: 584, y: botY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, `CALL STACK (depth = ${snap.stack.length})`)
    );

    const maxVisible = 4;
    const stackSlice = snap.stack.length > maxVisible ? snap.stack.slice(-maxVisible) : snap.stack;
    let sx = 584;
    const sy = botY + 52;
    if (snap.stack.length === 0) {
        svg.appendChild(
            svgEl("text", { x: 584, y: sy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "dominant-baseline": "central" }, "(empty)")
        );
    } else {
        if (snap.stack.length > maxVisible) {
            svg.appendChild(svgEl("text", { x: sx, y: sy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" }, "..."));
            sx += 22;
        }
        stackSlice.forEach((fr, idx) => {
            const label = `(${fr.day},${fr.canBuy ? "B" : "S"})`;
            const pw = 56;
            const isTop = idx === stackSlice.length - 1;
            drawPill(svg, sx + pw / 2, sy, pw, 24, label, {
                fill: isTop ? (fr.canBuy ? PALETTE.tealBg : PALETTE.brassBg) : PALETTE.cardInner,
                border: isTop ? (fr.canBuy ? PALETTE.teal : PALETTE.brass) : PALETTE.borderStrong,
                fg: isTop ? (fr.canBuy ? PALETTE.tealBright : PALETTE.brassBright) : PALETTE.textMuted,
                fontFamily: FONT_MONO,
                fontSize: 10.2,
                fontWeight: isTop ? 700 : 500,
            });
            sx += pw + 6;
            if (idx < stackSlice.length - 1) {
                drawVectorIcon(svg, sx + 1, sy, "right", PALETTE.textSubtle, 0.56);
                sx += 10;
            }
        });
    }

    // 4. Bottom Return Bar
    const retY = 536;
    const retCy = retY + 30;
    const done = snap.finalResult !== null;
    drawCard(svg, 32, retY, 856, 60, done ? PALETTE.emerald : PALETTE.border, done ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN")
    );
    svg.appendChild(
        svgEl("text", { x: 114, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "dominant-baseline": "central" }, "solve(prices, 0, true, memo)")
    );
    if (done) {
        drawPill(svg, 412, retCy, 128, 34, String(snap.finalResult), {
            fill: PALETTE.emeraldBg,
            border: PALETTE.emerald,
            fg: PALETTE.emerald,
            fontFamily: FONT_MONO,
            fontSize: 18,
            fontWeight: 700,
            icon: "check",
            iconScale: 0.92,
        });
    } else {
        drawPill(svg, 412, retCy, 128, 32, "?", {
            fill: PALETTE.cardInner,
            border: PALETTE.borderStrong,
            fg: PALETTE.textSubtle,
            fontFamily: FONT_MONO,
            fontSize: 16,
            fontWeight: 700,
        });
    }
    svg.appendChild(
        svgEl(
            "text",
            { x: 868, y: retCy, fill: done ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(snap.footerRight, 350, 11.2, 8.8, true), "text-anchor": "end", "dominant-baseline": "central" },
            snap.footerRight
        )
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
                    host.appendChild(renderCooldownSvg(snap));
                },
            },
        ],
    };
}

function cloneMemo(memo) {
    return memo.map((row) => [row[0], row[1]]);
}

export default {
    id: 309,
    title: "309. Best Time to Buy and Sell Stock with Cooldown",
    subtitle: "Top-down `solve(prices, day, canBuy, memo)` branching on skip vs trade with a mandatory 1-day cooldown after selling.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { prices: [1, 2, 3, 0, 2] } },
        { name: "Buy & Wait", input: { prices: [2, 1, 4, 5, 2] } },
        { name: "Two Peaks", input: { prices: [1, 4, 2, 7] } },
        { name: "Single Day", input: { prices: [5] } },
    ],
    fields: [
        {
            key: "prices",
            label: "prices (1 to 7 non-negative integers)",
            type: "array",
            placeholder: "1, 2, 3, 0, 2",
        },
    ],
    code: [
        "int solve(vector<int>& prices, int day, bool canBuy, vector<vector<int>>& memo) {",
        "    if (day >= prices.size())",
        "        return 0;",
        "    if (memo[day][canBuy])",
        "        return memo[day][canBuy];",
        "    int skipProfit = solve(prices, day + 1, canBuy, memo);",
        "    int tradeProfit = 0;",
        "    if (canBuy)",
        "        tradeProfit = -prices[day] + solve(prices, day + 1, !canBuy, memo);",
        "    else",
        "        tradeProfit = prices[day] + solve(prices, day + 2, !canBuy, memo);",
        "    memo[day][canBuy] = max(skipProfit, tradeProfit);",
        "    return memo[day][canBuy];",
        "}",
        "",
        "int maxProfit(vector<int>& prices) {",
        "    int n = prices.size();",
        "    vector<vector<int>> memo(n, vector<int>(2));",
        "    return solve(prices, 0, true, memo);",
        "}",
    ],
    randomInput() {
        const len = 3 + Math.floor(Math.random() * 3); // 3..5 keeps recursion crisp
        const prices = Array.from({ length: len }, () => Math.floor(Math.random() * 8) + 1);
        return { prices };
    },
    trace(input) {
        const prices = input?.prices;
        if (!Array.isArray(prices) || prices.length < 1 || prices.length > 7) {
            throw new Error("prices must contain between 1 and 7 integers.");
        }
        if (!prices.every((v) => Number.isInteger(v) && v >= 0 && v <= 1000)) {
            throw new Error("All prices must be integers between 0 and 1000.");
        }

        const n = prices.length;
        const memo = Array.from({ length: n }, () => [0, 0]);
        const stack = [];
        const steps = [];
        const MAX_STEPS = 176;
        let truncated = false;
        let calls = 0;

        const pushStep = (title, note, snap) => {
            if (steps.length >= MAX_STEPS) {
                truncated = true;
                return;
            }
            steps.push(makeStep(title, note, snap));
        };

        pushStep(
            "Initialize memo[n][2] to 0",
            `Starting at solve(prices, 0, true, memo) for ${n} days.`,
            {
                prices,
                memo: cloneMemo(memo),
                stack: [],
                badgeText: "INIT",
                badgeTone: "neutral",
                badgeIcon: null,
                activeDay: 0,
                activeCanBuy: true,
                cooldownDay: null,
                targetDay: null,
                arcFrom: null,
                arcTo: null,
                arcKind: null,
                memoHit: false,
                storedKey: null,
                skipRefKey: null,
                tradeRefKey: null,
                formulaText: `memo initialized to ${n} x 2 zeros`,
                formulaColor: PALETTE.textMuted,
                subFormulaText: "Rule: selling on day jumps to day + 2 (1-day cooldown)",
                finalResult: null,
                footerRight: "O(n) states  |  O(n) space",
            }
        );

        function solve(day, canBuy) {
            calls += 1;
            const buyIdx = canBuy ? 1 : 0;
            const stateLabel = canBuy ? "buy" : "sell";

            if (day >= n) {
                pushStep(
                    `Base case: day=${day} >= ${n} -> return 0`,
                    `No more days left; return 0.`,
                    {
                        prices,
                        memo: cloneMemo(memo),
                        stack: [...stack, { day, canBuy }],
                        badgeText: "BASE CASE",
                        badgeTone: "indigo",
                        badgeIcon: null,
                        activeDay: n,
                        activeCanBuy: canBuy,
                        cooldownDay: null,
                        targetDay: null,
                        arcFrom: null,
                        arcTo: null,
                        arcKind: null,
                        memoHit: false,
                        storedKey: null,
                        skipRefKey: null,
                        tradeRefKey: null,
                        formulaText: `day (${day}) >= prices.size() (${n}) -> return 0`,
                        formulaColor: PALETTE.indigo,
                        subFormulaText: "Base case closes this branch cleanly",
                        finalResult: null,
                        footerRight: `calls: ${calls}`,
                    }
                );
                return 0;
            }

            if (memo[day][buyIdx] !== 0) {
                const cached = memo[day][buyIdx];
                pushStep(
                    `Memo hit: memo[${day}][${buyIdx}] = ${cached}`,
                    `Reusing cached optimal profit for (${day}, ${canBuy}).`,
                    {
                        prices,
                        memo: cloneMemo(memo),
                        stack: [...stack, { day, canBuy }],
                        badgeText: "MEMO HIT",
                        badgeTone: "emerald",
                        badgeIcon: "check",
                        activeDay: day,
                        activeCanBuy: canBuy,
                        cooldownDay: null,
                        targetDay: null,
                        arcFrom: null,
                        arcTo: null,
                        arcKind: null,
                        memoHit: true,
                        storedKey: null,
                        skipRefKey: null,
                        tradeRefKey: null,
                        formulaText: `memo[${day}][${buyIdx}] = ${cached} (non-zero -> reuse)`,
                        formulaColor: PALETTE.emerald,
                        subFormulaText: `Skipped recomputing (${day}, ${stateLabel}) subtree`,
                        finalResult: null,
                        footerRight: `calls: ${calls}`,
                    }
                );
                return cached;
            }

            stack.push({ day, canBuy });

            pushStep(
                `Enter solve(day=${day}, canBuy=${canBuy})`,
                `Evaluate skip (d+1) and ${canBuy ? `buy (-${prices[day]}, d+1)` : `sell (+${prices[day]}, d+2 cooldown)`}.`,
                {
                    prices,
                    memo: cloneMemo(memo),
                    stack: [...stack],
                    badgeText: canBuy ? "BRANCH BUY" : "BRANCH SELL",
                    badgeTone: canBuy ? "teal" : "brass",
                    badgeIcon: "down",
                    activeDay: day,
                    activeCanBuy: canBuy,
                    cooldownDay: !canBuy && day + 1 < n ? day + 1 : null,
                    targetDay: day + 1 <= n ? day + 1 : null,
                    arcFrom: day,
                    arcTo: day + 1,
                    arcKind: "skip",
                    memoHit: false,
                    storedKey: null,
                    skipRefKey: `${Math.min(n, day + 1)}:${buyIdx}`,
                    tradeRefKey: null,
                    formulaText: `skipProfit = solve(${day + 1}, ${canBuy})`,
                    formulaColor: PALETTE.indigo,
                    subFormulaText: canBuy
                        ? `then tradeProfit = -${prices[day]} + solve(${day + 1}, false)`
                        : `then tradeProfit = +${prices[day]} + solve(${day + 2}, true)`,
                    finalResult: null,
                    footerRight: `calls: ${calls}  |  depth: ${stack.length}`,
                }
            );

            const skipProfit = solve(day + 1, canBuy);

            const nextTradeDay = canBuy ? day + 1 : day + 2;
            const tradeSubCanBuy = !canBuy;
            const tradeSubIdx = tradeSubCanBuy ? 1 : 0;

            pushStep(
                `Day ${day}: try ${canBuy ? "BUY" : "SELL"} -> jump to d=${nextTradeDay}`,
                canBuy
                    ? `skipProfit=${skipProfit}. Now try buying at price ${prices[day]} and move to day ${nextTradeDay}.`
                    : `skipProfit=${skipProfit}. Now try selling at price ${prices[day]} and skip day ${day + 1} (cooldown).`,
                {
                    prices,
                    memo: cloneMemo(memo),
                    stack: [...stack],
                    badgeText: canBuy ? "TRY BUY" : "COOLDOWN",
                    badgeTone: canBuy ? "teal" : "brass",
                    badgeIcon: "right",
                    activeDay: day,
                    activeCanBuy: canBuy,
                    cooldownDay: !canBuy && day + 1 < n ? day + 1 : null,
                    targetDay: Math.min(n, nextTradeDay),
                    arcFrom: day,
                    arcTo: nextTradeDay,
                    arcKind: canBuy ? "buy" : "sell",
                    memoHit: false,
                    storedKey: null,
                    skipRefKey: null,
                    tradeRefKey: `${Math.min(n, nextTradeDay)}:${tradeSubIdx}`,
                    formulaText: canBuy
                        ? `tradeProfit = -${prices[day]} + solve(${nextTradeDay}, false)`
                        : `tradeProfit = +${prices[day]} + solve(${nextTradeDay}, true)`,
                    formulaColor: canBuy ? PALETTE.tealBright : PALETTE.brassBright,
                    subFormulaText: `skipProfit already returned ${skipProfit}`,
                    finalResult: null,
                    footerRight: `calls: ${calls}  |  depth: ${stack.length}`,
                }
            );

            const subTrade = solve(nextTradeDay, tradeSubCanBuy);
            const tradeProfit = canBuy ? -prices[day] + subTrade : prices[day] + subTrade;
            const best = Math.max(skipProfit, tradeProfit);
            memo[day][buyIdx] = best;

            pushStep(
                `Store memo[${day}][${buyIdx}] = ${best}`,
                `max(skip=${skipProfit}, trade=${tradeProfit}) = ${best}.`,
                {
                    prices,
                    memo: cloneMemo(memo),
                    stack: [...stack],
                    badgeText: "STORE MEMO",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    activeDay: day,
                    activeCanBuy: canBuy,
                    cooldownDay: !canBuy && day + 1 < n ? day + 1 : null,
                    targetDay: null,
                    arcFrom: null,
                    arcTo: null,
                    arcKind: null,
                    memoHit: false,
                    storedKey: `${day}:${buyIdx}`,
                    skipRefKey: `${Math.min(n, day + 1)}:${buyIdx}`,
                    tradeRefKey: `${Math.min(n, nextTradeDay)}:${tradeSubIdx}`,
                    formulaText: `memo[${day}][${buyIdx}] = max(${skipProfit}, ${tradeProfit}) = ${best}`,
                    formulaColor: PALETTE.emerald,
                    subFormulaText: best === tradeProfit ? `Winner: ${canBuy ? "BUY" : "SELL"} on day ${day}` : `Winner: SKIP day ${day}`,
                    finalResult: null,
                    footerRight: `calls: ${calls}  |  depth: ${stack.length}`,
                }
            );

            stack.pop();
            return best;
        }

        const ans = solve(0, true);

        steps.push(
            makeStep(
                `Complete: return ${ans}`,
                truncated
                    ? `Trace condensed to ${MAX_STEPS} steps; final max profit is ${ans}.`
                    : `Finished in ${calls} recursive calls; max profit is ${ans}.`,
                {
                    prices,
                    memo: cloneMemo(memo),
                    stack: [],
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    activeDay: null,
                    activeCanBuy: true,
                    cooldownDay: null,
                    targetDay: null,
                    arcFrom: null,
                    arcTo: null,
                    arcKind: null,
                    memoHit: false,
                    storedKey: null,
                    skipRefKey: null,
                    tradeRefKey: null,
                    formulaText: `maxProfit(prices) = memo[0][1] = ${ans}`,
                    formulaColor: PALETTE.emerald,
                    subFormulaText: `Completed after ${calls} calls to solve()`,
                    finalResult: ans,
                    footerRight: `max profit = ${ans}  |  calls = ${calls}`,
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result: ans, computationComplete: true, playbackTruncated: truncated });
        return steps;
    },
};
