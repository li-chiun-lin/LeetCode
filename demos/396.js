/**
 * Interactive atelier SVG visualization for LeetCode #396: Rotate Function.
 * Grounded strictly in `0/396. Rotate Function.md`:
 *   - First pass: currFn += i * nums[i]; totalSum += nums[i];
 *   - maxVal = currFn;
 *   - Second pass: for (shift = 1; shift < n; ++shift)
 *       currFn = currFn + totalSum - (nums[n - shift] * n);
 *       maxVal = max(maxVal, currFn);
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

function renderRotateSvg(snap) {
    const { nums, shift, n } = snap;
    const cardY = 58;
    const tileGap = n <= 8 ? 14 : 6;
    const tileW = Math.min(84, Math.floor((796 - Math.max(0, n - 1) * tileGap) / Math.max(1, n)));
    const tileH = 52;
    const totalW = n * tileW + Math.max(0, n - 1) * tileGap;
    const startX = (920 - totalW) / 2;
    const tileY = cardY + 62;
    const arrCardH = 166;

    const midY = cardY + arrCardH + 14;
    const midH = 210;
    const retY = midY + midH + 14;
    const totalH = retY + 66 + 22;

    const svg = createAtelierCanvas(920, totalH, `Rotate Function state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "396. Rotate Function",
        subtitle: `|  n = ${n}  |  shift = ${shift}`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 1. Top Card: rotated array arr_shift with weight badges and products
    drawCard(svg, 32, cardY, 856, arrCardH);
    svg.appendChild(svgEl("text", { x: 52, y: cardY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14.5, "font-weight": 700, "dominant-baseline": "central" }, `arr_${shift}`));
    svg.appendChild(svgEl("text", { x: 108, y: cardY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" }, `(clockwise shift ${shift})`));
    drawPill(svg, 868 - 70, cardY + 20, 140, 22, `totalSum = ${snap.totalSum}`, {
        fill: PALETTE.indigoBg,
        border: PALETTE.indigo,
        fg: PALETTE.indigo,
        fontFamily: FONT_MONO,
        fontSize: 10.8,
        fontWeight: 700,
    });

    const rotated = Array.from({ length: n }, (_, w) => nums[(w - shift + n * 4) % n]);
    for (let w = 0; w < n; w += 1) {
        const val = rotated[w];
        const x = startX + w * (tileW + tileGap);
        const cx = x + tileW / 2;
        const isDropped = snap.droppedShift > 0 && w === 0;
        const isFocus = snap.focusIdx === w;

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.3;

        if (isDropped) {
            svg.appendChild(svgEl("rect", { x: x - 3, y: tileY - 3, width: tileW + 6, height: tileH + 6, rx: 11, fill: "none", stroke: PALETTE.crimsonGlow, "stroke-width": 3.5 }));
            fill = PALETTE.crimsonBg;
            border = PALETTE.crimson;
            fg = PALETTE.crimsonBright;
            bw = 2.0;
        } else if (isFocus) {
            svg.appendChild(svgEl("rect", { x: x - 3, y: tileY - 3, width: tileW + 6, height: tileH + 6, rx: 11, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 3.5 }));
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            bw = 2.0;
        } else if (snap.done && shift === snap.bestShift) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 1.6;
        }

        // Weight label above tile
        svg.appendChild(
            svgEl("text", { x: cx, y: tileY - 14, fill: isDropped ? PALETTE.crimsonBright : PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 10.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `×${w}`)
        );

        svg.appendChild(svgEl("rect", { x, y: tileY, width: tileW, height: tileH, rx: 8, fill, stroke: border, "stroke-width": bw }));
        svg.appendChild(
            svgEl("text", { x: cx, y: tileY + tileH / 2, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(String(val), tileW - 10, 17, 10, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(val))
        );

        // Term product below tile
        const term = w * val;
        svg.appendChild(
            svgEl("text", { x: cx, y: tileY + tileH + 17, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(String(term), tileW + 4, 10.5, 8.5, true), "text-anchor": "middle", "dominant-baseline": "central" }, `${term}`)
        );
    }

    // Wrap-around arc showing element dropping from weight n-1 to weight 0
    if (snap.droppedShift > 0 && n > 1) {
        const lastCx = startX + (n - 1) * (tileW + tileGap) + tileW / 2;
        const firstCx = startX + tileW / 2;
        const p0 = [lastCx, tileY - 2];
        const p2 = [firstCx, tileY - 2];
        const p1 = [(lastCx + firstCx) / 2, cardY + 24];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.crimson, "stroke-width": 2, "stroke-dasharray": "5 4", "stroke-linecap": "round" }));
        drawArrowhead(svg, quadBezierPoint(p0, p1, p2, 0.88), p2, PALETTE.crimson, 8, 4.5);
        const dropVal = nums[n - snap.droppedShift];
        const lbl = `wrap ${dropVal}: -${n}×(${dropVal})`;
        drawPill(svg, (firstCx + lastCx) / 2, cardY + 34, Math.max(132, Math.ceil(estTextWidth(lbl, 9.8, true) + 20)), 18, lbl, {
            fill: PALETTE.crimsonBg,
            border: PALETTE.crimson,
            fg: PALETTE.crimsonBright,
            fontFamily: FONT_MONO,
            fontSize: 9.8,
        });
    }

    // 2. Middle Left Card: RECURRENCE STEP
    const leftX = 32;
    const leftW = 408;
    drawCard(svg, leftX, midY, leftW, midH, snap.isNewMax ? PALETTE.emerald : PALETTE.border, snap.isNewMax ? 1.8 : 1.5);
    svg.appendChild(svgEl("text", { x: leftX + 18, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RECURRENCE"));

    drawCard(svg, leftX + 18, midY + 42, leftW - 36, 46, PALETTE.borderStrong, 1.3, PALETTE.cardInner, 8);
    svg.appendChild(
        svgEl("text", { x: leftX + leftW / 2, y: midY + 65, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": fitFontSize(snap.formulaText, leftW - 56, 12.5, 9.2, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.formulaText)
    );

    const kBoxY = midY + 102;
    const kBoxW = (leftW - 48) / 2;
    drawCard(svg, leftX + 18, kBoxY, kBoxW, 48, PALETTE.border, 1.2, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: leftX + 30, y: kBoxY + 14, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.5, "font-weight": 700, "dominant-baseline": "central" }, "currFn"));
    svg.appendChild(svgEl("text", { x: leftX + 30, y: kBoxY + 32, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 15, "font-weight": 700, "dominant-baseline": "central" }, String(snap.currFn)));

    drawCard(svg, leftX + 30 + kBoxW, kBoxY, kBoxW, 48, snap.isNewMax ? PALETTE.emerald : PALETTE.border, 1.3, snap.isNewMax ? PALETTE.emeraldBg : PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: leftX + 42 + kBoxW, y: kBoxY + 14, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.5, "font-weight": 700, "dominant-baseline": "central" }, "maxVal"));
    svg.appendChild(svgEl("text", { x: leftX + 42 + kBoxW, y: kBoxY + 32, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": 15, "font-weight": 700, "dominant-baseline": "central" }, String(snap.maxVal)));

    svg.appendChild(
        svgEl("text", { x: leftX + leftW / 2, y: midY + midH - 22, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(snap.subNote, leftW - 36, 11, 8.8, true), "text-anchor": "middle", "dominant-baseline": "central" }, snap.subNote)
    );

    // 3. Middle Right Card: F(0) .. F(n-1) signed comparison bars
    const rightX = 468;
    const rightW = 420;
    drawCard(svg, rightX, midY, rightW, midH, PALETTE.border, 1.5);
    svg.appendChild(svgEl("text", { x: rightX + 18, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "VALUES OF F(0) ... F(n-1)"));

    const vals = snap.values;
    const defined = vals.filter((v) => v !== null);
    const maxPos = Math.max(0, ...defined, 1);
    const minNeg = Math.min(0, ...defined);
    const span = Math.max(1, maxPos - minNeg);

    const chartX = rightX + 24;
    const chartW = rightW - 48;
    const chartTop = midY + 46;
    const chartH = 124;
    const zeroY = chartTop + (maxPos / span) * chartH;

    svg.appendChild(svgEl("line", { x1: chartX - 4, y1: zeroY, x2: chartX + chartW + 4, y2: zeroY, stroke: PALETTE.borderStrong, "stroke-width": 1.3 }));

    const barGap = n <= 8 ? 10 : 5;
    const barW = Math.min(44, Math.floor((chartW - Math.max(0, n - 1) * barGap) / Math.max(1, n)));
    const barsTotalW = n * barW + Math.max(0, n - 1) * barGap;
    const barsStartX = chartX + (chartW - barsTotalW) / 2;

    for (let k = 0; k < n; k += 1) {
        const bx = barsStartX + k * (barW + barGap);
        const bcx = bx + barW / 2;
        const v = vals[k];
        if (v !== null) {
            const hPx = Math.max(3, (Math.abs(v) / span) * chartH);
            const by = v >= 0 ? zeroY - hPx : zeroY;
            const isBest = k === snap.bestShift;
            const isCur = k === shift && !snap.done;
            const fill = isBest ? PALETTE.emeraldBg : isCur ? PALETTE.brassBg : PALETTE.indigoBg;
            const stroke = isBest ? PALETTE.emerald : isCur ? PALETTE.brass : PALETTE.indigo;
            svg.appendChild(svgEl("rect", { x: bx, y: by, width: barW, height: hPx, rx: 4, fill, stroke, "stroke-width": isBest || isCur ? 1.8 : 1.2 }));
            const valY = v >= 0 ? by - 10 : by + hPx + 10;
            svg.appendChild(svgEl("text", { x: bcx, y: valY, fill: stroke, "font-family": FONT_MONO, "font-size": fitFontSize(String(v), barW + 8, 9.8, 8, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(v)));
        }
        svg.appendChild(svgEl("text", { x: bcx, y: midY + midH - 14, fill: k === snap.bestShift ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "font-weight": k === snap.bestShift ? 700 : 500, "text-anchor": "middle", "dominant-baseline": "central" }, `F(${k})`));
    }

    // 4. Bottom Card: RETURN
    const retCy = retY + 33;
    drawCard(svg, 32, retY, 856, 66, snap.done ? PALETTE.emerald : PALETTE.border, snap.done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));

    const pillTxt = `maxVal = ${snap.maxVal}  (at shift ${snap.bestShift})`;
    const pillW = Math.max(168, Math.ceil(estTextWidth(pillTxt, 13.5, true) + 46));
    drawPill(svg, 430, retCy, pillW, 38, pillTxt, {
        fill: snap.done ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: snap.done ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.done ? PALETTE.emerald : PALETTE.text,
        fontFamily: FONT_MONO,
        fontSize: 13.5,
        fontWeight: 700,
        icon: snap.done ? "check" : null,
    });

    svg.appendChild(svgEl("text", { x: 868, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "end", "dominant-baseline": "central" }, "O(n) time | O(1) space"));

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
                    host.appendChild(renderRotateSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 396,
    title: "396. Rotate Function — O(1) Recurrence",
    subtitle:
        "Computes `F(0)` and `totalSum` once, then steps through each clockwise rotation using `currFn = currFn + totalSum - nums[n - shift] * n`.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { nums: [4, 3, 2, 6] } },
        { name: "Single Element", input: { nums: [100] } },
        { name: "Ascending", input: { nums: [1, 2, 3, 4, 5] } },
        { name: "With Negatives", input: { nums: [-5, 2, -1, 4] } },
    ],
    fields: [
        { key: "nums", label: "nums (comma-separated integers)", type: "array", placeholder: "4, 3, 2, 6" },
    ],
    code: [
        "int n = nums.size();",
        "int maxVal = 0, currFn = 0, totalSum = 0;",
        "for (int i = 0; i < n; ++i) {",
        "    currFn += i * nums[i];",
        "    totalSum += nums[i];",
        "}",
        "maxVal = currFn;",
        "for (int shift = 1; shift < n; ++shift) {",
        "    currFn = currFn + totalSum - (nums[n - shift] * n);",
        "    maxVal = max(maxVal, currFn);",
        "}",
        "return maxVal;",
    ],
    randomInput() {
        const randInt = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
        const n = randInt(4, 7);
        return { nums: Array.from({ length: n }, () => randInt(-9, 12)) };
    },
    trace(input) {
        const nums = input?.nums;
        if (!Array.isArray(nums) || nums.length < 1 || !nums.every((x) => Number.isInteger(x))) {
            throw new Error("nums must be a non-empty array of integers.");
        }
        if (nums.length > 12) throw new Error("Please enter at most 12 integers for clear visualization.");

        const n = nums.length;
        const values = Array(n).fill(null);
        const steps = [];
        let currFn = 0;
        let totalSum = 0;

        for (let i = 0; i < n; i += 1) {
            currFn += i * nums[i];
            totalSum += nums[i];
            steps.push(
                makeStep(
                    `Pass 1 (i = ${i}): add ${i} * ${nums[i]}`,
                    `Accumulated \`currFn = ${currFn}\` and \`totalSum = ${totalSum}\`.`,
                    {
                        nums, n, shift: 0, droppedShift: 0, focusIdx: i,
                        totalSum, currFn, maxVal: currFn, bestShift: 0,
                        values: [...values],
                        formulaText: `currFn += ${i} * (${nums[i]}) = ${currFn}`,
                        subNote: `totalSum = ${totalSum}  (${i + 1}/${n} terms)`,
                        badgeText: "COMPUTE F(0)", badgeTone: "brass", badgeIcon: null,
                        isNewMax: false, done: false,
                    }
                )
            );
        }

        let maxVal = currFn;
        let bestShift = 0;
        values[0] = currFn;

        steps.push(
            makeStep(
                `Initialize maxVal = F(0) = ${maxVal}`,
                `Baseline complete: \`F(0) = ${currFn}\`, \`totalSum = ${totalSum}\`.`,
                {
                    nums, n, shift: 0, droppedShift: 0, focusIdx: null,
                    totalSum, currFn, maxVal, bestShift,
                    values: [...values],
                    formulaText: `F(0) = ${currFn}`,
                    subNote: "Now derive F(shift) in O(1) each",
                    badgeText: "F(0) READY", badgeTone: "indigo", badgeIcon: "check",
                    isNewMax: true, done: false,
                }
            )
        );

        for (let shift = 1; shift < n; shift += 1) {
            const prevFn = currFn;
            const drop = nums[n - shift];
            currFn = prevFn + totalSum - drop * n;
            const isNewMax = currFn > maxVal;
            if (isNewMax) {
                maxVal = currFn;
                bestShift = shift;
            }
            values[shift] = currFn;

            steps.push(
                makeStep(
                    `shift = ${shift}: F(${shift}) = ${currFn}${isNewMax ? " (new max)" : ""}`,
                    `Shifted clockwise: added \`totalSum (${totalSum})\` and subtracted \`${n} * nums[${n - shift}] (${drop})\`.`,
                    {
                        nums, n, shift, droppedShift: shift, focusIdx: null,
                        totalSum, currFn, maxVal, bestShift,
                        values: [...values],
                        formulaText: `${prevFn} + ${totalSum} - ${n}*(${drop}) = ${currFn}`,
                        subNote: isNewMax ? `New maximum at shift ${shift}!` : `maxVal stays ${maxVal} (shift ${bestShift})`,
                        badgeText: isNewMax ? "NEW MAX" : `SHIFT ${shift}`,
                        badgeTone: isNewMax ? "emerald" : "brass",
                        badgeIcon: isNewMax ? "check" : "right",
                        isNewMax, done: false,
                    }
                )
            );
        }

        steps.push(
            makeStep(
                `Complete: return ${maxVal}`,
                `Best rotation is \`shift = ${bestShift}\` giving \`F(${bestShift}) = ${maxVal}\`.`,
                {
                    nums, n, shift: bestShift, droppedShift: 0, focusIdx: null,
                    totalSum, currFn: values[bestShift], maxVal, bestShift,
                    values: [...values],
                    formulaText: `return maxVal = ${maxVal}`,
                    subNote: `Optimal rotation shift = ${bestShift}`,
                    badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                    isNewMax: true, done: true,
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result: maxVal, computationComplete: true });
        return steps;
    },
};
