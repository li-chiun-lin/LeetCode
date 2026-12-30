/**
 * Interactive atelier SVG visualization for LeetCode #150: Evaluate Reverse Polish Notation.
 * Grounded strictly in `0/150. Evaluate Reverse Polish Notation.md`:
 *   - stack<long long> operands;
 *   - for (auto token : tokens):
 *       if +, -, *, /: pop right first, pop left second, push left <op> right (truncate toward zero)
 *       else: operands.push(stoll(token))
 *   - return operands.top();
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
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

const OPS = new Set(["+", "-", "*", "/"]);

function renderRpnSvg(snap) {
    const { tokens, activeIdx, stackVals } = snap;
    const width = 920;
    const n = tokens.length;

    const perRow = Math.min(12, Math.max(1, n));
    const rows = Math.ceil(n / perRow);
    const tokCardH = 44 + rows * 38;
    const midY = 58 + tokCardH + 12;
    const midH = 266;
    const botY = midY + midH + 12;
    const totalH = botY + 68 + 20;

    const svg = createAtelierCanvas(width, totalH, `Evaluate RPN state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "150. Evaluate RPN",
        subtitle: `|  ${n} tokens  |  Postfix operand stack`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width,
    });

    // 1. Top Card: tokens ribbon
    drawCard(svg, 32, 58, 856, tokCardH);
    svg.appendChild(svgEl("text", { x: 50, y: 76, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "tokens"));
    svg.appendChild(svgEl("text", { x: 870, y: 76, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" }, activeIdx >= 0 && activeIdx < n ? `index ${activeIdx} / ${n - 1}` : `${n} tokens`));

    const gap = 8;
    const chipW = Math.min(62, Math.floor((812 - (perRow - 1) * gap) / perRow));
    for (let i = 0; i < n; i += 1) {
        const r = Math.floor(i / perRow);
        const c = i % perRow;
        const rowLen = r === rows - 1 ? n - r * perRow : perRow;
        const totalRowW = rowLen * chipW + (rowLen - 1) * gap;
        const x = (width - totalRowW) / 2 + c * (chipW + gap);
        const y = 96 + r * 38;
        const tok = tokens[i];
        const isOp = OPS.has(tok);
        const isActive = i === activeIdx;
        const isDone = activeIdx !== null && i < activeIdx;

        const t = isActive ? (TONES[snap.activeTone || "brass"] || TONES.brass) : null;
        if (isActive) {
            svg.appendChild(svgEl("rect", { x: x - 3, y: y - 3, width: chipW + 6, height: 34, rx: 10, fill: "none", stroke: t.glow, "stroke-width": 3.5 }));
        }
        const fill = isActive ? t.fill : isDone ? PALETTE.indigoBg : isOp ? PALETTE.brassBg : PALETTE.cardInner;
        const border = isActive ? t.border : isDone ? PALETTE.border : isOp ? PALETTE.brass : PALETTE.borderStrong;
        const fg = isActive ? t.fg : isDone ? PALETTE.textSubtle : isOp ? PALETTE.brassBright : PALETTE.text;
        drawCard(svg, x, y, chipW, 28, border, isActive ? 2 : 1.3, fill, 7);
        svg.appendChild(svgEl("text", { x: x + chipW / 2, y: y + 14, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(tok, chipW - 8, 13, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, tok));
    }

    // 2. Middle Left Card: operands stack tower
    const stX = 32;
    const stW = 376;
    drawCard(svg, stX, midY, stW, midH);
    svg.appendChild(svgEl("text", { x: stX + 18, y: midY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "operands"));
    svg.appendChild(svgEl("text", { x: stX + 100, y: midY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" }, "stack<long long>"));
    drawPill(svg, stX + stW - 56, midY + 20, 74, 21, `size = ${stackVals.length}`, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10,
    });

    const floorY = midY + midH - 22;
    svg.appendChild(svgEl("line", { x1: stX + 46, y1: floorY, x2: stX + stW - 46, y2: floorY, stroke: PALETTE.borderStrong, "stroke-width": 2 }));

    const MAX_SLOTS = 6;
    const slotH = 30;
    const slotGap = 5;
    const visible = stackVals.slice(Math.max(0, stackVals.length - MAX_SLOTS));
    const hiddenBelow = Math.max(0, stackVals.length - MAX_SLOTS);

    if (stackVals.length === 0) {
        svg.appendChild(svgEl("text", { x: stX + stW / 2, y: floorY - 82, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "text-anchor": "middle", "dominant-baseline": "central" }, "empty stack"));
    } else {
        visible.forEach((val, idx) => {
            const y = floorY - 8 - (idx + 1) * slotH - idx * slotGap;
            const isTop = idx === visible.length - 1;
            const fill = isTop && snap.highlightTop ? (TONES[snap.topTone || "teal"] || TONES.teal).fill : PALETTE.cardInner;
            const border = isTop && snap.highlightTop ? (TONES[snap.topTone || "teal"] || TONES.teal).border : PALETTE.borderStrong;
            const fg = isTop && snap.highlightTop ? (TONES[snap.topTone || "teal"] || TONES.teal).fg : PALETTE.text;
            drawCard(svg, stX + 86, y, 204, slotH, border, isTop ? 1.9 : 1.2, fill, 7);
            svg.appendChild(svgEl("text", { x: stX + 188, y: y + slotH / 2, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(String(val), 184, 14.5, 10, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(val)));
            if (isTop) {
                drawPill(svg, stX + 46, y + slotH / 2, 52, 18, "top()", {
                    fill: PALETTE.tealBg,
                    border: PALETTE.teal,
                    fg: PALETTE.tealBright,
                    fontFamily: FONT_MONO,
                    fontSize: 9.2,
                });
            }
        });
        if (hiddenBelow > 0) {
            svg.appendChild(svgEl("text", { x: stX + stW / 2, y: floorY + 11, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" }, `+ ${hiddenBelow} lower ${hiddenBelow === 1 ? "item" : "items"}`));
        }
    }

    // 3. Middle Right Card: Evaluation ALU
    const aluX = 432;
    const aluW = 456;
    const aluOutline = snap.badgeTone === "emerald" ? PALETTE.emerald : snap.opToken ? PALETTE.brass : PALETTE.border;
    drawCard(svg, aluX, midY, aluW, midH, aluOutline, aluOutline === PALETTE.border ? 1.4 : 1.7);
    svg.appendChild(svgEl("text", { x: aluX + 20, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "EVALUATION UNIT"));

    if (snap.opToken && snap.leftVal !== null && snap.rightVal !== null) {
        // Show left (2nd popped) op right (1st popped) = result
        drawCard(svg, aluX + 28, midY + 58, 146, 62, PALETTE.indigo, 1.6, PALETTE.indigoBg, 10);
        svg.appendChild(svgEl("text", { x: aluX + 101, y: midY + 75, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, "left (2nd popped)"));
        svg.appendChild(svgEl("text", { x: aluX + 101, y: midY + 99, fill: PALETTE.indigo, "font-family": FONT_MONO, "font-size": fitFontSize(String(snap.leftVal), 126, 19, 11, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(snap.leftVal)));

        drawPill(svg, aluX + 228, midY + 89, 44, 38, snap.opToken, {
            fill: PALETTE.brassBg,
            border: PALETTE.brass,
            fg: PALETTE.brassBright,
            fontFamily: FONT_MONO,
            fontSize: 20,
            fontWeight: 700,
        });

        drawCard(svg, aluX + 282, midY + 58, 146, 62, PALETTE.crimson, 1.6, PALETTE.crimsonBg, 10);
        svg.appendChild(svgEl("text", { x: aluX + 355, y: midY + 75, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, "right (1st popped)"));
        svg.appendChild(svgEl("text", { x: aluX + 355, y: midY + 99, fill: PALETTE.crimsonBright, "font-family": FONT_MONO, "font-size": fitFontSize(String(snap.rightVal), 126, 19, 11, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(snap.rightVal)));

        drawCard(svg, aluX + 64, midY + 148, 328, 56, PALETTE.teal, 1.8, PALETTE.tealBg, 10);
        const eqStr = `${snap.leftVal} ${snap.opToken} ${snap.rightVal} = ${snap.computedVal}`;
        svg.appendChild(svgEl("text", { x: aluX + 228, y: midY + 176, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": fitFontSize(eqStr, 304, 17, 10.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, eqStr));

        if (snap.opToken === "/") {
            drawPill(svg, aluX + 228, midY + 228, 224, 24, "integer division truncates -> 0", {
                fill: PALETTE.brassBg,
                border: PALETTE.brass,
                fg: PALETTE.brassBright,
                fontFamily: FONT_MONO,
                fontSize: 10,
            });
        } else {
            svg.appendChild(svgEl("text", { x: aluX + 228, y: midY + 228, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "middle", "dominant-baseline": "central" }, `operands.push(${snap.computedVal})`));
        }

        // Top-layer beam from ALU result back to stack top
        const topY = Math.max(midY + 56, floorY - 8 - visible.length * slotH - Math.max(0, visible.length - 1) * slotGap + slotH / 2);
        const p0 = [aluX + 62, midY + 176];
        const p2 = [stX + 294, topY];
        const p1 = [420, (p0[1] + p2[1]) / 2];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.tealGlow, "stroke-width": 6, "stroke-linecap": "round" }));
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.teal, "stroke-width": 2.2, "stroke-linecap": "round" }));
        drawArrowhead(svg, quadBezierPoint(p0, p1, p2, 0.85), p2, PALETTE.teal, 8.5, 4.5);
    } else {
        drawCard(svg, aluX + 48, midY + 92, aluW - 96, 74, PALETTE.borderStrong, 1.2, PALETTE.cardInner, 10);
        svg.appendChild(svgEl("text", { x: aluX + aluW / 2, y: midY + 129, fill: snap.badgeTone === "emerald" ? PALETTE.emerald : PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(snap.aluText, aluW - 120, 14, 10, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.aluText));
    }

    // 4. Bottom Card: RETURN
    const isDone = snap.badgeText === "COMPLETE";
    drawCard(svg, 32, botY, 856, 68, isDone ? PALETTE.emerald : PALETTE.border, isDone ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: botY + 34, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 124, y: botY + 34, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "dominant-baseline": "central" }, "operands.top() ="));
    drawPill(svg, 344, botY + 34, 126, 36, isDone ? String(snap.resultVal) : "?", {
        fill: isDone ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: isDone ? PALETTE.emerald : PALETTE.borderStrong,
        fg: isDone ? PALETTE.emerald : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 18,
        fontWeight: 700,
        icon: isDone ? "check" : null,
    });
    svg.appendChild(svgEl("text", { x: 868, y: botY + 34, fill: isDone ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "end", "dominant-baseline": "central" }, "O(n) time  |  O(n) space"));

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
                    host.appendChild(renderRpnSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 150,
    title: "150. Evaluate Reverse Polish Notation — Stack",
    subtitle:
        "Pushes operands onto `operands`; on each operator pops `right` then `left`, computes `left op right` with truncation toward zero.",
    stageOnly: true,
    presets: [
        { name: "Example 2 (trunc /)", input: { tokens: ["4", "13", "5", "/", "+"] } },
        { name: "Example 1", input: { tokens: ["2", "1", "+", "3", "*"] } },
        { name: "Example 3", input: { tokens: ["10", "6", "9", "3", "+", "-11", "*", "/", "*", "17", "+", "5", "+"] } },
        { name: "Subtraction Order", input: { tokens: ["15", "7", "1", "1", "+", "-", "/", "3", "*", "2", "1", "1", "+", "+", "-"] } },
    ],
    fields: [
        { key: "tokens", label: "tokens (comma-separated RPN expression)", type: "array", placeholder: "4, 13, 5, /, +" },
    ],
    code: [
        "stack<long long> operands;",
        "for (auto token : tokens) {",
        "    if (token == \"+\" || token == \"-\" || token == \"*\" || token == \"/\") {",
        "        auto right = operands.top(); operands.pop();",
        "        auto left = operands.top(); operands.pop();",
        "        if (token == \"+\") operands.push(left + right);",
        "        else if (token == \"-\") operands.push(left - right);",
        "        else if (token == \"*\") operands.push(left * right);",
        "        else operands.push(left / right); // truncates toward 0",
        "    } else {",
        "        operands.push(stoll(token));",
        "    }",
        "}",
        "return operands.top();",
    ],
    randomInput() {
        const ops = ["+", "-", "*", "/"];
        const buildExpr = (depth) => {
            if (depth <= 0) {
                return [String(-5 + Math.floor(Math.random() * 18))];
            }
            const op = ops[Math.floor(Math.random() * ops.length)];
            const left = buildExpr(depth - 1);
            let right = buildExpr(Math.random() < 0.5 ? depth - 1 : 0);
            if (op === "/") {
                // Ensure non-zero simple divisor
                const d = (Math.random() < 0.35 ? -1 : 1) * (1 + Math.floor(Math.random() * 6));
                right = [String(d)];
            }
            return [...left, ...right, op];
        };
        return { tokens: buildExpr(2) };
    },
    trace(input) {
        const raw = Array.isArray(input?.tokens) ? input.tokens : [];
        const tokens = raw.map((t) => String(t).trim()).filter(Boolean);
        if (tokens.length === 0) {
            throw new Error("Please enter at least 1 RPN token.");
        }
        if (tokens.length > 25) {
            throw new Error("Please enter at most 25 tokens for clear visualization.");
        }

        const steps = [];
        const stack = [];

        steps.push(
            makeStep(
                "Initialize empty operands stack",
                "Scan tokens left to right; push integers and evaluate operators on the top two values.",
                {
                    tokens,
                    activeIdx: -1,
                    activeTone: "neutral",
                    stackVals: [],
                    highlightTop: false,
                    topTone: "teal",
                    opToken: null,
                    leftVal: null,
                    rightVal: null,
                    computedVal: null,
                    aluText: "Ready to scan tokens[0]",
                    badgeText: "READY",
                    badgeTone: "neutral",
                    badgeIcon: null,
                    resultVal: null,
                }
            )
        );

        for (let i = 0; i < tokens.length; i += 1) {
            const tok = tokens[i];
            if (OPS.has(tok)) {
                if (stack.length < 2) {
                    throw new Error(`Invalid RPN expression at token "${tok}" (index ${i}): fewer than 2 operands on stack.`);
                }
                const right = stack.pop();
                const left = stack.pop();
                let res;
                if (tok === "+") res = left + right;
                else if (tok === "-") res = left - right;
                else if (tok === "*") res = left * right;
                else {
                    if (right === 0) {
                        throw new Error(`Division by zero at token "/" (index ${i}).`);
                    }
                    res = Math.trunc(left / right);
                }
                stack.push(res);

                steps.push(
                    makeStep(
                        `Token "${tok}": ${left} ${tok} ${right} = ${res}`,
                        `Popped right = ${right} first, then left = ${left}; pushed ${res}${tok === "/" ? " (truncated toward zero)" : ""}.`,
                        {
                            tokens,
                            activeIdx: i,
                            activeTone: "brass",
                            stackVals: stack.slice(),
                            highlightTop: true,
                            topTone: "teal",
                            opToken: tok,
                            leftVal: left,
                            rightVal: right,
                            computedVal: res,
                            aluText: "",
                            badgeText: `COMPUTE (${tok})`,
                            badgeTone: "brass",
                            badgeIcon: "right",
                            resultVal: null,
                        }
                    )
                );
            } else {
                const num = Number(tok);
                if (!Number.isInteger(num)) {
                    throw new Error(`Invalid token "${tok}" at index ${i}. Use integers or +, -, *, /.`);
                }
                stack.push(num);
                steps.push(
                    makeStep(
                        `Token "${tok}": push ${num}`,
                        `Parsed stoll("${tok}") = ${num} and pushed onto operands.`,
                        {
                            tokens,
                            activeIdx: i,
                            activeTone: "teal",
                            stackVals: stack.slice(),
                            highlightTop: true,
                            topTone: "teal",
                            opToken: null,
                            leftVal: null,
                            rightVal: null,
                            computedVal: null,
                            aluText: `operands.push(${num})`,
                            badgeText: "PUSH",
                            badgeTone: "teal",
                            badgeIcon: "down",
                            resultVal: null,
                        }
                    )
                );
            }
        }

        if (stack.length !== 1) {
            throw new Error(`Invalid RPN expression: ended with ${stack.length} values on stack (expected 1).`);
        }

        const result = stack[0];
        steps.push(
            makeStep(
                `Complete: return ${result}`,
                `All ${tokens.length} tokens evaluated; operands.top() = ${result}.`,
                {
                    tokens,
                    activeIdx: tokens.length,
                    activeTone: "emerald",
                    stackVals: stack.slice(),
                    highlightTop: true,
                    topTone: "emerald",
                    opToken: null,
                    leftVal: null,
                    rightVal: null,
                    computedVal: null,
                    aluText: `return ${result}`,
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    resultVal: result,
                }
            )
        );

        Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
