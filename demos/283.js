/**
 * Interactive atelier SVG stage for LeetCode #283: Move Zeroes.
 * Grounded strictly in `0/283. Move Zeroes.md`:
 *   - int writeIdx = 0;
 *   - for (int readIdx = 0; readIdx < nums.size(); ++readIdx)
 *   -     if (nums[readIdx])
 *   -         swap(nums[writeIdx++], nums[readIdx]);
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

function computeTileLayout(n, cardY) {
    if (n <= 12) {
        const gap = n <= 6 ? 18 : n <= 9 ? 12 : 8;
        const tileW = Math.min(92, Math.floor((808 - (n - 1) * gap) / n));
        const tileH = n <= 6 ? 62 : 54;
        const totalW = n * tileW + (n - 1) * gap;
        const startX = (920 - totalW) / 2;
        const y0 = cardY + 76;
        const tiles = Array.from({ length: n }, (_, i) => ({
            x: startX + i * (tileW + gap),
            y: y0,
            w: tileW,
            h: tileH,
            cx: startX + i * (tileW + gap) + tileW / 2,
            cy: y0 + tileH / 2,
            row: 0,
        }));
        return { tiles, cardH: 196 };
    }

    const perRow = Math.ceil(n / 2);
    const gap = 6;
    const tileW = Math.min(68, Math.floor((812 - (perRow - 1) * gap) / perRow));
    const tileH = 44;
    const rowGap = 48;
    const tiles = [];
    for (let r = 0; r < 2; r += 1) {
        const start = r * perRow;
        const end = Math.min(n, start + perRow);
        const count = end - start;
        const totalW = count * tileW + (count - 1) * gap;
        const startX = (920 - totalW) / 2;
        const y0 = cardY + 66 + r * (tileH + rowGap);
        for (let i = start; i < end; i += 1) {
            const x = startX + (i - start) * (tileW + gap);
            tiles.push({ x, y: y0, w: tileW, h: tileH, cx: x + tileW / 2, cy: y0 + tileH / 2, row: r });
        }
    }
    return { tiles, cardH: 254 };
}

function renderMoveZeroesSvg(snap) {
    const { nums } = snap;
    const n = nums.length;
    const width = 920;
    const arrY = 58;
    const { tiles, cardH: arrH } = computeTileLayout(n, arrY);
    const midY = arrY + arrH + 12;
    const midH = 116;
    const retY = midY + midH + 12;
    const retH = 66;
    const totalH = retY + retH + 22;

    const svg = createAtelierCanvas(width, totalH, `Move Zeroes state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "283. Move Zeroes",
        subtitle: `|  n = ${n} elements  |  In-place two-pointer partition`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width,
    });

    // Top Card: In-place array
    drawCard(svg, 32, arrY, 856, arrH);
    svg.appendChild(svgEl("text", { x: 52, y: arrY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14.5, "font-weight": 700, "dominant-baseline": "central" }, "nums"));
    svg.appendChild(svgEl("text", { x: 102, y: arrY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" }, `[0..writeIdx-1] non-zero  |  [writeIdx..readIdx-1] zeroes`));

    drawPill(svg, 818, arrY + 20, 108, 24, `swaps = ${snap.swaps}`, {
        fill: PALETTE.tealBg,
        border: PALETTE.teal,
        fg: PALETTE.tealBright,
        fontFamily: FONT_MONO,
        fontSize: 11,
        fontWeight: 700,
    });

    for (let i = 0; i < n; i += 1) {
        const val = nums[i];
        const t = tiles[i];
        const isZero = val === 0;
        const isWriteTarget = snap.swapped && snap.swapA === i;
        const isReadTarget = snap.swapped && snap.swapB === i;
        const isCurrentRead = !snap.done && snap.readIdx === i;
        const isNonZeroRegion = i < snap.writeIdx;
        const isZeroBuffer = i >= snap.writeIdx && (snap.done || (snap.readIdx !== null && i < snap.readIdx));

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.3;
        let dashed = null;

        if (isWriteTarget || isReadTarget) {
            svg.appendChild(svgEl("rect", { x: t.x - 3, y: t.y - 3, width: t.w + 6, height: t.h + 6, rx: 12, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 3.5 }));
            fill = isZero ? PALETTE.crimsonBg : PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = isZero ? PALETTE.crimsonBright : PALETTE.emerald;
            bw = 2.2;
        } else if (isCurrentRead) {
            svg.appendChild(svgEl("rect", { x: t.x - 3, y: t.y - 3, width: t.w + 6, height: t.h + 6, rx: 12, fill: "none", stroke: isZero ? PALETTE.brassGlow : PALETTE.emeraldGlow, "stroke-width": 3.5 }));
            fill = isZero ? PALETTE.brassBg : PALETTE.emeraldBg;
            border = isZero ? PALETTE.brass : PALETTE.emerald;
            fg = isZero ? PALETTE.brassBright : PALETTE.emerald;
            bw = 2.1;
        } else if (isNonZeroRegion) {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
            bw = 1.5;
        } else if (isZeroBuffer && isZero) {
            fill = PALETTE.cardInner;
            border = PALETTE.borderStrong;
            fg = PALETTE.textSubtle;
            dashed = "4 3";
        } else if (isZero) {
            fg = PALETTE.textMuted;
        }

        svg.appendChild(svgEl("rect", { x: t.x, y: t.y, width: t.w, height: t.h, rx: 9, fill, stroke: border, "stroke-width": bw, "stroke-dasharray": dashed }));
        const valStr = String(val);
        svg.appendChild(svgEl("text", { x: t.cx, y: t.cy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(valStr, t.w - 10, n <= 6 ? 21 : 16, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, valStr));
        svg.appendChild(svgEl("text", { x: t.cx, y: t.y + t.h + 13, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" }, String(i)));
    }

    // Swap bezier arc
    if (snap.swapped && snap.swapA !== null && snap.swapB !== null && snap.swapA !== snap.swapB) {
        const ta = tiles[snap.swapA];
        const tb = tiles[snap.swapB];
        const p0 = [ta.cx, ta.y - 2];
        const p2 = [tb.cx, tb.y - 2];
        const sameRow = ta.row === tb.row;
        const p1 = [(p0[0] + p2[0]) / 2, sameRow ? Math.min(p0[1], p2[1]) - 30 : (p0[1] + p2[1]) / 2];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 7, "stroke-linecap": "round" }));
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.emerald, "stroke-width": 2.4, "stroke-linecap": "round" }));
        drawArrowhead(svg, quadBezierPoint(p0, p1, p2, 0.85), p2, PALETTE.emerald, 7.5, 4.2);
        drawArrowhead(svg, quadBezierPoint(p2, p1, p0, 0.85), p0, PALETTE.emerald, 7.5, 4.2);
        const mp = quadBezierPoint(p0, p1, p2, 0.5);
        drawPill(svg, mp[0], Math.max(arrY + 46, mp[1] - 4), 76, 18, "SWAP", {
            fill: PALETTE.emeraldBg,
            border: PALETTE.emerald,
            fg: PALETTE.emerald,
            fontFamily: FONT_MONO,
            fontSize: 9.4,
            fontWeight: 700,
        });
    } else if (snap.swapped && snap.swapA === snap.swapB && snap.swapA !== null) {
        const ta = tiles[snap.swapA];
        drawPill(svg, ta.cx, ta.y - 20, 86, 18, "self-swap", {
            fill: PALETTE.tealBg,
            border: PALETTE.teal,
            fg: PALETTE.tealBright,
            fontFamily: FONT_MONO,
            fontSize: 9.2,
            fontWeight: 700,
        });
    }

    // Pointer pills below tiles
    if (!snap.done && snap.writeIdx < n) {
        const tw = tiles[snap.writeIdx];
        const same = snap.readIdx === snap.writeIdx;
        if (!same) {
            drawPill(svg, tw.cx, tw.y + tw.h + 33, 68, 19, `write=${snap.writeIdx}`, {
                fill: PALETTE.tealBg, border: PALETTE.teal, fg: PALETTE.tealBright, fontFamily: FONT_MONO, fontSize: 9.1, fontWeight: 700,
            });
        }
    }
    if (!snap.done && snap.readIdx !== null && snap.readIdx < n) {
        const tr = tiles[snap.readIdx];
        const same = snap.readIdx === snap.writeIdx;
        const lbl = same ? `W=R=${snap.readIdx}` : `read=${snap.readIdx}`;
        drawPill(svg, tr.cx, tr.y + tr.h + 33, same ? 74 : 66, 19, lbl, {
            fill: same ? PALETTE.tealBg : PALETTE.brassBg,
            border: same ? PALETTE.teal : PALETTE.brass,
            fg: same ? PALETTE.tealBright : PALETTE.brassBright,
            fontFamily: FONT_MONO,
            fontSize: 9.1,
            fontWeight: 700,
        });
    }

    // Middle Card: Partition summary & condition
    drawCard(svg, 32, midY, 856, midH, snap.swapped ? PALETTE.emerald : PALETTE.border, snap.swapped ? 1.7 : 1.4);

    const boxes = [
        { k: "writeIdx", v: String(snap.writeIdx), col: PALETTE.tealBright },
        { k: "readIdx", v: snap.readIdx === null ? "-" : String(snap.readIdx), col: PALETTE.brassBright },
        { k: "zeroes", v: String(nums.filter((x) => x === 0).length), col: PALETTE.textMuted },
    ];
    boxes.forEach((b, idx) => {
        const bx = 52 + idx * 116;
        drawCard(svg, bx, midY + 24, 106, 68, PALETTE.border, 1.2, PALETTE.cardInner, 9);
        svg.appendChild(svgEl("text", { x: bx + 53, y: midY + 42, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.2, "text-anchor": "middle", "dominant-baseline": "central" }, b.k));
        svg.appendChild(svgEl("text", { x: bx + 53, y: midY + 69, fill: b.col, "font-family": FONT_MONO, "font-size": 21, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, b.v));
    });

    const actX = 408;
    const actW = 460;
    drawCard(svg, actX, midY + 20, actW, 76, snap.swapped ? PALETTE.emerald : PALETTE.border, 1.3, snap.swapped ? PALETTE.emeraldBg : PALETTE.cardInner, 10);
    svg.appendChild(svgEl("text", { x: actX + 18, y: midY + 40, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "STEP RULE: if (nums[readIdx]) swap(nums[writeIdx++], nums[readIdx])"));
    svg.appendChild(svgEl("text", { x: actX + 18, y: midY + 64, fill: snap.swapped ? PALETTE.emerald : PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(snap.actionLine, actW - 36, 13, 9.5, true), "font-weight": 700, "dominant-baseline": "central" }, snap.actionLine));
    svg.appendChild(svgEl("text", { x: actX + 18, y: midY + 84, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.2, "dominant-baseline": "central" }, `non-zero compacted: ${snap.writeIdx}  |  unread: ${snap.done ? 0 : Math.max(0, n - (snap.readIdx ?? 0))}`));

    // Bottom Card: Output array summary
    const retCy = retY + retH / 2;
    drawCard(svg, 32, retY, 856, retH, snap.done ? PALETTE.emerald : PALETTE.border, snap.done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "ARRAY"));
    const arrStr = `[ ${nums.join(", ")} ]`;
    const pillW = Math.min(540, Math.max(140, Math.ceil(estTextWidth(arrStr, 12.5, true) + 32)));
    drawPill(svg, 122 + pillW / 2, retCy, pillW, 34, arrStr, {
        fill: snap.done ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: snap.done ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.done ? PALETTE.emerald : PALETTE.text,
        fontFamily: FONT_MONO,
        fontSize: 12.5,
        fontWeight: 700,
    });
    svg.appendChild(svgEl("text", { x: 866, y: retCy, fill: snap.done ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.2, "text-anchor": "end", "dominant-baseline": "central" }, snap.done ? `done in ${snap.swaps} swap(s)` : "O(n) time  |  O(1) space"));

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
                    host.appendChild(renderMoveZeroesSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 283,
    title: "283. Move Zeroes — In-Place Two-Pointer Partition",
    subtitle:
        "Scans with `readIdx` and swaps every non-zero element to `writeIdx++` in a single $O(n)$ pass with $O(1)$ space.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { nums: [0, 1, 0, 3, 12] } },
        { name: "Leading Zeroes", input: { nums: [0, 0, 1] } },
        { name: "Mixed Sequence", input: { nums: [4, 0, 5, 0, 0, 2, 1] } },
        { name: "Single Zero", input: { nums: [0] } },
    ],
    fields: [
        { key: "nums", label: "nums (comma-separated integers)", type: "array", placeholder: "0, 1, 0, 3, 12" },
    ],
    code: [
        "int writeIdx = 0;",
        "",
        "for (int readIdx = 0; readIdx < nums.size(); ++readIdx) {",
        "    if (nums[readIdx]) {",
        "        swap(nums[writeIdx++], nums[readIdx]);",
        "    }",
        "}",
    ],
    randomInput() {
        const len = 5 + Math.floor(Math.random() * 6);
        const arr = [];
        for (let i = 0; i < len; i += 1) {
            arr.push(Math.random() < 0.4 ? 0 : Math.floor(Math.random() * 19) - 5 || 1);
        }
        return { nums: arr };
    },
    trace(input) {
        const raw = input?.nums;
        if (!Array.isArray(raw) || raw.length < 1) {
            throw new Error("nums must contain at least 1 integer.");
        }
        if (raw.length > 20) {
            throw new Error("Please enter at most 20 integers for clear visualization.");
        }
        if (!raw.every((x) => Number.isInteger(x))) {
            throw new Error("All elements in nums must be integers.");
        }

        const nums = [...raw];
        let writeIdx = 0;
        let swaps = 0;
        const steps = [];

        steps.push(
            makeStep(
                "Initialize writeIdx = 0",
                "Scan readIdx from 0 to n - 1, swapping non-zero elements into writeIdx++.",
                {
                    nums: [...nums], writeIdx, readIdx: 0, swaps,
                    swapped: false, swapA: null, swapB: null, done: false,
                    badgeText: "INITIALIZED", badgeTone: "neutral", badgeIcon: null,
                    actionLine: "writeIdx = 0; ready to scan",
                }
            )
        );

        for (let readIdx = 0; readIdx < nums.length; readIdx += 1) {
            if (nums[readIdx] !== 0) {
                const a = writeIdx;
                const b = readIdx;
                const tmp = nums[a];
                nums[a] = nums[b];
                nums[b] = tmp;
                writeIdx += 1;
                swaps += 1;

                steps.push(
                    makeStep(
                        a === b ? `readIdx = ${b}: non-zero (${nums[a]}), in place` : `readIdx = ${b}: swap nums[${a}] <-> nums[${b}]`,
                        a === b
                            ? `nums[${b}] = ${nums[a]} != 0. Self-swap keeps it at writeIdx = ${a}, then writeIdx advances to ${writeIdx}.`
                            : `Moved ${nums[a]} left to index ${a} and shifted ${nums[b]} right to index ${b}. writeIdx advances to ${writeIdx}.`,
                        {
                            nums: [...nums], writeIdx, readIdx, swaps,
                            swapped: true, swapA: a, swapB: b, done: false,
                            badgeText: a === b ? "KEEP NON-ZERO" : "SWAPPED",
                            badgeTone: "emerald", badgeIcon: "check",
                            actionLine: `swap(nums[${a}], nums[${b}]); writeIdx -> ${writeIdx}`,
                        }
                    )
                );
            } else {
                steps.push(
                    makeStep(
                        `readIdx = ${readIdx}: skip zero`,
                        `nums[${readIdx}] == 0, so leave writeIdx at ${writeIdx} and advance readIdx.`,
                        {
                            nums: [...nums], writeIdx, readIdx, swaps,
                            swapped: false, swapA: null, swapB: null, done: false,
                            badgeText: "SKIP ZERO", badgeTone: "brass", badgeIcon: null,
                            actionLine: `nums[${readIdx}] == 0 -> keep writeIdx = ${writeIdx}`,
                        }
                    )
                );
            }
        }

        steps.push(
            makeStep(
                "Complete: zeroes moved to end",
                `All ${writeIdx} non-zero elements stay in original order, followed by ${nums.length - writeIdx} zero(es).`,
                {
                    nums: [...nums], writeIdx, readIdx: null, swaps,
                    swapped: false, swapA: null, swapB: null, done: true,
                    badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                    actionLine: `Partition complete: [${nums.join(", ")}]`,
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result: nums, computationComplete: true });
        return steps;
    },
};
