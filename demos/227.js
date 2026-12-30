/**
 * Bespoke obsidian atelier SVG visualization for LeetCode #227: Basic Calculator II.
 * Grounded strictly in `0/227. Basic Calculator II.md`:
 *   - s.push_back('+');
 *   - stack<int> terms; int currentNum = 0; char pendingOp = '+';
 *   - skip ' ', accumulate digits into currentNum, else apply pendingOp (+, -, *, /).
 *   - sum remaining terms into result and return result.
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

function validateExpression(raw) {
    const s = String(raw ?? "");
    if (!s.trim()) throw new Error("Expression s cannot be empty.");
    if (s.length > 36) throw new Error("Please enter an expression of at most 36 characters.");
    if (!/^[0-9+\-*/ ]+$/.test(s)) {
        throw new Error("Expression may only contain digits, spaces, and operators + - * /.");
    }

    let expectNum = true;
    let cur = 0;
    let lastOp = "+";
    const stripped = s + "+";
    for (let i = 0; i < stripped.length; i += 1) {
        const ch = stripped[i];
        if (ch === " ") continue;
        if (ch >= "0" && ch <= "9") {
            cur = cur * 10 + (ch.charCodeAt(0) - 48);
            expectNum = false;
        } else {
            if (expectNum) throw new Error(`Unexpected operator '${ch}' at index ${i}.`);
            if (lastOp === "/" && cur === 0) throw new Error("Division by zero is not allowed.");
            lastOp = ch;
            cur = 0;
            expectNum = true;
        }
    }
    return s;
}

