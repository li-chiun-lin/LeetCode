/**
 * Interactive atelier SVG stage for LeetCode #344: Reverse String.
 * Grounded strictly in `0/344. Reverse String.md`:
 *   - for (int left = 0, right = static_cast<int>(s.size()) - 1; left < right; ++left, --right)
 *   -     swap(s[left], s[right]);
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
    drawVectorIcon,
    estTextWidth,
    fitFontSize,
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

function computeCharLayout(n, cardY) {
    if (n <= 12) {
        const gap = n <= 6 ? 20 : n <= 9 ? 12 : 8;
        const tileW = Math.min(82, Math.floor((808 - (n - 1) * gap) / n));
        const tileH = n <= 6 ? 62 : 56;
        const totalW = n * tileW + (n - 1) * gap;
        const startX = (920 - totalW) / 2;
        const y0 = cardY + 86;
        const tiles = Array.from({ length: n }, (_, idx) => {
            const x = startX + idx * (tileW + gap);
            return { x, y: y0, w: tileW, h: tileH, cx: x + tileW / 2, cy: y0 + tileH / 2, row: 0 };
        });
        return { tiles, dyArr: 14, twoRows: false, idxOffsetY: 16 };
    }

    const perRow = Math.ceil(n / 2);
    const gap = 6;
    const tileW = Math.min(54, Math.floor((812 - (perRow - 1) * gap) / perRow));
    const tileH = 44;
    const rowGap = 62;
    const tiles = [];
    for (let r = 0; r < 2; r += 1) {
        const startIdx = r * perRow;
        const endIdx = Math.min(n, startIdx + perRow);
        const count = endIdx - startIdx;
        const totalW = count * tileW + (count - 1) * gap;
        const startX = (920 - totalW) / 2;
        const y0 = cardY + 82 + r * (tileH + rowGap);
        for (let idx = startIdx; idx < endIdx; idx += 1) {
            const x = startX + (idx - startIdx) * (tileW + gap);
            tiles.push({ x, y: y0, w: tileW, h: tileH, cx: x + tileW / 2, cy: y0 + tileH / 2, row: r });
        }
    }
    return { tiles, dyArr: 118, twoRows: true, idxOffsetY: 13 };
}

function windowLog(entries, maxRows = 5) {
    if (entries.length <= maxRows) {
        return { rows: entries.map((e) => ({ kind: "entry", ...e })), hiddenBefore: 0 };
    }
    const hiddenBefore = entries.length - (maxRows - 1);
    return {
        rows: [
            { kind: "ellipsis", text: `... ${hiddenBefore} earlier ${hiddenBefore === 1 ? "swap" : "swaps"} ...` },
            ...entries.slice(-(maxRows - 1)).map((e) => ({ kind: "entry", ...e })),
        ],
        hiddenBefore,
    };
}

function displayChar(ch) {
    return ch === " " ? "\u2423" : ch;
}

function renderReverseStringSvg(snap) {
    const { chars, left, right, original } = snap;
    const n = chars.length;
    const totalSwaps = Math.floor(n / 2);

    const arrCardY = 58;
    const { tiles, dyArr, twoRows, idxOffsetY } = computeCharLayout(n, arrCardY);
    const arrCardH = 176 + dyArr;

    const midY = arrCardY + arrCardH + 12;
    const midH = 204;
    const retY = midY + midH + 12;
    const totalH = retY + 66 + 22;

    const svg = createAtelierCanvas(920, totalH, `Reverse String state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "344. Reverse String",
        subtitle: `|  n = ${n}  |  Two-pointer in-place swap`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Top Card: Character Array s
    drawCard(svg, 32, arrCardY, 856, arrCardH);
    svg.appendChild(
        svgEl("text", { x: 52, y: arrCardY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 15, "font-weight": 700, "dominant-baseline": "central" }, "s")
    );
    svg.appendChild(
        svgEl("text", { x: 70, y: arrCardY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 12, "dominant-baseline": "central" }, `(vector<char>, size = ${n})`)
    );
    drawPill(svg, 800, arrCardY + 20, 134, 24, `swaps: ${snap.swapsDone} / ${totalSwaps}`, {
        fill: PALETTE.cardInner,
        border: snap.phase === "done" ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.phase === "done" ? PALETTE.emerald : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 11,
        fontWeight: 600,
    });

    const isSwapPhase = snap.phase === "swapped" || snap.phase === "compare";
    for (let idx = 0; idx < n; idx += 1) {
        const t = tiles[idx];
        const ch = chars[idx];
        const isLeft = snap.showPointers && idx === left;
        const isRight = snap.showPointers && idx === right;
        const isSwappedPair = snap.swapPair && (idx === snap.swapPair[0] || idx === snap.swapPair[1]);
        const isLocked = snap.lockedSet.has(idx);
        const isCenterDone = snap.phase === "done" && n % 2 === 1 && idx === Math.floor(n / 2);

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = ch === " " ? PALETTE.textSubtle : PALETTE.text;
        let bw = 1.3;

        if (isSwappedPair && snap.phase === "swapped") {
            svg.appendChild(svgEl("rect", { x: t.x - 4, y: t.y - 4, width: t.w + 8, height: t.h + 8, rx: 12, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 3.8 }));
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.2;
        } else if (isLeft && isRight) {
            fill = PALETTE.indigoBg;
            border = PALETTE.indigo;
            fg = PALETTE.indigo;
            bw = 2.0;
        } else if (isLeft) {
            svg.appendChild(svgEl("rect", { x: t.x - 3, y: t.y - 3, width: t.w + 6, height: t.h + 6, rx: 11, fill: "none", stroke: PALETTE.tealGlow, "stroke-width": 3 }));
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
            bw = 2.0;
        } else if (isRight) {
            svg.appendChild(svgEl("rect", { x: t.x - 3, y: t.y - 3, width: t.w + 6, height: t.h + 6, rx: 11, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 3 }));
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            bw = 2.0;
        } else if (isLocked) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 1.4;
        } else if (isCenterDone) {
            fill = PALETTE.indigoBg;
            border = PALETTE.indigo;
            fg = PALETTE.indigo;
            bw = 1.5;
        }

        svg.appendChild(svgEl("rect", { x: t.x, y: t.y, width: t.w, height: t.h, rx: twoRows ? 7 : 10, fill, stroke: border, "stroke-width": bw }));

        const glyph = displayChar(ch);
        svg.appendChild(
            svgEl("text", {
                x: t.cx,
                y: t.cy,
                fill: fg,
                "font-family": FONT_MONO,
                "font-size": twoRows ? 16 : n <= 6 ? 24 : 20,
                "font-weight": 700,
                "text-anchor": "middle",
                "dominant-baseline": "central",
            }, glyph)
        );

        if (isLocked && !(isSwappedPair && snap.phase === "swapped")) {
            svg.appendChild(svgEl("circle", { cx: t.x + t.w - (twoRows ? 6 : 9), cy: t.y + (twoRows ? 6 : 9), r: twoRows ? 2.5 : 3.2, fill: PALETTE.emerald }));
        }

        svg.appendChild(
            svgEl("text", {
                x: t.cx,
                y: t.y + t.h + idxOffsetY,
                fill: isLeft ? PALETTE.tealBright : isRight ? PALETTE.brassBright : isLocked ? PALETTE.emerald : PALETTE.textSubtle,
                "font-family": FONT_MONO,
                "font-size": twoRows ? 9.5 : 10.5,
                "text-anchor": "middle",
                "dominant-baseline": "central",
            }, `${idx}`)
        );
    }

    // Pointer pills positioned cleanly without overlapping swap arcs
    if (snap.showPointers && left >= 0 && left < n && right >= 0 && right < n) {
        const tl = tiles[left];
        const tr = tiles[right];
        if (left === right) {
            drawPill(svg, tl.cx, tl.y + tl.h + idxOffsetY + 21, 98, 19, `L = R = ${left}`, {
                fill: PALETTE.indigoBg, border: PALETTE.indigo, fg: PALETTE.indigo, fontFamily: FONT_MONO, fontSize: 10,
            });
        } else {
            drawPill(svg, tl.cx, tl.y + tl.h + idxOffsetY + 21, twoRows ? 54 : 74, 19, twoRows ? `L=${left}` : `left=${left}`, {
                fill: PALETTE.tealBg, border: PALETTE.teal, fg: PALETTE.tealBright, fontFamily: FONT_MONO, fontSize: 10,
            });
            drawPill(svg, tr.cx, tr.y + tr.h + idxOffsetY + 21, twoRows ? 54 : 80, 19, twoRows ? `R=${right}` : `right=${right}`, {
                fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 10,
            });
        }
    }

    // Middle Left Card: Loop Condition & Active Swap
    const leftCardBorder = snap.phase === "swapped" || snap.phase === "done" ? PALETTE.emerald : snap.phase === "compare" ? PALETTE.brass : PALETTE.border;
    drawCard(svg, 32, midY, 412, midH, leftCardBorder, snap.phase === "swapped" ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "LOOP INVARIANT & STEP")
    );

    const condMet = left < right;
    drawCard(svg, 50, midY + 40, 376, 38, condMet ? PALETTE.teal : PALETTE.emerald, 1.3, PALETTE.cardInner, 8);
    const condTxt = `left (${left}) < right (${right})`;
    svg.appendChild(svgEl("text", { x: 66, y: midY + 59, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 12.5, "dominant-baseline": "central" }, condTxt));
    drawPill(svg, 360, midY + 59, 98, 22, condMet ? "TRUE" : "STOP", {
        fill: condMet ? PALETTE.tealBg : PALETTE.emeraldBg,
        border: condMet ? PALETTE.teal : PALETTE.emerald,
        fg: condMet ? PALETTE.tealBright : PALETTE.emerald,
        icon: condMet ? "check" : "cross",
        iconScale: 0.78,
        fontSize: 9.8,
    });

    const boxY = midY + 90;
    const activeLVal = snap.swapPair ? displayChar(snap.beforeL) : left < n ? displayChar(chars[left]) : "-";
    const activeRVal = snap.swapPair ? displayChar(snap.beforeR) : right >= 0 ? displayChar(chars[right]) : "-";
    drawCard(svg, 50, boxY, 156, 48, PALETTE.teal, 1.3, PALETTE.tealBg, 9);
    svg.appendChild(svgEl("text", { x: 128, y: boxY + 15, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, `s[${snap.swapPair ? snap.swapPair[0] : left}]`));
    svg.appendChild(svgEl("text", { x: 128, y: boxY + 34, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 17, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `'${activeLVal}'`));

    drawVectorIcon(svg, 238, boxY + 24, snap.phase === "swapped" ? "check" : "right", snap.phase === "swapped" ? PALETTE.emerald : PALETTE.textMuted, 1.05);

    drawCard(svg, 270, boxY, 156, 48, PALETTE.brass, 1.3, PALETTE.brassBg, 9);
    svg.appendChild(svgEl("text", { x: 348, y: boxY + 15, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, `s[${snap.swapPair ? snap.swapPair[1] : right}]`));
    svg.appendChild(svgEl("text", { x: 348, y: boxY + 34, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 17, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `'${activeRVal}'`));

    svg.appendChild(
        svgEl("text", { x: 52, y: midY + 166, fill: snap.actionColor, "font-family": FONT_MONO, "font-size": fitFontSize(snap.actionText, 374, 11.5, 9, true), "dominant-baseline": "central" }, snap.actionText)
    );
    svg.appendChild(
        svgEl("text", { x: 52, y: midY + 186, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" }, `++left, --right  |  original: "${original.slice(0, 20)}${original.length > 20 ? "..." : ""}"`)
    );

    // Middle Right Card: Swap History & Progress
    drawCard(svg, 468, midY, 420, midH, PALETTE.border, 1.4);
    svg.appendChild(
        svgEl("text", { x: 488, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "IN-PLACE SWAP LOG")
    );
    drawPill(svg, 818, midY + 20, 102, 22, `${snap.swapsDone} / ${totalSwaps} pairs`, {
        fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 10, fontWeight: 600,
    });

    // Progress bar
    const barX = 488;
    const barY = midY + 38;
    const barW = 380;
    const ratio = totalSwaps === 0 ? 1 : snap.swapsDone / totalSwaps;
    svg.appendChild(svgEl("rect", { x: barX, y: barY, width: barW, height: 8, rx: 4, fill: PALETTE.cardInner, stroke: PALETTE.border, "stroke-width": 1 }));
    if (ratio > 0) {
        svg.appendChild(svgEl("rect", { x: barX, y: barY, width: Math.max(8, barW * ratio), height: 8, rx: 4, fill: ratio >= 1 ? PALETTE.emerald : PALETTE.teal }));
    }

    const logWin = windowLog(snap.swapLog, 5);
    const slotY0 = midY + 56;
    const slotH = 24;
    const slotPitch = 28;
    for (let i = 0; i < 5; i += 1) {
        const sy = slotY0 + i * slotPitch;
        const scy = sy + slotH / 2;
        if (i < logWin.rows.length) {
            const row = logWin.rows[i];
            if (row.kind === "ellipsis") {
                svg.appendChild(svgEl("rect", { x: 488, y: sy, width: 380, height: slotH, rx: 6, fill: PALETTE.cardInner, stroke: PALETTE.border, "stroke-width": 1, "stroke-dasharray": "4 3" }));
                svg.appendChild(svgEl("text", { x: 678, y: scy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, row.text));
            } else {
                const isLatest = row.stepNum === snap.swapsDone && snap.phase === "swapped";
                drawCard(svg, 488, sy, 380, slotH, isLatest ? PALETTE.emerald : PALETTE.borderStrong, isLatest ? 1.5 : 1.1, isLatest ? PALETTE.emeraldBg : PALETTE.cardInner, 6);
                const label = `#${row.stepNum}:  s[${row.l}] '${displayChar(row.a)}' <-> s[${row.r}] '${displayChar(row.b)}'`;
                svg.appendChild(svgEl("text", { x: 504, y: scy, fill: isLatest ? PALETTE.emerald : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(label, 290, 11, 8.8, true), "dominant-baseline": "central" }, label));
                svg.appendChild(svgEl("text", { x: 856, y: scy, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "end", "dominant-baseline": "central" }, "done"));
            }
        } else {
            drawCard(svg, 488, sy, 380, slotH, PALETTE.border, 1, PALETTE.cardInner, 6);
            const emptyTxt = snap.swapLog.length === 0 && i === 0 ? "no swaps yet" : "--";
            svg.appendChild(svgEl("text", { x: 678, y: scy, fill: snap.swapLog.length === 0 && i === 0 ? PALETTE.textSubtle : PALETTE.borderStrong, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, emptyTxt));
        }
    }

    // Bottom Card: Output state
    const retCy = retY + 33;
    drawCard(svg, 32, retY, 856, 66, snap.phase === "done" ? PALETTE.emerald : PALETTE.border, snap.phase === "done" ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "IN-PLACE s"));
    const curStr = `"${chars.join("")}"`;
    const pillW = Math.max(150, Math.min(430, Math.ceil(estTextWidth(curStr, 15, true) + 46)));
    drawPill(svg, 156 + pillW / 2, retCy, pillW, 36, curStr, {
        fill: snap.phase === "done" ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: snap.phase === "done" ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.phase === "done" ? PALETTE.emerald : PALETTE.text,
        fontFamily: FONT_MONO,
        fontSize: fitFontSize(curStr, pillW - 40, 15, 10, true),
        fontWeight: 700,
        icon: snap.phase === "done" ? "check" : null,
        iconScale: 0.9,
    });
    svg.appendChild(
        svgEl("text", { x: 868, y: retCy, fill: snap.phase === "done" ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "end", "dominant-baseline": "central" }, snap.phase === "done" ? "Reversed in O(n) time, O(1) space" : "O(n) time  |  O(1) extra space")
    );

    // Top-layer swap arc
    if (isSwapPhase && snap.swapPair) {
        const [a, b] = snap.swapPair;
        const ta = tiles[a];
        const tb = tiles[b];
        const color = snap.phase === "swapped" ? PALETTE.emerald : PALETTE.brass;
        const glow = snap.phase === "swapped" ? PALETTE.emeraldGlow : PALETTE.brassGlow;
        const bg = snap.phase === "swapped" ? PALETTE.emeraldBg : PALETTE.brassBg;
        const fg = snap.phase === "swapped" ? PALETTE.emerald : PALETTE.brassBright;
        const g = svgEl("g");

        let p0;
        let p1;
        let p2;
        if (ta.row === tb.row) {
            p0 = [ta.cx, ta.y - 3];
            p2 = [tb.cx, tb.y - 3];
            p1 = [(p0[0] + p2[0]) / 2, ta.row === 0 ? arrCardY + 32 : ta.y - 34];
        } else {
            p0 = [ta.cx, ta.y + ta.h + 2];
            p2 = [tb.cx, tb.y - 2];
            p1 = [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2];
        }
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        g.appendChild(svgEl("path", { d, fill: "none", stroke: glow, "stroke-width": 7, "stroke-linecap": "round" }));
        g.appendChild(svgEl("path", { d, fill: "none", stroke: color, "stroke-width": 2.4, "stroke-linecap": "round", "stroke-dasharray": snap.phase === "compare" ? "6 4" : null }));
        drawArrowhead(g, quadBezierPoint(p0, p1, p2, 0.84), p2, color, 8, 4.4);
        drawArrowhead(g, quadBezierPoint(p0, p1, p2, 0.16), p0, color, 8, 4.4);

        const apex = quadBezierPoint(p0, p1, p2, 0.5);
        const arcLabel = snap.phase === "swapped" ? `swapped s[${a}] <-> s[${b}]` : `swap(s[${a}], s[${b}])`;
        const arcW = Math.max(114, Math.ceil(estTextWidth(arcLabel, 10.5, true) + 22));
        drawPill(g, Math.max(100 + arcW / 2, Math.min(820 - arcW / 2, apex[0])), apex[1], arcW, 21, arcLabel, {
            fill: bg, border: color, fg, fontFamily: FONT_MONO, fontSize: 10.5, fontWeight: 700,
        });
        svg.appendChild(g);
    }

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
                    host.appendChild(renderReverseStringSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 344,
    title: "344. Reverse String — Converging Two Pointers",
    subtitle: "Swaps `s[left]` and `s[right]` in-place while moving both pointers inward in $O(1)$ extra space.",
    stageOnly: true,
    presets: [
        { name: "Odd Length (hello)", input: { s: "hello" } },
        { name: "Mixed Case (Hannah)", input: { s: "Hannah" } },
        { name: "Seven Chars (atelier)", input: { s: "atelier" } },
        { name: "Minimal Even (abcd)", input: { s: "abcd" } },
    ],
    fields: [
        {
            key: "s",
            label: "s (string, 1 to 28 characters)",
            type: "text",
            placeholder: "hello",
        },
    ],
    code: [
        "void reverseString(vector<char>& s) {",
        "    for (int left = 0, right = static_cast<int>(s.size()) - 1; left < right; ++left, --right)",
        "        swap(s[left], s[right]);",
        "}",
    ],
    randomInput() {
        const pool = ["obsidian", "pointer", "mirror", "algorithm", "brass", "emerald", "vector", "string", "reverse", "loop", "symmetry", "index"];
        return { s: pool[Math.floor(Math.random() * pool.length)] };
    },
    trace(input) {
        const raw = typeof input?.s === "string" ? input.s : "";
        if (raw.length < 1) {
            throw new Error("s must contain at least 1 character.");
        }
        if (raw.length > 28) {
            throw new Error("Please enter at most 28 characters for clear visualization.");
        }

        const chars = raw.split("");
        const locked = new Set();
        const swapLog = [];
        const steps = [];
        let left = 0;
        let right = chars.length - 1;

        steps.push(
            makeStep(
                `Initialize left = ${left}, right = ${right}`,
                `Start with pointers at both ends of "${raw}" (size ${chars.length}).`,
                {
                    chars: [...chars], original: raw, left, right, showPointers: true,
                    badgeText: "INITIALIZE", badgeTone: "neutral", badgeIcon: null,
                    phase: "init", swapPair: null, beforeL: null, beforeR: null,
                    lockedSet: new Set(locked), swapLog: [...swapLog], swapsDone: 0,
                    actionText: `Rule: while (left < right) swap(s[left], s[right])`,
                    actionColor: PALETTE.textMuted,
                }
            )
        );

        let swapsDone = 0;
        while (left < right) {
            const a = chars[left];
            const b = chars[right];

            steps.push(
                makeStep(
                    `Prepare swap: s[${left}] ('${a}') <-> s[${right}] ('${b}')`,
                    `Since left (${left}) < right (${right}), swap the outer pair.`,
                    {
                        chars: [...chars], original: raw, left, right, showPointers: true,
                        badgeText: "SWAP READY", badgeTone: "brass", badgeIcon: null,
                        phase: "compare", swapPair: [left, right], beforeL: a, beforeR: b,
                        lockedSet: new Set(locked), swapLog: [...swapLog], swapsDone,
                        actionText: `Next: swap(s[${left}], s[${right}])`,
                        actionColor: PALETTE.brassBright,
                    }
                )
            );

            chars[left] = b;
            chars[right] = a;
            locked.add(left);
            locked.add(right);
            swapsDone += 1;
            swapLog.push({ stepNum: swapsDone, l: left, r: right, a, b });

            steps.push(
                makeStep(
                    `Swapped s[${left}] and s[${right}] -> "${chars.join("")}"`,
                    `Positions ${left} and ${right} are now in final mirrored place.`,
                    {
                        chars: [...chars], original: raw, left, right, showPointers: true,
                        badgeText: `SWAP #${swapsDone}`, badgeTone: "emerald", badgeIcon: "check",
                        phase: "swapped", swapPair: [left, right], beforeL: a, beforeR: b,
                        lockedSet: new Set(locked), swapLog: [...swapLog], swapsDone,
                        actionText: `Swapped '${a}' <-> '${b}' (lock ${left}, ${right})`,
                        actionColor: PALETTE.emerald,
                    }
                )
            );

            left += 1;
            right -= 1;
        }

        steps.push(
            makeStep(
                `Done: "${chars.join("")}"`,
                `Loop ended with left = ${left} >= right = ${right} after ${swapsDone} swaps.`,
                {
                    chars: [...chars], original: raw, left, right, showPointers: left === right,
                    badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                    phase: "done", swapPair: null, beforeL: null, beforeR: null,
                    lockedSet: new Set(locked), swapLog: [...swapLog], swapsDone,
                    actionText: `Terminated: left (${left}) >= right (${right})`,
                    actionColor: PALETTE.emerald,
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result: chars, computationComplete: true });
        return steps;
    },
};
