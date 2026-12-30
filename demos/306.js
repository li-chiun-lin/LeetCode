/**
 * Interactive obsidian atelier SVG visualization for LeetCode #306: Additive Number.
 * Grounded strictly in `0/306. Additive Number.md`:
 *   - Outer loops enumerate initial triple (j, k, l) with i = -1
 *   - dfs(s, i, j, k, l) checks leading zeros on num1, num2, num3
 *   - Right-to-left digit addition with pointers p1 = j, p2 = k, p3 = l and carry
 *   - Exact match when i == p1 && j == p2 && k == p3 && carry == 0
 *   - If l == n - 1 return true, else recurse for m in [l + 1, n - 1]
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    TONES,
    createAtelierCanvas,
    drawAtelierHeader,
    drawCard,
    drawPill,
    drawVectorIcon,
    estTextWidth,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

const MAX_STEPS = 180;
const W = 920;

function computeDigitLayout(n, cardY) {
    const padX = 56;
    const availW = W - padX * 2;
    if (n <= 14) {
        const gap = n <= 8 ? 14 : 8;
        const tileW = Math.min(64, Math.floor((availW - (n - 1) * gap) / n));
        const tileH = 54;
        const totalW = n * tileW + (n - 1) * gap;
        const startX = (W - totalW) / 2;
        const y0 = cardY + 56;
        const tiles = Array.from({ length: n }, (_, idx) => {
            const x = startX + idx * (tileW + gap);
            return { x, y: y0, w: tileW, h: tileH, cx: x + tileW / 2, cy: y0 + tileH / 2, row: 0 };
        });
        return { tiles, cardH: 146, twoRows: false };
    }

    const perRow = Math.ceil(n / 2);
    const gap = 6;
    const tileW = Math.min(48, Math.floor((availW - (perRow - 1) * gap) / perRow));
    const tileH = 42;
    const rowGap = 34;
    const tiles = [];
    for (let r = 0; r < 2; r += 1) {
        const start = r * perRow;
        const end = Math.min(n, start + perRow);
        const count = end - start;
        const totalW = count * tileW + (count - 1) * gap;
        const startX = (W - totalW) / 2;
        const y0 = cardY + 50 + r * (tileH + rowGap);
        for (let idx = start; idx < end; idx += 1) {
            const x = startX + (idx - start) * (tileW + gap);
            tiles.push({ x, y: y0, w: tileW, h: tileH, cx: x + tileW / 2, cy: y0 + tileH / 2, row: r });
        }
    }
    return { tiles, cardH: 146 + 66, twoRows: true };
}

function drawSliceBracket(svg, tiles, start, end, color, label, twoRows) {
    if (start > end || start < 0 || end >= tiles.length) return;
    const first = tiles[start];
    const last = tiles[end];
    if (first.row !== last.row) {
        // Draw separate lightweight bar per row when a slice wraps across two rows
        const row0End = tiles.findLastIndex((t) => t.row === first.row);
        drawSliceBracket(svg, tiles, start, row0End, color, label, twoRows);
        drawSliceBracket(svg, tiles, row0End + 1, end, color, "", twoRows);
        return;
    }
    const y = first.y - 12;
    const x1 = first.x + 2;
    const x2 = last.x + last.w - 2;
    svg.appendChild(
        svgEl("path", {
            d: `M ${x1} ${y + 6} L ${x1} ${y} L ${x2} ${y} L ${x2} ${y + 6}`,
            fill: "none",
            stroke: color,
            "stroke-width": 1.8,
            "stroke-linecap": "round",
            "stroke-linejoin": "round",
        })
    );
    if (label) {
        const pillW = Math.max(46, Math.ceil(estTextWidth(label, 9.5, true) + 14));
        drawPill(svg, (x1 + x2) / 2, y - 10, pillW, 17, label, {
            fill: PALETTE.card,
            border: color,
            fg: color,
            fontFamily: FONT_MONO,
            fontSize: 9.5,
            fontWeight: 700,
            strokeWidth: 1.1,
        });
    }
}

function renderAdditiveSvg(snap) {
    const s = snap.num;
    const n = s.length;

    const topY = 58;
    const { tiles, cardH: topH, twoRows } = computeDigitLayout(n, topY);
    const midY = topY + topH + 14;
    const midH = 196;
    const botY = midY + midH + 14;
    const botH = 68;
    const totalH = botY + botH + 22;

    const svg = createAtelierCanvas(W, totalH, `Additive Number state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "306. Additive Number",
        subtitle: `|  "${s}"  |  dfs(s, i, j, k, l)`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 1. Top card: digit string ribbon with num1 / num2 / num3 slices
    drawCard(svg, 32, topY, W - 64, topH);
    svg.appendChild(
        svgEl("text", { x: 52, y: topY + 18, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "num")
    );
    svg.appendChild(
        svgEl("text", { x: 90, y: topY + 18, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" }, `(n = ${n})`)
    );

    const hasSlice = snap.j !== null && snap.k !== null && snap.l !== null;
    const slice1 = hasSlice ? [snap.i + 1, snap.j] : null;
    const slice2 = hasSlice ? [snap.j + 1, snap.k] : null;
    const slice3 = hasSlice ? [snap.k + 1, snap.l] : null;

    if (hasSlice) {
        const idxSummary = `i=${snap.i}  j=${snap.j}  k=${snap.k}  l=${snap.l}`;
        const pillW = Math.max(170, Math.ceil(estTextWidth(idxSummary, 11, true) + 24));
        drawPill(svg, W - 52 - pillW / 2, topY + 18, pillW, 22, idxSummary, {
            fill: PALETTE.cardInner,
            border: PALETTE.borderStrong,
            fg: PALETTE.textMuted,
            fontFamily: FONT_MONO,
            fontSize: 11,
            fontWeight: 600,
        });
    }

    const s3Tone = snap.status === "match" || snap.status === "found" ? TONES.emerald : snap.status === "fail" ? TONES.crimson : TONES.indigo;

    for (let idx = 0; idx < n; idx += 1) {
        const t = tiles[idx];
        const ch = s[idx];
        const in1 = slice1 && idx >= slice1[0] && idx <= slice1[1];
        const in2 = slice2 && idx >= slice2[0] && idx <= slice2[1];
        const in3 = slice3 && idx >= slice3[0] && idx <= slice3[1];
        const isChain = snap.chainEnd !== null && idx <= snap.chainEnd && !in1 && !in2 && !in3;

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.25;

        if (snap.status === "found" && (in1 || in2 || in3 || isChain)) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 1.8;
        } else if (in1) {
            fill = PALETTE.brassBg;
            border = snap.badSlice === 1 ? PALETTE.crimson : PALETTE.brass;
            fg = snap.badSlice === 1 ? PALETTE.crimsonBright : PALETTE.brassBright;
            bw = 1.8;
        } else if (in2) {
            fill = PALETTE.tealBg;
            border = snap.badSlice === 2 ? PALETTE.crimson : PALETTE.teal;
            fg = snap.badSlice === 2 ? PALETTE.crimsonBright : PALETTE.tealBright;
            bw = 1.8;
        } else if (in3) {
            fill = s3Tone.fill;
            border = snap.badSlice === 3 ? PALETTE.crimson : s3Tone.border;
            fg = snap.badSlice === 3 ? PALETTE.crimsonBright : s3Tone.fg;
            bw = 1.8;
        } else if (isChain) {
            fill = PALETTE.indigoBg;
            border = PALETTE.borderStrong;
            fg = PALETTE.textMuted;
        }

        const isPtr = idx === snap.p1 || idx === snap.p2 || idx === snap.p3;
        if (isPtr) {
            svg.appendChild(svgEl("rect", { x: t.x - 3, y: t.y - 3, width: t.w + 6, height: t.h + 6, rx: 10, fill: "none", stroke: border, "stroke-width": 2.4, opacity: 0.7 }));
        }

        svg.appendChild(svgEl("rect", { x: t.x, y: t.y, width: t.w, height: t.h, rx: twoRows ? 7 : 9, fill, stroke: border, "stroke-width": bw }));
        svg.appendChild(
            svgEl("text", { x: t.cx, y: t.cy, fill: fg, "font-family": FONT_MONO, "font-size": twoRows ? 15 : 20, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, ch)
        );
        svg.appendChild(
            svgEl("text", { x: t.cx, y: t.y + t.h + 12, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, String(idx))
        );

        // Pointer markers under active p1, p2, p3
        const ptrTags = [];
        if (idx === snap.p1 && snap.p1 > snap.i) ptrTags.push({ txt: "p1", col: PALETTE.brassBright });
        if (idx === snap.p2 && snap.p2 > snap.j) ptrTags.push({ txt: "p2", col: PALETTE.tealBright });
        if (idx === snap.p3 && snap.p3 > snap.k) ptrTags.push({ txt: "p3", col: s3Tone.fg });
        if (ptrTags.length > 0) {
            const label = ptrTags.map((p) => p.txt).join("/");
            const col = ptrTags[0].col;
            svg.appendChild(
                svgEl("text", { x: t.cx, y: t.y + t.h + 25, fill: col, "font-family": FONT_MONO, "font-size": 9.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, label)
            );
        }
    }

    if (hasSlice && !twoRows) {
        drawSliceBracket(svg, tiles, slice1[0], slice1[1], snap.badSlice === 1 ? PALETTE.crimson : PALETTE.brass, "num1", twoRows);
        drawSliceBracket(svg, tiles, slice2[0], slice2[1], snap.badSlice === 2 ? PALETTE.crimson : PALETTE.teal, "num2", twoRows);
        drawSliceBracket(svg, tiles, slice3[0], slice3[1], snap.badSlice === 3 ? PALETTE.crimson : s3Tone.border, "num3", twoRows);
    }

    // 2. Middle Left: Right-to-left digit addition panel
    const leftW = 468;
    const eqBorder = snap.status === "match" || snap.status === "found" ? PALETTE.emerald : snap.status === "fail" ? PALETTE.crimson : PALETTE.border;
    drawCard(svg, 32, midY, leftW, midH, eqBorder, snap.status === "fail" || snap.status === "match" || snap.status === "found" ? 1.8 : 1.4);

    svg.appendChild(
        svgEl("text", { x: 52, y: midY + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "DIGIT-BY-DIGIT ADDITION")
    );

    const n1Str = hasSlice ? s.slice(slice1[0], slice1[1] + 1) : "-";
    const n2Str = hasSlice ? s.slice(slice2[0], slice2[1] + 1) : "-";
    const n3Str = hasSlice ? s.slice(slice3[0], slice3[1] + 1) : "-";

    const eqCardY = midY + 38;
    drawCard(svg, 50, eqCardY, leftW - 36, 44, PALETTE.border, 1.2, PALETTE.cardInner, 8);
    const eqText = hasSlice ? `${n1Str} + ${n2Str}  ?=  ${n3Str}` : "Pick initial slices (j, k, l)";
    const eqEl = svgEl("text", {
        x: 50 + (leftW - 36) / 2,
        y: eqCardY + 22,
        "font-family": FONT_MONO,
        "font-size": fitFontSize(eqText, leftW - 58, 16, 10, true),
        "font-weight": 700,
        "text-anchor": "middle",
        "dominant-baseline": "central",
    });
    if (hasSlice) {
        eqEl.appendChild(svgEl("tspan", { fill: snap.badSlice === 1 ? PALETTE.crimsonBright : PALETTE.brassBright }, n1Str));
        eqEl.appendChild(svgEl("tspan", { fill: PALETTE.textSubtle }, "  +  "));
        eqEl.appendChild(svgEl("tspan", { fill: snap.badSlice === 2 ? PALETTE.crimsonBright : PALETTE.tealBright }, n2Str));
        eqEl.appendChild(svgEl("tspan", { fill: PALETTE.textSubtle }, "  ?=  "));
        eqEl.appendChild(svgEl("tspan", { fill: snap.badSlice === 3 ? PALETTE.crimsonBright : s3Tone.fg }, n3Str));
    } else {
        eqEl.setAttribute("fill", PALETTE.textSubtle);
        eqEl.textContent = eqText;
    }
    svg.appendChild(eqEl);

    // Addition step breakdown box
    const calcY = midY + 94;
    drawCard(svg, 50, calcY, leftW - 36, 60, PALETTE.border, 1.2, PALETTE.cardInner, 8);
    if (snap.digitCheck) {
        const { d1, d2, carryIn, rawSum, digitSum, carryOut, targetDigit, ok } = snap.digitCheck;
        const line1 = `d1=${d1}  +  d2=${d2}  +  carry=${carryIn}  =  ${rawSum}`;
        svg.appendChild(
            svgEl("text", { x: 68, y: calcY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(line1, leftW - 72, 12.5, 9.5, true), "font-weight": 600, "dominant-baseline": "central" }, line1)
        );
        const line2 = `digitSum=${digitSum}  vs  s[${snap.digitCheck.p3Idx}]=${targetDigit}   |   carry -> ${carryOut}`;
        svg.appendChild(
            svgEl("text", { x: 68, y: calcY + 42, fill: ok ? PALETTE.emerald : PALETTE.crimsonBright, "font-family": FONT_MONO, "font-size": fitFontSize(line2, leftW - 140, 11.5, 8.8, true), "font-weight": 600, "dominant-baseline": "central" }, line2)
        );
        drawPill(svg, 50 + leftW - 36 - 42, calcY + 42, 66, 20, ok ? "OK" : "FAIL", {
            fill: ok ? PALETTE.emeraldBg : PALETTE.crimsonBg,
            border: ok ? PALETTE.emerald : PALETTE.crimson,
            fg: ok ? PALETTE.emerald : PALETTE.crimsonBright,
            icon: ok ? "check" : "cross",
            iconScale: 0.72,
            fontSize: 9.5,
        });
    } else {
        svg.appendChild(
            svgEl("text", { x: 50 + (leftW - 36) / 2, y: calcY + 30, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" }, snap.calcPlaceholder || "Waiting for leading-zero check")
        );
    }

    svg.appendChild(
        svgEl("text", { x: 52, y: midY + 174, fill: snap.detailColor || PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(snap.detailText || "", leftW - 40, 11, 8.6, true), "dominant-baseline": "central" }, snap.detailText || "")
    );

    // 3. Middle Right: Active sequence chain & recursion depth
    const rightX = 32 + leftW + 16;
    const rightW = W - 32 - rightX;
    drawCard(svg, rightX, midY, rightW, midH);
    svg.appendChild(
        svgEl("text", { x: rightX + 18, y: midY + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "ACTIVE CHAIN (DEPTH)")
    );
    drawPill(svg, rightX + rightW - 56, midY + 19, 82, 20, `depth = ${snap.depth}`, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10,
        fontWeight: 600,
    });

    const chainY = midY + 42;
    const chain = snap.chain || [];
    if (chain.length === 0) {
        drawCard(svg, rightX + 18, chainY, rightW - 36, 108, PALETTE.border, 1.1, PALETTE.cardInner, 8);
        svg.appendChild(
            svgEl("text", { x: rightX + rightW / 2, y: chainY + 54, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" }, "No triple checked yet")
        );
    } else {
        const visibleChain = chain.slice(-6);
        const slotH = 22;
        const slotGap = 4;
        const startOffset = chain.length > 6 ? 1 : 0;
        if (startOffset) {
            svg.appendChild(
                svgEl("text", { x: rightX + rightW / 2, y: chainY + 4, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, `... ${chain.length - 6} earlier ...`)
            );
        }
        visibleChain.forEach((eq, idx) => {
            const ry = chainY + (startOffset ? 14 : 0) + idx * (slotH + slotGap);
            const isLast = idx === visibleChain.length - 1;
            const tone = eq.state === "ok" ? TONES.emerald : eq.state === "fail" ? TONES.crimson : TONES.indigo;
            drawCard(svg, rightX + 18, ry, rightW - 36, slotH, isLast ? tone.border : PALETTE.border, isLast ? 1.4 : 1.0, isLast ? tone.fill : PALETTE.cardInner, 6);
            svg.appendChild(
                svgEl("text", { x: rightX + 30, y: ry + slotH / 2, fill: isLast ? tone.fg : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(eq.label, rightW - 86, 10.8, 8.2, true), "font-weight": isLast ? 700 : 500, "dominant-baseline": "central" }, eq.label)
            );
            drawVectorIcon(svg, rightX + rightW - 32, ry + slotH / 2, eq.state === "ok" ? "check" : eq.state === "fail" ? "cross" : "right", isLast ? tone.fg : PALETTE.textSubtle, 0.72);
        });
    }

    svg.appendChild(
        svgEl("text", { x: rightX + 18, y: midY + 174, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" }, `checks: ${snap.checks}   |   l = ${snap.l ?? "-"} / ${n - 1}`)
    );

    // 4. Bottom return bar
    const retCy = botY + botH / 2;
    const retOutline = snap.result === true ? PALETTE.emerald : snap.result === false ? PALETTE.crimson : PALETTE.border;
    drawCard(svg, 32, botY, W - 64, botH, retOutline, snap.result !== null ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN")
    );
    svg.appendChild(
        svgEl("text", { x: 118, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(`isAdditiveNumber("${s}")`, 240, 12, 9, true), "dominant-baseline": "central" }, `isAdditiveNumber("${s}")`)
    );

    if (snap.result === true) {
        drawPill(svg, 460, retCy, 126, 36, "true", { fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 17, fontWeight: 700, icon: "check", strokeWidth: 1.6 });
    } else if (snap.result === false) {
        drawPill(svg, 460, retCy, 126, 36, "false", { fill: PALETTE.crimsonBg, border: PALETTE.crimson, fg: PALETTE.crimsonBright, fontFamily: FONT_MONO, fontSize: 17, fontWeight: 700, icon: "cross", strokeWidth: 1.6 });
    } else {
        drawPill(svg, 460, retCy, 126, 36, "searching", { fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textSubtle, fontFamily: FONT_MONO, fontSize: 13, fontWeight: 600 });
    }

    svg.appendChild(
        svgEl("text", { x: W - 52, y: retCy, fill: snap.returnRightColor || PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(snap.returnRight || "", 310, 11.5, 8.8, true), "text-anchor": "end", "dominant-baseline": "central" }, snap.returnRight || "")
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
                    host.appendChild(renderAdditiveSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 306,
    title: "306. Additive Number — Slicing & Backtracking",
    subtitle: "Enumerates initial triples `(j, k, l)` and verifies `num1 + num2 == num3` right-to-left without integer overflow.",
    stageOnly: true,
    presets: [
        { name: "Fibonacci (112358)", input: { num: "112358" } },
        { name: "Carry (199100199)", input: { num: "199100199" } },
        { name: "Leading Zero (1023)", input: { num: "1023" } },
        { name: "Minimal Valid (101)", input: { num: "101" } },
    ],
    fields: [
        {
            key: "num",
            label: "num (digit string, length 3-18)",
            type: "text",
            placeholder: "112358",
        },
    ],
    code: [
        "bool dfs(string& s, int i, int j, int k, int l) {",
        "    int n = s.size();",
        "    if (i + 1 != j && s[i + 1] == '0') return false;",
        "    if (j + 1 != k && s[j + 1] == '0') return false;",
        "    if (k + 1 != l && s[k + 1] == '0') return false;",
        "    int carry = 0, digitSum = 0;",
        "    int p1 = j, p2 = k, p3 = l;",
        "    while ((i < p1 || j < p2 || carry) && k < p3) {",
        "        digitSum = (i < p1 ? s[p1] - '0' : 0)",
        "                 + (j < p2 ? s[p2] - '0' : 0) + carry;",
        "        carry = digitSum / 10;",
        "        digitSum %= 10;",
        "        if (digitSum != s[p3] - '0') return false;",
        "        if (i < p1) --p1;",
        "        if (j < p2) --p2;",
        "        --p3;",
        "    }",
        "    if (i == p1 && j == p2 && k == p3 && carry == 0) {",
        "        if (l == n - 1) return true;",
        "        for (int m = l + 1; m < n; ++m)",
        "            if (dfs(s, j, k, l, m)) return true;",
        "    }",
        "    return false;",
        "}",
        "bool isAdditiveNumber(string num) {",
        "    int n = num.size();",
        "    for (int j = 0; j < n; ++j)",
        "        for (int k = j + 1; k < n; ++k)",
        "            for (int l = k + 1; l < n; ++l)",
        "                if (dfs(num, -1, j, k, l)) return true;",
        "    return false;",
        "}",
    ],
    randomInput() {
        const makeValid = Math.random() < 0.6;
        if (makeValid) {
            let a = Math.floor(Math.random() * 15);
            let b = Math.floor(Math.random() * 15);
            if (a === 0 && b === 0) b = 1;
            const parts = [String(a), String(b)];
            const terms = 3 + Math.floor(Math.random() * 2);
            for (let t = 2; t < terms; t += 1) {
                const c = a + b;
                parts.push(String(c));
                a = b;
                b = c;
            }
            const candidate = parts.join("");
            if (candidate.length >= 3 && candidate.length <= 12) return { num: candidate };
        }
        const len = 4 + Math.floor(Math.random() * 4);
        let str = "";
        for (let i = 0; i < len; i += 1) str += String(Math.floor(Math.random() * 10));
        return { num: str };
    },
    trace(input) {
        const num = String(input?.num ?? "").trim();
        if (!/^\d+$/.test(num)) {
            throw new Error("num must contain only digit characters (0-9).");
        }
        if (num.length < 3 || num.length > 18) {
            throw new Error("num length must be between 3 and 18 for clear visualization.");
        }

        const n = num.length;
        const steps = [];
        const STEP_BUDGET = MAX_STEPS - 2;
        let checks = 0;
        let truncated = false;
        let skippedDigits = false;

        const pushStep = (title, note, snap) => {
            if (steps.length >= STEP_BUDGET) {
                truncated = true;
                return;
            }
            steps.push(makeStep(title, note, snap));
        };

        pushStep("Start isAdditiveNumber", `Search triples (j, k, l) in "${num}" with i = -1.`, {
            num,
            i: -1, j: null, k: null, l: null,
            p1: null, p2: null, p3: null,
            badSlice: null,
            status: "idle",
            digitCheck: null,
            calcPlaceholder: "Waiting for first triple (j, k, l)",
            detailText: "Outer loops try 0 <= j < k < l < n",
            detailColor: PALETTE.textMuted,
            depth: 0,
            chain: [],
            chainEnd: null,
            checks: 0,
            badgeText: "READY",
            badgeTone: "neutral",
            badgeIcon: null,
            result: null,
            returnRight: "O(n^3) time  |  O(n) stack",
            returnRightColor: PALETTE.textSubtle,
        });

        function dfs(i, j, k, l, depth, chain) {
            checks += 1;
            const s1 = num.slice(i + 1, j + 1);
            const s2 = num.slice(j + 1, k + 1);
            const s3 = num.slice(k + 1, l + 1);
            const eqStr = `${s1}+${s2}=${s3}`;

            // Leading-zero checks match C++ exactly
            let badSlice = null;
            if (i + 1 !== j && num[i + 1] === "0") badSlice = 1;
            else if (j + 1 !== k && num[j + 1] === "0") badSlice = 2;
            else if (k + 1 !== l && num[k + 1] === "0") badSlice = 3;

            if (badSlice !== null) {
                const badStr = badSlice === 1 ? s1 : badSlice === 2 ? s2 : s3;
                pushStep(
                    `Reject leading zero in num${badSlice} ("${badStr}")`,
                    `Slice num${badSlice} = "${badStr}" has length > 1 and starts with '0'.`,
                    {
                        num, i, j, k, l, p1: null, p2: null, p3: null, badSlice,
                        status: "fail",
                        digitCheck: null,
                        calcPlaceholder: `Leading zero in num${badSlice}: "${badStr}"`,
                        detailText: "return false (no leading zeros allowed)",
                        detailColor: PALETTE.crimsonBright,
                        depth,
                        chain: [...chain, { label: `${s1}+${s2}?${s3} (lead 0)`, state: "fail" }],
                        chainEnd: i >= 0 ? i : null,
                        checks,
                        badgeText: "LEAD ZERO",
                        badgeTone: "crimson",
                        badgeIcon: "cross",
                        result: null,
                        returnRight: `depth ${depth} pruned`,
                        returnRightColor: PALETTE.crimsonBright,
                    }
                );
                return false;
            }

            let carry = 0;
            let digitSum = 0;
            let p1 = j;
            let p2 = k;
            let p3 = l;

            while ((i < p1 || j < p2 || carry) && k < p3) {
                const d1 = i < p1 ? num.charCodeAt(p1) - 48 : 0;
                const d2 = j < p2 ? num.charCodeAt(p2) - 48 : 0;
                const carryIn = carry;
                const rawSum = d1 + d2 + carryIn;
                carry = Math.floor(rawSum / 10);
                digitSum = rawSum % 10;
                const targetDigit = num.charCodeAt(p3) - 48;

                if (digitSum !== targetDigit) {
                    pushStep(
                        `Mismatch: ${s1} + ${s2} != ${s3}`,
                        `At p3=${p3}: (${d1}+${d2}+${carryIn})%10 = ${digitSum} != ${targetDigit}.`,
                        {
                            num, i, j, k, l, p1, p2, p3, badSlice: 3,
                            status: "fail",
                            digitCheck: { d1, d2, carryIn, rawSum, digitSum, carryOut: carry, targetDigit, p3Idx: p3, ok: false },
                            detailText: `digitSum (${digitSum}) != s[${p3}] (${targetDigit}) -> return false`,
                            detailColor: PALETTE.crimsonBright,
                            depth,
                            chain: [...chain, { label: `${s1}+${s2}!=${s3}`, state: "fail" }],
                            chainEnd: i >= 0 ? i : null,
                            checks,
                            badgeText: "MISMATCH",
                            badgeTone: "crimson",
                            badgeIcon: "cross",
                            result: null,
                            returnRight: `check #${checks} failed`,
                            returnRightColor: PALETTE.crimsonBright,
                        }
                    );
                    return false;
                }

                // Emit detailed per-digit steps on small depths or promising chains
                if (depth >= 2 || s3.length <= 2 || checks <= 4) {
                    pushStep(
                        `Digit OK: ${d1}+${d2}+${carryIn}=${rawSum} (s[${p3}]=${targetDigit})`,
                        `Check ${s1} + ${s2} ?= ${s3}, advance pointers leftward, carry = ${carry}.`,
                        {
                            num, i, j, k, l, p1, p2, p3, badSlice: null,
                            status: "check",
                            digitCheck: { d1, d2, carryIn, rawSum, digitSum, carryOut: carry, targetDigit, p3Idx: p3, ok: true },
                            detailText: `p1=${p1}, p2=${p2}, p3=${p3}, carry=${carry}`,
                            detailColor: PALETTE.tealBright,
                            depth,
                            chain: [...chain, { label: `${s1}+${s2}?=${s3}`, state: "active" }],
                            chainEnd: i >= 0 ? i : null,
                            checks,
                            badgeText: "CHECK DIGIT",
                            badgeTone: "indigo",
                            badgeIcon: "left",
                            result: null,
                            returnRight: `checking ${s1}+${s2}`,
                            returnRightColor: PALETTE.textMuted,
                        }
                    );
                } else {
                    skippedDigits = true;
                }

                if (i < p1) p1 -= 1;
                if (j < p2) p2 -= 1;
                p3 -= 1;
            }

            if (i === p1 && j === p2 && k === p3 && carry === 0) {
                const nextChain = [...chain, { label: eqStr, state: "ok" }];
                if (l === n - 1) {
                    pushStep(
                        `Valid additive sequence! Return true`,
                        `All digits consumed at l = ${l} (${s1} + ${s2} = ${s3}).`,
                        {
                            num, i, j, k, l, p1: null, p2: null, p3: null, badSlice: null,
                            status: "found",
                            digitCheck: null,
                            calcPlaceholder: `${s1} + ${s2} = ${s3}  (reached end of string)`,
                            detailText: `l == n - 1 (${l} == ${n - 1}) -> return true`,
                            detailColor: PALETTE.emerald,
                            depth,
                            chain: nextChain,
                            chainEnd: n - 1,
                            checks,
                            badgeText: "COMPLETE",
                            badgeTone: "emerald",
                            badgeIcon: "check",
                            result: true,
                            returnRight: `${nextChain.length} ${nextChain.length === 1 ? "sum" : "sums"} verified`,
                            returnRightColor: PALETTE.emerald,
                        }
                    );
                    return true;
                }

                pushStep(
                    `Match ${eqStr} — recurse from l = ${l}`,
                    `Exhausted slices with carry = 0. Try next end index m in [${l + 1}, ${n - 1}].`,
                    {
                        num, i, j, k, l, p1: null, p2: null, p3: null, badSlice: null,
                        status: "match",
                        digitCheck: null,
                        calcPlaceholder: `${s1} + ${s2} = ${s3} verified!`,
                        detailText: `Shift window: dfs(s, ${j}, ${k}, ${l}, m)`,
                        detailColor: PALETTE.emerald,
                        depth,
                        chain: nextChain,
                        chainEnd: l,
                        checks,
                        badgeText: "MATCH",
                        badgeTone: "emerald",
                        badgeIcon: "check",
                        result: null,
                        returnRight: `extending from ${l + 1}`,
                        returnRightColor: PALETTE.emerald,
                    }
                );

                for (let m = l + 1; m < n; m += 1) {
                    if (dfs(j, k, l, m, depth + 1, nextChain)) return true;
                }
                return false;
            }

            pushStep(
                `Length/carry leftover: ${s1} + ${s2} != ${s3}`,
                `Loop ended with p1=${p1} (target ${i}), p2=${p2} (target ${j}), p3=${p3} (target ${k}), carry=${carry}.`,
                {
                    num, i, j, k, l, p1, p2, p3, badSlice: 3,
                    status: "fail",
                    digitCheck: null,
                    calcPlaceholder: `Leftover digits or carry=${carry}`,
                    detailText: "Exhaustion check failed -> return false",
                    detailColor: PALETTE.crimsonBright,
                    depth,
                    chain: [...chain, { label: `${s1}+${s2}!=${s3}`, state: "fail" }],
                    chainEnd: i >= 0 ? i : null,
                    checks,
                    badgeText: "LENGTH FAIL",
                    badgeTone: "crimson",
                    badgeIcon: "cross",
                    result: null,
                    returnRight: `check #${checks} failed`,
                    returnRightColor: PALETTE.crimsonBright,
                }
            );
            return false;
        }

        let found = false;
        outer: for (let j = 0; j < n; j += 1) {
            for (let k = j + 1; k < n; k += 1) {
                for (let l = k + 1; l < n; l += 1) {
                    if (dfs(-1, j, k, l, 1, [])) {
                        found = true;
                        break outer;
                    }
                }
            }
        }

        if (truncated) {
            steps.push(
                makeStep(
                    "Trace capped at step limit",
                    `Finished full search in background (${checks} dfs calls total).`,
                    {
                        num, i: -1, j: null, k: null, l: null, p1: null, p2: null, p3: null, badSlice: null,
                        status: found ? "found" : "fail",
                        digitCheck: null,
                        calcPlaceholder: `Completed ${checks} recursive checks`,
                        detailText: found ? "Valid additive sequence exists." : "No valid triple found.",
                        detailColor: found ? PALETTE.emerald : PALETTE.crimsonBright,
                        depth: 0,
                        chain: [],
                        chainEnd: found ? n - 1 : null,
                        checks,
                        badgeText: found ? "COMPLETE" : "NO SEQUENCE",
                        badgeTone: found ? "emerald" : "crimson",
                        badgeIcon: found ? "check" : "cross",
                        result: found,
                        returnRight: `${checks} total dfs calls`,
                        returnRightColor: found ? PALETTE.emerald : PALETTE.crimsonBright,
                    }
                )
            );
        } else if (!found) {
            steps.push(
                makeStep(
                    "No valid sequence: return false",
                    `Tested all ${checks} candidate calls; no additive split covers "${num}".`,
                    {
                        num, i: -1, j: null, k: null, l: null, p1: null, p2: null, p3: null, badSlice: null,
                        status: "fail",
                        digitCheck: null,
                        calcPlaceholder: "All initial (j, k, l) triples exhausted",
                        detailText: "return false",
                        detailColor: PALETTE.crimsonBright,
                        depth: 0,
                        chain: [],
                        chainEnd: null,
                        checks,
                        badgeText: "NO SEQUENCE",
                        badgeTone: "crimson",
                        badgeIcon: "cross",
                        result: false,
                        returnRight: `${checks} dfs calls checked`,
                        returnRightColor: PALETTE.crimsonBright,
                    }
                )
            );
        }

        Object.assign(steps[steps.length - 1], { result: found, computationComplete: true, playbackTruncated: truncated || skippedDigits });
        return steps;
    },
};