function renderCalcSvg(snap) {
    const W = 920;
    const chars = snap.chars;
    const n = chars.length;

    // Expression tape layout: single row if <= 20 chars, else wrap to 2 rows
    const twoRows = n > 20;
    const perRow = twoRows ? Math.ceil(n / 2) : n;
    const gap = twoRows ? 5 : n <= 12 ? 9 : 6;
    const tileW = Math.min(44, Math.max(24, Math.floor((808 - (perRow - 1) * gap) / perRow)));
    const tileH = twoRows ? 36 : 42;
    const rowGap = 24;
    const tapeCardY = 60;
    const tapeCardH = twoRows ? 148 : 114;

    const midY = tapeCardY + tapeCardH + 14;
    const midH = 236;
    const botY = midY + midH + 14;
    const totalH = botY + 68 + 20;

    const svg = createAtelierCanvas(W, totalH, `Basic Calculator II state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "227. Basic Calculator II",
        subtitle: `|  Pending operator + term stack`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width: W,
    });

    // 1. Expression Tape Card
    drawCard(svg, 32, tapeCardY, W - 64, tapeCardH);
    svg.appendChild(
        svgEl("text", { x: 52, y: tapeCardY + 19, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "s + '+'")
    );
    svg.appendChild(
        svgEl("text", { x: 120, y: tapeCardY + 19, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" }, `(length = ${n}, last tile is sentinel)`)
    );
    const activeTone = TONES[snap.activeTone] || TONES.brass;

    for (let idx = 0; idx < n; idx += 1) {
        const ch = chars[idx];
        const row = twoRows && idx >= perRow ? 1 : 0;
        const rowStart = row * perRow;
        const rowCount = Math.min(perRow, n - rowStart);
        const totalRowW = rowCount * tileW + (rowCount - 1) * gap;
        const startX = (W - totalRowW) / 2;
        const local = idx - rowStart;
        const x = startX + local * (tileW + gap);
        const y = tapeCardY + 46 + row * (tileH + rowGap);
        const isSentinel = idx === n - 1;
        const isActive = snap.activeIdx === idx;
        const isPast = snap.activeIdx !== null ? idx < snap.activeIdx : snap.phase === "sum" || snap.phase === "done";
        const isSpace = ch === " ";

        let fill = PALETTE.cardInner;
        let border = isSentinel ? PALETTE.brass : PALETTE.borderStrong;
        let fg = isSpace ? PALETTE.textSubtle : isSentinel ? PALETTE.brassBright : PALETTE.text;
        let dashed = isSentinel && !isActive ? "4 3" : null;
        let bw = 1.3;

        if (isActive) {
            svg.appendChild(svgEl("rect", { x: x - 3, y: y - 3, width: tileW + 6, height: tileH + 6, rx: 9, fill: "none", stroke: activeTone.glow, "stroke-width": 3.5 }));
            fill = activeTone.fill;
            border = activeTone.border;
            fg = activeTone.fg;
            dashed = null;
            bw = 2.0;
        } else if (isPast) {
            border = PALETTE.border;
            fg = PALETTE.textSubtle;
        }

        svg.appendChild(svgEl("rect", { x, y, width: tileW, height: tileH, rx: 7, fill, stroke: border, "stroke-width": bw, "stroke-dasharray": dashed }));

        const displayChar = isSpace ? "·" : ch;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: x + tileW / 2,
                    y: y + tileH / 2,
                    fill: fg,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(displayChar, tileW - 8, 16, 10, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                displayChar
            )
        );

        svg.appendChild(
            svgEl("text", { x: x + tileW / 2, y: y + tileH + 11, fill: isActive ? activeTone.fg : isSentinel ? PALETTE.brass : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 8.5, "text-anchor": "middle", "dominant-baseline": "central" }, isSentinel ? "end" : String(idx))
        );

        if (isActive) {
            drawVectorIcon(svg, x + tileW / 2, y - 9, "down", activeTone.border, 0.72);
        }
    }

    // 2. Middle Left: Parser State & Operation Box
    drawCard(svg, 32, midY, 434, midH, snap.opTone === "teal" ? PALETTE.teal : snap.opTone === "brass" ? PALETTE.brass : PALETTE.border, snap.opTone ? 1.7 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "PARSER REGISTERS")
    );

    const regY = midY + 42;
    drawCard(svg, 52, regY, 178, 62, snap.opTone === "brass" ? PALETTE.brass : PALETTE.borderStrong, 1.3, PALETTE.cardInner, 9);
    svg.appendChild(svgEl("text", { x: 141, y: regY + 18, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, "pendingOp"));
    svg.appendChild(svgEl("text", { x: 141, y: regY + 43, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 24, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `'${snap.pendingOp}'`));

    drawCard(svg, 246, regY, 200, 62, snap.opTone === "indigo" ? PALETTE.indigo : PALETTE.borderStrong, 1.3, PALETTE.cardInner, 9);
    svg.appendChild(svgEl("text", { x: 346, y: regY + 18, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, "currentNum"));
    const curStr = String(snap.currentNum);
    svg.appendChild(svgEl("text", { x: 346, y: regY + 43, fill: PALETTE.indigo, "font-family": FONT_MONO, "font-size": fitFontSize(curStr, 172, 24, 14, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, curStr));

    // Action Box
    const actY = midY + 122;
    const actTone = snap.opTone ? TONES[snap.opTone] || TONES.neutral : TONES.neutral;
    drawCard(svg, 52, actY, 394, 62, actTone.border, 1.5, actTone.fill, 9);
    svg.appendChild(svgEl("text", { x: 249, y: actY + 21, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.8, "font-weight": 700, "letter-spacing": "0.06em", "text-anchor": "middle", "dominant-baseline": "central" }, snap.opHeader));
    svg.appendChild(svgEl("text", { x: 249, y: actY + 44, fill: actTone.fg, "font-family": FONT_MONO, "font-size": fitFontSize(snap.opFormula, 368, 15, 10, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.opFormula));

    // Small rule reminder
    svg.appendChild(
        svgEl("text", { x: 52, y: midY + 208, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" }, "Precedence:  * and / pop top & replace  |  + and - push signed term")
    );

    // 3. Middle Right: terms Stack
    const stCardX = 496;
    const stCardW = 392;
    drawCard(svg, stCardX, midY, stCardW, midH, snap.stackGlow ? PALETTE[snap.stackGlow] || PALETTE.border : PALETTE.border, snap.stackGlow ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: stCardX + 20, y: midY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "terms")
    );
    svg.appendChild(
        svgEl("text", { x: stCardX + 74, y: midY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" }, "(stack<int>)")
    );
    drawPill(svg, stCardX + stCardW - 56, midY + 20, 76, 22, `size = ${snap.stack.length}`, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10,
    });

    const maxVisible = 6;
    const stackBottomY = midY + midH - 22;
    const slotH = 26;
    const slotGap = 5;
    const slotW = stCardW - 44;
    const slotX = stCardX + 22;

    if (snap.stack.length === 0) {
        drawCard(svg, slotX, midY + 100, slotW, 44, PALETTE.border, 1.1, PALETTE.cardInner, 8);
        svg.appendChild(svgEl("text", { x: slotX + slotW / 2, y: midY + 122, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" }, "empty stack"));
    } else {
        const startIdx = Math.max(0, snap.stack.length - maxVisible);
        const visible = snap.stack.slice(startIdx);
        for (let i = 0; i < visible.length; i += 1) {
            const val = visible[i];
            const isTop = i === visible.length - 1;
            const sy = stackBottomY - (i + 1) * slotH - i * slotGap;
            const sFill = isTop && snap.topHighlight ? (TONES[snap.topHighlight] || TONES.teal).fill : PALETTE.cardInner;
            const sBorder = isTop && snap.topHighlight ? (TONES[snap.topHighlight] || TONES.teal).border : isTop ? PALETTE.teal : PALETTE.borderStrong;
            const sFg = isTop && snap.topHighlight ? (TONES[snap.topHighlight] || TONES.teal).fg : PALETTE.text;
            drawCard(svg, slotX, sy, slotW, slotH, sBorder, isTop ? 1.7 : 1.2, sFill, 7);
            const vStr = String(val);
            svg.appendChild(svgEl("text", { x: slotX + 16, y: sy + slotH / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "dominant-baseline": "central" }, `[${startIdx + i}]`));
            svg.appendChild(svgEl("text", { x: slotX + slotW / 2, y: sy + slotH / 2, fill: sFg, "font-family": FONT_MONO, "font-size": fitFontSize(vStr, 150, 13.5, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, vStr));
            if (isTop) {
                drawPill(svg, slotX + slotW - 36, sy + slotH / 2, 52, 17, "TOP", {
                    fill: PALETTE.tealBg,
                    border: PALETTE.teal,
                    fg: PALETTE.tealBright,
                    fontFamily: FONT_MONO,
                    fontSize: 9,
                });
            }
        }
        if (startIdx > 0) {
            svg.appendChild(svgEl("text", { x: slotX + slotW / 2, y: midY + 46, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" }, `... ${startIdx} deeper term${startIdx === 1 ? "" : "s"} ...`));
        }
    }

    // Beam connecting action box to stack on push/pop/sum
    if (snap.beamColor) {
        const p0 = [448, actY + 31];
        const p2 = [stCardX + 4, snap.beamTargetY ?? midY + 122];
        const p1 = [472, (p0[1] + p2[1]) / 2];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: snap.beamColor, "stroke-width": 2.4, "stroke-linecap": "round" }));
        drawArrowhead(svg, quadBezierPoint(p0, p1, p2, 0.8), p2, snap.beamColor, 8.5, 4.5);
    }

    // 4. Bottom Return Card
    const retCy = botY + 34;
    const isDone = snap.phase === "done";
    drawCard(svg, 32, botY, W - 64, 68, isDone ? PALETTE.emerald : PALETTE.border, isDone ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "SUM & RETURN"));
    const resStr = `result = ${snap.result}`;
    const resW = Math.max(136, Math.ceil(estTextWidth(resStr, 16, true) + 38));
    drawPill(svg, 330, retCy, resW, 38, resStr, {
        fill: isDone ? PALETTE.emeraldBg : snap.phase === "sum" ? PALETTE.tealBg : PALETTE.cardInner,
        border: isDone ? PALETTE.emerald : snap.phase === "sum" ? PALETTE.teal : PALETTE.borderStrong,
        fg: isDone ? PALETTE.emerald : snap.phase === "sum" ? PALETTE.tealBright : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 16,
        fontWeight: 700,
        icon: isDone ? "check" : null,
    });
    svg.appendChild(svgEl("text", { x: W - 52, y: retCy, fill: isDone ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(snap.footerText, 380, 12, 9, true), "text-anchor": "end", "dominant-baseline": "central" }, snap.footerText));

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
                    host.appendChild(renderCalcSvg(snap));
                },
            },
        ],
    };
}

function randomInput() {
    const ops = ["+", "-", "*", "/"];
    const terms = 3 + Math.floor(Math.random() * 3);
    const parts = [String(1 + Math.floor(Math.random() * 15))];
    for (let i = 1; i < terms; i += 1) {
        const op = ops[Math.floor(Math.random() * ops.length)];
        const rhs = op === "/" ? 1 + Math.floor(Math.random() * 5) : 1 + Math.floor(Math.random() * 12);
        const sp1 = Math.random() < 0.3 ? " " : "";
        const sp2 = Math.random() < 0.3 ? " " : "";
        parts.push(`${sp1}${op}${sp2}${rhs}`);
    }
    return { s: parts.join("") };
}

export default {
    id: 227,
    title: "227. Basic Calculator II",
    subtitle: "Append sentinel `'+'`, defer `+`/`-` onto `terms`, and resolve `*`/`/` immediately against `terms.top()`.",
    stageOnly: true,
    presets: [
        { name: "Precedence", input: { s: "3+2*2" } },
        { name: "Spaces & Div", input: { s: " 3/2 " } },
        { name: "Mixed Ops", input: { s: " 3+5 / 2 " } },
        { name: "Multi-Digit", input: { s: "14-3*2+8/4" } },
    ],
    fields: [
        {
            key: "s",
            label: "s (arithmetic expression)",
            type: "text",
            placeholder: "3+2*2",
        },
    ],
    code: [
        "s.push_back('+');",
        "int length = s.size();",
        "stack<int> terms;",
        "int currentNum = 0;",
        "char pendingOp = '+';",
        "",
        "for (int i = 0; i < length; ++i) {",
        "    if (s[i] == ' ') continue;",
        "    if (isdigit(s[i])) {",
        "        currentNum = currentNum * 10 + (s[i] - '0');",
        "    } else {",
        "        if (pendingOp == '+') terms.push(currentNum);",
        "        else if (pendingOp == '-') terms.push(-currentNum);",
        "        else {",
        "            int leftOperand = terms.top(); terms.pop();",
        "            if (pendingOp == '*') terms.push(leftOperand * currentNum);",
        "            else terms.push(leftOperand / currentNum);",
        "        }",
        "        pendingOp = s[i];",
        "        currentNum = 0;",
        "    }",
        "}",
        "int result = 0;",
        "while (!terms.empty()) { result += terms.top(); terms.pop(); }",
        "return result;",
    ],
    randomInput,
    trace(input) {
        const raw = validateExpression(input?.s ?? "");
        const expr = raw + "+";
        const chars = [...expr];
        const steps = [];
        const terms = [];
        let currentNum = 0;
        let pendingOp = "+";
        let result = 0;

        steps.push(
            makeStep(
                "Append sentinel '+' and initialize",
                `Appended '+' at index ${chars.length - 1} so the final operand is flushed automatically.`,
                {
                    chars,
                    activeIdx: null,
                    activeTone: "neutral",
                    pendingOp,
                    currentNum,
                    stack: [],
                    result: 0,
                    phase: "init",
                    badgeText: "INIT",
                    badgeTone: "neutral",
                    badgeIcon: null,
                    opHeader: "SETUP",
                    opFormula: "s.push_back('+'); pendingOp = '+'",
                    opTone: null,
                    stackGlow: null,
                    topHighlight: null,
                    beamColor: null,
                    footerText: "O(n) time  |  O(n) space",
                }
            )
        );

        for (let i = 0; i < chars.length; i += 1) {
            const ch = chars[i];
            if (ch === " ") {
                steps.push(
                    makeStep(
                        `i = ${i}: skip space`,
                        "Whitespace is ignored.",
                        {
                            chars,
                            activeIdx: i,
                            activeTone: "neutral",
                            pendingOp,
                            currentNum,
                            stack: [...terms],
                            result: 0,
                            phase: "scan",
                            badgeText: "SKIP ' '",
                            badgeTone: "neutral",
                            badgeIcon: null,
                            opHeader: "WHITESPACE",
                            opFormula: `s[${i}] == ' ' -> continue`,
                            opTone: null,
                            stackGlow: null,
                            topHighlight: null,
                            beamColor: null,
                            footerText: `scanning ${i + 1} / ${chars.length}`,
                        }
                    )
                );
                continue;
            }

            if (ch >= "0" && ch <= "9") {
                const prev = currentNum;
                const digit = ch.charCodeAt(0) - 48;
                currentNum = (currentNum * 10 + digit) | 0;
                steps.push(
                    makeStep(
                        `i = ${i}: digit '${ch}' -> currentNum = ${currentNum}`,
                        `Accumulate digit: ${prev} * 10 + ${digit} = ${currentNum}.`,
                        {
                            chars,
                            activeIdx: i,
                            activeTone: "indigo",
                            pendingOp,
                            currentNum,
                            stack: [...terms],
                            result: 0,
                            phase: "scan",
                            badgeText: `DIGIT '${ch}'`,
                            badgeTone: "indigo",
                            badgeIcon: null,
                            opHeader: "BUILD INTEGER",
                            opFormula: `${prev} * 10 + ${digit} = ${currentNum}`,
                            opTone: "indigo",
                            stackGlow: null,
                            topHighlight: null,
                            beamColor: null,
                            footerText: `pendingOp = '${pendingOp}'`,
                        }
                    )
                );
            } else {
                const isSentinel = i === chars.length - 1;
                let formula = "";
                let opTone = "teal";
                let pushedVal = 0;

                if (pendingOp === "+") {
                    pushedVal = currentNum;
                    terms.push(pushedVal);
                    formula = `terms.push(${pushedVal})`;
                } else if (pendingOp === "-") {
                    pushedVal = -currentNum;
                    terms.push(pushedVal);
                    formula = `terms.push(${pushedVal})`;
                } else {
                    const leftOperand = terms.pop();
                    pushedVal = pendingOp === "*" ? Math.imul(leftOperand, currentNum) : Math.trunc(leftOperand / currentNum);
                    terms.push(pushedVal);
                    formula = `pop ${leftOperand}, push(${leftOperand} ${pendingOp} ${currentNum} = ${pushedVal})`;
                    opTone = "brass";
                }

                const oldOp = pendingOp;
                pendingOp = ch;
                const appliedNum = currentNum;
                currentNum = 0;

                steps.push(
                    makeStep(
                        `i = ${i}: apply '${oldOp}' with ${appliedNum}${isSentinel ? " (sentinel)" : ""}`,
                        `${formula}; then set pendingOp = '${pendingOp}', currentNum = 0.`,
                        {
                            chars,
                            activeIdx: i,
                            activeTone: opTone,
                            pendingOp,
                            currentNum,
                            stack: [...terms],
                            result: 0,
                            phase: "scan",
                            badgeText: isSentinel ? "FLUSH" : `APPLY '${oldOp}'`,
                            badgeTone: opTone,
                            badgeIcon: "right",
                            opHeader: isSentinel ? "SENTINEL FLUSH" : `APPLY pendingOp '${oldOp}'`,
                            opFormula: formula,
                            opTone,
                            stackGlow: opTone,
                            topHighlight: opTone,
                            beamColor: opTone === "brass" ? PALETTE.brass : PALETTE.teal,
                            footerText: `next pendingOp = '${pendingOp}'`,
                        }
                    )
                );
            }
        }

        while (terms.length > 0) {
            const top = terms.pop();
            const prevResult = result;
            result = (result + top) | 0;
            steps.push(
                makeStep(
                    `Pop ${top} -> result = ${result}`,
                    `Add popped term ${top}: ${prevResult} + (${top}) = ${result}.`,
                    {
                        chars,
                        activeIdx: null,
                        activeTone: "teal",
                        pendingOp,
                        currentNum: 0,
                        stack: [...terms],
                        result,
                        phase: "sum",
                        badgeText: "SUM STACK",
                        badgeTone: "teal",
                        badgeIcon: "down",
                        opHeader: "ACCUMULATE RESULT",
                        opFormula: `result = ${prevResult} + (${top}) = ${result}`,
                        opTone: "teal",
                        stackGlow: "teal",
                        topHighlight: "teal",
                        beamColor: PALETTE.teal,
                        footerText: `${terms.length} term${terms.length === 1 ? "" : "s"} left`,
                    }
                )
            );
        }

        steps.push(
            makeStep(
                `Return ${result}`,
                `All terms summed; final expression value is ${result}.`,
                {
                    chars,
                    activeIdx: null,
                    activeTone: "emerald",
                    pendingOp,
                    currentNum: 0,
                    stack: [],
                    result,
                    phase: "done",
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    opHeader: "EVALUATED",
                    opFormula: `return ${result}`,
                    opTone: "emerald",
                    stackGlow: null,
                    topHighlight: null,
                    beamColor: null,
                    footerText: `Expression evaluates to ${result}`,
                }
            )
        );

        Object.assign(steps.at(-1), { result, computationComplete: true });
        return steps;
    },
};
