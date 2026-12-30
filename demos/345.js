/**
 * Interactive atelier SVG stage for LeetCode #345: Reverse Vowels of a String.
 * Grounded strictly in `0/345. Reverse Vowels of a String.md`:
 *   - isVowel(char c) checks a, e, i, o, u (both cases)
 *   - while (left < right):
 *       if (!isVowel(s[left])) ++left;
 *       else if (!isVowel(s[right])) --right;
 *       else swap(s[left++], s[right--]);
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

const VOWELS = new Set(["a", "e", "i", "o", "u", "A", "E", "I", "O", "U"]);

function isVowel(ch) {
    return VOWELS.has(ch);
}

function displayChar(ch) {
    return ch === " " ? "\u2423" : ch;
}

function computeCharLayout(n, cardY) {
    if (n <= 12) {
        const gap = n <= 6 ? 18 : n <= 9 ? 11 : 7;
        const tileW = Math.min(78, Math.floor((808 - (n - 1) * gap) / n));
        const tileH = n <= 8 ? 58 : 52;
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

function renderReverseVowelsSvg(snap) {
    const { chars, left, right } = snap;
    const n = chars.length;

    const arrCardY = 58;
    const { tiles, dyArr, twoRows, idxOffsetY } = computeCharLayout(n, arrCardY);
    const arrCardH = 180 + dyArr;
    const midY = arrCardY + arrCardH + 12;
    const midH = 204;
    const retY = midY + midH + 12;
    const totalH = retY + 66 + 22;

    const svg = createAtelierCanvas(920, totalH, `Reverse Vowels state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "345. Reverse Vowels",
        subtitle: `|  n = ${n}  |  Skip non-vowels, swap vowel pairs`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Top Card: String s with vowel markers
    drawCard(svg, 32, arrCardY, 856, arrCardH);
    svg.appendChild(
        svgEl("text", { x: 52, y: arrCardY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 15, "font-weight": 700, "dominant-baseline": "central" }, "s")
    );
    svg.appendChild(
        svgEl("text", { x: 70, y: arrCardY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" }, "dot = vowel (a,e,i,o,u)")
    );
    drawPill(svg, 800, arrCardY + 20, 134, 24, `vowel swaps: ${snap.swapsDone}`, {
        fill: PALETTE.cardInner, border: snap.phase === "done" ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.phase === "done" ? PALETTE.emerald : PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 10.5, fontWeight: 600,
    });

    for (let idx = 0; idx < n; idx += 1) {
        const t = tiles[idx];
        const ch = chars[idx];
        const chIsVowel = isVowel(ch);
        const isLeft = snap.showPointers && idx === left;
        const isRight = snap.showPointers && idx === right;
        const isSwappedPair = snap.swapPair && (idx === snap.swapPair[0] || idx === snap.swapPair[1]);
        const isLocked = snap.lockedVowels.has(idx);
        const isSkipped = snap.skippedSet.has(idx);

        let fill = chIsVowel ? PALETTE.indigoBg : PALETTE.cardInner;
        let border = chIsVowel ? PALETTE.indigo : PALETTE.borderStrong;
        let fg = chIsVowel ? PALETTE.indigo : PALETTE.textMuted;
        let bw = 1.25;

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
            const c = snap.phase === "skip-left" ? PALETTE.crimson : PALETTE.teal;
            const bg = snap.phase === "skip-left" ? PALETTE.crimsonBg : PALETTE.tealBg;
            const f = snap.phase === "skip-left" ? PALETTE.crimsonBright : PALETTE.tealBright;
            svg.appendChild(svgEl("rect", { x: t.x - 3, y: t.y - 3, width: t.w + 6, height: t.h + 6, rx: 11, fill: "none", stroke: snap.phase === "skip-left" ? PALETTE.crimsonGlow : PALETTE.tealGlow, "stroke-width": 3 }));
            fill = bg;
            border = c;
            fg = f;
            bw = 2.0;
        } else if (isRight) {
            const c = snap.phase === "skip-right" ? PALETTE.crimson : PALETTE.brass;
            const bg = snap.phase === "skip-right" ? PALETTE.crimsonBg : PALETTE.brassBg;
            const f = snap.phase === "skip-right" ? PALETTE.crimsonBright : PALETTE.brassBright;
            svg.appendChild(svgEl("rect", { x: t.x - 3, y: t.y - 3, width: t.w + 6, height: t.h + 6, rx: 11, fill: "none", stroke: snap.phase === "skip-right" ? PALETTE.crimsonGlow : PALETTE.brassGlow, "stroke-width": 3 }));
            fill = bg;
            border = c;
            fg = f;
            bw = 2.0;
        } else if (isLocked) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 1.5;
        } else if (isSkipped) {
            fill = PALETTE.bg;
            border = PALETTE.border;
            fg = PALETTE.textSubtle;
            bw = 1.1;
        }

        svg.appendChild(svgEl("rect", { x: t.x, y: t.y, width: t.w, height: t.h, rx: twoRows ? 7 : 10, fill, stroke: border, "stroke-width": bw }));

        svg.appendChild(
            svgEl("text", {
                x: t.cx,
                y: t.cy,
                fill: fg,
                "font-family": FONT_MONO,
                "font-size": twoRows ? 16 : n <= 8 ? 22 : 18,
                "font-weight": 700,
                "text-anchor": "middle",
                "dominant-baseline": "central",
            }, displayChar(ch))
        );

        if (chIsVowel) {
            svg.appendChild(svgEl("circle", { cx: t.cx, cy: t.y + t.h - (twoRows ? 6 : 8), r: twoRows ? 2.4 : 3.0, fill: isLocked || (isSwappedPair && snap.phase === "swapped") ? PALETTE.emerald : PALETTE.indigo }));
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

    if (snap.showPointers && left >= 0 && left < n && right >= 0 && right < n) {
        const tl = tiles[left];
        const tr = tiles[right];
        if (left === right) {
            drawPill(svg, tl.cx, tl.y + tl.h + idxOffsetY + 21, 96, 19, `L = R = ${left}`, {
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

    // Middle Left Card: 3-Branch Decision
    drawCard(svg, 32, midY, 434, midH, PALETTE.border, 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "WHILE (left < right) BRANCHES")
    );

    const branches = [
        { id: "skip-left", code: "if (!isVowel(s[left]))  ++left;", tone: "crimson" },
        { id: "skip-right", code: "else if (!isVowel(s[right]))  --right;", tone: "crimson" },
        { id: "swapped", code: "else  swap(s[left++], s[right--]);", tone: "emerald" },
    ];
    branches.forEach((b, i) => {
        const by = midY + 42 + i * 44;
        const active = snap.branch === b.id;
        const c = b.tone === "emerald" ? PALETTE.emerald : PALETTE.crimson;
        const bg = b.tone === "emerald" ? PALETTE.emeraldBg : PALETTE.crimsonBg;
        const fg = b.tone === "emerald" ? PALETTE.emerald : PALETTE.crimsonBright;
        drawCard(svg, 50, by, 398, 36, active ? c : PALETTE.border, active ? 1.8 : 1.1, active ? bg : PALETTE.cardInner, 8);
        svg.appendChild(
            svgEl("text", { x: 66, y: by + 18, fill: active ? fg : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(b.code, 314, 11.5, 9, true), "font-weight": active ? 700 : 400, "dominant-baseline": "central" }, b.code)
        );
        if (active) {
            drawPill(svg, 408, by + 18, 66, 20, "ACTIVE", { fill: b.tone === "emerald" ? PALETTE.emeraldGlow : PALETTE.crimsonGlow, border: c, fg, fontSize: 8.8 });
        }
    });

    svg.appendChild(
        svgEl("text", { x: 52, y: midY + 186, fill: snap.actionColor, "font-family": FONT_MONO, "font-size": fitFontSize(snap.actionText, 394, 11, 8.8, true), "dominant-baseline": "central" }, snap.actionText)
    );

    // Middle Right Card: Vowel Predicate Check
    drawCard(svg, 484, midY, 404, midH, PALETTE.border, 1.4);
    svg.appendChild(
        svgEl("text", { x: 504, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "isVowel CHECK")
    );
    drawPill(svg, 816, midY + 20, 108, 22, `gap: ${Math.max(0, right - left)}`, {
        fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 10.5, fontWeight: 600,
    });

    const leftCh = snap.probeL !== null ? snap.probeL : left < n ? chars[left] : null;
    const rightCh = snap.probeR !== null ? snap.probeR : right >= 0 ? chars[right] : null;
    const lVowel = leftCh !== null ? isVowel(leftCh) : false;
    const rVowel = rightCh !== null ? isVowel(rightCh) : false;

    const lBoxX = 504;
    const rBoxX = 696;
    const boxY = midY + 42;
    drawCard(svg, lBoxX, boxY, 172, 108, lVowel ? PALETTE.emerald : PALETTE.borderStrong, lVowel ? 1.6 : 1.2, lVowel ? PALETTE.emeraldBg : PALETTE.cardInner, 10);
    svg.appendChild(svgEl("text", { x: lBoxX + 86, y: boxY + 20, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 10.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `left = ${snap.swapPair ? snap.swapPair[0] : left}`));
    svg.appendChild(svgEl("text", { x: lBoxX + 86, y: boxY + 54, fill: lVowel ? PALETTE.emerald : PALETTE.text, "font-family": FONT_MONO, "font-size": 24, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, leftCh !== null ? `'${displayChar(leftCh)}'` : "-"));
    drawPill(svg, lBoxX + 86, boxY + 86, 128, 22, leftCh !== null ? (lVowel ? "vowel: true" : "vowel: false") : "idle", {
        fill: leftCh !== null ? (lVowel ? PALETTE.emeraldGlow : PALETTE.crimsonBg) : PALETTE.card,
        border: leftCh !== null ? (lVowel ? PALETTE.emerald : PALETTE.crimson) : PALETTE.border,
        fg: leftCh !== null ? (lVowel ? PALETTE.emerald : PALETTE.crimsonBright) : PALETTE.textSubtle,
        icon: leftCh !== null ? (lVowel ? "check" : "cross") : null,
        iconScale: 0.78,
        fontFamily: FONT_MONO,
        fontSize: 9.8,
    });

    drawCard(svg, rBoxX, boxY, 172, 108, rVowel ? PALETTE.emerald : PALETTE.borderStrong, rVowel ? 1.6 : 1.2, rVowel ? PALETTE.emeraldBg : PALETTE.cardInner, 10);
    svg.appendChild(svgEl("text", { x: rBoxX + 86, y: boxY + 20, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 10.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `right = ${snap.swapPair ? snap.swapPair[1] : right}`));
    svg.appendChild(svgEl("text", { x: rBoxX + 86, y: boxY + 54, fill: rVowel ? PALETTE.emerald : PALETTE.text, "font-family": FONT_MONO, "font-size": 24, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, rightCh !== null ? `'${displayChar(rightCh)}'` : "-"));
    drawPill(svg, rBoxX + 86, boxY + 86, 128, 22, rightCh !== null ? (rVowel ? "vowel: true" : "vowel: false") : "idle", {
        fill: rightCh !== null ? (rVowel ? PALETTE.emeraldGlow : PALETTE.crimsonBg) : PALETTE.card,
        border: rightCh !== null ? (rVowel ? PALETTE.emerald : PALETTE.crimson) : PALETTE.border,
        fg: rightCh !== null ? (rVowel ? PALETTE.emerald : PALETTE.crimsonBright) : PALETTE.textSubtle,
        icon: rightCh !== null ? (rVowel ? "check" : "cross") : null,
        iconScale: 0.78,
        fontFamily: FONT_MONO,
        fontSize: 9.8,
    });

    svg.appendChild(
        svgEl("text", { x: 686, y: midY + 178, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, "vowels swapped: " + (snap.swapLog.length ? snap.swapLog.slice(-4).join("  |  ") : "none yet"))
    );

    // Bottom Card: Return Value
    const retCy = retY + 33;
    drawCard(svg, 32, retY, 856, 66, snap.phase === "done" ? PALETTE.emerald : PALETTE.border, snap.phase === "done" ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN s"));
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
        svgEl("text", { x: 868, y: retCy, fill: snap.phase === "done" ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "end", "dominant-baseline": "central" }, "O(n) time  |  O(1) aux space")
    );

    // Top-layer vowel swap arc
    if (snap.phase === "swapped" && snap.swapPair) {
        const [a, b] = snap.swapPair;
        const ta = tiles[a];
        const tb = tiles[b];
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
        g.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 7, "stroke-linecap": "round" }));
        g.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.emerald, "stroke-width": 2.4, "stroke-linecap": "round" }));
        drawArrowhead(g, quadBezierPoint(p0, p1, p2, 0.84), p2, PALETTE.emerald, 8, 4.4);
        drawArrowhead(g, quadBezierPoint(p0, p1, p2, 0.16), p0, PALETTE.emerald, 8, 4.4);
        const apex = quadBezierPoint(p0, p1, p2, 0.5);
        const lbl = `'${snap.probeL}' <-> '${snap.probeR}'`;
        const w = Math.max(96, Math.ceil(estTextWidth(lbl, 10.5, true) + 22));
        drawPill(g, Math.max(96 + w / 2, Math.min(824 - w / 2, apex[0])), apex[1], w, 21, lbl, {
            fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 10.5, fontWeight: 700,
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
                    host.appendChild(renderReverseVowelsSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 345,
    title: "345. Reverse Vowels — Two-Pointer Filter",
    subtitle: "Skips non-vowels from both ends using `isVowel` and swaps matching vowel pairs in-place.",
    stageOnly: true,
    presets: [
        { name: "Example 1 (IceCreAm)", input: { s: "IceCreAm" } },
        { name: "Example 2 (leetcode)", input: { s: "leetcode" } },
        { name: "Classic (hello)", input: { s: "hello" } },
        { name: "Mixed Case Pair (aA)", input: { s: "aA" } },
    ],
    fields: [
        {
            key: "s",
            label: "s (string, 1 to 28 characters)",
            type: "text",
            placeholder: "IceCreAm",
        },
    ],
    code: [
        "bool isVowel(char c) {",
        "    return c == 'a' || c == 'e' || c == 'i' || c == 'o' || c == 'u'",
        "        || c == 'A' || c == 'E' || c == 'I' || c == 'O' || c == 'U';",
        "}",
        "string reverseVowels(string s) {",
        "    int left = 0, right = static_cast<int>(s.length()) - 1;",
        "    while (left < right) {",
        "        if (!isVowel(s[left])) ++left;",
        "        else if (!isVowel(s[right])) --right;",
        "        else swap(s[left++], s[right--]);",
        "    }",
        "    return s;",
        "}",
    ],
    randomInput() {
        const words = ["Programming", "EducAtion", "Aurelia", "Algorithm", "Atelier", "Obsidian", "Sequence", "Unique", "Harmony", "Voyage"];
        return { s: words[Math.floor(Math.random() * words.length)] };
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
        const lockedVowels = new Set();
        const skippedSet = new Set();
        const swapLog = [];
        const steps = [];
        let left = 0;
        let right = chars.length - 1;
        let swapsDone = 0;

        steps.push(
            makeStep(
                `Initialize left = ${left}, right = ${right}`,
                `Scan inward on "${raw}", skipping non-vowels until both pointers sit on vowels.`,
                {
                    chars: [...chars], left, right, showPointers: true,
                    badgeText: "INITIALIZE", badgeTone: "neutral", badgeIcon: null,
                    phase: "init", branch: null, swapPair: null, probeL: null, probeR: null,
                    lockedVowels: new Set(lockedVowels), skippedSet: new Set(skippedSet), swapLog: [...swapLog], swapsDone,
                    actionText: "Rule: skip non-vowels, swap vowel pairs", actionColor: PALETTE.textMuted,
                }
            )
        );

        while (left < right) {
            const cl = chars[left];
            const cr = chars[right];
            if (!isVowel(cl)) {
                skippedSet.add(left);
                steps.push(
                    makeStep(
                        `Skip s[${left}] = '${displayChar(cl)}' (++left)`,
                        `'${displayChar(cl)}' is not a vowel, so advance left from ${left} to ${left + 1}.`,
                        {
                            chars: [...chars], left, right, showPointers: true,
                            badgeText: "SKIP LEFT", badgeTone: "crimson", badgeIcon: "right",
                            phase: "skip-left", branch: "skip-left", swapPair: null, probeL: cl, probeR: cr,
                            lockedVowels: new Set(lockedVowels), skippedSet: new Set(skippedSet), swapLog: [...swapLog], swapsDone,
                            actionText: `!isVowel('${displayChar(cl)}') -> ++left (now ${left + 1})`, actionColor: PALETTE.crimsonBright,
                        }
                    )
                );
                left += 1;
            } else if (!isVowel(cr)) {
                skippedSet.add(right);
                steps.push(
                    makeStep(
                        `Skip s[${right}] = '${displayChar(cr)}' (--right)`,
                        `s[${left}] ('${cl}') is a vowel, but s[${right}] ('${displayChar(cr)}') is not; decrement right.`,
                        {
                            chars: [...chars], left, right, showPointers: true,
                            badgeText: "SKIP RIGHT", badgeTone: "crimson", badgeIcon: "left",
                            phase: "skip-right", branch: "skip-right", swapPair: null, probeL: cl, probeR: cr,
                            lockedVowels: new Set(lockedVowels), skippedSet: new Set(skippedSet), swapLog: [...swapLog], swapsDone,
                            actionText: `!isVowel('${displayChar(cr)}') -> --right (now ${right - 1})`, actionColor: PALETTE.crimsonBright,
                        }
                    )
                );
                right -= 1;
            } else {
                chars[left] = cr;
                chars[right] = cl;
                lockedVowels.add(left);
                lockedVowels.add(right);
                swapsDone += 1;
                swapLog.push(`${cl}<->${cr}`);
                steps.push(
                    makeStep(
                        `Swap vowels s[${left}] ('${cl}') <-> s[${right}] ('${cr}')`,
                        `Both ends rest on vowels; swap and step both pointers inward.`,
                        {
                            chars: [...chars], left, right, showPointers: true,
                            badgeText: `SWAP #${swapsDone}`, badgeTone: "emerald", badgeIcon: "check",
                            phase: "swapped", branch: "swapped", swapPair: [left, right], probeL: cl, probeR: cr,
                            lockedVowels: new Set(lockedVowels), skippedSet: new Set(skippedSet), swapLog: [...swapLog], swapsDone,
                            actionText: `Swapped '${cl}' <-> '${cr}' -> left=${left + 1}, right=${right - 1}`, actionColor: PALETTE.emerald,
                        }
                    )
                );
                left += 1;
                right -= 1;
            }
        }

        steps.push(
            makeStep(
                `Return "${chars.join("")}"`,
                `Finished with left = ${left} >= right = ${right} after ${swapsDone} vowel swap${swapsDone === 1 ? "" : "s"}.`,
                {
                    chars: [...chars], left, right, showPointers: left === right,
                    badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                    phase: "done", branch: null, swapPair: null, probeL: null, probeR: null,
                    lockedVowels: new Set(lockedVowels), skippedSet: new Set(skippedSet), swapLog: [...swapLog], swapsDone,
                    actionText: `Terminated: left (${left}) >= right (${right})`, actionColor: PALETTE.emerald,
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result: chars.join(""), computationComplete: true });
        return steps;
    },
};
