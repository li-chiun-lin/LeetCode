/**
 * Interactive atelier SVG visualization for LeetCode #125: Valid Palindrome.
 * Grounded strictly in `0/125. Valid Palindrome.md`:
 *   - int left = 0;
 *   - int right = static_cast<int>(s.size()) - 1;
 *   - while (left < right) {
 *       if (!isalnum(static_cast<unsigned char>(s[left]))) ++left;
 *       else if (!isalnum(static_cast<unsigned char>(s[right]))) --right;
 *       else if (tolower(static_cast<unsigned char>(s[left])) == tolower(static_cast<unsigned char>(s[right]))) {
 *         ++left; --right;
 *       } else return false;
 *     }
 *   - return true;
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    createAtelierCanvas,
    drawAtelierHeader,
    drawCard,
    drawPill,
    drawVectorIcon,
    estTextWidth,
    fitFontSize,
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

function isAlnumChar(ch) {
    return /^[a-z0-9]$/i.test(ch);
}

function displayChar(ch) {
    return ch === " " ? "␣" : ch;
}

function computeTileLayout(n, cardY) {
    const maxPerRow = n <= 16 ? Math.max(1, n) : n <= 32 ? Math.ceil(n / 2) : Math.ceil(n / 3);
    const numRows = Math.max(1, Math.ceil(n / maxPerRow));
    const gap = maxPerRow <= 12 ? 8 : maxPerRow <= 18 ? 5 : 4;
    const tileW = Math.max(24, Math.min(48, Math.floor((808 - (maxPerRow - 1) * gap) / maxPerRow)));
    const tileH = numRows === 1 ? 48 : numRows === 2 ? 40 : 34;
    const rowGap = numRows === 1 ? 0 : 42;
    const tiles = [];

    for (let r = 0; r < numRows; r += 1) {
        const sIdx = r * maxPerRow;
        const eIdx = Math.min(n, sIdx + maxPerRow);
        const count = eIdx - sIdx;
        const totalW = count * tileW + (count - 1) * gap;
        const startX = (920 - totalW) / 2;
        const y0 = cardY + 62 + r * (tileH + rowGap);
        for (let i = sIdx; i < eIdx; i += 1) {
            const x = startX + (i - sIdx) * (tileW + gap);
            tiles.push({ x, y: y0, w: tileW, h: tileH, cx: x + tileW / 2, cy: y0 + tileH / 2, row: r });
        }
    }

    const cardH = Math.max(166, 98 + numRows * tileH + (numRows - 1) * rowGap);
    return { tiles, cardH, numRows };
}

function renderPalindromeSvg(snap) {
    const { s } = snap;
    const n = s.length;
    const width = 920;

    const stripCardY = 58;
    const { tiles, cardH: stripCardH, numRows } = computeTileLayout(n, stripCardY);
    const midY = stripCardY + stripCardH + 12;
    const midH = 166;
    const returnY = midY + midH + 12;
    const totalH = returnY + 66 + 22;

    const svg = createAtelierCanvas(width, totalH, `Valid Palindrome state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "125. Valid Palindrome",
        subtitle: "|  Two pointers  |  Case-insensitive alphanumeric",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width,
    });

    // 1. Top Card: Character Strip
    drawCard(svg, 32, stripCardY, 856, stripCardH);
    svg.appendChild(svgEl("text", { x: 52, y: stripCardY + 18, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 15, "font-weight": 700, "dominant-baseline": "central" }, "s"));
    svg.appendChild(svgEl("text", { x: 74, y: stripCardY + 18, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 12, "dominant-baseline": "central" }, `(length = ${n})`));

    drawPill(svg, 868 - 54, stripCardY + 18, 108, 22, `L = ${snap.left}`, {
        fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 10.5, fontWeight: 700,
    });
    drawPill(svg, 868 - 170, stripCardY + 18, 108, 22, `R = ${snap.right}`, {
        fill: PALETTE.indigoBg, border: PALETTE.indigo, fg: PALETTE.indigo, fontFamily: FONT_MONO, fontSize: 10.5, fontWeight: 700,
    });

    if (n === 0) {
        svg.appendChild(svgEl("text", { x: 460, y: stripCardY + stripCardH / 2 + 12, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": 14, "text-anchor": "middle", "dominant-baseline": "central" }, "(empty string — left >= right immediately)"));
    }

    for (let i = 0; i < n; i += 1) {
        const ch = s[i];
        const t = tiles[i];
        const isSkipped = snap.skippedSet.has(i);
        const isMatched = snap.matchedSet.has(i);
        const isCurL = snap.action === "skipL" && i === snap.activeLeft;
        const isCurR = snap.action === "skipR" && i === snap.activeRight;
        const isPair = (snap.action === "match" || snap.action === "mismatch") && (i === snap.activeLeft || i === snap.activeRight);
        const isPtrL = snap.left === i;
        const isPtrR = snap.right === i;

        let fill = PALETTE.cardInner;
        let stroke = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let sw = 1.2;

        if (isPair && snap.action === "mismatch") {
            svg.appendChild(svgEl("rect", { x: t.x - 3, y: t.y - 3, width: t.w + 6, height: t.h + 6, rx: 9, fill: "none", stroke: PALETTE.crimsonGlow, "stroke-width": 3.5 }));
            fill = PALETTE.crimsonBg;
            stroke = PALETTE.crimson;
            fg = PALETTE.crimsonBright;
            sw = 2.1;
        } else if (isPair && snap.action === "match") {
            svg.appendChild(svgEl("rect", { x: t.x - 3, y: t.y - 3, width: t.w + 6, height: t.h + 6, rx: 9, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 3.5 }));
            fill = PALETTE.emeraldBg;
            stroke = PALETTE.emerald;
            fg = PALETTE.emerald;
            sw = 2.1;
        } else if (isCurL || isCurR) {
            fill = PALETTE.crimsonBg;
            stroke = PALETTE.crimson;
            fg = PALETTE.crimsonBright;
            sw = 1.8;
        } else if (isMatched) {
            fill = PALETTE.emeraldBg;
            stroke = PALETTE.emerald;
            fg = PALETTE.emerald;
            sw = 1.4;
        } else if (isSkipped) {
            fill = PALETTE.card;
            stroke = PALETTE.border;
            fg = PALETTE.textSubtle;
            sw = 1;
        } else if (isPtrL) {
            stroke = PALETTE.brass;
            sw = 1.8;
        } else if (isPtrR) {
            stroke = PALETTE.indigo;
            sw = 1.8;
        }

        svg.appendChild(svgEl("rect", { x: t.x, y: t.y, width: t.w, height: t.h, rx: 6, fill, stroke, "stroke-width": sw }));
        svg.appendChild(
            svgEl("text", { x: t.cx, y: t.cy, fill: fg, "font-family": FONT_MONO, "font-size": numRows === 1 ? 16 : 13.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, displayChar(ch))
        );

        if (n <= 24 || i % 2 === 0 || isPtrL || isPtrR) {
            svg.appendChild(
                svgEl("text", { x: t.cx, y: t.y + t.h + 11, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 8.5, "text-anchor": "middle", "dominant-baseline": "central" }, String(i))
            );
        }
    }

    // Active pointer pills
    if (snap.left >= 0 && snap.left < n) {
        const tl = tiles[snap.left];
        drawPill(svg, tl.cx, tl.y - 17, 28, 16, "L", {
            fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 9.5, fontWeight: 700, strokeWidth: 1.2,
        });
    }
    if (snap.right >= 0 && snap.right < n) {
        const tr = tiles[snap.right];
        const yOff = snap.right === snap.left ? tr.y + tr.h + 24 : tr.y - 17;
        drawPill(svg, tr.cx, yOff, 28, 16, "R", {
            fill: PALETTE.indigoBg, border: PALETTE.indigo, fg: PALETTE.indigo, fontFamily: FONT_MONO, fontSize: 9.5, fontWeight: 700, strokeWidth: 1.2,
        });
    }

    // Comparison arc on match or mismatch
    if ((snap.action === "match" || snap.action === "mismatch") && snap.activeLeft !== null && snap.activeRight !== null) {
        const ta = tiles[snap.activeLeft];
        const tb = tiles[snap.activeRight];
        const col = snap.action === "match" ? PALETTE.emerald : PALETTE.crimson;
        const glow = snap.action === "match" ? PALETTE.emeraldGlow : PALETTE.crimsonGlow;
        const p0 = [ta.cx, ta.y + ta.h + 1];
        const p2 = [tb.cx, tb.y + tb.h + 1];
        const p1 = [(p0[0] + p2[0]) / 2, Math.max(p0[1], p2[1]) + (ta.row === tb.row ? 34 : 18)];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: glow, "stroke-width": 6, "stroke-linecap": "round" }));
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: col, "stroke-width": 2.1, "stroke-dasharray": snap.action === "mismatch" ? "5 4" : null, "stroke-linecap": "round" }));
        const mid = quadBezierPoint(p0, p1, p2, 0.5);
        const sym = snap.action === "match" ? `${s[snap.activeLeft].toLowerCase()} == ${s[snap.activeRight].toLowerCase()}` : `${s[snap.activeLeft].toLowerCase()} != ${s[snap.activeRight].toLowerCase()}`;
        drawPill(svg, mid[0], Math.min(stripCardY + stripCardH - 12, mid[1]), Math.max(58, estTextWidth(sym, 9.5, true) + 18), 18, sym, {
            fill: snap.action === "match" ? PALETTE.emeraldBg : PALETTE.crimsonBg,
            border: col,
            fg: snap.action === "match" ? PALETTE.emerald : PALETTE.crimsonBright,
            fontFamily: FONT_MONO,
            fontSize: 9.5,
            fontWeight: 700,
        });
    }

    // 2. Middle Left Card: TWO-POINTER CHECK
    const toneBorder = snap.action === "match" ? PALETTE.emerald : snap.action === "mismatch" || snap.action === "skipL" || snap.action === "skipR" ? PALETTE.crimson : PALETTE.border;
    drawCard(svg, 32, midY, 430, midH, toneBorder, snap.action === "init" ? 1.4 : 1.8);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "TWO-POINTER CHECK"));

    const bx = 50;
    const by = midY + 40;
    drawCard(svg, bx, by, 186, 40, PALETTE.brass, 1.2, PALETTE.cardInner, 8);
    drawCard(svg, bx + 208, by, 186, 40, PALETTE.indigo, 1.2, PALETTE.cardInner, 8);
    const lCharTxt = snap.activeLeft !== null ? `s[${snap.activeLeft}] = '${displayChar(s[snap.activeLeft])}'` : snap.left < n && snap.left >= 0 ? `s[${snap.left}] = '${displayChar(s[snap.left])}'` : "s[left] = -";
    const rCharTxt = snap.activeRight !== null ? `s[${snap.activeRight}] = '${displayChar(s[snap.activeRight])}'` : snap.right < n && snap.right >= 0 ? `s[${snap.right}] = '${displayChar(s[snap.right])}'` : "s[right] = -";
    svg.appendChild(svgEl("text", { x: bx + 93, y: by + 20, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": fitFontSize(lCharTxt, 168, 12.5, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, lCharTxt));
    svg.appendChild(svgEl("text", { x: bx + 301, y: by + 20, fill: PALETTE.indigo, "font-family": FONT_MONO, "font-size": fitFontSize(rCharTxt, 168, 12.5, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, rCharTxt));

    const detailY = midY + 94;
    drawCard(svg, bx, detailY, 394, 34, toneBorder, 1.3, PALETTE.cardInner, 8);
    svg.appendChild(
        svgEl("text", { x: bx + 197, y: detailY + 17, fill: snap.detailColor, "font-family": FONT_MONO, "font-size": fitFontSize(snap.detailText, 372, 12, 9.2, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.detailText)
    );
    svg.appendChild(svgEl("text", { x: bx, y: midY + 146, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(snap.subAction, 394, 11, 8.8, true), "dominant-baseline": "central" }, snap.subAction));

    // 3. Middle Right Card: MATCHED PAIRS
    drawCard(svg, 478, midY, 410, midH, PALETTE.border, 1.4);
    svg.appendChild(svgEl("text", { x: 498, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "MATCHED PAIRS"));
    drawPill(svg, 818, midY + 20, 102, 22, `pairs = ${snap.pairs.length}`, {
        fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 10.5, fontWeight: 700,
    });

    const pairText = snap.pairs.length
        ? snap.pairs.slice(-8).map((p) => `${p.lChar}==${p.rChar}`).join("   ")
        : "(none yet)";
    drawCard(svg, 496, midY + 42, 374, 48, PALETTE.border, 1.2, PALETTE.cardInner, 8);
    svg.appendChild(
        svgEl("text", { x: 683, y: midY + 66, fill: snap.pairs.length ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(pairText, 348, 12.5, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, pairText)
    );

    const skippedCount = snap.skippedSet.size;
    const statsY = midY + 108;
    drawCard(svg, 496, statsY, 180, 40, PALETTE.border, 1.1, PALETTE.cardInner, 8);
    drawCard(svg, 690, statsY, 180, 40, PALETTE.border, 1.1, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: 586, y: statsY + 20, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `matched: ${snap.matchedSet.size}`));
    svg.appendChild(svgEl("text", { x: 780, y: statsY + 20, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `skipped: ${skippedCount}`));

    // 4. Bottom Card: RETURN
    const retCy = returnY + 33;
    const isTrue = snap.resultState === "true";
    const isFalse = snap.resultState === "false";
    drawCard(svg, 32, returnY, 856, 66, isTrue ? PALETTE.emerald : isFalse ? PALETTE.crimson : PALETTE.border, isTrue || isFalse ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 114, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "dominant-baseline": "central" }, "isPalindrome(s)"));

    drawPill(svg, 390, retCy, 134, 38, isTrue ? "true" : isFalse ? "false" : "pending", {
        fill: isTrue ? PALETTE.emeraldBg : isFalse ? PALETTE.crimsonBg : PALETTE.cardInner,
        border: isTrue ? PALETTE.emerald : isFalse ? PALETTE.crimson : PALETTE.borderStrong,
        fg: isTrue ? PALETTE.emerald : isFalse ? PALETTE.crimsonBright : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 18,
        fontWeight: 700,
        icon: isTrue ? "check" : isFalse ? "cross" : null,
        strokeWidth: 1.6,
    });

    svg.appendChild(
        svgEl("text", { x: 868, y: retCy, fill: isTrue ? PALETTE.emerald : isFalse ? PALETTE.crimsonBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(snap.returnRight, 380, 11.8, 9, true), "text-anchor": "end", "dominant-baseline": "central" }, snap.returnRight)
    );

    if (snap.left < n && snap.right >= 0 && snap.left < snap.right && snap.action === "init") {
        drawVectorIcon(svg, tiles[snap.left].cx, tiles[snap.left].y - 5, "down", PALETTE.brass, 0.7);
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
                    host.appendChild(renderPalindromeSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 125,
    title: "125. Valid Palindrome — Two Pointers",
    subtitle: "Skips non-alphanumeric characters in place and compares `tolower(s[left])` with `tolower(s[right])` in $O(1)$ space.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { s: "A man, a plan, a canal: Panama" } },
        { name: "Example 2", input: { s: "race a car" } },
        { name: "Punctuation Only", input: { s: ".,! :" } },
        { name: "With Digits", input: { s: "0P" } },
    ],
    fields: [
        {
            key: "s",
            label: "s (string, up to 48 characters)",
            type: "text",
            placeholder: "A man, a plan, a canal: Panama",
        },
    ],
    code: [
        "int left = 0;",
        "int right = static_cast<int>(s.size()) - 1;",
        "",
        "while (left < right) {",
        "    if (!isalnum(static_cast<unsigned char>(s[left]))) {",
        "        ++left;",
        "    } else if (!isalnum(static_cast<unsigned char>(s[right]))) {",
        "        --right;",
        "    } else if (tolower(static_cast<unsigned char>(s[left])) ==",
        "               tolower(static_cast<unsigned char>(s[right]))) {",
        "        ++left;",
        "        --right;",
        "    } else {",
        "        return false;",
        "    }",
        "}",
        "",
        "return true;",
    ],
    randomInput() {
        const words = ["level", "radar", "civic", "madam", "noon", "kayak", "refer", "rotor"];
        const punct = [", ", ": ", " ", " - ", "! "];
        if (Math.random() < 0.55) {
            const w = words[Math.floor(Math.random() * words.length)];
            const sep = punct[Math.floor(Math.random() * punct.length)];
            const split = 1 + Math.floor(Math.random() * (w.length - 1));
            const leftPart = w[0].toUpperCase() + w.slice(1, split);
            const rightPart = w.slice(split);
            return { s: `${leftPart}${sep}${rightPart}!` };
        }
        const alphabet = "abcde12345";
        const halfLen = 3 + Math.floor(Math.random() * 3);
        const half = Array.from({ length: halfLen }, () => alphabet[Math.floor(Math.random() * alphabet.length)]);
        const rev = half.slice().reverse();
        const flipIdx = Math.floor(Math.random() * rev.length);
        rev[flipIdx] = rev[flipIdx] === "x" ? "y" : rev[flipIdx] === "z" ? "w" : "z";
        const sep = punct[Math.floor(Math.random() * punct.length)];
        return { s: `${half.join("")}${sep}${rev.join("")}` };
    },
    trace(input) {
        const s = input?.s;
        if (typeof s !== "string") {
            throw new Error("s must be a string.");
        }
        if (s.length > 48) {
            throw new Error("Please enter at most 48 characters for clear tile layout.");
        }

        const steps = [];
        let left = 0;
        let right = s.length - 1;
        const skippedSet = new Set();
        const matchedSet = new Set();
        const pairs = [];

        steps.push(
            makeStep(
                `Initialize left = 0, right = ${right}`,
                "Walk inward, skipping non-alphanumeric characters and comparing lowercased pairs.",
                {
                    s,
                    left,
                    right,
                    activeLeft: null,
                    activeRight: null,
                    skippedSet: new Set(skippedSet),
                    matchedSet: new Set(matchedSet),
                    pairs: pairs.slice(),
                    action: "init",
                    detailText: "while (left < right)",
                    detailColor: PALETTE.textMuted,
                    subAction: "Ready to inspect outer characters",
                    badgeText: "TWO POINTERS",
                    badgeTone: "neutral",
                    badgeIcon: null,
                    resultState: "pending",
                    returnRight: "O(n) time  |  O(1) space",
                }
            )
        );

        while (left < right) {
            const cL = s[left];
            const cR = s[right];

            if (!isAlnumChar(cL)) {
                skippedSet.add(left);
                steps.push(
                    makeStep(
                        `Skip left = ${left} ('${displayChar(cL)}')`,
                        `!isalnum('${displayChar(cL)}') is true; increment left to ${left + 1}.`,
                        {
                            s,
                            left,
                            right,
                            activeLeft: left,
                            activeRight: right,
                            skippedSet: new Set(skippedSet),
                            matchedSet: new Set(matchedSet),
                            pairs: pairs.slice(),
                            action: "skipL",
                            detailText: `!isalnum('${displayChar(cL)}') -> ++left`,
                            detailColor: PALETTE.crimsonBright,
                            subAction: `Moving left: ${left} -> ${left + 1}`,
                            badgeText: "SKIP LEFT",
                            badgeTone: "crimson",
                            badgeIcon: "right",
                            resultState: "pending",
                            returnRight: `window [${left + 1}..${right}]`,
                        }
                    )
                );
                left += 1;
            } else if (!isAlnumChar(cR)) {
                skippedSet.add(right);
                steps.push(
                    makeStep(
                        `Skip right = ${right} ('${displayChar(cR)}')`,
                        `!isalnum('${displayChar(cR)}') is true; decrement right to ${right - 1}.`,
                        {
                            s,
                            left,
                            right,
                            activeLeft: left,
                            activeRight: right,
                            skippedSet: new Set(skippedSet),
                            matchedSet: new Set(matchedSet),
                            pairs: pairs.slice(),
                            action: "skipR",
                            detailText: `!isalnum('${displayChar(cR)}') -> --right`,
                            detailColor: PALETTE.crimsonBright,
                            subAction: `Moving right: ${right} -> ${right - 1}`,
                            badgeText: "SKIP RIGHT",
                            badgeTone: "crimson",
                            badgeIcon: "left",
                            resultState: "pending",
                            returnRight: `window [${left}..${right - 1}]`,
                        }
                    )
                );
                right -= 1;
            } else if (cL.toLowerCase() === cR.toLowerCase()) {
                matchedSet.add(left);
                matchedSet.add(right);
                pairs.push({ lChar: cL.toLowerCase(), rChar: cR.toLowerCase() });
                steps.push(
                    makeStep(
                        `Match '${cL}' and '${cR}' at (${left}, ${right})`,
                        `tolower('${cL}') == tolower('${cR}') ('${cL.toLowerCase()}'); move both inward.`,
                        {
                            s,
                            left,
                            right,
                            activeLeft: left,
                            activeRight: right,
                            skippedSet: new Set(skippedSet),
                            matchedSet: new Set(matchedSet),
                            pairs: pairs.slice(),
                            action: "match",
                            detailText: `tolower('${cL}') == tolower('${cR}')  (MATCH)`,
                            detailColor: PALETTE.emerald,
                            subAction: `++left (${left + 1}), --right (${right - 1})`,
                            badgeText: "MATCH",
                            badgeTone: "emerald",
                            badgeIcon: "check",
                            resultState: "pending",
                            returnRight: `${pairs.length} ${pairs.length === 1 ? "pair" : "pairs"} matched`,
                        }
                    )
                );
                left += 1;
                right -= 1;
            } else {
                steps.push(
                    makeStep(
                        `Mismatch '${cL}' != '${cR}': return false`,
                        `tolower('${cL}') ('${cL.toLowerCase()}') != tolower('${cR}') ('${cR.toLowerCase()}').`,
                        {
                            s,
                            left,
                            right,
                            activeLeft: left,
                            activeRight: right,
                            skippedSet: new Set(skippedSet),
                            matchedSet: new Set(matchedSet),
                            pairs: pairs.slice(),
                            action: "mismatch",
                            detailText: `tolower('${cL}') != tolower('${cR}') -> false`,
                            detailColor: PALETTE.crimsonBright,
                            subAction: `Early return false at indices (${left}, ${right})`,
                            badgeText: "MISMATCH",
                            badgeTone: "crimson",
                            badgeIcon: "cross",
                            resultState: "false",
                            returnRight: `Mismatch at s[${left}]='${cL}' vs s[${right}]='${cR}'`,
                        }
                    )
                );
                Object.assign(steps.at(-1), { result: false, computationComplete: true, playbackTruncated: false });
                return steps;
            }
        }

        const summary = `left (${left}) >= right (${right}) — all ${pairs.length} ${pairs.length === 1 ? "pair" : "pairs"} matched`;
        steps.push(
            makeStep(
                "Return true",
                summary,
                {
                    s,
                    left,
                    right,
                    activeLeft: null,
                    activeRight: null,
                    skippedSet: new Set(skippedSet),
                    matchedSet: new Set(matchedSet),
                    pairs: pairs.slice(),
                    action: "done",
                    detailText: "Loop finished without mismatch -> true",
                    detailColor: PALETTE.emerald,
                    subAction: summary,
                    badgeText: "PALINDROME",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    resultState: "true",
                    returnRight: summary,
                }
            )
        );

        Object.assign(steps.at(-1), { result: true, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
