/**
 * Bespoke obsidian atelier SVG module for LeetCode #316: Remove Duplicate Letters.
 * Grounded strictly in `0/316. Remove Duplicate Letters.md`:
 *   - map<char, bool> inResult;
 *   - map<char, int> lastIndex;
 *   - string result = "";
 *   - Pass 1: lastIndex[s[i]] = i
 *   - Pass 2: if (inResult[curr]) continue;
 *             while (result.size() && result.back() > curr && lastIndex[result.back()] > i) pop;
 *             result.push_back(curr); inResult[curr] = true;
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

function computeCharTileLayout(n, cardY) {
    if (n <= 14) {
        const gap = n <= 8 ? 14 : 8;
        const tileW = Math.min(62, Math.floor((808 - (n - 1) * gap) / Math.max(1, n)));
        const tileH = 48;
        const totalW = n * tileW + Math.max(0, n - 1) * gap;
        const startX = (920 - totalW) / 2;
        const y0 = cardY + 56;
        const tiles = Array.from({ length: n }, (_, idx) => {
            const x = startX + idx * (tileW + gap);
            return { x, y: y0, w: tileW, h: tileH, cx: x + tileW / 2, cy: y0 + tileH / 2, row: 0 };
        });
        return { tiles, cardH: 132, twoRows: false };
    }

    const perRow = Math.ceil(n / 2);
    const gap = 7;
    const tileW = Math.min(54, Math.floor((808 - (perRow - 1) * gap) / perRow));
    const tileH = 40;
    const rowGap = 34;
    const tiles = [];
    for (let r = 0; r < 2; r += 1) {
        const sIdx = r * perRow;
        const eIdx = Math.min(n, sIdx + perRow);
        const count = eIdx - sIdx;
        const totalW = count * tileW + Math.max(0, count - 1) * gap;
        const startX = (920 - totalW) / 2;
        const y0 = cardY + 52 + r * (tileH + rowGap);
        for (let idx = sIdx; idx < eIdx; idx += 1) {
            const x = startX + (idx - sIdx) * (tileW + gap);
            tiles.push({ x, y: y0, w: tileW, h: tileH, cx: x + tileW / 2, cy: y0 + tileH / 2, row: r });
        }
    }
    return { tiles, cardH: 192, twoRows: true };
}

function renderSvg(snap) {
    const { s, distinctChars } = snap;
    const n = s.length;

    const strCardY = 58;
    const layout = computeCharTileLayout(n, strCardY);
    const strCardH = layout.cardH;

    const mapCols = Math.min(4, Math.max(2, Math.ceil(Math.sqrt(distinctChars.length || 1))));
    const mapRows = Math.max(1, Math.ceil(distinctChars.length / mapCols));
    const chipH = 30;
    const chipGapY = 8;
    const midY = strCardY + strCardH + 14;
    const midH = Math.max(198, 56 + mapRows * chipH + Math.max(0, mapRows - 1) * chipGapY + 26);

    const retY = midY + midH + 14;
    const retH = 84;
    const totalH = retY + retH + 22;

    const svg = createAtelierCanvas(920, totalH, `Remove Duplicate Letters state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "316. Remove Duplicate Letters",
        subtitle: `|  len = ${n}  |  Monotonic stack + lastIndex`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 1. Top Card: String s
    drawCard(svg, 32, strCardY, 856, strCardH);
    svg.appendChild(
        svgEl("text", { x: 52, y: strCardY + 18, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 15, "font-weight": 700, "dominant-baseline": "central" }, "s")
    );
    svg.appendChild(
        svgEl("text", { x: 68, y: strCardY + 18, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 12, "dominant-baseline": "central" }, `= "${s}"`)
    );
    drawPill(svg, 804, strCardY + 18, 128, 22, snap.phaseLabel, {
        fill: snap.phaseTone === "brass" ? PALETTE.brassBg : PALETTE.tealBg,
        border: snap.phaseTone === "brass" ? PALETTE.brass : PALETTE.teal,
        fg: snap.phaseTone === "brass" ? PALETTE.brassBright : PALETTE.tealBright,
        fontFamily: FONT_UI,
        fontSize: 10,
        fontWeight: 700,
    });

    const activeToneObj = TONES[snap.activeTone] || TONES.brass;
    for (let idx = 0; idx < n; idx += 1) {
        const tile = layout.tiles[idx];
        const ch = s[idx];
        const isActive = snap.activeIdx === idx;
        const isLast = snap.lastIndex.get(ch) === idx;
        const isPast = snap.phase === 2 && snap.activeIdx !== null && idx < snap.activeIdx;
        const isDone = snap.phase === 3;

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.3;

        if (isActive) {
            svg.appendChild(svgEl("rect", { x: tile.x - 3.5, y: tile.y - 3.5, width: tile.w + 7, height: tile.h + 7, rx: 11, fill: "none", stroke: activeToneObj.glow, "stroke-width": 3.5 }));
            fill = activeToneObj.fill;
            border = activeToneObj.border;
            fg = activeToneObj.fg;
            bw = 2.1;
        } else if (isDone) {
            border = PALETTE.emerald;
            fill = PALETTE.emeraldBg;
            fg = PALETTE.emerald;
        } else if (isPast) {
            border = PALETTE.border;
            fg = PALETTE.textSubtle;
        }

        svg.appendChild(svgEl("rect", { x: tile.x, y: tile.y, width: tile.w, height: tile.h, rx: 8, fill, stroke: border, "stroke-width": bw }));
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: tile.cx,
                    y: tile.cy,
                    fill: fg,
                    "font-family": FONT_MONO,
                    "font-size": layout.twoRows ? 15 : 19,
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                ch
            )
        );
        if (isLast) {
            svg.appendChild(svgEl("circle", { cx: tile.x + tile.w - 7, cy: tile.y + 7, r: 3.1, fill: PALETTE.brassBright }));
        }
        svg.appendChild(
            svgEl(
                "text",
                { x: tile.cx, y: tile.y + tile.h + 13, fill: isActive ? activeToneObj.fg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" },
                `${idx}`
            )
        );
    }

    if (snap.activeIdx !== null && snap.activeIdx < n) {
        const t = layout.tiles[snap.activeIdx];
        drawPill(svg, t.cx, t.y - 20, 46, 17, `i=${snap.activeIdx}`, {
            fill: activeToneObj.fill,
            border: activeToneObj.border,
            fg: activeToneObj.fg,
            fontFamily: FONT_MONO,
            fontSize: 9.8,
            fontWeight: 700,
        });
        drawVectorIcon(svg, t.cx, t.y - 6, "down", activeToneObj.border, 0.68);
    }

    // 2. Middle Left: lastIndex & inResult
    drawCard(svg, 32, midY, 418, midH);
    svg.appendChild(
        svgEl("text", { x: 50, y: midY + 19, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 13.5, "font-weight": 700, "dominant-baseline": "central" }, "lastIndex & inResult")
    );
    svg.appendChild(
        svgEl("text", { x: 432, y: midY + 19, fill: PALETTE.brassBright, "font-family": FONT_UI, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" }, "● = last index")
    );

    const gridW = 382;
    const chipGapX = 8;
    const chipW = (gridW - (mapCols - 1) * chipGapX) / mapCols;
    const gridX0 = 50;
    const gridY0 = midY + 42;

    distinctChars.forEach((ch, idx) => {
        const r = Math.floor(idx / mapCols);
        const c = idx % mapCols;
        const x = gridX0 + c * (chipW + chipGapX);
        const y = gridY0 + r * (chipH + chipGapY);
        const lastIdxVal = snap.lastIndex.has(ch) ? snap.lastIndex.get(ch) : "-";
        const isUsed = snap.inResult.has(ch);
        const isCurrChar = snap.currChar === ch;
        const isPopChar = snap.poppedChar === ch;

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.textMuted;
        if (isPopChar) {
            fill = PALETTE.crimsonBg;
            border = PALETTE.crimson;
            fg = PALETTE.crimsonBright;
        } else if (isCurrChar) {
            fill = activeToneObj.fill;
            border = activeToneObj.border;
            fg = activeToneObj.fg;
        } else if (isUsed) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
        }

        drawCard(svg, x, y, chipW, chipH, border, isCurrChar || isPopChar ? 1.7 : 1.1, fill, 7);
        const lbl = `${ch}:${lastIdxVal}`;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: x + chipW / 2 - (isUsed ? 6 : 0),
                    y: y + chipH / 2,
                    fill: fg,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(lbl, chipW - 18, 11.5, 8.8, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                lbl
            )
        );
        if (isUsed) {
            svg.appendChild(svgEl("circle", { cx: x + chipW - 10, cy: y + chipH / 2, r: 3.4, fill: PALETTE.emerald }));
        }
    });

    // 3. Middle Right: result monotonic stack
    drawCard(svg, 468, midY, 420, midH, snap.poppedChar ? PALETTE.crimson : snap.pushedChar ? PALETTE.teal : PALETTE.border, snap.poppedChar || snap.pushedChar ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 486, y: midY + 19, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 13.5, "font-weight": 700, "dominant-baseline": "central" }, "result (monotonic stack)")
    );
    drawPill(svg, 830, midY + 19, 78, 20, `len = ${snap.stack.length}`, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10,
    });

    const stackAreaX = 488;
    const stackAreaW = 380;
    const stackY = midY + Math.round(midH * 0.50);
    const maxSlots = Math.max(1, distinctChars.length);
    const stGap = 8;
    const stW = Math.min(48, Math.floor((stackAreaW - (maxSlots - 1) * stGap) / maxSlots));
    const stH = 48;

    const dispItems = snap.stack.slice();
    const showPopGhost = Boolean(snap.poppedChar);
    const totalShown = dispItems.length + (showPopGhost ? 1 : 0);
    const stackRowW = totalShown * stW + Math.max(0, totalShown - 1) * stGap;
    const stStartX = stackAreaX + (stackAreaW - stackRowW) / 2;

    if (totalShown === 0) {
        svg.appendChild(
            svgEl("text", { x: stackAreaX + stackAreaW / 2, y: stackY, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "text-anchor": "middle", "dominant-baseline": "central" }, '"" (empty)')
        );
    } else {
        dispItems.forEach((ch, idx) => {
            const x = stStartX + idx * (stW + stGap);
            const y = stackY - stH / 2;
            const isTop = idx === dispItems.length - 1;
            const isJustPushed = isTop && snap.pushedChar === ch;
            const isDone = snap.phase === 3;

            let fill = PALETTE.indigoBg;
            let border = PALETTE.indigo;
            let fg = PALETTE.text;
            if (isDone) {
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
            } else if (isJustPushed) {
                fill = PALETTE.tealBg;
                border = PALETTE.tealBright;
                fg = PALETTE.tealBright;
            }

            drawCard(svg, x, y, stW, stH, border, isJustPushed ? 2.1 : 1.5, fill, 8);
            svg.appendChild(
                svgEl("text", { x: x + stW / 2, y: stackY, fill: fg, "font-family": FONT_MONO, "font-size": 18, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, ch)
            );
            if (isTop && !showPopGhost && !isDone) {
                svg.appendChild(
                    svgEl("text", { x: x + stW / 2, y: y + stH + 14, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, "back")
                );
            }
        });

        if (showPopGhost) {
            const gx = stStartX + dispItems.length * (stW + stGap);
            const gy = stackY - stH / 2 - 14;
            svg.appendChild(svgEl("rect", { x: gx, y: gy, width: stW, height: stH, rx: 8, fill: PALETTE.crimsonBg, stroke: PALETTE.crimson, "stroke-width": 1.8, "stroke-dasharray": "5 3" }));
            svg.appendChild(svgEl("text", { x: gx + stW / 2, y: gy + stH / 2, fill: PALETTE.crimsonBright, "font-family": FONT_MONO, "font-size": 18, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.poppedChar));
            drawPill(svg, gx + stW / 2, gy - 14, 52, 16, "POP", {
                fill: PALETTE.crimsonGlow,
                border: PALETTE.crimson,
                fg: PALETTE.crimsonBright,
                fontSize: 9,
            });
            const p0 = [gx + stW / 2 - 10, stackY];
            const p1 = [gx + stW / 2, gy + stH + 12];
            const p2 = [gx + stW / 2, gy + stH + 2];
            drawArrowhead(svg, quadBezierPoint(p0, p1, p2, 0.7), p2, PALETTE.crimson, 7, 4);
        }
    }

    svg.appendChild(
        svgEl("text", { x: 486, y: midY + midH - 18, fill: snap.stackNoteColor || PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(snap.stackNote, 384, 11, 8.8, true), "dominant-baseline": "central" }, snap.stackNote)
    );

    // 4. Bottom Card: Decision + Return
    drawCard(svg, 32, retY, 856, retH, snap.phase === 3 ? PALETTE.emerald : PALETTE.border, snap.phase === 3 ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: retY + 25, fill: snap.condColor || PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(snap.condText, 816, 12.2, 9.2, true), "dominant-baseline": "central" }, snap.condText)
    );
    svg.appendChild(svgEl("line", { x1: 52, y1: retY + 44, x2: 868, y2: retY + 44, stroke: PALETTE.border, "stroke-width": 1 }));
    svg.appendChild(
        svgEl("text", { x: 52, y: retY + 64, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN")
    );
    const retVal = `"${snap.stack.join("")}"`;
    const retPillW = Math.max(106, Math.min(280, Math.ceil(estTextWidth(retVal, 15, true) + 46)));
    drawPill(svg, 120 + retPillW / 2, retY + 64, retPillW, 28, retVal, {
        fill: snap.phase === 3 ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: snap.phase === 3 ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.phase === 3 ? PALETTE.emerald : PALETTE.text,
        fontFamily: FONT_MONO,
        fontSize: 15,
        icon: snap.phase === 3 ? "check" : null,
        iconScale: 0.85,
    });
    svg.appendChild(
        svgEl("text", { x: 868, y: retY + 64, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.2, "text-anchor": "end", "dominant-baseline": "central" }, "O(n log |Σ|) time  |  O(|Σ|) space")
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
    id: 316,
    title: "316. Remove Duplicate Letters — Monotonic Stack",
    subtitle:
        "Records each letter's `lastIndex`, then maintains a lexicographically increasing `result` stack while skipping letters marked `inResult`.",
    stageOnly: true,
    presets: [
        { name: "Classic Example", input: { s: "cbacdcbc" } },
        { name: "Example 1", input: { s: "bcabc" } },
        { name: "Cascading Pops", input: { s: "ecbacba" } },
        { name: "Mixed Letters", input: { s: "leetcode" } },
    ],
    fields: [
        {
            key: "s",
            label: "s (lowercase letters, length 1–24)",
            type: "text",
            placeholder: "cbacdcbc",
        },
    ],
    code: [
        "map<char, bool> inResult;",
        "map<char, int> lastIndex;",
        "string result = \"\";",
        "",
        "for (int i = 0; i < s.size(); ++i)",
        "    lastIndex[s[i]] = i;",
        "",
        "for (int i = 0; i < s.size(); ++i) {",
        "    char curr = s[i];",
        "    if (inResult[curr]) continue;",
        "    while (result.size() && result.back() > curr && lastIndex[result.back()] > i) {",
        "        inResult[result.back()] = false;",
        "        result.pop_back();",
        "    }",
        "    result.push_back(curr);",
        "    inResult[curr] = true;",
        "}",
        "return result;",
    ],
    randomInput() {
        const letters = ["a", "b", "c", "d", "e", "f", "g"];
        const subsetSize = 4 + Math.floor(Math.random() * 3);
        const subset = letters.slice(0, subsetSize);
        const len = 6 + Math.floor(Math.random() * 6);
        let s = "";
        for (let i = 0; i < len; i += 1) {
            s += subset[Math.floor(Math.random() * subset.length)];
        }
        return { s };
    },
    trace(input) {
        const s = String(input?.s ?? "").trim().toLowerCase();
        if (s.length < 1 || s.length > 24 || !/^[a-z]+$/.test(s)) {
            throw new Error("s must be 1 to 24 lowercase English letters ('a'-'z').");
        }

        const distinctChars = [...new Set(s.split(""))].sort();
        const lastIndex = new Map();
        const inResult = new Set();
        const stack = [];
        const steps = [];
        let truncated = false;

        steps.push(
            makeStep(
                "Initialize maps & empty result",
                "First pass records `lastIndex[ch]`, second pass greedily builds `result`.",
                {
                    s, distinctChars,
                    phase: 1, phaseLabel: "PASS 1: LAST INDEX", phaseTone: "brass",
                    badgeText: "INIT", badgeTone: "neutral", badgeIcon: null,
                    activeIdx: null, activeTone: "brass",
                    currChar: null, poppedChar: null, pushedChar: null,
                    lastIndex: new Map(lastIndex), inResult: new Set(inResult), stack: [...stack],
                    stackNote: "Stack empty; waiting for pass 2", stackNoteColor: PALETTE.textSubtle,
                    condText: "Rule: record lastIndex[s[i]] = i for all i", condColor: PALETTE.textMuted,
                }
            )
        );

        // Pass 1: record last index (step per index if short, else summarize every update concisely)
        for (let i = 0; i < s.length; i += 1) {
            const ch = s[i];
            const prev = lastIndex.get(ch);
            lastIndex.set(ch, i);
            if (s.length <= 12 || prev === undefined || i === s.length - 1) {
                steps.push(
                    makeStep(
                        `Pass 1: lastIndex['${ch}'] = ${i}`,
                        prev === undefined
                            ? `First sighting of '${ch}' at index ${i}.`
                            : `Updated rightmost index of '${ch}' from ${prev} to ${i}.`,
                        {
                            s, distinctChars,
                            phase: 1, phaseLabel: "PASS 1: LAST INDEX", phaseTone: "brass",
                            badgeText: "LAST PASS", badgeTone: "brass", badgeIcon: null,
                            activeIdx: i, activeTone: "brass",
                            currChar: ch, poppedChar: null, pushedChar: null,
                            lastIndex: new Map(lastIndex), inResult: new Set(inResult), stack: [...stack],
                            stackNote: `Recorded ${lastIndex.size} / ${distinctChars.length} distinct letters`, stackNoteColor: PALETTE.textMuted,
                            condText: `lastIndex['${ch}'] = ${i}${prev !== undefined ? `  (was ${prev})` : ""}`, condColor: PALETTE.brassBright,
                        }
                    )
                );
            } else {
                truncated = true;
            }
        }

        // Pass 2: monotonic stack
        for (let i = 0; i < s.length; i += 1) {
            const curr = s[i];
            if (inResult.has(curr)) {
                steps.push(
                    makeStep(
                        `i = ${i}: skip '${curr}' (already in result)`,
                        `\`inResult['${curr}']\` is true, so skip to avoid duplicates.`,
                        {
                            s, distinctChars,
                            phase: 2, phaseLabel: "PASS 2: STACK", phaseTone: "teal",
                            badgeText: "SKIP", badgeTone: "indigo", badgeIcon: "cross",
                            activeIdx: i, activeTone: "indigo",
                            currChar: curr, poppedChar: null, pushedChar: null,
                            lastIndex: new Map(lastIndex), inResult: new Set(inResult), stack: [...stack],
                            stackNote: `'${curr}' already placed in result`, stackNoteColor: PALETTE.indigo,
                            condText: `if (inResult['${curr}']) -> true  ==>  continue`, condColor: PALETTE.indigo,
                        }
                    )
                );
                continue;
            }

            while (stack.length > 0 && stack[stack.length - 1] > curr && lastIndex.get(stack[stack.length - 1]) > i) {
                const top = stack.pop();
                inResult.delete(top);
                steps.push(
                    makeStep(
                        `i = ${i}: pop '${top}' before '${curr}'`,
                        `'${top}' > '${curr}' and \`lastIndex['${top}'] = ${lastIndex.get(top)} > ${i}\`, so '${top}' can be placed later.`,
                        {
                            s, distinctChars,
                            phase: 2, phaseLabel: "PASS 2: STACK", phaseTone: "teal",
                            badgeText: "POP", badgeTone: "crimson", badgeIcon: "cross",
                            activeIdx: i, activeTone: "crimson",
                            currChar: curr, poppedChar: top, pushedChar: null,
                            lastIndex: new Map(lastIndex), inResult: new Set(inResult), stack: [...stack],
                            stackNote: `Popped '${top}' (inResult['${top}'] = false)`, stackNoteColor: PALETTE.crimsonBright,
                            condText: `'${top}' > '${curr}' && lastIndex['${top}'] (${lastIndex.get(top)}) > ${i}  ==>  POP`, condColor: PALETTE.crimsonBright,
                        }
                    )
                );
            }

            const prevBack = stack.length > 0 ? stack[stack.length - 1] : null;
            let stopReason = "stack empty";
            if (prevBack !== null) {
                if (prevBack <= curr) stopReason = `'${prevBack}' <= '${curr}'`;
                else stopReason = `lastIndex['${prevBack}'] (${lastIndex.get(prevBack)}) <= ${i}`;
            }

            stack.push(curr);
            inResult.add(curr);
            steps.push(
                makeStep(
                    `i = ${i}: push '${curr}'`,
                    `Stop popping (${stopReason}). Append '${curr}' and set \`inResult['${curr}'] = true\`.`,
                    {
                        s, distinctChars,
                        phase: 2, phaseLabel: "PASS 2: STACK", phaseTone: "teal",
                        badgeText: "PUSH", badgeTone: "teal", badgeIcon: "right",
                        activeIdx: i, activeTone: "teal",
                        currChar: curr, poppedChar: null, pushedChar: curr,
                        lastIndex: new Map(lastIndex), inResult: new Set(inResult), stack: [...stack],
                        stackNote: `Pushed '${curr}' (inResult['${curr}'] = true)`, stackNoteColor: PALETTE.tealBright,
                        condText: `Stop popping: ${stopReason}  ==>  push_back('${curr}')`, condColor: PALETTE.tealBright,
                    }
                )
            );
        }

        const ans = stack.join("");
        steps.push(
            makeStep(
                `Complete: return "${ans}"`,
                `Finished scanning all ${s.length} characters. Lexicographically smallest result is "${ans}".`,
                {
                    s, distinctChars,
                    phase: 3, phaseLabel: "COMPLETE", phaseTone: "teal",
                    badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                    activeIdx: null, activeTone: "emerald",
                    currChar: null, poppedChar: null, pushedChar: null,
                    lastIndex: new Map(lastIndex), inResult: new Set(inResult), stack: [...stack],
                    stackNote: `All ${distinctChars.length} distinct letters placed`, stackNoteColor: PALETTE.emerald,
                    condText: `return "${ans}"`, condColor: PALETTE.emerald,
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result: ans, computationComplete: true, playbackTruncated: truncated });
        return steps;
    },
};
