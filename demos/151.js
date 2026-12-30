/**
 * Interactive atelier SVG visualization for LeetCode #151: Reverse Words in a String.
 * Grounded strictly in `0/151. Reverse Words in a String.md`:
 *   - Approach 1: stringstream input(s) -> wordStack -> pop & append + " " -> trim trailing spaces.
 *   - Approach 2: stringstream input(s) -> reverse(word) & append + " " -> trim -> reverse(result).
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    TONES,
    createAtelierCanvas,
    drawArrowSegment,
    drawAtelierHeader,
    drawCard,
    drawPill,
    drawVectorIcon,
    estTextWidth,
    fitFontSize,
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

function extractWordsWithSpans(s) {
    const words = [];
    let i = 0;
    while (i < s.length) {
        while (i < s.length && /\s/.test(s[i])) i += 1;
        if (i >= s.length) break;
        const start = i;
        while (i < s.length && !/\s/.test(s[i])) i += 1;
        words.push({ text: s.slice(start, i), start, end: i - 1 });
    }
    return words;
}

function layoutCharStrip(str, yTop, maxCols, boxMaxW = 804) {
    const len = str.length;
    if (len === 0) {
        return { cells: [], rows: 1, height: 42, cellW: 26, cellH: 28, startX: 460 };
    }
    const rows = len > maxCols ? 2 : 1;
    const perRow = Math.ceil(len / rows);
    const gap = perRow > 22 ? 2 : 4;
    const cellW = Math.max(14, Math.min(30, Math.floor((boxMaxW - (perRow - 1) * gap) / perRow)));
    const cellH = rows === 1 ? 32 : 26;
    const rowGap = 14;
    const cells = [];

    for (let r = 0; r < rows; r += 1) {
        const sIdx = r * perRow;
        const eIdx = Math.min(len, sIdx + perRow);
        const count = eIdx - sIdx;
        const totalW = count * cellW + (count - 1) * gap;
        const sx = (920 - totalW) / 2;
        const ry = yTop + r * (cellH + rowGap);
        for (let idx = sIdx; idx < eIdx; idx += 1) {
            const x = sx + (idx - sIdx) * (cellW + gap);
            cells.push({ idx, ch: str[idx], x, y: ry, w: cellW, h: cellH, cx: x + cellW / 2, cy: ry + cellH / 2, row: r });
        }
    }
    const height = rows === 1 ? cellH : cellH * 2 + rowGap;
    return { cells, rows, height, cellW, cellH };
}

function renderCharTiles(svg, str, layout, opts = {}) {
    const { activeSpan = null, highlightRanges = [], trimLastSpace = false, isReversedAll = false } = opts;
    if (str.length === 0) {
        drawCard(svg, 310, layout.cells.length ? layout.cells[0].y : 100, 300, 30, PALETTE.border, 1.1, PALETTE.cardInner, 7);
        return;
    }

    for (const c of layout.cells) {
        const isSpace = /\s/.test(c.ch);
        const inActive = activeSpan && c.idx >= activeSpan[0] && c.idx <= activeSpan[1];
        const isTrimmed = trimLastSpace && c.idx === str.length - 1 && c.ch === " ";
        const rangeMatch = highlightRanges.find((rg) => c.idx >= rg.start && c.idx <= rg.end);

        let fill = isSpace ? PALETTE.bg : PALETTE.cardInner;
        let border = isSpace ? PALETTE.border : PALETTE.borderStrong;
        let fg = isSpace ? PALETTE.textSubtle : PALETTE.text;
        let bw = 1.1;

        if (isTrimmed) {
            fill = PALETTE.crimsonBg;
            border = PALETTE.crimson;
            fg = PALETTE.crimsonBright;
            bw = 1.8;
        } else if (inActive) {
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            bw = 1.8;
        } else if (isReversedAll) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 1.5;
        } else if (rangeMatch) {
            const tone = TONES[rangeMatch.tone] || TONES.teal;
            fill = tone.fill;
            border = tone.border;
            fg = tone.fg;
            bw = 1.5;
        }

        svg.appendChild(
            svgEl("rect", {
                x: c.x,
                y: c.y,
                width: c.w,
                height: c.h,
                rx: 5,
                fill,
                stroke: border,
                "stroke-width": bw,
                "stroke-dasharray": isSpace && !isTrimmed ? "2 2" : null,
            })
        );

        const disp = isSpace ? (isTrimmed ? "×" : "·") : c.ch;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: c.cx,
                    y: c.cy,
                    fill: fg,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(disp, c.w - 4, layout.cellW >= 24 ? 13 : 10.5, 8.5, true),
                    "font-weight": isSpace ? 400 : 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                disp
            )
        );
    }
}

function renderReverseWordsSvg(snap) {
    const { s, approach, badgeText, badgeTone, badgeIcon } = snap;
    const inputLayout = layoutCharStrip(s, 102, 28, 804);
    const inputCardY = 58;
    const inputCardH = 58 + inputLayout.height + 16;

    const midY = inputCardY + inputCardH + 14;
    const midH = approach === 1 ? 196 : 168;

    const resDisplay = snap.resultStr;
    const resLayout = layoutCharStrip(resDisplay, midY + midH + 54, 28, 804);
    const resCardY = midY + midH + 14;
    const resCardH = Math.max(106, 56 + resLayout.height + 24);
    const totalH = resCardY + resCardH + 20;

    const svg = createAtelierCanvas(920, totalH, `Reverse Words in a String: ${badgeText}`);

    drawAtelierHeader(svg, {
        title: "151. Reverse Words",
        subtitle: approach === 1 ? "|  Approach 1: Word Stack" : "|  Approach 2: Reverse Each + Reverse All",
        badgeText,
        badgeTone,
        badgeIcon,
    });

    // Top Card: Input string s
    drawCard(svg, 32, inputCardY, 856, inputCardH);
    svg.appendChild(svgEl("text", { x: 52, y: inputCardY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "s"));
    svg.appendChild(svgEl("text", { x: 70, y: inputCardY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" }, `(length = ${s.length}, words = ${snap.totalWords})`));
    drawPill(svg, 780, inputCardY + 20, 176, 22, "· marks whitespace", {
        fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 10, fontWeight: 600,
    });

    renderCharTiles(svg, s, inputLayout, {
        activeSpan: snap.activeSpan,
        highlightRanges: snap.parsedRanges,
    });

    // Middle Card
    if (approach === 1) {
        // Left: stringstream token extractor
        drawCard(svg, 32, midY, 316, midH, snap.activeWord ? PALETTE.brass : PALETTE.border, snap.activeWord ? 1.7 : 1.4);
        svg.appendChild(svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "STREAM EXTRACTION"));
        svg.appendChild(svgEl("text", { x: 52, y: midY + 46, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "dominant-baseline": "central" }, "input >> word"));

        drawCard(svg, 52, midY + 68, 276, 56, snap.activeWord ? PALETTE.brass : PALETTE.border, 1.4, PALETTE.cardInner, 9);
        const wordTxt = snap.activeWord ? `"${snap.activeWord}"` : "(idle)";
        svg.appendChild(svgEl("text", {
            x: 190, y: midY + 96,
            fill: snap.activeWord ? PALETTE.brassBright : PALETTE.textSubtle,
            "font-family": FONT_MONO,
            "font-size": fitFontSize(wordTxt, 250, 19, 11, true),
            "font-weight": 700,
            "text-anchor": "middle",
            "dominant-baseline": "central",
        }, wordTxt));

        svg.appendChild(svgEl("text", {
            x: 52, y: midY + 154,
            fill: snap.actionColor,
            "font-family": FONT_MONO,
            "font-size": fitFontSize(snap.actionText, 276, 11.5, 9, true),
            "dominant-baseline": "central",
        }, snap.actionText));

        // Right: wordStack (LIFO)
        const stackBorder = snap.phase === "pop" ? PALETTE.teal : snap.phase === "push" ? PALETTE.brass : PALETTE.border;
        drawCard(svg, 396, midY, 492, midH, stackBorder, snap.phase === "pop" || snap.phase === "push" ? 1.7 : 1.4);
        svg.appendChild(svgEl("text", { x: 416, y: midY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "wordStack"));
        svg.appendChild(svgEl("text", { x: 504, y: midY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" }, "(LIFO — last pushed pops first)"));
        drawPill(svg, 822, midY + 20, 96, 22, `size = ${snap.stack.length}`, {
            fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 10.5, fontWeight: 600,
        });

        const stackY = midY + 76;
        const maxShow = 6;
        const visibleStart = Math.max(0, snap.stack.length - maxShow);
        const visible = snap.stack.slice(visibleStart);
        if (visible.length === 0) {
            drawCard(svg, 416, stackY, 452, 54, PALETTE.border, 1.1, PALETTE.cardInner, 9);
            svg.appendChild(svgEl("text", { x: 642, y: stackY + 27, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "text-anchor": "middle", "dominant-baseline": "central" }, "empty stack"));
        } else {
            const gap = 8;
            const slotCount = visible.length + (visibleStart > 0 ? 1 : 0);
            const slotW = Math.min(98, Math.floor((444 - (slotCount - 1) * gap) / slotCount));
            let curX = 418;
            if (visibleStart > 0) {
                drawCard(svg, curX, stackY, slotW, 54, PALETTE.border, 1.1, PALETTE.cardInner, 8);
                svg.appendChild(svgEl("text", { x: curX + slotW / 2, y: stackY + 27, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, `+${visibleStart}`));
                curX += slotW + gap;
            }
            visible.forEach((w, idx) => {
                const isTop = idx === visible.length - 1;
                const sFill = isTop ? (snap.phase === "pop" ? PALETTE.tealBg : PALETTE.brassBg) : PALETTE.indigoBg;
                const sBord = isTop ? (snap.phase === "pop" ? PALETTE.teal : PALETTE.brass) : PALETTE.borderStrong;
                const sFg = isTop ? (snap.phase === "pop" ? PALETTE.tealBright : PALETTE.brassBright) : PALETTE.text;
                drawCard(svg, curX, stackY, slotW, 54, sBord, isTop ? 1.9 : 1.3, sFill, 8);
                svg.appendChild(svgEl("text", {
                    x: curX + slotW / 2, y: stackY + 27,
                    fill: sFg, "font-family": FONT_MONO,
                    "font-size": fitFontSize(w, slotW - 10, 13, 9, true),
                    "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central",
                }, w));
                if (isTop) {
                    drawPill(svg, curX + slotW / 2, stackY - 14, 52, 18, "TOP", {
                        fill: sFill, border: sBord, fg: sFg, fontFamily: FONT_UI, fontSize: 9.2,
                    });
                }
                curX += slotW + gap;
            });
            svg.appendChild(svgEl("text", { x: 418, y: midY + 158, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" }, "bottom"));
            svg.appendChild(svgEl("text", { x: 866, y: midY + 158, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" }, "top (popped next)"));
        }

        // Top-layer beam between extraction and stack
        if (snap.phase === "push") {
            drawArrowSegment(svg, [352, midY + 98], [394, midY + 98], PALETTE.brass, { width: 2.6, headLen: 9 });
        } else if (snap.phase === "pop") {
            drawArrowSegment(svg, [642, midY + midH - 18], [642, resCardY - 2], PALETTE.teal, { width: 2.6, headLen: 9 });
        }
    } else {
        // Approach 2: Word Reversal Chamber
        const isRevWord = snap.phase === "reverse_word";
        drawCard(svg, 32, midY, 856, midH, isRevWord ? PALETTE.teal : snap.phase === "reverse_all" ? PALETTE.emerald : PALETTE.border, 1.5);
        svg.appendChild(svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "WORD REVERSAL CHAMBER"));
        svg.appendChild(svgEl("text", { x: 868, y: midY + 20, fill: snap.actionColor, "font-family": FONT_MONO, "font-size": fitFontSize(snap.actionText, 500, 11.5, 9, true), "text-anchor": "end", "dominant-baseline": "central" }, snap.actionText));

        // Before word box
        drawCard(svg, 56, midY + 56, 290, 68, snap.activeWord ? PALETTE.brass : PALETTE.border, 1.5, PALETTE.cardInner, 10);
        svg.appendChild(svgEl("text", { x: 201, y: midY + 46, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, "extracted word"));
        const rawW = snap.activeWord ? `"${snap.activeWord}"` : "-";
        svg.appendChild(svgEl("text", {
            x: 201, y: midY + 90,
            fill: snap.activeWord ? PALETTE.brassBright : PALETTE.textSubtle,
            "font-family": FONT_MONO,
            "font-size": fitFontSize(rawW, 260, 20, 11, true),
            "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central",
        }, rawW));

        // Reversal arrow & label
        const arrowColor = isRevWord ? PALETTE.teal : PALETTE.borderStrong;
        drawArrowSegment(svg, [360, midY + 90], [560, midY + 90], arrowColor, { width: 2.5, headLen: 9 });
        drawPill(svg, 460, midY + 66, 174, 22, "reverse(word)", {
            fill: isRevWord ? PALETTE.tealBg : PALETTE.cardInner,
            border: arrowColor,
            fg: isRevWord ? PALETTE.tealBright : PALETTE.textSubtle,
            fontFamily: FONT_MONO, fontSize: 10.5, fontWeight: 700,
        });

        // After word box
        drawCard(svg, 574, midY + 56, 290, 68, snap.reversedWord ? PALETTE.teal : PALETTE.border, 1.5, snap.reversedWord ? PALETTE.tealBg : PALETTE.cardInner, 10);
        svg.appendChild(svgEl("text", { x: 719, y: midY + 46, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, "after reverse + \" \""));
        const revW = snap.reversedWord ? `"${snap.reversedWord} "` : "-";
        svg.appendChild(svgEl("text", {
            x: 719, y: midY + 90,
            fill: snap.reversedWord ? PALETTE.tealBright : PALETTE.textSubtle,
            "font-family": FONT_MONO,
            "font-size": fitFontSize(revW, 260, 20, 11, true),
            "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central",
        }, revW));

        if (isRevWord) {
            drawArrowSegment(svg, [719, midY + 128], [719, resCardY - 2], PALETTE.teal, { width: 2.4, headLen: 8.5 });
        }
        svg.appendChild(svgEl("text", { x: 56, y: midY + 148, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" }, "Rule: reversing each word twice (once alone, once inside result) restores spelling while reversing word order."));
    }

    // Bottom Card: result string
    const resOutline = snap.phase === "done" || snap.phase === "reverse_all" ? PALETTE.emerald : snap.phase === "trim" ? PALETTE.crimson : PALETTE.border;
    drawCard(svg, 32, resCardY, 856, resCardH, resOutline, snap.phase === "done" ? 1.9 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: resCardY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "result"));
    svg.appendChild(svgEl("text", { x: 112, y: resCardY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" }, `(length = ${resDisplay.length})`));

    if (resDisplay.length === 0) {
        svg.appendChild(svgEl("text", { x: 460, y: resCardY + 62, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "text-anchor": "middle", "dominant-baseline": "central" }, "\"\" (empty string)"));
    } else {
        renderCharTiles(svg, resDisplay, resLayout, {
            trimLastSpace: snap.phase === "trim",
            isReversedAll: snap.phase === "reverse_all" || snap.phase === "done",
        });
    }

    // Full-string reversal arc on Approach 2 reverse_all step
    if (snap.phase === "reverse_all" && resLayout.cells.length >= 2) {
        const first = resLayout.cells[0];
        const last = resLayout.cells[resLayout.cells.length - 1];
        if (first.row === last.row) {
            const p0 = [first.cx, first.y - 2];
            const p2 = [last.cx, last.y - 2];
            const p1 = [(p0[0] + p2[0]) / 2, first.y - 34];
            const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
            svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 7, "stroke-linecap": "round" }));
            svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.emerald, "stroke-width": 2.4, "stroke-linecap": "round" }));
            const apex = quadBezierPoint(p0, p1, p2, 0.5);
            drawPill(svg, apex[0], apex[1], 188, 22, "reverse(result)", {
                fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 10.5, fontWeight: 700,
            });
        }
    }

    const footText = snap.footerText || "O(n) time  |  O(n) space";
    svg.appendChild(svgEl("text", { x: 868, y: resCardY + 20, fill: snap.footerColor || PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(footText, 400, 11, 9, true), "text-anchor": "end", "dominant-baseline": "central" }, footText));

    if (snap.phase === "done") {
        drawVectorIcon(svg, 862, resCardY + resCardH - 18, "check", PALETTE.emerald, 0.95);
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
                    host.appendChild(renderReverseWordsSvg(snap));
                },
            },
        ],
    };
}

function validateInput(input) {
    const s = typeof input?.s === "string" ? input.s : "";
    if (s.length === 0) throw new Error("Input string s must not be empty.");
    if (s.length > 52) throw new Error("Please keep s at most 52 characters for clear visual layout.");
    return s;
}

function traceStack(input) {
    const s = validateInput(input);
    const words = extractWordsWithSpans(s);
    const steps = [];
    const stack = [];
    const parsedRanges = [];

    steps.push(makeStep("Initialize stream and wordStack", "stringstream skips leading, repeated, and trailing spaces.", {
        s, approach: 1, totalWords: words.length, phase: "init",
        badgeText: "INIT", badgeTone: "neutral", badgeIcon: null,
        activeSpan: null, parsedRanges: [], activeWord: null,
        stack: [], resultStr: "", actionText: "Ready to read words from input", actionColor: PALETTE.textMuted,
        footerText: "O(n) time  |  O(n) space", footerColor: PALETTE.textSubtle,
    }));

    for (const w of words) {
        stack.push(w.text);
        parsedRanges.push({ start: w.start, end: w.end, tone: "indigo" });
        steps.push(makeStep(`Push "${w.text}" onto wordStack`, `Read word "${w.text}" at [${w.start}..${w.end}] and pushed it onto wordStack.`, {
            s, approach: 1, totalWords: words.length, phase: "push",
            badgeText: "PUSH WORD", badgeTone: "brass", badgeIcon: "right",
            activeSpan: [w.start, w.end], parsedRanges: [...parsedRanges], activeWord: w.text,
            stack: [...stack], resultStr: "", actionText: `wordStack.push("${w.text}")`, actionColor: PALETTE.brassBright,
            footerText: `stack size = ${stack.length}`, footerColor: PALETTE.textSubtle,
        }));
    }

    let result = "";
    while (stack.length > 0) {
        const topWord = stack[stack.length - 1];
        result += `${topWord} `;
        const nextStack = stack.slice(0, -1);
        steps.push(makeStep(`Pop "${topWord}" and append`, `Appended "${topWord} " to result and popped it from wordStack.`, {
            s, approach: 1, totalWords: words.length, phase: "pop",
            badgeText: "POP & JOIN", badgeTone: "teal", badgeIcon: "down",
            activeSpan: null, parsedRanges: [...parsedRanges], activeWord: topWord,
            stack: [...stack], resultStr: result, actionText: `result += "${topWord} "; wordStack.pop();`, actionColor: PALETTE.tealBright,
            footerText: `remaining = ${nextStack.length}`, footerColor: PALETTE.textSubtle,
        }));
        stack.pop();
    }

    if (result.length > 0 && result.endsWith(" ")) {
        steps.push(makeStep("Trim trailing space", "result ends with ' ', so pop_back() removes the extra delimiter.", {
            s, approach: 1, totalWords: words.length, phase: "trim",
            badgeText: "TRIM SPACE", badgeTone: "crimson", badgeIcon: "cross",
            activeSpan: null, parsedRanges: [...parsedRanges], activeWord: null,
            stack: [], resultStr: result, actionText: "result.pop_back() removes trailing ' '", actionColor: PALETTE.crimsonBright,
            footerText: "Removing trailing space", footerColor: PALETTE.crimsonBright,
        }));
        result = result.slice(0, -1);
    }

    steps.push(makeStep(`Return "${result}"`, `All ${words.length} word(s) reversed and joined by single spaces.`, {
        s, approach: 1, totalWords: words.length, phase: "done",
        badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
        activeSpan: null, parsedRanges: [...parsedRanges], activeWord: null,
        stack: [], resultStr: result, actionText: `return "${result}"`, actionColor: PALETTE.emerald,
        footerText: `O(n) time  |  O(n) space  |  ${words.length} word(s)`, footerColor: PALETTE.emerald,
    }));

    Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: false });
    return steps;
}

function traceReverseBoth(input) {
    const s = validateInput(input);
    const words = extractWordsWithSpans(s);
    const steps = [];
    const parsedRanges = [];
    let result = "";

    steps.push(makeStep("Initialize stream and result", "Approach 2 reverses each word individually, trims, then reverses result.", {
        s, approach: 2, totalWords: words.length, phase: "init",
        badgeText: "INIT", badgeTone: "neutral", badgeIcon: null,
        activeSpan: null, parsedRanges: [], activeWord: null, reversedWord: null,
        resultStr: "", actionText: "Ready to extract and reverse words", actionColor: PALETTE.textMuted,
        footerText: "O(n) time  |  O(n) space", footerColor: PALETTE.textSubtle,
    }));

    for (const w of words) {
        const rev = [...w.text].reverse().join("");
        result += `${rev} `;
        parsedRanges.push({ start: w.start, end: w.end, tone: "teal" });
        steps.push(makeStep(`Reverse "${w.text}" -> "${rev}"`, `Reversed word in place and appended "${rev} " to result.`, {
            s, approach: 2, totalWords: words.length, phase: "reverse_word",
            badgeText: "REVERSE WORD", badgeTone: "teal", badgeIcon: "right",
            activeSpan: [w.start, w.end], parsedRanges: [...parsedRanges], activeWord: w.text, reversedWord: rev,
            resultStr: result, actionText: `reverse("${w.text}") -> "${rev}"`, actionColor: PALETTE.tealBright,
            footerText: `result length = ${result.length}`, footerColor: PALETTE.textSubtle,
        }));
    }

    if (result.length > 0 && result.endsWith(" ")) {
        steps.push(makeStep("Trim trailing space", "Remove the extra trailing space before reversing the whole string.", {
            s, approach: 2, totalWords: words.length, phase: "trim",
            badgeText: "TRIM SPACE", badgeTone: "crimson", badgeIcon: "cross",
            activeSpan: null, parsedRanges: [...parsedRanges], activeWord: null, reversedWord: null,
            resultStr: result, actionText: "while (result.back() == ' ') result.pop_back();", actionColor: PALETTE.crimsonBright,
            footerText: "Removing trailing space", footerColor: PALETTE.crimsonBright,
        }));
        result = result.slice(0, -1);
    }

    if (result.length > 0) {
        const finalResult = [...result].reverse().join("");
        steps.push(makeStep("Reverse full result string", `reverse(begin(result), end(result)) flips "${result}" into "${finalResult}".`, {
            s, approach: 2, totalWords: words.length, phase: "reverse_all",
            badgeText: "REVERSE ALL", badgeTone: "emerald", badgeIcon: "left",
            activeSpan: null, parsedRanges: [...parsedRanges], activeWord: null, reversedWord: null,
            resultStr: finalResult, actionText: `reverse(result) -> "${finalResult}"`, actionColor: PALETTE.emerald,
            footerText: "Word order reversed & spelling restored", footerColor: PALETTE.emerald,
        }));
        result = finalResult;
    }

    steps.push(makeStep(`Return "${result}"`, "Finished double-reversal word ordering in linear time.", {
        s, approach: 2, totalWords: words.length, phase: "done",
        badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
        activeSpan: null, parsedRanges: [...parsedRanges], activeWord: null, reversedWord: null,
        resultStr: result, actionText: `return "${result}"`, actionColor: PALETTE.emerald,
        footerText: `O(n) time  |  O(n) space  |  ${words.length} word(s)`, footerColor: PALETTE.emerald,
    }));

    Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: false });
    return steps;
}

const WORD_POOL = [
    "sky", "blue", "code", "stack", "graph", "tree", "swift", "craft",
    "brass", "ink", "echo", "node", "path", "grid", "wave", "mint",
    "sort", "loop", "edge", "root", "leaf", "beam", "arc", "key",
];

function randomInput() {
    const count = 2 + Math.floor(Math.random() * 4);
    const chosen = [];
    for (let i = 0; i < count; i += 1) {
        chosen.push(WORD_POOL[Math.floor(Math.random() * WORD_POOL.length)]);
    }
    const lead = " ".repeat(Math.floor(Math.random() * 3));
    const tail = " ".repeat(Math.floor(Math.random() * 3));
    const joined = chosen
        .map((w, idx) => (idx === 0 ? w : " ".repeat(1 + Math.floor(Math.random() * 3)) + w))
        .join("");
    return { s: `${lead}${joined}${tail}` };
}

export default {
    id: 151,
    title: "151. Reverse Words in a String",
    subtitle: "Compare LIFO `wordStack` reversal vs double-reversal (`reverse(word)` then `reverse(result)`).",
    stageOnly: true,
    presets: [
        { name: "Extra Spaces", input: { s: "  the sky   is blue  " } },
        { name: "Hello World", input: { s: "  hello world  " } },
        { name: "Good Example", input: { s: "a good   example" } },
        { name: "Single Word", input: { s: "atelier" } },
    ],
    fields: [
        {
            key: "s",
            label: "s (input string, up to 52 chars)",
            type: "text",
            placeholder: "  the sky   is blue  ",
        },
    ],
    randomInput,
    approaches: [
        {
            name: "Approach 1: Word Stack",
            subtitle: "Push words from `stringstream input(s)` onto `wordStack`, pop in reverse order, and trim trailing space.",
            code: [
                "stringstream input(s);",
                "string word;",
                "stack<string> wordStack;",
                "string result = \"\";",
                "",
                "while (input >> word)",
                "    wordStack.push(word);",
                "",
                "while (!wordStack.empty()) {",
                "    result += wordStack.top() + \" \";",
                "    wordStack.pop();",
                "}",
                "",
                "while (!result.empty() && result.back() == ' ')",
                "    result.pop_back();",
                "",
                "return result;",
            ],
            trace: traceStack,
        },
        {
            name: "Approach 2: Reverse Each + All",
            subtitle: "Reverse every extracted `word`, append with a single space, trim trailing space, then reverse `result`.",
            code: [
                "stringstream input(s);",
                "string word;",
                "string result = \"\";",
                "",
                "while (input >> word) {",
                "    reverse(begin(word), end(word));",
                "    result += word + \" \";",
                "}",
                "",
                "while (!result.empty() && result.back() == ' ')",
                "    result.pop_back();",
                "",
                "reverse(begin(result), end(result));",
                "",
                "return result;",
            ],
            trace: traceReverseBoth,
        },
    ],
};
