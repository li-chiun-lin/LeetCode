/**
 * Bespoke obsidian atelier SVG visualization for LeetCode #224: Basic Calculator.
 * Grounded strictly in `0/224. Basic Calculator.md`:
 *   - int length = s.size(), sign = 1; long long result = 0; stack<long long> stateStack;
 *   - digit: parse full multi-digit number; result += number * sign;
 *   - '+': sign = 1;  '-': sign = -1;
 *   - '(': stateStack.push(result); stateStack.push(sign); result = 0; sign = 1;
 *   - ')': savedSign = top(); pop(); savedResult = top(); pop(); result = result * savedSign + savedResult;
 *   - return result;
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
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function validateExpression(raw) {
    const s = String(raw ?? "");
    if (!s.trim()) {
        throw new Error("Please enter a valid expression containing digits, +, -, (, ), or spaces.");
    }
    if (s.length > 42) {
        throw new Error("Please keep the expression at most 42 characters for clear rendering.");
    }
    let balance = 0;
    for (let i = 0; i < s.length; i += 1) {
        const ch = s[i];
        if (!/^[0-9+\-() ]$/.test(ch)) {
            throw new Error(`Unsupported character "${ch}" at index ${i}. Use only digits, +, -, (, ), and spaces.`);
        }
        if (ch === "(") balance += 1;
        if (ch === ")") balance -= 1;
        if (balance < 0) {
            throw new Error(`Unmatched ')' at index ${i}.`);
        }
    }
    if (balance !== 0) {
        throw new Error("Parentheses are not balanced.");
    }
    return s;
}

function renderCalculatorSvg(snap) {
    const { s, spanStart, spanEnd, consumedEnd, result, sign, stackItems, activeTone, actionText, actionColor, done, badgeText, badgeTone, badgeIcon } = snap;
    const n = s.length;
    const perRow = n > 21 ? Math.ceil(n / 2) : Math.max(1, n);
    const numRows = n > 21 ? 2 : 1;

    const tapeY = 58;
    const tapeH = numRows === 1 ? 104 : 152;
    const midY = tapeY + tapeH + 12;
    const midH = 260;
    const retY = midY + midH + 12;
    const retH = 62;
    const totalH = retY + retH + 22;

    const svg = createAtelierCanvas(920, totalH, `Basic Calculator: ${badgeText}`);

    drawAtelierHeader(svg, {
        title: "224. Basic Calculator",
        subtitle: "|  Single pass  |  Scope stack (result, sign)",
        badgeText,
        badgeTone,
        badgeIcon,
    });

    // Top Card: Expression Character Tape
    drawCard(svg, 32, tapeY, 856, tapeH);
    svg.appendChild(svgEl("text", { x: 52, y: tapeY + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.8, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "EXPRESSION TAPE (s)"));
    svg.appendChild(svgEl("text", { x: 868, y: tapeY + 19, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" }, `length = ${n}`));

    const gap = 4;
    const cellW = Math.min(36, Math.floor((812 - (perRow - 1) * gap) / perRow));
    const cellH = 34;

    for (let r = 0; r < numRows; r += 1) {
        const sIdx = r * perRow;
        const eIdx = Math.min(n, sIdx + perRow);
        const count = eIdx - sIdx;
        const rowW = count * cellW + (count - 1) * gap;
        const startX = (920 - rowW) / 2;
        const y = tapeY + 40 + r * 50;

        for (let i = sIdx; i < eIdx; i += 1) {
            const x = startX + (i - sIdx) * (cellW + gap);
            const ch = s[i];
            const isActive = spanStart !== null && spanEnd !== null && i >= spanStart && i <= spanEnd;
            const isPast = consumedEnd !== null && i <= consumedEnd && !isActive;

            let fill = isPast ? PALETTE.indigoBg : PALETTE.cardInner;
            let border = isPast ? PALETTE.borderStrong : PALETTE.border;
            let fg = isPast ? PALETTE.textMuted : ch === " " ? PALETTE.borderStrong : PALETTE.text;
            let bw = 1.1;

            if (isActive) {
                if (activeTone === "emerald") { fill = PALETTE.emeraldBg; border = PALETTE.emerald; fg = PALETTE.emerald; }
                else if (activeTone === "teal") { fill = PALETTE.tealBg; border = PALETTE.teal; fg = PALETTE.tealBright; }
                else if (activeTone === "crimson") { fill = PALETTE.crimsonBg; border = PALETTE.crimson; fg = PALETTE.crimsonBright; }
                else if (activeTone === "indigo") { fill = PALETTE.indigoBg; border = PALETTE.indigo; fg = PALETTE.indigo; }
                else { fill = PALETTE.brassBg; border = PALETTE.brass; fg = PALETTE.brassBright; }
                bw = 2.0;
            }

            svg.appendChild(svgEl("rect", { x, y, width: cellW, height: cellH, rx: 6, fill, stroke: border, "stroke-width": bw }));
            const disp = ch === " " ? "·" : ch;
            svg.appendChild(svgEl("text", { x: x + cellW / 2, y: y + cellH / 2, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(disp, cellW - 8, 14, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, disp));
            svg.appendChild(svgEl("text", { x: x + cellW / 2, y: y + cellH + 10, fill: isActive ? fg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 8.5, "text-anchor": "middle", "dominant-baseline": "central" }, String(i)));
        }
    }

    // Middle Left Card: Evaluation Registers
    drawCard(svg, 32, midY, 444, midH);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.8, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "ACTIVE SCOPE REGISTERS"));

    // result register
    drawCard(svg, 52, midY + 42, 232, 68, PALETTE.emerald, 1.4, PALETTE.cardInner, 9);
    svg.appendChild(svgEl("text", { x: 168, y: midY + 60, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, "result (running total)"));
    svg.appendChild(svgEl("text", { x: 168, y: midY + 86, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": fitFontSize(String(result), 208, 24, 14, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(result)));

    // sign register
    const signPos = sign >= 0;
    drawCard(svg, 298, midY + 42, 158, 68, signPos ? PALETTE.teal : PALETTE.crimson, 1.4, signPos ? PALETTE.tealBg : PALETTE.crimsonBg, 9);
    svg.appendChild(svgEl("text", { x: 377, y: midY + 60, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, "sign"));
    svg.appendChild(svgEl("text", { x: 377, y: midY + 86, fill: signPos ? PALETTE.tealBright : PALETTE.crimsonBright, "font-family": FONT_MONO, "font-size": 24, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, signPos ? "+1" : "-1"));

    // Auxiliary operand / saved values box
    drawCard(svg, 52, midY + 124, 404, 44, PALETTE.border, 1.2, PALETTE.cardInner, 8);
    const auxLabel = snap.auxText || "Waiting for next token";
    svg.appendChild(svgEl("text", { x: 254, y: midY + 146, fill: snap.auxColor || PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(auxLabel, 380, 12.5, 9.2, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, auxLabel));

    // Action formula box
    drawCard(svg, 52, midY + 180, 404, 58, activeTone === "emerald" ? PALETTE.emerald : PALETTE.border, 1.3, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: 68, y: midY + 198, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.8, "font-weight": 700, "letter-spacing": "0.05em", "dominant-baseline": "central" }, "EXECUTION STEP"));
    svg.appendChild(svgEl("text", { x: 254, y: midY + 220, fill: actionColor || PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(actionText, 380, 12.2, 9.0, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, actionText));

    // Middle Right Card: stateStack Tower
    drawCard(svg, 492, midY, 396, midH);
    svg.appendChild(svgEl("text", { x: 512, y: midY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 13.5, "font-weight": 700, "dominant-baseline": "central" }, "stateStack"));
    svg.appendChild(svgEl("text", { x: 604, y: midY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.2, "dominant-baseline": "central" }, "(result, then sign)"));
    drawPill(svg, 828, midY + 20, 82, 21, `size = ${stackItems.length}`, { fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 10 });

    const baseLineY = midY + midH - 22;
    svg.appendChild(svgEl("line", { x1: 522, y1: baseLineY, x2: 858, y2: baseLineY, stroke: PALETTE.borderStrong, "stroke-width": 2 }));

    const maxVis = 6;
    const shown = stackItems.slice(-maxVis);
    const hiddenCount = Math.max(0, stackItems.length - shown.length);
    const slotH = 29;
    const slotGap = 5;

    if (stackItems.length === 0) {
        svg.appendChild(svgEl("text", { x: 690, y: midY + 136, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "text-anchor": "middle", "dominant-baseline": "central" }, "empty stack (top-level scope)"));
    } else {
        for (let idx = 0; idx < shown.length; idx += 1) {
            const item = shown[idx];
            const y = baseLineY - 6 - (idx + 1) * slotH - idx * slotGap;
            const isTop = idx === shown.length - 1;
            const isSign = item.kind === "sign";
            const fill = isSign ? (item.value >= 0 ? PALETTE.tealBg : PALETTE.crimsonBg) : PALETTE.indigoBg;
            const border = isTop ? PALETTE.brass : isSign ? (item.value >= 0 ? PALETTE.teal : PALETTE.crimson) : PALETTE.indigo;
            const fg = isSign ? (item.value >= 0 ? PALETTE.tealBright : PALETTE.crimsonBright) : PALETTE.indigo;

            drawCard(svg, 536, y, 286, slotH, border, isTop ? 1.9 : 1.3, fill, 7);
            svg.appendChild(svgEl("text", { x: 552, y: y + slotH / 2, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 10.2, "dominant-baseline": "central" }, isSign ? "savedSign" : "savedResult"));
            const valStr = isSign ? (item.value >= 0 ? "+1" : "-1") : String(item.value);
            svg.appendChild(svgEl("text", { x: 806, y: y + slotH / 2, fill: fg, "font-family": FONT_MONO, "font-size": 13, "font-weight": 700, "text-anchor": "end", "dominant-baseline": "central" }, valStr));

            if (isTop) {
                drawVectorIcon(svg, 836, y + slotH / 2, "left", PALETTE.brassBright, 0.8);
                svg.appendChild(svgEl("text", { x: 848, y: y + slotH / 2, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 9.2, "font-weight": 700, "dominant-baseline": "central" }, "TOP"));
            }
        }
        if (hiddenCount > 0) {
            svg.appendChild(svgEl("text", { x: 690, y: baseLineY + 12, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, `... ${hiddenCount} deeper entries below ...`));
        }
    }

    // Bottom Return Bar
    drawCard(svg, 32, retY, 856, retH, done ? PALETTE.emerald : PALETTE.border, done ? 1.8 : 1.4);
    const retCy = retY + retH / 2;
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.8, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    drawPill(svg, 250, retCy, 174, 34, done ? `return ${result}` : `result = ${result}`, {
        fill: done ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: done ? PALETTE.emerald : PALETTE.borderStrong,
        fg: done ? PALETTE.emerald : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 13.5,
        fontWeight: 700,
        icon: done ? "check" : null,
    });
    svg.appendChild(svgEl("text", { x: 866, y: retCy, fill: done ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.2, "text-anchor": "end", "dominant-baseline": "central" }, done ? "O(n) time  |  O(n) worst-case stack space" : "Scanning left to right"));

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
                    host.appendChild(renderCalculatorSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 224,
    title: "224. Basic Calculator — Sign & Scope Stack",
    subtitle: "Evaluates `+`, `-`, multi-digit numbers, and nested parentheses in one pass by saving `(result, sign)` on `stateStack`.",
    stageOnly: true,
    presets: [
        { name: "Example 3 (= 23)", input: { s: "(1+(4+5+2)-3)+(6+8)" } },
        { name: "Nested Minus (= 10)", input: { s: "10 - (2 + (3 - 5))" } },
        { name: "Unary Minus (= -12)", input: { s: "-(3 + (4 + 5))" } },
        { name: "Simple (= 2)", input: { s: "1 + 1" } },
    ],
    fields: [
        {
            key: "s",
            label: "Expression s",
            type: "text",
            placeholder: "(1+(4+5+2)-3)+(6+8)",
        },
    ],
    code: [
        "int length = s.size();",
        "int sign = 1;",
        "long long result = 0;",
        "stack<long long> stateStack;",
        "",
        "for (int i = 0; i < length; ++i) {",
        "    if (isdigit(s[i])) {",
        "        long long number = s[i] - '0';",
        "        while (i + 1 < length && isdigit(s[i + 1]))",
        "            number = number * 10 + (s[++i] - '0');",
        "",
        "        result += number * sign;",
        "    } else if (s[i] == '+') {",
        "        sign = 1;",
        "    } else if (s[i] == '-') {",
        "        sign = -1;",
        "    } else if (s[i] == '(') {",
        "        stateStack.push(result);",
        "        stateStack.push(sign);",
        "        result = 0;",
        "        sign = 1;",
        "    } else if (s[i] == ')') {",
        "        long long savedSign = stateStack.top();",
        "        stateStack.pop();",
        "        long long savedResult = stateStack.top();",
        "        stateStack.pop();",
        "",
        "        result = result * savedSign + savedResult;",
        "    }",
        "}",
        "",
        "return result;",
    ],
    randomInput() {
        const randInt = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
        const op = () => (Math.random() < 0.5 ? "+" : "-");
        const variants = [
            () => `${randInt(1, 20)}${op()}(${randInt(1, 9)}${op()}${randInt(1, 9)})${op()}${randInt(1, 15)}`,
            () => `(${randInt(1, 12)}${op()}(${randInt(1, 9)}${op()}${randInt(1, 9)}))${op()}${randInt(1, 9)}`,
            () => `-(${randInt(1, 9)}${op()}(${randInt(1, 9)}+${randInt(1, 9)}))`,
        ];
        return { s: variants[randInt(0, variants.length - 1)]() };
    },
    trace(input) {
        const s = validateExpression(input?.s);
        const length = s.length;
        let sign = 1;
        let result = 0;
        const stateStack = [];
        const steps = [];

        const cloneStack = () => stateStack.map((item) => ({ ...item }));

        steps.push(
            makeStep(
                "Initialize result = 0, sign = +1, empty stateStack",
                "Scan characters left to right, accumulating signed numbers inside the active parenthesized scope.",
                {
                    s,
                    spanStart: null,
                    spanEnd: null,
                    consumedEnd: -1,
                    result,
                    sign,
                    stackItems: [],
                    activeTone: "neutral",
                    auxText: "number = -  |  savedSign = -  |  savedResult = -",
                    auxColor: PALETTE.textSubtle,
                    actionText: "Ready to scan s[0.." + (length - 1) + "]",
                    actionColor: PALETTE.textMuted,
                    done: false,
                    badgeText: "INIT",
                    badgeTone: "neutral",
                    badgeIcon: null,
                }
            )
        );

        for (let i = 0; i < length; i += 1) {
            const ch = s[i];
            if (ch >= "0" && ch <= "9") {
                const start = i;
                let number = ch.charCodeAt(0) - 48;
                while (i + 1 < length && s[i + 1] >= "0" && s[i + 1] <= "9") {
                    i += 1;
                    number = number * 10 + (s[i].charCodeAt(0) - 48);
                }
                const prev = result;
                result += number * sign;
                steps.push(
                    makeStep(
                        `Parse number ${number} -> result = ${result}`,
                        `Consumed digits s[${start}..${i}] = ${number}; updated result = ${prev} + (${number} * ${sign >= 0 ? "+1" : "-1"}) = ${result}.`,
                        {
                            s,
                            spanStart: start,
                            spanEnd: i,
                            consumedEnd: i,
                            result,
                            sign,
                            stackItems: cloneStack(),
                            activeTone: "emerald",
                            auxText: `number = ${number}   (digits at index ${start === i ? start : `${start}..${i}`})`,
                            auxColor: PALETTE.emerald,
                            actionText: `result = ${prev} + (${number} * ${sign >= 0 ? "+1" : "-1"}) = ${result}`,
                            actionColor: PALETTE.emerald,
                            done: false,
                            badgeText: "NUMBER",
                            badgeTone: "emerald",
                            badgeIcon: null,
                        }
                    )
                );
            } else if (ch === "+") {
                sign = 1;
                steps.push(
                    makeStep(
                        `i = ${i}: '+' sets sign = +1`,
                        "Next operand or parenthesized group will be added.",
                        {
                            s,
                            spanStart: i,
                            spanEnd: i,
                            consumedEnd: i,
                            result,
                            sign,
                            stackItems: cloneStack(),
                            activeTone: "teal",
                            auxText: "s[i] == '+'",
                            auxColor: PALETTE.tealBright,
                            actionText: "sign = +1",
                            actionColor: PALETTE.tealBright,
                            done: false,
                            badgeText: "PLUS SIGN",
                            badgeTone: "teal",
                            badgeIcon: null,
                        }
                    )
                );
            } else if (ch === "-") {
                sign = -1;
                steps.push(
                    makeStep(
                        `i = ${i}: '-' sets sign = -1`,
                        "Next operand or parenthesized group will be negated.",
                        {
                            s,
                            spanStart: i,
                            spanEnd: i,
                            consumedEnd: i,
                            result,
                            sign,
                            stackItems: cloneStack(),
                            activeTone: "crimson",
                            auxText: "s[i] == '-'",
                            auxColor: PALETTE.crimsonBright,
                            actionText: "sign = -1",
                            actionColor: PALETTE.crimsonBright,
                            done: false,
                            badgeText: "MINUS SIGN",
                            badgeTone: "crimson",
                            badgeIcon: null,
                        }
                    )
                );
            } else if (ch === "(") {
                const outerResult = result;
                const outerSign = sign;
                stateStack.push({ kind: "result", value: outerResult });
                stateStack.push({ kind: "sign", value: outerSign });
                result = 0;
                sign = 1;
                steps.push(
                    makeStep(
                        `i = ${i}: '(' pushes (${outerResult}, ${outerSign >= 0 ? "+1" : "-1"})`,
                        "Saved outer result then outer sign on stateStack, and reset result = 0, sign = +1 for the inner expression.",
                        {
                            s,
                            spanStart: i,
                            spanEnd: i,
                            consumedEnd: i,
                            result,
                            sign,
                            stackItems: cloneStack(),
                            activeTone: "indigo",
                            auxText: `pushed result=${outerResult}, sign=${outerSign >= 0 ? "+1" : "-1"}`,
                            auxColor: PALETTE.indigo,
                            actionText: "reset inner scope: result = 0, sign = +1",
                            actionColor: PALETTE.brassBright,
                            done: false,
                            badgeText: "PUSH SCOPE",
                            badgeTone: "indigo",
                            badgeIcon: "up_right",
                        }
                    )
                );
            } else if (ch === ")") {
                const innerResult = result;
                const savedSign = stateStack.pop().value;
                const savedResult = stateStack.pop().value;
                result = innerResult * savedSign + savedResult;
                steps.push(
                    makeStep(
                        `i = ${i}: ')' folds scope -> result = ${result}`,
                        `Popped savedSign = ${savedSign >= 0 ? "+1" : "-1"} and savedResult = ${savedResult}; combined ${innerResult} * ${savedSign >= 0 ? "+1" : "-1"} + ${savedResult} = ${result}.`,
                        {
                            s,
                            spanStart: i,
                            spanEnd: i,
                            consumedEnd: i,
                            result,
                            sign,
                            stackItems: cloneStack(),
                            activeTone: "brass",
                            auxText: `popped savedSign=${savedSign >= 0 ? "+1" : "-1"}, savedResult=${savedResult}`,
                            auxColor: PALETTE.brassBright,
                            actionText: `result = ${innerResult} * (${savedSign >= 0 ? "+1" : "-1"}) + ${savedResult} = ${result}`,
                            actionColor: PALETTE.emerald,
                            done: false,
                            badgeText: "POP SCOPE",
                            badgeTone: "brass",
                            badgeIcon: "down",
                        }
                    )
                );
            }
        }

        steps.push(
            makeStep(
                `Complete: return ${result}`,
                `Finished scanning all ${length} characters. Final evaluated value is ${result}.`,
                {
                    s,
                    spanStart: null,
                    spanEnd: null,
                    consumedEnd: length - 1,
                    result,
                    sign,
                    stackItems: cloneStack(),
                    activeTone: "emerald",
                    auxText: "All parentheses closed & evaluated",
                    auxColor: PALETTE.emerald,
                    actionText: `return result = ${result}`,
                    actionColor: PALETTE.emerald,
                    done: true,
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                }
            )
        );

        Object.assign(steps.at(-1), { result: result | 0, computationComplete: true });
        return steps;
    },
};
