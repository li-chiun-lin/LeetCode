/**
 * Interactive atelier SVG visualization for LeetCode #357: Count Numbers with Unique Digits.
 * Grounded strictly in `0/357. Count Numbers with Unique Digits.md`:
 *   - if (n == 0) return 1;
 *   - int totalCount = 10; int uniqueForLen = 9;
 *   - for (int i = 1; i < n; ++i) { uniqueForLen *= 10 - i; totalCount += uniqueForLen; }
 *   - return totalCount;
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

function renderUniqueDigitsSvg(snap) {
    const W = 920;
    const topY = 60;
    const topH = 166;
    const midY = 238;
    const midH = 228;
    const retY = midY + midH + 12;
    const totalH = retY + 70 + 18;

    const svg = createAtelierCanvas(W, totalH, `Count Numbers with Unique Digits: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "357. Unique Digits",
        subtitle: `|  n = ${snap.n}  |  Combinatorial digit-slot product`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width: W,
    });

    // 1. Top Card: Digit Slot Choices for current length k
    drawCard(svg, 32, topY, 856, topH);
    svg.appendChild(
        svgEl("text", { x: 52, y: topY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, snap.slotsHeader)
    );
    if (snap.activeLen > 1) {
        const expr = `uniqueForLen = ${snap.factors.join(" × ")} = ${snap.uniqueForLen.toLocaleString()}`;
        const pillW = Math.min(410, Math.max(150, estTextWidth(expr, 11, true) + 26));
        drawPill(svg, 868 - pillW / 2, topY + 20, pillW, 24, expr, {
            fill: PALETTE.brassBg,
            border: PALETTE.brass,
            fg: PALETTE.brassBright,
            fontFamily: FONT_MONO,
            fontSize: fitFontSize(expr, pillW - 18, 11, 8.2, true),
            fontWeight: 700,
        });
    }

    if (snap.n === 0 || snap.activeLen === 0) {
        drawCard(svg, 310, topY + 58, 300, 74, PALETTE.emerald, 1.8, PALETTE.emeraldBg, 10);
        svg.appendChild(
            svgEl("text", { x: 460, y: topY + 86, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": 18, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "x = 0  (1 number)")
        );
        svg.appendChild(
            svgEl("text", { x: 460, y: topY + 114, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "text-anchor": "middle", "dominant-baseline": "central" }, "Base case: 0 <= x < 10^0 = 1")
        );
    } else if (snap.activeLen === 1) {
        drawCard(svg, 250, topY + 58, 420, 74, PALETTE.teal, 1.7, PALETTE.tealBg, 10);
        svg.appendChild(
            svgEl("text", { x: 460, y: topY + 86, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 17, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "0, 1, 2, 3, 4, 5, 6, 7, 8, 9")
        );
        svg.appendChild(
            svgEl("text", { x: 460, y: topY + 114, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "text-anchor": "middle", "dominant-baseline": "central" }, "1-digit baseline: totalCount = 10")
        );
    } else {
        const count = snap.factors.length;
        const gap = count <= 6 ? 26 : 16;
        const boxW = Math.min(82, Math.floor((808 - (count - 1) * gap) / count));
        const totalW = count * boxW + (count - 1) * gap;
        const x0 = (W - totalW) / 2;
        const by = topY + 62;
        const bh = 68;

        snap.factors.forEach((f, idx) => {
            const x = x0 + idx * (boxW + gap);
            const isNewest = idx === count - 1;
            const isZero = f <= 0;
            const fill = isZero ? PALETTE.crimsonBg : isNewest ? PALETTE.brassBg : PALETTE.indigoBg;
            const border = isZero ? PALETTE.crimson : isNewest ? PALETTE.brass : PALETTE.indigo;
            const fg = isZero ? PALETTE.crimsonBright : isNewest ? PALETTE.brassBright : PALETTE.text;

            if (isNewest) {
                svg.appendChild(svgEl("rect", { x: x - 3.5, y: by - 3.5, width: boxW + 7, height: bh + 7, rx: 12, fill: "none", stroke: isZero ? PALETTE.crimsonGlow : PALETTE.brassGlow, "stroke-width": 3.5 }));
            }
            drawCard(svg, x, by, boxW, bh, border, isNewest ? 2 : 1.4, fill, 9);
            svg.appendChild(svgEl("text", { x: x + boxW / 2, y: by + 27, fill: fg, "font-family": FONT_MONO, "font-size": 21, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(f)));
            svg.appendChild(svgEl("text", { x: x + boxW / 2, y: by + 51, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.2, "text-anchor": "middle", "dominant-baseline": "central" }, idx === 0 ? "1..9" : `10-${idx}`));
            svg.appendChild(svgEl("text", { x: x + boxW / 2, y: by + bh + 15, fill: isNewest ? fg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.6, "text-anchor": "middle", "dominant-baseline": "central" }, `digit ${idx + 1}`));

            if (idx < count - 1) {
                svg.appendChild(
                    svgEl("text", { x: x + boxW + gap / 2, y: by + bh / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 16, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "×")
                );
            }
        });
    }

    // 2. Middle Card: Cumulative Contribution by Digit Length (log-scaled bars for readability)
    drawCard(svg, 32, midY, 856, midH);
    svg.appendChild(
        svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "CONTRIBUTION BY DIGIT LENGTH  (log-scaled bar height)")
    );
    drawPill(svg, 868 - 98, midY + 20, 196, 22, `totalCount = ${snap.totalCount.toLocaleString()}`, {
        fill: PALETTE.emeraldBg,
        border: PALETTE.emerald,
        fg: PALETTE.emerald,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
        fontWeight: 700,
    });

    const cols = Math.max(1, snap.terms.length);
    const barGap = cols <= 6 ? 22 : 10;
    const barW = Math.min(82, Math.floor((808 - (cols - 1) * barGap) / cols));
    const usedW = cols * barW + (cols - 1) * barGap;
    const bx0 = (W - usedW) / 2;
    const chartBaseY = midY + 186;
    const maxLog = Math.max(1, Math.log10(Math.max(10, ...snap.terms.map((t) => Math.max(1, t.add)))));
    const maxBarH = 122;

    svg.appendChild(svgEl("line", { x1: 52, y1: chartBaseY, x2: 868, y2: chartBaseY, stroke: PALETTE.borderStrong, "stroke-width": 1.6 }));

    snap.terms.forEach((term, idx) => {
        const bx = bx0 + idx * (barW + barGap);
        const bh = term.add <= 0 ? 12 : Math.max(18, (Math.log10(term.add + 1) / (maxLog + 0.12)) * maxBarH);
        const by = chartBaseY - bh;
        const isCurrent = term.k === snap.activeLen;
        const fill = isCurrent ? PALETTE.brassBg : term.add === 0 ? PALETTE.crimsonBg : PALETTE.tealBg;
        const border = isCurrent ? PALETTE.brass : term.add === 0 ? PALETTE.crimson : PALETTE.teal;
        const fg = isCurrent ? PALETTE.brassBright : term.add === 0 ? PALETTE.crimsonBright : PALETTE.tealBright;

        if (isCurrent) {
            svg.appendChild(svgEl("rect", { x: bx - 3, y: by - 3, width: barW + 6, height: bh + 6, rx: 8, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 3.5 }));
        }
        svg.appendChild(svgEl("rect", { x: bx, y: by, width: barW, height: bh, rx: 6, fill, stroke: border, "stroke-width": isCurrent ? 2 : 1.3 }));

        const valStr = term.k <= 1 ? `${term.add}` : `+${term.add.toLocaleString()}`;
        svg.appendChild(
            svgEl(
                "text",
                { x: bx + barW / 2, y: by - 11, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(valStr, barW + 10, 10.2, 7.6, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" },
                valStr
            )
        );
        svg.appendChild(
            svgEl("text", { x: bx + barW / 2, y: chartBaseY + 15, fill: isCurrent ? fg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" }, `${term.k}d`)
        );
        svg.appendChild(
            svgEl("text", { x: bx + barW / 2, y: chartBaseY + 29, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 8.4, "text-anchor": "middle", "dominant-baseline": "central" }, `Σ=${term.running.toLocaleString()}`)
        );
    });

    // 3. Bottom Return Card
    const retCy = retY + 35;
    drawCard(svg, 32, retY, 856, 70, snap.isComplete ? PALETTE.emerald : PALETTE.border, snap.isComplete ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    const outLabel = `totalCount = ${snap.totalCount.toLocaleString()}`;
    const outW = Math.max(196, estTextWidth(outLabel, 13.5, true) + 34);
    drawPill(svg, 138 + outW / 2, retCy, outW, 36, outLabel, {
        fill: snap.isComplete ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: snap.isComplete ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.isComplete ? PALETTE.emerald : PALETTE.text,
        fontFamily: FONT_MONO,
        fontSize: 13.5,
        fontWeight: 700,
        icon: snap.isComplete ? "check" : null,
    });
    svg.appendChild(
        svgEl("text", { x: 868, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.6, "text-anchor": "end", "dominant-baseline": "central" }, "O(n) time  |  O(1) space")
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
                    host.appendChild(renderUniqueDigitsSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 357,
    title: "357. Count Numbers with Unique Digits",
    subtitle:
        "Counts unique-digit numbers by length: `10` for 1 digit, then `9 × 9 × 8 × ... × (10 - i)` for each additional digit position.",
    stageOnly: true,
    presets: [
        { name: "Example 1 (n = 2)", input: { n: 2 } },
        { name: "Base Case (n = 0)", input: { n: 0 } },
        { name: "n = 4", input: { n: 4 } },
        { name: "Max Distinct (n = 8)", input: { n: 8 } },
    ],
    fields: [
        {
            key: "n",
            label: "n (0 <= n <= 11)",
            type: "number",
            placeholder: "2",
        },
    ],
    code: [
        "int countNumbersWithUniqueDigits(int n) {",
        "    if (n == 0)",
        "        return 1;",
        "    int totalCount = 10;",
        "    int uniqueForLen = 9;",
        "    for (int i = 1; i < n; ++i) {",
        "        uniqueForLen *= 10 - i;",
        "        totalCount += uniqueForLen;",
        "    }",
        "    return totalCount;",
        "}",
    ],
    randomInput() {
        return { n: Math.floor(Math.random() * 11) };
    },
    trace(input) {
        const n = input?.n;
        if (!Number.isInteger(n) || n < 0 || n > 11) {
            throw new Error("n must be an integer between 0 and 11.");
        }

        const steps = [];
        if (n === 0) {
            steps.push(
                makeStep(
                    "Base case: n == 0 -> return 1",
                    "Only x = 0 satisfies 0 <= x < 10^0 = 1.",
                    {
                        n,
                        activeLen: 0,
                        factors: [],
                        uniqueForLen: 1,
                        totalCount: 1,
                        terms: [{ k: 0, add: 1, running: 1 }],
                        slotsHeader: "BASE CASE  (n = 0)",
                        badgeText: "RETURN 1",
                        badgeTone: "emerald",
                        badgeIcon: "check",
                        isComplete: true,
                    }
                )
            );
            Object.assign(steps[steps.length - 1], { result: 1, computationComplete: true });
            return steps;
        }

        let totalCount = 10;
        let uniqueForLen = 9;
        const factors = [9];
        const terms = [{ k: 1, add: 10, running: 10 }];

        steps.push(
            makeStep(
                "Initialize totalCount = 10, uniqueForLen = 9",
                "All 10 single-digit numbers (0..9) have unique digits; multi-digit numbers have 9 leading-digit choices (1..9).",
                {
                    n,
                    activeLen: 1,
                    factors: [],
                    uniqueForLen,
                    totalCount,
                    terms: terms.map((t) => ({ ...t })),
                    slotsHeader: "1-DIGIT BASELINE  (0..9)",
                    badgeText: "INIT",
                    badgeTone: "teal",
                    badgeIcon: null,
                    isComplete: n === 1,
                }
            )
        );

        for (let i = 1; i < n; i += 1) {
            const factor = 10 - i;
            uniqueForLen *= factor;
            totalCount += uniqueForLen;
            factors.push(factor);
            terms.push({ k: i + 1, add: uniqueForLen, running: totalCount });

            steps.push(
                makeStep(
                    `i = ${i} (${i + 1} digits): × ${factor} -> +${uniqueForLen.toLocaleString()}`,
                    factor <= 0
                        ? `All 10 decimal digits are already used; 10 - ${i} = ${factor} yields 0 new unique numbers.`
                        : `uniqueForLen *= ${factor} gives ${uniqueForLen.toLocaleString()} new ${i + 1}-digit numbers; totalCount = ${totalCount.toLocaleString()}.`,
                    {
                        n,
                        activeLen: i + 1,
                        factors: [...factors],
                        uniqueForLen,
                        totalCount,
                        terms: terms.map((t) => ({ ...t })),
                        slotsHeader: `LENGTH ${i + 1}  DIGIT CHOICES`,
                        badgeText: factor <= 0 ? "EXHAUSTED" : `+${uniqueForLen.toLocaleString()}`,
                        badgeTone: factor <= 0 ? "crimson" : "brass",
                        badgeIcon: factor <= 0 ? "cross" : "up_right",
                        isComplete: false,
                    }
                )
            );
        }

        steps.push(
            makeStep(
                `Complete: return ${totalCount.toLocaleString()}`,
                `Finished loop up to n = ${n}; there are ${totalCount.toLocaleString()} numbers with unique digits in [0, 10^${n}).`,
                {
                    n,
                    activeLen: n,
                    factors: [...factors],
                    uniqueForLen,
                    totalCount,
                    terms: terms.map((t) => ({ ...t })),
                    slotsHeader: n === 1 ? "1-DIGIT BASELINE  (0..9)" : `FINAL LENGTH ${n}  DIGIT CHOICES`,
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    isComplete: true,
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result: totalCount, computationComplete: true });
        return steps;
    },
};
