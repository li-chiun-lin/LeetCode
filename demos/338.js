/**
 * Interactive atelier SVG visualization for LeetCode #338: Counting Bits.
 * Grounded strictly in `0/338. Counting Bits.md`:
 *   - vector<int> bitCounts(n + 1);
 *   - for (int i = 1; i <= n; ++i)
 *         bitCounts[i] = bitCounts[i & (i - 1)] + 1;
 *   - return bitCounts;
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

function computeTileLayout(count, cardY) {
    if (count <= 11) {
        const gap = count <= 7 ? 16 : 8;
        const tileW = Math.min(82, Math.floor((808 - (count - 1) * gap) / count));
        const tileH = 56;
        const totalW = count * tileW + (count - 1) * gap;
        const startX = (920 - totalW) / 2;
        const y0 = cardY + 58;
        const tiles = Array.from({ length: count }, (_, idx) => {
            const x = startX + idx * (tileW + gap);
            return { x, y: y0, w: tileW, h: tileH, cx: x + tileW / 2, cy: y0 + tileH / 2, row: 0 };
        });
        return { tiles, dyArr: 0, twoRows: false };
    }

    const perRow = Math.ceil(count / 2);
    const gap = 8;
    const tileW = Math.min(72, Math.floor((808 - (perRow - 1) * gap) / perRow));
    const tileH = 44;
    const rowGap = 38;
    const tiles = [];
    for (let r = 0; r < 2; r += 1) {
        const s = r * perRow;
        const e = Math.min(count, s + perRow);
        const rowLen = e - s;
        const totalW = rowLen * tileW + (rowLen - 1) * gap;
        const startX = (920 - totalW) / 2;
        const y0 = cardY + 54 + r * (tileH + rowGap);
        for (let idx = s; idx < e; idx += 1) {
            const x = startX + (idx - s) * (tileW + gap);
            tiles.push({ x, y: y0, w: tileW, h: tileH, cx: x + tileW / 2, cy: y0 + tileH / 2, row: r });
        }
    }
    return { tiles, dyArr: 72, twoRows: true };
}

function renderBitRow(svg, x, y, label, val, bitWidth, opts = {}) {
    const { lowestBitIdx = -1, highlightMode = "none", labelColor = PALETTE.textMuted } = opts;
    svg.appendChild(
        svgEl("text", { x, y: y + 16, fill: labelColor, "font-family": FONT_MONO, "font-size": 12, "font-weight": 700, "dominant-baseline": "central" }, label)
    );

    const cellW = Math.min(34, Math.floor(290 / bitWidth));
    const gap = 6;
    const startX = x + 132;
    const bin = val.toString(2).padStart(bitWidth, "0");

    for (let pos = 0; pos < bitWidth; pos += 1) {
        const bitIdx = bitWidth - 1 - pos; // 0 is LSB
        const ch = bin[pos];
        const cx = startX + pos * (cellW + gap);

        let fill = PALETTE.cardInner;
        let border = ch === "1" ? PALETTE.borderStrong : PALETTE.border;
        let fg = ch === "1" ? PALETTE.text : PALETTE.textSubtle;

        if (highlightMode === "orig" && bitIdx === lowestBitIdx) {
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
        } else if (highlightMode === "minus1" && bitIdx <= lowestBitIdx) {
            fill = PALETTE.indigoBg;
            border = PALETTE.indigo;
            fg = PALETTE.indigo;
        } else if (highlightMode === "cleared" && bitIdx === lowestBitIdx) {
            fill = PALETTE.crimsonBg;
            border = PALETTE.crimson;
            fg = PALETTE.crimsonBright;
        } else if (highlightMode === "cleared" && ch === "1") {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
        }

        drawCard(svg, cx, y, cellW, 32, border, bitIdx === lowestBitIdx && highlightMode !== "none" ? 1.8 : 1.2, fill, 6);
        svg.appendChild(
            svgEl("text", { x: cx + cellW / 2, y: y + 16, fill: fg, "font-family": FONT_MONO, "font-size": 13.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, ch)
        );
    }

    svg.appendChild(
        svgEl("text", { x: startX + bitWidth * (cellW + gap) + 12, y: y + 16, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "dominant-baseline": "central" }, `= ${val}`)
    );
}

function renderSvg(snap) {
    const W = 920;
    const count = snap.n + 1;
    const arrY = 58;
    const { tiles, dyArr, twoRows } = computeTileLayout(count, arrY);
    const arrH = 148 + dyArr;
    const midY = arrY + arrH + 14;
    const midH = 186;
    const retY = midY + midH + 14;
    const totalH = retY + 66 + 22;

    const svg = createAtelierCanvas(W, totalH, `Counting Bits state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "338. Counting Bits",
        subtitle: "|  bitCounts[i] = bitCounts[i & (i - 1)] + 1",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 1. Top Card: 1D DP Array
    drawCard(svg, 32, arrY, 856, arrH);
    svg.appendChild(
        svgEl("text", { x: 52, y: arrY + 18, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "bitCounts")
    );
    svg.appendChild(
        svgEl("text", { x: 140, y: arrY + 18, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "dominant-baseline": "central" }, `(size = ${count})`)
    );
    drawPill(svg, 816, arrY + 18, 108, 22, `n = ${snap.n}`, {
        fill: PALETTE.brassBg,
        border: PALETTE.brass,
        fg: PALETTE.brassBright,
        fontFamily: FONT_MONO,
        fontSize: 11.5,
    });

    for (let i = 0; i < count; i += 1) {
        const t = tiles[i];
        const isCurrent = snap.activeI === i;
        const isPrev = snap.prevI === i;
        const isDone = i <= snap.filledUpTo;
        const val = snap.bitCounts[i];

        let fill = PALETTE.cardInner;
        let border = PALETTE.border;
        let fg = PALETTE.textSubtle;
        let bw = 1.2;

        if (isCurrent) {
            svg.appendChild(svgEl("rect", { x: t.x - 3.5, y: t.y - 3.5, width: t.w + 7, height: t.h + 7, rx: 12, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 3.5 }));
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.1;
        } else if (isPrev) {
            svg.appendChild(svgEl("rect", { x: t.x - 3, y: t.y - 3, width: t.w + 6, height: t.h + 6, rx: 11, fill: "none", stroke: PALETTE.tealGlow, "stroke-width": 3 }));
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
            bw = 2.0;
        } else if (isDone) {
            fill = PALETTE.indigoBg;
            border = PALETTE.borderStrong;
            fg = PALETTE.text;
            bw = 1.3;
        }

        drawCard(svg, t.x, t.y, t.w, t.h, border, bw, fill, twoRows ? 8 : 10);
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: t.cx,
                    y: t.cy - (twoRows ? 0 : 2),
                    fill: fg,
                    "font-family": FONT_MONO,
                    "font-size": twoRows ? 15 : 18,
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                isDone ? String(val) : "?"
            )
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: t.cx,
                    y: t.y + t.h + 13,
                    fill: isCurrent ? PALETTE.emerald : isPrev ? PALETTE.tealBright : PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 10.2,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                `i=${i}`
            )
        );
    }

    // Arc from prevI -> activeI
    if (snap.prevI !== null && snap.activeI !== null) {
        const tp = tiles[snap.prevI];
        const tc = tiles[snap.activeI];
        const arcG = svgEl("g");
        let p0;
        let p1;
        let p2;
        if (tp.row === tc.row) {
            p0 = [tp.cx, tp.y - 2];
            p2 = [tc.cx, tc.y - 2];
            p1 = [(p0[0] + p2[0]) / 2, Math.min(tp.y, tc.y) - (tp.row === 0 ? 34 : 28)];
        } else {
            p0 = [tp.cx, tp.y + tp.h + 2];
            p2 = [tc.cx, tc.y - 2];
            p1 = [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2];
        }
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        arcG.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.tealGlow, "stroke-width": 7, "stroke-linecap": "round" }));
        arcG.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.teal, "stroke-width": 2.4, "stroke-linecap": "round" }));
        drawArrowhead(arcG, quadBezierPoint(p0, p1, p2, 0.85), p2, PALETTE.teal, 8.5, 4.5);
        const midPt = quadBezierPoint(p0, p1, p2, 0.5);
        drawPill(arcG, midPt[0], midPt[1], 42, 20, "+1", {
            fill: PALETTE.emeraldBg,
            border: PALETTE.emerald,
            fg: PALETTE.emerald,
            fontFamily: FONT_MONO,
            fontSize: 10.5,
        });
        svg.appendChild(arcG);
    }

    // 2. Middle Card: Bit Clearing Inspector
    drawCard(svg, 32, midY, 856, midH, snap.activeI !== null ? PALETTE.brass : PALETTE.border, snap.activeI !== null ? 1.6 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "LOWEST SET BIT CLEARING  (i & (i - 1))")
    );

    const bitWidth = Math.max(4, Math.floor(Math.log2(Math.max(1, snap.n))) + 1);
    if (snap.activeI !== null && snap.activeI >= 1) {
        const i = snap.activeI;
        const prev = snap.prevI;
        const lowestBitIdx = Math.log2(i & -i);

        renderBitRow(svg, 54, midY + 42, "i", i, bitWidth, { lowestBitIdx, highlightMode: "orig", labelColor: PALETTE.brassBright });
        renderBitRow(svg, 54, midY + 88, "i - 1", i - 1, bitWidth, { lowestBitIdx, highlightMode: "minus1", labelColor: PALETTE.indigo });
        svg.appendChild(svgEl("line", { x1: 54, y1: midY + 128, x2: 530, y2: midY + 128, stroke: PALETTE.borderStrong, "stroke-width": 1.2 }));
        renderBitRow(svg, 54, midY + 136, "i & (i - 1)", prev, bitWidth, { lowestBitIdx, highlightMode: "cleared", labelColor: PALETTE.tealBright });

        // Right-hand recurrence box
        drawCard(svg, 578, midY + 44, 286, 122, PALETTE.emerald, 1.5, PALETTE.cardInner, 10);
        svg.appendChild(svgEl("text", { x: 721, y: midY + 68, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "DP RECURRENCE"));
        svg.appendChild(svgEl("text", { x: 721, y: midY + 98, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 13.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `bitCounts[${i}] = bitCounts[${prev}] + 1`));
        svg.appendChild(svgEl("text", { x: 721, y: midY + 132, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": 16, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `= ${snap.bitCounts[prev]} + 1 = ${snap.bitCounts[i]}`));
    } else {
        svg.appendChild(
            svgEl("text", { x: W / 2, y: midY + 102, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 13, "text-anchor": "middle", "dominant-baseline": "central" }, snap.phase === "done" ? "All entries computed — O(n) time, O(n) output space." : "Base case: bitCounts[0] = 0 (zero 1-bits in binary 0)")
        );
    }

    // 3. Bottom Card: Return Array
    drawCard(svg, 32, retY, 856, 66, snap.phase === "done" ? PALETTE.emerald : PALETTE.border, snap.phase === "done" ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retY + 33, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    const arrStr = `[${snap.bitCounts.slice(0, snap.filledUpTo + 1).join(", ")}]`;
    const pillW = Math.max(120, Math.min(620, Math.ceil(estTextWidth(arrStr, 13.5, true) + 34)));
    drawPill(svg, 140 + pillW / 2, retY + 33, pillW, 34, arrStr, {
        fill: snap.phase === "done" ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: snap.phase === "done" ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.phase === "done" ? PALETTE.emerald : PALETTE.text,
        fontFamily: FONT_MONO,
        fontSize: 13.5,
        icon: snap.phase === "done" ? "check" : null,
    });

    svg.appendChild(
        svgEl("text", { x: 866, y: retY + 33, fill: snap.phase === "done" ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "end", "dominant-baseline": "central" }, "O(n) time | O(1) extra")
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
    id: 338,
    title: "338. Counting Bits — Lowest Set Bit DP",
    subtitle: "Uses `i & (i - 1)` to drop the lowest `1` bit, reusing a smaller solved count in $O(n)$ time.",
    stageOnly: true,
    presets: [
        { name: "Example (n = 5)", input: { n: 5 } },
        { name: "Byte Start (n = 8)", input: { n: 8 } },
        { name: "Zero (n = 0)", input: { n: 0 } },
        { name: "Up to 15", input: { n: 15 } },
    ],
    fields: [
        {
            key: "n",
            label: "n (0 to 16)",
            type: "number",
            min: 0,
            max: 16,
            placeholder: "5",
        },
    ],
    code: [
        "vector<int> countBits(int n) {",
        "    vector<int> bitCounts(n + 1);",
        "",
        "    for (int i = 1; i <= n; ++i)",
        "        bitCounts[i] = bitCounts[i & (i - 1)] + 1;",
        "",
        "    return bitCounts;",
        "}",
    ],
    randomInput() {
        return { n: 2 + Math.floor(Math.random() * 14) }; // 2..15
    },
    trace(input) {
        const n = Number(input?.n);
        if (!Number.isInteger(n) || n < 0 || n > 16) {
            throw new Error("n must be an integer between 0 and 16.");
        }

        const bitCounts = new Array(n + 1).fill(0);
        const steps = [];

        steps.push(
            makeStep(
                "Initialize bitCounts[0] = 0",
                "Allocate `vector<int> bitCounts(n + 1)`. Zero has no `1` bits, giving the DP base case.",
                {
                    n, bitCounts: [...bitCounts], filledUpTo: 0,
                    activeI: null, prevI: null, phase: "init",
                    badgeText: "BASE CASE", badgeTone: "neutral", badgeIcon: null,
                }
            )
        );

        for (let i = 1; i <= n; i += 1) {
            const prev = i & (i - 1);
            bitCounts[i] = bitCounts[prev] + 1;
            steps.push(
                makeStep(
                    `i = ${i}: bitCounts[${i}] = bitCounts[${prev}] + 1 = ${bitCounts[i]}`,
                    `\`${i} & ${i - 1} = ${prev}\` (${i.toString(2)} & ${(i - 1).toString(2)} = ${prev.toString(2)}), clearing the lowest set bit.`,
                    {
                        n, bitCounts: [...bitCounts], filledUpTo: i,
                        activeI: i, prevI: prev, phase: "run",
                        badgeText: `i = ${i}`, badgeTone: "brass", badgeIcon: "right",
                    }
                )
            );
        }

        steps.push(
            makeStep(
                `Complete: return [${bitCounts.join(", ")}]`,
                `Finished all ${n + 1} popcounts in one linear pass.`,
                {
                    n, bitCounts: [...bitCounts], filledUpTo: n,
                    activeI: null, prevI: null, phase: "done",
                    badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result: bitCounts, computationComplete: true });
        return steps;
    },
};
