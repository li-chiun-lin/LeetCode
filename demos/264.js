/**
 * Bespoke obsidian atelier SVG visualization for LeetCode #264: Ugly Number II.
 * Grounded strictly in `0/264. Ugly Number II.md`:
 *   Approach 1: 3-pointer DP (uglyNumbers, idx2, idx3, idx5, next2, next3, next5)
 *   Approach 2: Ordered set frontier (set<long long> candidates, current = *begin(candidates))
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
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function computeTileRects(count, cardY, maxCols = 10) {
    const cols = Math.min(maxCols, Math.max(count, 1));
    const rows = Math.ceil(count / cols);
    const gapX = cols <= 6 ? 18 : cols <= 8 ? 12 : 8;
    const gapY = 44;
    const tileW = Math.min(78, Math.floor((808 - (cols - 1) * gapX) / cols));
    const tileH = rows === 1 ? 52 : rows === 2 ? 44 : 38;
    const totalH = rows * tileH + (rows - 1) * gapY;
    const rects = [];
    for (let idx = 0; idx < count; idx += 1) {
        const r = Math.floor(idx / cols);
        const c = idx % cols;
        const rowCount = Math.min(cols, count - r * cols);
        const rowW = rowCount * tileW + (rowCount - 1) * gapX;
        const startX = (920 - rowW) / 2;
        const x = startX + c * (tileW + gapX);
        const y = cardY + 56 + r * (tileH + gapY);
        rects.push({ x, y, w: tileW, h: tileH, cx: x + tileW / 2, cy: y + tileH / 2, row: r });
    }
    return { rects, cardH: 88 + totalH };
}

function renderDpSvg(snap) {
    const {
        n,
        uglyNumbers,
        filledCount,
        idx2,
        idx3,
        idx5,
        next2,
        next3,
        next5,
        activeIdx,
        winners,
        done,
        badgeText,
        badgeTone,
        badgeIcon,
        actionText,
        actionColor,
    } = snap;

    const arrCardY = 60;
    const { rects, cardH: arrCardH } = computeTileRects(n, arrCardY, n <= 12 ? n : 10);
    const midY = arrCardY + arrCardH + 12;
    const midH = 148;
    const retY = midY + midH + 12;
    const totalH = retY + 66 + 18;

    const svg = createAtelierCanvas(920, totalH, `Ugly Number II DP state: ${badgeText}`);

    drawAtelierHeader(svg, {
        title: "264. Ugly Number II",
        subtitle: `|  n = ${n}  |  Three-pointer DP`,
        badgeText,
        badgeTone,
        badgeIcon,
    });

    // 1. DP Array Card
    drawCard(svg, 32, arrCardY, 856, arrCardH, done ? PALETTE.emerald : PALETTE.border, done ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: arrCardY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "uglyNumbers")
    );
    svg.appendChild(
        svgEl("text", { x: 156, y: arrCardY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" }, `(size = ${n}, filled = ${filledCount})`)
    );

    drawPill(svg, 668, arrCardY + 20, 76, 20, "idx2 (×2)", { fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 9.5 });
    drawPill(svg, 752, arrCardY + 20, 76, 20, "idx3 (×3)", { fill: PALETTE.tealBg, border: PALETTE.teal, fg: PALETTE.tealBright, fontFamily: FONT_MONO, fontSize: 9.5 });
    drawPill(svg, 836, arrCardY + 20, 76, 20, "idx5 (×5)", { fill: PALETTE.indigoBg, border: PALETTE.indigo, fg: PALETTE.indigo, fontFamily: FONT_MONO, fontSize: 9.5 });

    // Pointer badges stacked cleanly above each tile
    const ptrGroups = new Map();
    const addPtr = (idx, label, tone) => {
        if (!ptrGroups.has(idx)) ptrGroups.set(idx, []);
        ptrGroups.get(idx).push({ label, tone });
    };
    addPtr(idx2, "idx2", "brass");
    addPtr(idx3, "idx3", "teal");
    addPtr(idx5, "idx5", "indigo");

    for (let i = 0; i < n; i += 1) {
        const r = rects[i];
        const isFilled = i < filledCount;
        const isActive = activeIdx === i;
        const isAnswer = done && i === n - 1;

        let fill = PALETTE.cardInner;
        let border = PALETTE.border;
        let fg = PALETTE.textSubtle;
        let bw = 1.2;

        if (isAnswer) {
            svg.appendChild(svgEl("rect", { x: r.x - 4, y: r.y - 4, width: r.w + 8, height: r.h + 8, rx: 12, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4 }));
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.2;
        } else if (isActive) {
            svg.appendChild(svgEl("rect", { x: r.x - 3.5, y: r.y - 3.5, width: r.w + 7, height: r.h + 7, rx: 12, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 3.5 }));
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.1;
        } else if (isFilled) {
            fill = "#152131";
            border = PALETTE.borderStrong;
            fg = PALETTE.text;
            bw = 1.4;
        }

        drawCard(svg, r.x, r.y, r.w, r.h, border, bw, fill, 9);
        const text = isFilled ? String(uglyNumbers[i]) : "?";
        svg.appendChild(
            svgEl("text", { x: r.cx, y: r.cy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(text, r.w - 10, r.h >= 48 ? 16 : 13.5, 8.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, text)
        );
        svg.appendChild(
            svgEl("text", { x: r.cx, y: r.y + r.h + 12, fill: isAnswer ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, `[${i}]`)
        );

        const group = ptrGroups.get(i);
        if (group && group.length > 0) {
            const pW = group.length === 1 ? 40 : 28;
            const pGap = 2;
            const totalPW = group.length * pW + (group.length - 1) * pGap;
            const pStartX = r.cx - totalPW / 2;
            group.forEach((p, pi) => {
                const t = TONES[p.tone];
                const label = group.length === 1 ? p.label : p.label.replace("idx", "i");
                drawPill(svg, pStartX + pi * (pW + pGap) + pW / 2, r.y - 13, pW, 17, label, {
                    fill: t.fill, border: t.border, fg: t.fg, fontFamily: FONT_MONO, fontSize: group.length === 1 ? 9 : 8.5, fontWeight: 700,
                });
            });
        }
    }

    // 2. Candidate Comparison Card
    drawCard(svg, 32, midY, 856, midH, PALETTE.border, 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "CANDIDATE STREAMS  (min(next2, next3, next5))")
    );

    const cardSpecs = [
        { key: "next2", ptr: `uglyNumbers[${idx2}] × 2`, base: idx2, mult: 2, val: next2, tone: "brass", win: winners.includes(2) },
        { key: "next3", ptr: `uglyNumbers[${idx3}] × 3`, base: idx3, mult: 3, val: next3, tone: "teal", win: winners.includes(3) },
        { key: "next5", ptr: `uglyNumbers[${idx5}] × 5`, base: idx5, mult: 5, val: next5, tone: "indigo", win: winners.includes(5) },
    ];
    const cW = 258;
    const cH = 74;
    const cGap = 20;
    const cStartX = 52;
    const cY = midY + 38;

    cardSpecs.forEach((spec, sIdx) => {
        const x = cStartX + sIdx * (cW + cGap);
        const t = TONES[spec.tone];
        if (spec.win) {
            svg.appendChild(svgEl("rect", { x: x - 3, y: cY - 3, width: cW + 6, height: cH + 6, rx: 12, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 3.5 }));
        }
        drawCard(svg, x, cY, cW, cH, spec.win ? PALETTE.emerald : t.border, spec.win ? 2 : 1.3, spec.win ? PALETTE.emeraldBg : t.fill, 10);
        svg.appendChild(
            svgEl("text", { x: x + 16, y: cY + 21, fill: spec.win ? PALETTE.emerald : t.fg, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "dominant-baseline": "central" }, spec.key)
        );
        if (spec.win) {
            drawPill(svg, x + cW - 56, cY + 21, 90, 19, "MIN / ++", { fill: PALETTE.emeraldGlow, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 9.2, icon: "check", iconScale: 0.72 });
        }
        const expr = spec.val === null ? `${spec.ptr}` : `${uglyNumbers[spec.base]} × ${spec.mult} = ${spec.val}`;
        svg.appendChild(
            svgEl("text", { x: x + 16, y: cY + 50, fill: spec.win ? PALETTE.text : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(expr, cW - 32, 14.5, 10, true), "font-weight": 700, "dominant-baseline": "central" }, expr)
        );
    });

    svg.appendChild(
        svgEl("text", { x: 52, y: midY + 131, fill: actionColor, "font-family": FONT_MONO, "font-size": fitFontSize(actionText, 816, 11.5, 9, true), "dominant-baseline": "central" }, actionText)
    );

    // 3. Return Card
    const retCy = retY + 33;
    drawCard(svg, 32, retY, 856, 66, done ? PALETTE.emerald : PALETTE.border, done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 118, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "dominant-baseline": "central" }, `uglyNumbers[${n - 1}]`));

    if (done) {
        drawPill(svg, 340, retCy, 142, 36, String(uglyNumbers[n - 1]), {
            fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 18, fontWeight: 700, icon: "check",
        });
    } else {
        drawPill(svg, 340, retCy, 130, 34, "pending", {
            fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textSubtle, fontFamily: FONT_MONO, fontSize: 13, fontWeight: 600,
        });
    }
    svg.appendChild(
        svgEl("text", { x: 868, y: retCy, fill: done ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "end", "dominant-baseline": "central" }, "O(n) time  |  O(n) space")
    );

    return svg;
}

function renderSetSvg(snap) {
    const {
        n,
        remainingN,
        popped,
        current,
        inserted,
        duplicates,
        candidates,
        done,
        badgeText,
        badgeTone,
        badgeIcon,
        actionText,
        actionColor,
    } = snap;

    const totalH = 514;
    const svg = createAtelierCanvas(920, totalH, `Ugly Number II ordered set state: ${badgeText}`);

    drawAtelierHeader(svg, {
        title: "264. Ugly Number II",
        subtitle: `|  n = ${n}  |  Ordered set min-frontier`,
        badgeText,
        badgeTone,
        badgeIcon,
    });

    // 1. Popped / Extracted sequence card
    const popY = 60;
    const popH = 128;
    drawCard(svg, 32, popY, 856, popH, done ? PALETTE.emerald : PALETTE.border, done ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: popY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "EXTRACTED UGLY NUMBERS")
    );
    drawPill(svg, 814, popY + 20, 114, 22, `remaining = ${remainingN}`, {
        fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 10.5,
    });

    const maxPop = 12;
    const popOff = Math.max(0, popped.length - maxPop);
    const visPop = popped.slice(popOff);
    if (visPop.length === 0) {
        svg.appendChild(
            svgEl("text", { x: 460, y: popY + 74, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "text-anchor": "middle", "dominant-baseline": "central" }, "none extracted yet (minimum sits at *begin(candidates))")
        );
    } else {
        const pW = visPop.length <= 8 ? 72 : 56;
        const pGap = 10;
        const rowW = visPop.length * pW + (visPop.length - 1) * pGap;
        const startX = (920 - rowW) / 2;
        visPop.forEach((val, idx) => {
            const x = startX + idx * (pW + pGap);
            const y = popY + 50;
            const isAns = done && idx === visPop.length - 1;
            const isLatest = !done && idx === visPop.length - 1;
            drawCard(svg, x, y, pW, 44, isAns ? PALETTE.emerald : isLatest ? PALETTE.brass : PALETTE.borderStrong, isAns || isLatest ? 2 : 1.3, isAns ? PALETTE.emeraldBg : isLatest ? PALETTE.brassBg : PALETTE.cardInner, 8);
            svg.appendChild(
                svgEl("text", { x: x + pW / 2, y: y + 22, fill: isAns ? PALETTE.emerald : isLatest ? PALETTE.brassBright : PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(String(val), pW - 10, 14, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(val))
            );
            svg.appendChild(
                svgEl("text", { x: x + pW / 2, y: y + 57, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9, "text-anchor": "middle", "dominant-baseline": "central" }, `#${popOff + idx + 1}`)
            );
        });
    }

    // 2. Expansion Card + Ordered Set
    const midY = 202;
    const midH = 222;
    drawCard(svg, 32, midY, 856, midH, PALETTE.border, 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "candidates")
    );
    svg.appendChild(
        svgEl("text", { x: 148, y: midY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" }, "(set<long long>, sorted & deduplicated)")
    );
    drawPill(svg, 822, midY + 20, 96, 22, `size = ${candidates.length}`, {
        fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 10.5,
    });

    // Expansion mini-row showing current -> *2, *3, *5
    const expY = midY + 46;
    if (current !== null) {
        drawCard(svg, 52, expY, 152, 48, PALETTE.brass, 1.7, PALETTE.brassBg, 9);
        svg.appendChild(svgEl("text", { x: 128, y: expY + 16, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, "current (popped)"));
        svg.appendChild(svgEl("text", { x: 128, y: expY + 34, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 15, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(current)));

        [2, 3, 5].forEach((m, mi) => {
            const val = current * m;
            const isDup = duplicates.includes(val);
            const bx = 256 + mi * 212;
            const p0 = [206, expY + 24];
            const p2 = [bx - 4, expY + 24];
            if (mi === 0) {
                svg.appendChild(svgEl("line", { x1: p0[0], y1: p0[1], x2: p2[0], y2: p2[1], stroke: PALETTE.teal, "stroke-width": 1.8 }));
                drawArrowhead(svg, p0, p2, PALETTE.teal, 7, 4);
            }
            const label = isDup ? `${val} (dup)` : `${val} (new)`;
            drawCard(svg, bx, expY, 190, 48, isDup ? PALETTE.borderStrong : PALETTE.teal, isDup ? 1.2 : 1.5, isDup ? PALETTE.cardInner : PALETTE.tealBg, 9);
            svg.appendChild(svgEl("text", { x: bx + 95, y: expY + 15, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, `${current} × ${m}`));
            svg.appendChild(svgEl("text", { x: bx + 95, y: expY + 34, fill: isDup ? PALETTE.textSubtle : PALETTE.tealBright, "font-family": FONT_MONO, "font-size": fitFontSize(label, 170, 13.5, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, label));
        });
    } else {
        drawCard(svg, 52, expY, 816, 48, PALETTE.border, 1.2, PALETTE.cardInner, 9);
        svg.appendChild(
            svgEl("text", { x: 460, y: expY + 24, fill: done ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "text-anchor": "middle", "dominant-baseline": "central" }, done ? `Loop ended: *begin(candidates) = ${candidates[0]}` : "Seeded set with 1; ready to expand smallest element")
        );
    }

    // Sorted frontier chips
    const maxShown = 11;
    const shown = candidates.slice(0, maxShown);
    const sW = shown.length <= 8 ? 78 : 66;
    const sGap = 8;
    const rowY = midY + 120;
    const startX = 52;
    shown.forEach((val, idx) => {
        const x = startX + idx * (sW + sGap);
        const isFront = idx === 0;
        const isNew = inserted.includes(val);
        drawCard(svg, x, rowY, sW, 42, isFront ? (done ? PALETTE.emerald : PALETTE.brass) : isNew ? PALETTE.teal : PALETTE.borderStrong, isFront || isNew ? 1.8 : 1.2, isFront ? (done ? PALETTE.emeraldBg : PALETTE.brassBg) : isNew ? PALETTE.tealBg : PALETTE.cardInner, 8);
        svg.appendChild(svgEl("text", { x: x + sW / 2, y: rowY + 21, fill: isFront ? (done ? PALETTE.emerald : PALETTE.brassBright) : isNew ? PALETTE.tealBright : PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(String(val), sW - 10, 13.5, 8.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(val)));
        if (isFront) {
            svg.appendChild(svgEl("text", { x: x + sW / 2, y: rowY - 10, fill: done ? PALETTE.emerald : PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 9, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "begin()"));
        }
    });
    if (candidates.length > maxShown) {
        svg.appendChild(svgEl("text", { x: startX + maxShown * (sW + sGap) + 4, y: rowY + 21, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "dominant-baseline": "central" }, `…+${candidates.length - maxShown}`));
    }

    svg.appendChild(
        svgEl("text", { x: 52, y: midY + 196, fill: actionColor, "font-family": FONT_MONO, "font-size": fitFontSize(actionText, 816, 11.5, 9, true), "dominant-baseline": "central" }, actionText)
    );

    // 3. Return Card
    const retY = 438;
    const retCy = retY + 32;
    drawCard(svg, 32, retY, 856, 62, done ? PALETTE.emerald : PALETTE.border, done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 118, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "dominant-baseline": "central" }, "*begin(candidates)"));
    if (done) {
        drawPill(svg, 368, retCy, 142, 34, String(candidates[0]), {
            fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 18, fontWeight: 700, icon: "check",
        });
    } else {
        drawPill(svg, 368, retCy, 130, 32, "pending", {
            fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textSubtle, fontFamily: FONT_MONO, fontSize: 13, fontWeight: 600,
        });
    }
    svg.appendChild(
        svgEl("text", { x: 868, y: retCy, fill: done ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "end", "dominant-baseline": "central" }, "O(n log n) time  |  O(n) space")
    );

    return svg;
}

function makeCustomStep(title, note, vars, renderFn) {
    return {
        title,
        note,
        vars,
        views: [{ type: "custom", frameless: true, render(host) { host.appendChild(renderFn()); } }],
    };
}

function traceDp(input) {
    const n = input?.n;
    if (!Number.isInteger(n) || n < 1 || n > 30) {
        throw new Error("n must be an integer between 1 and 30.");
    }

    const uglyNumbers = new Array(n).fill(null);
    uglyNumbers[0] = 1;
    let idx2 = 0;
    let idx3 = 0;
    let idx5 = 0;
    let next2 = 0;
    let next3 = 0;
    let next5 = 0;
    const steps = [];

    steps.push(
        makeCustomStep(
            "Initialize uglyNumbers[0] = 1",
            "Set `uglyNumbers[0] = 1` and point `idx2`, `idx3`, and `idx5` to index `0`.",
            { n, idx2, idx3, idx5 },
            () => renderDpSvg({
                n, uglyNumbers: [...uglyNumbers], filledCount: 1,
                idx2, idx3, idx5, next2: null, next3: null, next5: null,
                activeIdx: 0, winners: [], done: n === 1,
                badgeText: n === 1 ? "COMPLETE" : "INIT",
                badgeTone: n === 1 ? "emerald" : "neutral",
                badgeIcon: n === 1 ? "check" : null,
                actionText: n === 1 ? "n == 1 -> return uglyNumbers[0] = 1" : "Ready: compute next2, next3, next5 for i = 1",
                actionColor: n === 1 ? PALETTE.emerald : PALETTE.textMuted,
            })
        )
    );

    for (let i = 1; i < n; i += 1) {
        next2 = uglyNumbers[idx2] * 2;
        next3 = uglyNumbers[idx3] * 3;
        next5 = uglyNumbers[idx5] * 5;
        const chosen = Math.min(next2, next3, next5);
        uglyNumbers[i] = chosen;

        const prevIdx2 = idx2;
        const prevIdx3 = idx3;
        const prevIdx5 = idx5;
        const winners = [];
        if (chosen === next2) { idx2 += 1; winners.push(2); }
        if (chosen === next3) { idx3 += 1; winners.push(3); }
        if (chosen === next5) { idx5 += 1; winners.push(5); }

        const tieNote = winners.length > 1 ? ` (tie broken by advancing ${winners.map((w) => `idx${w}`).join(" & ")})` : "";

        steps.push(
            makeCustomStep(
                `i = ${i}: uglyNumbers[${i}] = ${chosen}`,
                `\`min(${next2}, ${next3}, ${next5}) = ${chosen}\`. Advance ${winners.map((w) => `idx${w}`).join(", ")}${tieNote}.`,
                { i, next2, next3, next5, chosen, idx2, idx3, idx5 },
                () => renderDpSvg({
                    n, uglyNumbers: [...uglyNumbers], filledCount: i + 1,
                    idx2: prevIdx2, idx3: prevIdx3, idx5: prevIdx5,
                    next2, next3, next5, activeIdx: i, winners,
                    done: false,
                    badgeText: winners.length > 1 ? "TIE ADVANCE" : `SET [${i}]`,
                    badgeTone: winners.length > 1 ? "teal" : "brass",
                    badgeIcon: "right",
                    actionText: `uglyNumbers[${i}] = ${chosen};  advanced: ${winners.map((w) => `idx${w} -> ${w === 2 ? idx2 : w === 3 ? idx3 : idx5}`).join(", ")}`,
                    actionColor: PALETTE.tealBright,
                })
            )
        );
    }

    if (n > 1) {
        steps.push(
            makeCustomStep(
                `Return uglyNumbers[${n - 1}] = ${uglyNumbers[n - 1]}`,
                `Finished all ${n} entries; the ${n}-th ugly number is \`${uglyNumbers[n - 1]}\`.`,
                { n, result: uglyNumbers[n - 1] },
                () => renderDpSvg({
                    n, uglyNumbers: [...uglyNumbers], filledCount: n,
                    idx2, idx3, idx5, next2: null, next3: null, next5: null, activeIdx: n - 1, winners: [],
                    done: true,
                    badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                    actionText: `return uglyNumbers[${n - 1}] = ${uglyNumbers[n - 1]};`,
                    actionColor: PALETTE.emerald,
                })
            )
        );
    }

    Object.assign(steps[steps.length - 1], { result: uglyNumbers[n - 1], computationComplete: true });
    return steps;
}

function traceSet(input) {
    const n = input?.n;
    if (!Number.isInteger(n) || n < 1 || n > 30) {
        throw new Error("n must be an integer between 1 and 30.");
    }

    const candidates = new Set([1]);
    const sorted = () => [...candidates].sort((a, b) => a - b);
    const popped = [];
    let remaining = n;
    const steps = [];

    steps.push(
        makeCustomStep(
            "Insert seed value 1",
            "Initialize `set<long long> candidates` with `1`. Repeat `n - 1` times to reach the `n`-th smallest value.",
            { n, remaining, minVal: 1 },
            () => renderSetSvg({
                n, remainingN: remaining, popped: [], current: null,
                inserted: [1], duplicates: [], candidates: sorted(),
                done: n === 1,
                badgeText: n === 1 ? "COMPLETE" : "INIT",
                badgeTone: n === 1 ? "emerald" : "neutral",
                badgeIcon: n === 1 ? "check" : null,
                actionText: "candidates.insert(1);",
                actionColor: PALETTE.textMuted,
            })
        )
    );

    while (remaining - 1 > 0) {
        remaining -= 1;
        const ordered = sorted();
        const current = ordered[0];
        popped.push(current);

        const inserted = [];
        const duplicates = [];
        for (const mult of [2, 3, 5]) {
            const val = current * mult;
            if (candidates.has(val)) duplicates.push(val);
            else {
                candidates.add(val);
                inserted.push(val);
            }
        }
        candidates.delete(current);

        const nextMin = sorted()[0];
        steps.push(
            makeCustomStep(
                `Expand ${current}: insert ${current * 2}, ${current * 3}, ${current * 5}`,
                `Erased \`${current}\` from \`candidates\`; ${inserted.length} new value${inserted.length === 1 ? "" : "s"} added, ${duplicates.length} duplicate${duplicates.length === 1 ? "" : "s"} ignored.`,
                { current, remaining, inserted: inserted.join(","), nextMin },
                () => renderSetSvg({
                    n, remainingN: remaining, popped: [...popped], current,
                    inserted: [...inserted], duplicates: [...duplicates], candidates: sorted(),
                    done: false,
                    badgeText: `POP ${current}`, badgeTone: "brass", badgeIcon: "right",
                    actionText: `erased ${current} | new: [${inserted.join(", ") || "none"}] | dup: [${duplicates.join(", ") || "none"}]`,
                    actionColor: PALETTE.tealBright,
                })
            )
        );
    }

    const answer = sorted()[0];
    if (n > 1) {
        popped.push(answer);
        steps.push(
            makeCustomStep(
                `Return *begin(candidates) = ${answer}`,
                `After \`n - 1 = ${n - 1}\` expansions, the smallest value left in \`candidates\` is \`${answer}\`.`,
                { n, result: answer },
                () => renderSetSvg({
                    n, remainingN: 0, popped: [...popped], current: null,
                    inserted: [], duplicates: [], candidates: sorted(),
                    done: true,
                    badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                    actionText: `return *begin(candidates) = ${answer};`,
                    actionColor: PALETTE.emerald,
                })
            )
        );
    }

    Object.assign(steps[steps.length - 1], { result: answer, computationComplete: true });
    return steps;
}

export default {
    id: 264,
    title: "264. Ugly Number II",
    subtitle: "Generates ugly numbers in sorted order using either three-pointer DP or an ordered `set<long long>` min-frontier.",
    stageOnly: true,
    presets: [
        { name: "Example 1 (n = 10)", input: { n: 10 } },
        { name: "Example 2 (n = 1)", input: { n: 1 } },
        { name: "Ties Showcase (n = 15)", input: { n: 15 } },
        { name: "Larger (n = 20)", input: { n: 20 } },
    ],
    fields: [
        {
            key: "n",
            label: "n (1..30)",
            type: "number",
            min: 1,
            max: 30,
            placeholder: "10",
        },
    ],
    randomInput() {
        return { n: 4 + Math.floor(Math.random() * 17) };
    },
    approaches: [
        {
            name: "Approach 1: 3-Pointer DP",
            subtitle: "Tracks `idx2`, `idx3`, and `idx5` into `uglyNumbers`, taking `min(next2, next3, next5)` and advancing all ties.",
            code: [
                "int nthUglyNumber(int n) {",
                "    vector<int> uglyNumbers(n);",
                "    int idx2 = 0, idx3 = 0, idx5 = 0;",
                "    int next2 = 0, next3 = 0, next5 = 0;",
                "    uglyNumbers[0] = 1;",
                "",
                "    for (int i = 1; i < n; ++i) {",
                "        next2 = uglyNumbers[idx2] * 2;",
                "        next3 = uglyNumbers[idx3] * 3;",
                "        next5 = uglyNumbers[idx5] * 5;",
                "        uglyNumbers[i] = min(next2, min(next3, next5));",
                "        if (uglyNumbers[i] == next2) ++idx2;",
                "        if (uglyNumbers[i] == next3) ++idx3;",
                "        if (uglyNumbers[i] == next5) ++idx5;",
                "    }",
                "    return uglyNumbers[n - 1];",
                "}",
            ],
            trace: traceDp,
        },
        {
            name: "Approach 2: Ordered Set Frontier",
            subtitle: "Expands `*begin(candidates)` into multiples by `2`, `3`, and `5`, automatically deduplicating with `set<long long>`.",
            code: [
                "int nthUglyNumber(int n) {",
                "    set<long long> candidates;",
                "    candidates.insert(1);",
                "",
                "    while (--n) {",
                "        auto current = *begin(candidates);",
                "        candidates.insert(current * 2);",
                "        candidates.insert(current * 3);",
                "        candidates.insert(current * 5);",
                "        candidates.erase(current);",
                "    }",
                "    return *begin(candidates);",
                "}",
            ],
            trace: traceSet,
        },
    ],
};
