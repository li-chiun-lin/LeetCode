/**
 * Bespoke obsidian atelier SVG visualization for LeetCode #241: Different Ways to Add Parentheses.
 * Grounded strictly in `0/241. Different Ways to Add Parentheses.md`:
 *   - vector<int> results;
 *   - if (expression.size() == 0) return results;
 *   - for each operator '+' | '-' | '*' at i:
 *       leftResults = diffWaysToCompute(expression.substr(0, i))
 *       rightResults = diffWaysToCompute(expression.substr(i + 1))
 *       combine every leftVal in leftResults with rightVal in rightResults
 *   - if (results.size() == 0) results.push_back(stoi(expression));
 *   - return results;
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
    svgEl,
} from "../site/atelier_svg.js";

const STAGE_W = 920;
const MAX_STEPS = 175;

function isOperator(ch) {
    return ch === "+" || ch === "-" || ch === "*";
}

function validateExpression(raw) {
    const expr = String(raw ?? "").replace(/\s+/g, "");
    if (!expr) throw new Error("expression cannot be empty.");
    if (expr.length > 15) {
        throw new Error("Please keep expression length <= 15 characters for clear recursion display.");
    }
    if (!/^\d+(?:[+\-*]\d+)*$/.test(expr)) {
        throw new Error("expression must contain non-negative integers separated by +, -, or * (e.g. 2*3-4*5).");
    }
    let opCount = 0;
    for (let i = 0; i < expr.length; i += 1) {
        if (isOperator(expr[i])) opCount += 1;
    }
    if (opCount > 4) {
        throw new Error("Please use at most 4 operators so the recursive trace stays compact.");
    }
    return expr;
}

function fmtVec(arr, maxShow = 6) {
    if (arr.length === 0) return "[ ]";
    if (arr.length <= maxShow) return `[${arr.join(", ")}]`;
    return `[${arr.slice(0, maxShow).join(", ")}, ...] (${arr.length})`;
}

function renderDiffWaysSvg(snap) {
    const {
        expr,
        rangeStart,
        rangeEnd,
        splitIdx,
        leftRange,
        rightRange,
        stack,
        combineInfo,
        baseInfo,
        rootResults,
        activeResults,
        badgeText,
        badgeTone,
        badgeIcon,
        phaseText,
        phaseColor,
    } = snap;

    const exprCardY = 58;
    const exprCardH = 148;
    const midY = exprCardY + exprCardH + 14;
    const maxStackRows = 5;
    const midH = 216;
    const botY = midY + midH + 14;
    const botH = 82;
    const totalH = botY + botH + 22;

    const svg = createAtelierCanvas(STAGE_W, totalH, `Different Ways to Add Parentheses: ${badgeText}`);

    drawAtelierHeader(svg, {
        title: "241. Different Ways to Add Parentheses",
        subtitle: "|  Divide-and-conquer split on every operator",
        badgeText,
        badgeTone,
        badgeIcon,
        width: STAGE_W,
    });

    // 1. Top Card: Character Tape of expression
    drawCard(svg, 32, exprCardY, STAGE_W - 64, exprCardH);
    svg.appendChild(
        svgEl(
            "text",
            { x: 52, y: exprCardY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" },
            "expression"
        )
    );
    const activeExprStr = rangeStart !== null ? expr.slice(rangeStart, rangeEnd) : expr;
    const activePillW = Math.max(96, Math.min(240, Math.ceil(estTextWidth(`"${activeExprStr}"`, 11.5, true) + 28)));
    drawPill(svg, STAGE_W - 52 - activePillW / 2, exprCardY + 20, activePillW, 24, `"${activeExprStr}"`, {
        fill: PALETTE.brassBg,
        border: PALETTE.brass,
        fg: PALETTE.brassBright,
        fontFamily: FONT_MONO,
        fontSize: 11.5,
        fontWeight: 700,
    });

    const n = expr.length;
    const gap = n <= 9 ? 12 : 7;
    const tileW = Math.min(58, Math.max(34, Math.floor((804 - (n - 1) * gap) / n)));
    const tileH = 52;
    const totalW = n * tileW + (n - 1) * gap;
    const startX = (STAGE_W - totalW) / 2;
    const tileY = exprCardY + 58;

    const tileCenters = [];
    for (let i = 0; i < n; i += 1) {
        const ch = expr[i];
        const x = startX + i * (tileW + gap);
        const cx = x + tileW / 2;
        const cy = tileY + tileH / 2;
        tileCenters.push({ x, y: tileY, w: tileW, h: tileH, cx, cy });

        const inRange = rangeStart !== null && i >= rangeStart && i < rangeEnd;
        const isSplit = splitIdx === i;
        const inLeft = leftRange && i >= leftRange[0] && i < leftRange[1];
        const inRight = rightRange && i >= rightRange[0] && i < rightRange[1];

        let fill = PALETTE.cardInner;
        let border = PALETTE.border;
        let fg = inRange ? PALETTE.text : PALETTE.textSubtle;
        let bw = 1.2;

        if (isSplit) {
            svg.appendChild(
                svgEl("rect", {
                    x: x - 4,
                    y: tileY - 4,
                    width: tileW + 8,
                    height: tileH + 8,
                    rx: 12,
                    fill: "none",
                    stroke: PALETTE.brassGlow,
                    "stroke-width": 4,
                })
            );
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            bw = 2.2;
        } else if (inLeft) {
            fill = PALETTE.indigoBg;
            border = PALETTE.indigo;
            fg = PALETTE.indigo;
            bw = 1.7;
        } else if (inRight) {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
            bw = 1.7;
        } else if (inRange) {
            fill = isOperator(ch) ? "#1c2432" : PALETTE.card;
            border = isOperator(ch) ? PALETTE.borderStrong : PALETTE.borderStrong;
            fg = isOperator(ch) ? PALETTE.brassBright : PALETTE.text;
            bw = 1.4;
        }

        svg.appendChild(svgEl("rect", { x, y: tileY, width: tileW, height: tileH, rx: 9, fill, stroke: border, "stroke-width": bw }));
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: cx,
                    y: cy,
                    fill: fg,
                    "font-family": FONT_MONO,
                    "font-size": isOperator(ch) ? 20 : 18,
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                ch
            )
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: cx,
                    y: tileY + tileH + 14,
                    fill: isSplit ? PALETTE.brassBright : inRange ? PALETTE.textMuted : PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 10,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                `${i}`
            )
        );
    }

    // Sub-expression bracket labels above active range
    if (leftRange && leftRange[1] > leftRange[0]) {
        const lx0 = tileCenters[leftRange[0]].x;
        const lx1 = tileCenters[leftRange[1] - 1].x + tileW;
        const ly = tileY - 12;
        svg.appendChild(svgEl("path", { d: `M ${lx0} ${ly + 5} L ${lx0} ${ly} L ${lx1} ${ly} L ${lx1} ${ly + 5}`, fill: "none", stroke: PALETTE.indigo, "stroke-width": 1.6 }));
        svg.appendChild(svgEl("text", { x: (lx0 + lx1) / 2, y: ly - 9, fill: PALETTE.indigo, "font-family": FONT_MONO, "font-size": 9.8, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "left"));
    }
    if (rightRange && rightRange[1] > rightRange[0]) {
        const rx0 = tileCenters[rightRange[0]].x;
        const rx1 = tileCenters[rightRange[1] - 1].x + tileW;
        const ry = tileY - 12;
        svg.appendChild(svgEl("path", { d: `M ${rx0} ${ry + 5} L ${rx0} ${ry} L ${rx1} ${ry} L ${rx1} ${ry + 5}`, fill: "none", stroke: PALETTE.teal, "stroke-width": 1.6 }));
        svg.appendChild(svgEl("text", { x: (rx0 + rx1) / 2, y: ry - 9, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 9.8, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "right"));
    }
    if (splitIdx !== null && splitIdx >= 0 && splitIdx < n) {
        const t = tileCenters[splitIdx];
        drawPill(svg, t.cx, tileY - 18, 44, 17, `i=${splitIdx}`, {
            fill: PALETTE.brassBg,
            border: PALETTE.brass,
            fg: PALETTE.brassBright,
            fontFamily: FONT_MONO,
            fontSize: 9.5,
        });
    }

    // Footer status line inside top card
    svg.appendChild(
        svgEl(
            "text",
            {
                x: 52,
                y: exprCardY + exprCardH - 12,
                fill: phaseColor || PALETTE.textMuted,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(phaseText, STAGE_W - 104, 11.2, 8.8, true),
                "dominant-baseline": "central",
            },
            phaseText
        )
    );

    // 2. Middle Left Card: Call Stack
    const leftCardW = 412;
    drawCard(svg, 32, midY, leftCardW, midH);
    svg.appendChild(
        svgEl(
            "text",
            { x: 52, y: midY + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.8, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            "RECURSION STACK"
        )
    );
    drawPill(svg, 32 + leftCardW - 62, midY + 19, 86, 21, `depth = ${stack.length}`, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10,
    });

    const visibleStack = stack.slice(-maxStackRows);
    const hiddenFrames = stack.length - visibleStack.length;
    const rowY0 = midY + 39;
    const rowH = 30;
    const rowGap = 5;

    if (visibleStack.length === 0) {
        drawCard(svg, 50, rowY0 + 36, leftCardW - 36, 48, PALETTE.border, 1.2, PALETTE.cardInner, 8);
        svg.appendChild(
            svgEl(
                "text",
                { x: 32 + leftCardW / 2, y: rowY0 + 60, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": 12, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" },
                "call stack empty  (returned)"
            )
        );
    } else {
        visibleStack.forEach((frame, idx) => {
            const ry = rowY0 + idx * (rowH + rowGap);
            const isTop = idx === visibleStack.length - 1;
            const outline = isTop ? PALETTE.brass : PALETTE.border;
            const bg = isTop ? PALETTE.brassBg : PALETTE.cardInner;
            drawCard(svg, 50, ry, leftCardW - 36, rowH, outline, isTop ? 1.5 : 1.1, bg, 7);

            const depthNum = hiddenFrames + idx;
            const label = `d${depthNum}: "${frame.expr}"`;
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: 62,
                        y: ry + rowH / 2,
                        fill: isTop ? PALETTE.brassBright : PALETTE.textMuted,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(label, 195, 11.2, 8.6, true),
                        "font-weight": isTop ? 700 : 500,
                        "dominant-baseline": "central",
                    },
                    label
                )
            );
            const rightNote = frame.splitOp ? `split '${frame.splitOp}'` : frame.results.length ? `-> ${fmtVec(frame.results, 3)}` : "scanning";
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: 32 + leftCardW - 28,
                        y: ry + rowH / 2,
                        fill: isTop ? PALETTE.text : PALETTE.textSubtle,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(rightNote, 152, 10, 8.2, true),
                        "text-anchor": "end",
                        "dominant-baseline": "central",
                    },
                    rightNote
                )
            );
        });
    }

    // 3. Middle Right Card: Combine / Base Case Panel
    const rightX = 460;
    const rightW = STAGE_W - 32 - rightX;
    const rightOutline = baseInfo ? PALETTE.emerald : combineInfo ? PALETTE.teal : PALETTE.border;
    drawCard(svg, rightX, midY, rightW, midH, rightOutline, baseInfo || combineInfo ? 1.7 : 1.4);
    svg.appendChild(
        svgEl(
            "text",
            { x: rightX + 20, y: midY + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.8, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            baseInfo ? "BASE CASE (stoi)" : combineInfo ? "COMBINE STEP" : "SUB-RESULTS"
        )
    );

    if (baseInfo) {
        drawCard(svg, rightX + 20, midY + 46, rightW - 40, 62, PALETTE.emerald, 1.4, PALETTE.emeraldBg, 10);
        svg.appendChild(
            svgEl(
                "text",
                { x: rightX + rightW / 2, y: midY + 77, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": 18, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" },
                `stoi("${baseInfo.expr}") = ${baseInfo.value}`
            )
        );
        svg.appendChild(
            svgEl(
                "text",
                { x: rightX + rightW / 2, y: midY + 138, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" },
                "No operator found inside substring"
            )
        );
        drawPill(svg, rightX + rightW / 2, midY + 174, 152, 26, `return [${baseInfo.value}]`, {
            fill: PALETTE.emeraldGlow,
            border: PALETTE.emerald,
            fg: PALETTE.emerald,
            fontFamily: FONT_MONO,
            fontSize: 11.5,
            icon: "check",
            iconScale: 0.85,
        });
    } else if (combineInfo) {
        const halfW = (rightW - 64) / 2;
        const boxY = midY + 42;
        drawCard(svg, rightX + 20, boxY, halfW, 50, PALETTE.indigo, 1.3, PALETTE.indigoBg, 8);
        svg.appendChild(svgEl("text", { x: rightX + 20 + halfW / 2, y: boxY + 16, fill: PALETTE.indigo, "font-family": FONT_UI, "font-size": 9.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "leftResults"));
        svg.appendChild(svgEl("text", { x: rightX + 20 + halfW / 2, y: boxY + 35, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(fmtVec(combineInfo.leftResults, 5), halfW - 14, 11.5, 8.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, fmtVec(combineInfo.leftResults, 5)));

        const rxBox = rightX + 44 + halfW;
        drawCard(svg, rxBox, boxY, halfW, 50, PALETTE.teal, 1.3, PALETTE.tealBg, 8);
        svg.appendChild(svgEl("text", { x: rxBox + halfW / 2, y: boxY + 16, fill: PALETTE.tealBright, "font-family": FONT_UI, "font-size": 9.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "rightResults"));
        svg.appendChild(svgEl("text", { x: rxBox + halfW / 2, y: boxY + 35, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(fmtVec(combineInfo.rightResults, 5), halfW - 14, 11.5, 8.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, fmtVec(combineInfo.rightResults, 5)));

        svg.appendChild(svgEl("text", { x: rightX + rightW / 2, y: boxY + 25, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 16, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, combineInfo.op));

        // Active pair equation
        const eqY = midY + 108;
        drawCard(svg, rightX + 20, eqY, rightW - 40, 44, PALETTE.brass, 1.4, PALETTE.brassBg, 9);
        const eqText = `${combineInfo.leftVal} ${combineInfo.op} ${combineInfo.rightVal} = ${combineInfo.result}`;
        svg.appendChild(svgEl("text", { x: rightX + rightW / 2, y: eqY + 22, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": fitFontSize(eqText, rightW - 60, 16, 11, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, eqText));

        drawArrowSegment(svg, [rightX + rightW / 2, eqY + 46], [rightX + rightW / 2, eqY + 64], PALETTE.teal, { width: 1.8, headLen: 6.5, headHalfW: 3.8 });

        const pushedTxt = `results: ${fmtVec(activeResults, 7)}`;
        svg.appendChild(svgEl("text", { x: rightX + rightW / 2, y: midY + 186, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": fitFontSize(pushedTxt, rightW - 36, 11.5, 8.8, true), "font-weight": 600, "text-anchor": "middle", "dominant-baseline": "central" }, pushedTxt));
    } else {
        drawCard(svg, rightX + 20, midY + 52, rightW - 40, 56, PALETTE.border, 1.2, PALETTE.cardInner, 9);
        svg.appendChild(svgEl("text", { x: rightX + rightW / 2, y: midY + 80, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "text-anchor": "middle", "dominant-baseline": "central" }, activeResults.length ? `partial results: ${fmtVec(activeResults, 6)}` : "waiting for left & right sub-calls"));
        const hint = splitIdx !== null ? `Splitting at '${expr[splitIdx]}' (index ${splitIdx})` : `Inspecting "${activeExprStr}"`;
        svg.appendChild(svgEl("text", { x: rightX + rightW / 2, y: midY + 148, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" }, hint));
    }

    // 4. Bottom Card: Root Output Vector
    const isComplete = badgeTone === "emerald";
    drawCard(svg, 32, botY, STAGE_W - 64, botH, isComplete ? PALETTE.emerald : PALETTE.border, isComplete ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: botY + 22, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.8, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "ROOT RETURN VECTOR"));
    svg.appendChild(svgEl("text", { x: STAGE_W - 52, y: botY + 22, fill: isComplete ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "end", "dominant-baseline": "central" }, `${rootResults.length} value${rootResults.length === 1 ? "" : "s"}`));

    const maxPills = 12;
    const shown = rootResults.slice(0, maxPills);
    if (shown.length === 0) {
        drawPill(svg, STAGE_W / 2, botY + 54, 150, 26, "results = [ ]", {
            fill: PALETTE.cardInner,
            border: PALETTE.borderStrong,
            fg: PALETTE.textSubtle,
            fontFamily: FONT_MONO,
            fontSize: 11.5,
        });
    } else {
        const pW = Math.min(62, Math.max(40, Math.floor((STAGE_W - 112 - (shown.length - 1) * 8) / shown.length)));
        const rowW = shown.length * pW + (shown.length - 1) * 8;
        let px = (STAGE_W - rowW) / 2;
        shown.forEach((v) => {
            drawPill(svg, px + pW / 2, botY + 54, pW, 26, String(v), {
                fill: isComplete ? PALETTE.emeraldBg : PALETTE.tealBg,
                border: isComplete ? PALETTE.emerald : PALETTE.teal,
                fg: isComplete ? PALETTE.emerald : PALETTE.tealBright,
                fontFamily: FONT_MONO,
                fontSize: 11.5,
                fontWeight: 700,
            });
            px += pW + 8;
        });
    }

    // Icon badge for done state
    if (isComplete) {
        drawVectorIcon(svg, STAGE_W - 148, botY + 22, "check", PALETTE.emerald, 0.8);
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
                    host.appendChild(renderDiffWaysSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 241,
    title: "241. Different Ways to Add Parentheses",
    subtitle:
        "Divide-and-conquer recursion splits at every `+`, `-`, `*` operator and combines Cartesian products of left and right results.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { expression: "2-1-1" } },
        { name: "Example 2", input: { expression: "2*3-4*5" } },
        { name: "Three Terms", input: { expression: "10+2*3" } },
        { name: "Single Number", input: { expression: "42" } },
    ],
    fields: [
        {
            key: "expression",
            label: "expression (digits and +, -, *; up to 4 operators)",
            type: "text",
            placeholder: "2-1-1",
        },
    ],
    randomInput() {
        const ops = ["+", "-", "*"];
        const opCount = 2 + Math.floor(Math.random() * 2); // 2 or 3 operators keeps trace concise
        const parts = [String(1 + Math.floor(Math.random() * 9))];
        for (let i = 0; i < opCount; i += 1) {
            parts.push(ops[Math.floor(Math.random() * ops.length)]);
            parts.push(String(1 + Math.floor(Math.random() * 9)));
        }
        return { expression: parts.join("") };
    },
    code: [
        "vector<int> diffWaysToCompute(string expression) {",
        "    vector<int> results;",
        "",
        "    if (expression.size() == 0)",
        "        return results;",
        "",
        "    for (int i = 0; i < expression.size(); ++i) {",
        "        if (expression[i] == '+' || expression[i] == '-' || expression[i] == '*') {",
        "            vector<int> leftResults = diffWaysToCompute(expression.substr(0, i));",
        "            vector<int> rightResults = diffWaysToCompute(expression.substr(i + 1));",
        "            for (int leftVal : leftResults) {",
        "                for (int rightVal : rightResults) {",
        "                    if (expression[i] == '+') results.push_back(leftVal + rightVal);",
        "                    else if (expression[i] == '-') results.push_back(leftVal - rightVal);",
        "                    else results.push_back(leftVal * rightVal);",
        "                }",
        "            }",
        "        }",
        "    }",
        "",
        "    if (results.size() == 0)",
        "        results.push_back(stoi(expression));",
        "",
        "    return results;",
        "}",
    ],
    trace(input) {
        const expr = validateExpression(input?.expression);
        const steps = [];
        const stack = [];
        let truncated = false;

        const snapStack = () => stack.map((f) => ({ expr: f.expr, splitOp: f.splitOp, results: [...f.results] }));
        const record = (title, note, snap) => {
            if (steps.length >= MAX_STEPS) {
                truncated = true;
                return;
            }
            steps.push(makeStep(title, note, snap));
        };

        record(`Start diffWaysToCompute("${expr}")`, "Recursively split the expression at every operator to enumerate all parenthesizations.", {
            expr,
            rangeStart: 0,
            rangeEnd: expr.length,
            splitIdx: null,
            leftRange: null,
            rightRange: null,
            stack: [],
            combineInfo: null,
            baseInfo: null,
            rootResults: [],
            activeResults: [],
            badgeText: "READY",
            badgeTone: "neutral",
            badgeIcon: null,
            phaseText: `Scanning "${expr}" for '+', '-', '*'`,
            phaseColor: PALETTE.textMuted,
        });

        function solve(lo, hi) {
            const sub = expr.slice(lo, hi);
            const results = [];
            const frame = { expr: sub, splitOp: null, results };
            stack.push(frame);

            const isRoot = stack.length === 1;
            const rootRef = isRoot ? results : stack[0].results;

            record(`Enter call "${sub}"`, `Depth ${stack.length - 1}: scanning substring indices [${lo}, ${hi - 1}].`, {
                expr,
                rangeStart: lo,
                rangeEnd: hi,
                splitIdx: null,
                leftRange: null,
                rightRange: null,
                stack: snapStack(),
                combineInfo: null,
                baseInfo: null,
                rootResults: [...rootRef],
                activeResults: [...results],
                badgeText: "RECURSE",
                badgeTone: "indigo",
                badgeIcon: "down",
                phaseText: `diffWaysToCompute("${sub}") entered`,
                phaseColor: PALETTE.indigo,
            });

            for (let i = lo; i < hi; i += 1) {
                const ch = expr[i];
                if (!isOperator(ch)) continue;

                frame.splitOp = ch;
                record(`Split "${sub}" at '${ch}' (index ${i})`, `Divide into left "${expr.slice(lo, i)}" and right "${expr.slice(i + 1, hi)}".`, {
                    expr,
                    rangeStart: lo,
                    rangeEnd: hi,
                    splitIdx: i,
                    leftRange: [lo, i],
                    rightRange: [i + 1, hi],
                    stack: snapStack(),
                    combineInfo: null,
                    baseInfo: null,
                    rootResults: [...rootRef],
                    activeResults: [...results],
                    badgeText: "SPLIT",
                    badgeTone: "brass",
                    badgeIcon: null,
                    phaseText: `"${expr.slice(lo, i)}"  ${ch}  "${expr.slice(i + 1, hi)}"`,
                    phaseColor: PALETTE.brassBright,
                });

                const leftResults = solve(lo, i);
                const rightResults = solve(i + 1, hi);

                for (const leftVal of leftResults) {
                    for (const rightVal of rightResults) {
                        const val = ch === "+" ? (leftVal + rightVal) | 0 : ch === "-" ? (leftVal - rightVal) | 0 : Math.imul(leftVal, rightVal);
                        results.push(val);

                        record(
                            `Combine ${leftVal} ${ch} ${rightVal} = ${val}`,
                            `Push ${val} into results for "${sub}" (operator at index ${i}).`,
                            {
                                expr,
                                rangeStart: lo,
                                rangeEnd: hi,
                                splitIdx: i,
                                leftRange: [lo, i],
                                rightRange: [i + 1, hi],
                                stack: snapStack(),
                                combineInfo: { leftResults, rightResults, op: ch, leftVal, rightVal, result: val },
                                baseInfo: null,
                                rootResults: [...rootRef],
                                activeResults: [...results],
                                badgeText: "COMBINE",
                                badgeTone: "teal",
                                badgeIcon: "right",
                                phaseText: `results.push_back(${leftVal} ${ch} ${rightVal}) -> ${val}`,
                                phaseColor: PALETTE.tealBright,
                            }
                        );
                    }
                }
                frame.splitOp = null;
            }

            if (results.length === 0) {
                const parsed = parseInt(sub, 10);
                results.push(parsed);
                record(`Base case: stoi("${sub}") = ${parsed}`, "No operator inside substring, so parse and return the integer value.", {
                    expr,
                    rangeStart: lo,
                    rangeEnd: hi,
                    splitIdx: null,
                    leftRange: null,
                    rightRange: null,
                    stack: snapStack(),
                    combineInfo: null,
                    baseInfo: { expr: sub, value: parsed },
                    rootResults: [...rootRef],
                    activeResults: [...results],
                    badgeText: "BASE CASE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    phaseText: `results.push_back(stoi("${sub}")) -> ${parsed}`,
                    phaseColor: PALETTE.emerald,
                });
            }

            stack.pop();
            return results;
        }

        const finalResults = solve(0, expr.length);

        const endNote = truncated
            ? `Trace capped at ${MAX_STEPS} steps; final return vector contains ${finalResults.length} results.`
            : `Computed all ${finalResults.length} possible parenthesization result${finalResults.length === 1 ? "" : "s"}.`;
        steps.push(
            makeStep(`Complete: return ${fmtVec(finalResults, 10)}`, endNote, {
                expr,
                rangeStart: 0,
                rangeEnd: expr.length,
                splitIdx: null,
                leftRange: null,
                rightRange: null,
                stack: [],
                combineInfo: null,
                baseInfo: null,
                rootResults: [...finalResults],
                activeResults: [...finalResults],
                badgeText: "COMPLETE",
                badgeTone: "emerald",
                badgeIcon: "check",
                phaseText: `Returned ${finalResults.length} value${finalResults.length === 1 ? "" : "s"}`,
                phaseColor: PALETTE.emerald,
            })
        );

        Object.assign(steps.at(-1), { result: finalResults, computationComplete: true, playbackTruncated: truncated });
        return steps;
    },
};
