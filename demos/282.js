/**
 * Interactive atelier SVG stage for LeetCode #282: Expression Add Operators.
 * Grounded strictly in `0/282. Expression Add Operators.md`:
 *   - dfs(num, target, idx, prevTerm, curNum, curVal, tokens, results)
 *   - curNum = curNum * 10 + (num[idx] - '0');
 *   - if (curNum) dfs(..., idx + 1, prevTerm, curNum, curVal, ...); // extend
 *   - tokens.push_back("+"); tokens.push_back(numStr); dfs(..., curNum, 0, curVal + curNum, ...);
 *   - if (!tokens.empty()) { try '-' and '*'; }
 *   - '*': prevTerm = curNum * prevTerm, curVal = curVal - prevTerm + (curNum * prevTerm)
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

function renderOperatorsSvg(snap) {
    const { num, target } = snap;
    const n = num.length;
    const width = 920;
    const tapeY = 58;
    const tapeH = 128;
    const midY = tapeY + tapeH + 12;
    const midH = 186;
    const resY = midY + midH + 12;
    const resH = 92;
    const totalH = resY + resH + 22;

    const svg = createAtelierCanvas(width, totalH, `Expression Add Operators state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "282. Expression Add Operators",
        subtitle: `|  "${num}" -> ${target}  |  Backtracking + '*' precedence`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width,
    });

    // Top Card: Digit Tape
    drawCard(svg, 32, tapeY, 856, tapeH);
    svg.appendChild(svgEl("text", { x: 52, y: tapeY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, `num = "${num}"`));
    svg.appendChild(svgEl("text", { x: 184, y: tapeY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" }, `(depth idx = ${snap.idx} / ${n})`));

    drawPill(svg, 816, tapeY + 20, 114, 24, `target = ${target}`, {
        fill: PALETTE.brassBg,
        border: PALETTE.brass,
        fg: PALETTE.brassBright,
        fontFamily: FONT_MONO,
        fontSize: 11,
        fontWeight: 700,
    });

    const tileW = 68;
    const tileH = 54;
    const gap = 16;
    const totalW = n * tileW + (n - 1) * gap;
    const startX = (width - totalW) / 2;
    const ty = tapeY + 46;

    for (let k = 0; k < n; k += 1) {
        const x = startX + k * (tileW + gap);
        const cx = x + tileW / 2;
        const isCurrent = snap.idx === k && !snap.done;
        const isDoneDigit = k < snap.idx;
        const isMatchHighlight = snap.kind === "match";

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.textSubtle;
        let bw = 1.3;

        if (isMatchHighlight) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.0;
        } else if (isCurrent) {
            const t = TONES[snap.badgeTone] || TONES.brass;
            svg.appendChild(svgEl("rect", { x: x - 3, y: ty - 3, width: tileW + 6, height: tileH + 6, rx: 11, fill: "none", stroke: t.glow, "stroke-width": 3.5 }));
            fill = t.fill;
            border = t.border;
            fg = t.fg;
            bw = 2.2;
        } else if (isDoneDigit) {
            fill = PALETTE.indigoBg;
            border = PALETTE.indigo;
            fg = PALETTE.text;
            bw = 1.4;
        }

        svg.appendChild(svgEl("rect", { x, y: ty, width: tileW, height: tileH, rx: 9, fill, stroke: border, "stroke-width": bw }));
        svg.appendChild(svgEl("text", { x: cx, y: ty + tileH / 2, fill: fg, "font-family": FONT_MONO, "font-size": 21, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, num[k]));
        svg.appendChild(svgEl("text", { x: cx, y: ty + tileH + 14, fill: isCurrent ? fg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, isCurrent ? "idx" : String(k)));
    }

    // Middle Left Card: Active tokens & expression ribbon
    drawCard(svg, 32, midY, 418, midH, snap.kind === "match" ? PALETTE.emerald : PALETTE.border, snap.kind === "match" ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 22, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "TOKENS & EXPRESSION"));

    const tokenList = snap.tokens;
    const tx0 = 52;
    const tRowY = midY + 62;
    if (tokenList.length === 0) {
        drawCard(svg, tx0, tRowY - 18, 378, 36, PALETTE.border, 1.2, PALETTE.cardInner, 8);
        svg.appendChild(svgEl("text", { x: tx0 + 189, y: tRowY, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" }, "tokens = [ ]  (no committed terms yet)"));
    } else {
        let cx = tx0;
        let cy = tRowY;
        tokenList.forEach((tok, idx) => {
            const isOp = tok === "+" || tok === "-" || tok === "*";
            const isSentinel = idx === 0 && tok === "+";
            const w = isOp ? 30 : Math.max(34, Math.ceil(estTextWidth(tok, 12.5, true) + 18));
            if (cx + w > 432) {
                cx = tx0;
                cy += 38;
            }
            const opCol = tok === "*" ? PALETTE.brass : tok === "-" ? PALETTE.crimson : PALETTE.teal;
            const fill = isSentinel ? PALETTE.bg : isOp ? PALETTE.cardInner : PALETTE.indigoBg;
            const border = isSentinel ? PALETTE.border : isOp ? opCol : PALETTE.indigo;
            const fg = isSentinel ? PALETTE.textSubtle : isOp ? opCol : PALETTE.text;
            drawPill(svg, cx + w / 2, cy, w, 28, tok, {
                fill,
                border,
                fg,
                fontFamily: FONT_MONO,
                fontSize: isOp ? 13 : 12,
                fontWeight: 700,
                dashed: isSentinel ? "3 2" : null,
            });
            cx += w + 6;
        });
    }

    const exprText = snap.exprDisplay || "(empty)";
    drawCard(svg, 52, midY + 112, 378, 36, snap.kind === "match" ? PALETTE.emerald : PALETTE.border, 1.3, snap.kind === "match" ? PALETTE.emeraldBg : PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: 241, y: midY + 130, fill: snap.kind === "match" ? PALETTE.emerald : PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(exprText, 356, 15, 10, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, exprText));
    svg.appendChild(svgEl("text", { x: 52, y: midY + 166, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10.2, "dominant-baseline": "central" }, "Dashed '+' at tokens[0] is dropped when building final output."));

    // Middle Right Card: Evaluation Registers & Precedence Formula
    const isMul = snap.kind === "mul";
    drawCard(svg, 470, midY, 418, midH, isMul ? PALETTE.brass : snap.kind === "match" ? PALETTE.emerald : PALETTE.border, isMul || snap.kind === "match" ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 490, y: midY + 22, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "EVALUATION REGISTERS"));

    const regs = [
        { k: "curVal", v: String(snap.curVal), col: snap.kind === "match" ? PALETTE.emerald : PALETTE.text },
        { k: "prevTerm", v: String(snap.prevTerm), col: PALETTE.tealBright },
        { k: "curNum", v: String(snap.curNum), col: PALETTE.brassBright },
    ];
    regs.forEach((rg, idx) => {
        const bx = 490 + idx * 128;
        drawCard(svg, bx, midY + 42, 118, 62, PALETTE.border, 1.2, PALETTE.cardInner, 9);
        svg.appendChild(svgEl("text", { x: bx + 59, y: midY + 58, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, rg.k));
        svg.appendChild(svgEl("text", { x: bx + 59, y: midY + 83, fill: rg.col, "font-family": FONT_MONO, "font-size": fitFontSize(rg.v, 102, 19, 10.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, rg.v));
    });

    // Formula / precedence rewrite box
    drawCard(svg, 490, midY + 116, 378, 52, isMul ? PALETTE.brass : snap.kind === "prune" ? PALETTE.crimson : PALETTE.border, 1.3, isMul ? PALETTE.brassBg : snap.kind === "prune" ? PALETTE.crimsonBg : PALETTE.cardInner, 8);
    svg.appendChild(
        svgEl("text", { x: 506, y: midY + 134, fill: isMul ? PALETTE.brassBright : snap.kind === "prune" ? PALETTE.crimsonBright : PALETTE.textMuted, "font-family": FONT_UI, "font-size": 9.8, "font-weight": 700, "letter-spacing": "0.05em", "dominant-baseline": "central" }, snap.formulaTitle)
    );
    svg.appendChild(
        svgEl("text", { x: 506, y: midY + 154, fill: isMul ? PALETTE.brassBright : snap.kind === "match" ? PALETTE.emerald : PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(snap.formulaBody, 346, 12, 9, true), "font-weight": 700, "dominant-baseline": "central" }, snap.formulaBody)
    );

    // Bottom Card: Results list
    drawCard(svg, 32, resY, 856, resH, snap.results.length > 0 ? PALETTE.emerald : PALETTE.border, snap.done && snap.results.length > 0 ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: resY + 22, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RESULTS (MATCHING EXPRESSIONS)"));
    drawPill(svg, 818, resY + 22, 108, 22, `found = ${snap.results.length}`, {
        fill: snap.results.length > 0 ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: snap.results.length > 0 ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.results.length > 0 ? PALETTE.emerald : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10.2,
        fontWeight: 700,
    });

    if (snap.results.length === 0) {
        svg.appendChild(svgEl("text", { x: 52, y: resY + 60, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "dominant-baseline": "central" }, snap.done ? "No expression evaluates to target." : "Searching..."));
    } else {
        let rx = 52;
        const ry = resY + 60;
        const maxShow = 6;
        snap.results.slice(0, maxShow).forEach((expr) => {
            const pw = Math.max(82, Math.ceil(estTextWidth(expr, 11.5, true) + 32));
            if (rx + pw > 868) return;
            drawPill(svg, rx + pw / 2, ry, pw, 28, expr, {
                fill: PALETTE.emeraldBg,
                border: PALETTE.emerald,
                fg: PALETTE.emerald,
                fontFamily: FONT_MONO,
                fontSize: 11.5,
                fontWeight: 700,
                icon: "check",
                iconScale: 0.8,
            });
            rx += pw + 10;
        });
        if (snap.results.length > maxShow) {
            svg.appendChild(svgEl("text", { x: rx + 6, y: ry, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 11, "dominant-baseline": "central" }, `+${snap.results.length - maxShow} more`));
        }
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
                    host.appendChild(renderOperatorsSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 282,
    title: "282. Expression Add Operators — DFS with Multiplication Precedence",
    subtitle:
        "Builds expressions digit by digit, tracking `prevTerm` so `*` rewrites `curVal - prevTerm + (curNum * prevTerm)` in $O(1)$.",
    stageOnly: true,
    presets: [
        { name: "Example 1 (123 -> 6)", input: { num: "123", target: 6 } },
        { name: "Example 2 (232 -> 8)", input: { num: "232", target: 8 } },
        { name: "Leading Zero (105 -> 5)", input: { num: "105", target: 5 } },
        { name: "Four Digits (1234 -> 10)", input: { num: "1234", target: 10 } },
    ],
    fields: [
        { key: "num", label: "num (1–4 digit string)", type: "text", placeholder: "123" },
        { key: "target", label: "target", type: "number", placeholder: "6" },
    ],
    code: [
        "void dfs(string& num, long target, int idx, long prevTerm, long curNum, long curVal,",
        "         vector<string>& tokens, vector<string>& results) {",
        "    if (idx == num.size()) {",
        "        if (curVal == target && curNum == 0) {",
        "            // drop leading '+' sentinel from tokens[0]",
        "            results.push_back(joinFromIndex1(tokens));",
        "        }",
        "        return;",
        "    }",
        "    curNum = curNum * 10 + (num[idx] - '0');",
        "    string numStr = to_string(curNum);",
        "    if (curNum) dfs(..., idx + 1, prevTerm, curNum, curVal, ...);",
        "    tokens.push_back(\"+\"); tokens.push_back(numStr);",
        "    dfs(..., idx + 1, curNum, 0, curVal + curNum, ...);",
        "    if (!tokens.empty()) { /* try '-' and '*' with curVal - prevTerm + curNum * prevTerm */ }",
        "}",
    ],
    randomInput() {
        const len = 3;
        let num = "";
        for (let i = 0; i < len; i += 1) {
            num += String(Math.floor(Math.random() * 10));
        }
        const target = Math.floor(Math.random() * 21) - 5;
        return { num, target };
    },
    trace(input) {
        const num = String(input?.num ?? "").trim();
        const target = input?.target;
        if (!/^\d{1,4}$/.test(num)) {
            throw new Error("num must be a string of 1 to 4 digits (e.g., \"123\").");
        }
        if (!Number.isInteger(target)) {
            throw new Error("target must be an integer.");
        }

        const n = num.length;
        const results = [];
        const tokens = [];
        const steps = [];
        const MAX_STEPS = 178;
        let playbackTruncated = false;

        const exprFromTokens = (tks, extraCur = 0) => {
            const committed = tks.length > 1 ? tks.slice(1).join("") : "";
            if (extraCur > 0 || (tks.length === 0 && extraCur > 0)) {
                return committed ? `${committed} | cur=${extraCur}` : `cur=${extraCur}`;
            }
            return committed || "";
        };

        const pushStep = (title, note, info) => {
            if (steps.length >= MAX_STEPS) {
                playbackTruncated = true;
                return;
            }
            steps.push(makeStep(title, note, info));
        };

        pushStep(
            "Start DFS at idx = 0",
            `Exploring operator insertions for "${num}" to reach target = ${target}.`,
            {
                num, target, idx: 0, prevTerm: 0, curNum: 0, curVal: 0,
                tokens: [], exprDisplay: "",
                results: [], kind: "idle", done: false,
                badgeText: "READY", badgeTone: "neutral", badgeIcon: null,
                formulaTitle: "INVARIANT",
                formulaBody: "curVal = committed sum; prevTerm = last signed term",
            }
        );

        function dfs(idx, prevTerm, curNum, curVal, lastAction, formulaTitle, formulaBody, kind, tone) {
            if (idx === n) {
                if (curVal === target && curNum === 0) {
                    const expr = tokens.slice(1).join("");
                    results.push(expr);
                    pushStep(
                        `MATCH: "${expr}" = ${target}`,
                        `Reached end with curVal == target (${target}) and curNum == 0. Saved "${expr}".`,
                        {
                            num, target, idx, prevTerm, curNum, curVal,
                            tokens: [...tokens], exprDisplay: `${expr} = ${curVal}`,
                            results: [...results], kind: "match", done: false,
                            badgeText: "MATCH", badgeTone: "emerald", badgeIcon: "check",
                            formulaTitle: "BASE CASE HIT",
                            formulaBody: `curVal (${curVal}) == target (${target}) && curNum == 0`,
                        }
                    );
                } else if (curNum === 0) {
                    const expr = tokens.slice(1).join("");
                    pushStep(
                        `Leaf miss: "${expr}" = ${curVal}`,
                        `Evaluated to ${curVal} != ${target}. Backtrack.`,
                        {
                            num, target, idx, prevTerm, curNum, curVal,
                            tokens: [...tokens], exprDisplay: `${expr} = ${curVal}`,
                            results: [...results], kind: "leaf", done: false,
                            badgeText: "MISS", badgeTone: "neutral", badgeIcon: null,
                            formulaTitle: "BASE CASE MISS",
                            formulaBody: `curVal (${curVal}) != target (${target})`,
                        }
                    );
                }
                return;
            }

            const nextCur = curNum * 10 + (num.charCodeAt(idx) - 48);
            const numStr = String(nextCur);

            // 1. Extend multi-digit operand if non-zero (prevents leading zeros)
            if (nextCur !== 0) {
                pushStep(
                    `idx = ${idx}: extend operand -> ${nextCur}`,
                    `curNum is non-zero, so recurse to append next digit without inserting an operator.`,
                    {
                        num, target, idx, prevTerm, curNum: nextCur, curVal,
                        tokens: [...tokens], exprDisplay: exprFromTokens(tokens, nextCur),
                        results: [...results], kind: "extend", done: false,
                        badgeText: "EXTEND", badgeTone: "indigo", badgeIcon: null,
                        formulaTitle: "MULTI-DIGIT EXTEND",
                        formulaBody: `curNum = ${curNum} * 10 + ${num[idx]} = ${nextCur}`,
                    }
                );
                dfs(idx + 1, prevTerm, nextCur, curVal, "extend", "EXTEND", "", "extend", "indigo");
            } else {
                pushStep(
                    `idx = ${idx}: leading '0' cannot extend`,
                    `curNum == 0, so extending is skipped (prevents operands like "05").`,
                    {
                        num, target, idx, prevTerm, curNum: nextCur, curVal,
                        tokens: [...tokens], exprDisplay: exprFromTokens(tokens, nextCur),
                        results: [...results], kind: "prune", done: false,
                        badgeText: "NO LEAD ZERO", badgeTone: "crimson", badgeIcon: "cross",
                        formulaTitle: "LEADING ZERO GUARD",
                        formulaBody: "if (curNum) is false -> skip extend",
                    }
                );
            }

            // 2. Try '+'
            tokens.push("+", numStr);
            const addVal = curVal + nextCur;
            pushStep(
                `idx = ${idx}: try '+' ${numStr}`,
                tokens.length === 2
                    ? `Commit initial operand ${numStr} with sentinel '+' (dropped on output).`
                    : `curVal = ${curVal} + ${nextCur} = ${addVal}; prevTerm = ${nextCur}.`,
                {
                    num, target, idx, prevTerm: nextCur, curNum: 0, curVal: addVal,
                    tokens: [...tokens], exprDisplay: exprFromTokens(tokens),
                    results: [...results], kind: "add", done: false,
                    badgeText: "TRY '+'", badgeTone: "teal", badgeIcon: null,
                    formulaTitle: tokens.length === 2 ? "INITIAL OPERAND (+ sentinel)" : "ADD TRANSITION",
                    formulaBody: `curVal = ${curVal} + ${nextCur} = ${addVal}  |  prev = ${nextCur}`,
                }
            );
            dfs(idx + 1, nextCur, 0, addVal, "add", "ADD", "", "add", "teal");
            tokens.pop();
            tokens.pop();

            // 3. Try '-' and '*' only if at least one operand is already committed
            if (tokens.length > 0) {
                tokens.push("-", numStr);
                const subVal = curVal - nextCur;
                pushStep(
                    `idx = ${idx}: try '-' ${numStr}`,
                    `curVal = ${curVal} - ${nextCur} = ${subVal}; prevTerm = ${-nextCur}.`,
                    {
                        num, target, idx, prevTerm: -nextCur, curNum: 0, curVal: subVal,
                        tokens: [...tokens], exprDisplay: exprFromTokens(tokens),
                        results: [...results], kind: "sub", done: false,
                        badgeText: "TRY '-'", badgeTone: "crimson", badgeIcon: null,
                        formulaTitle: "SUBTRACT TRANSITION",
                        formulaBody: `curVal = ${curVal} - ${nextCur} = ${subVal}  |  prev = ${-nextCur}`,
                    }
                );
                dfs(idx + 1, -nextCur, 0, subVal, "sub", "SUB", "", "sub", "crimson");
                tokens.pop();
                tokens.pop();

                tokens.push("*", numStr);
                const newPrev = nextCur * prevTerm;
                const mulVal = curVal - prevTerm + newPrev;
                pushStep(
                    `idx = ${idx}: try '*' ${numStr} (rewrite)`,
                    `Undo prevTerm (${prevTerm}) and splice ${nextCur} * ${prevTerm} = ${newPrev} -> curVal = ${mulVal}.`,
                    {
                        num, target, idx, prevTerm: newPrev, curNum: 0, curVal: mulVal,
                        tokens: [...tokens], exprDisplay: exprFromTokens(tokens),
                        results: [...results], kind: "mul", done: false,
                        badgeText: "TRY '*' REWRITE", badgeTone: "brass", badgeIcon: null,
                        formulaTitle: "MULTIPLY PRECEDENCE REWRITE",
                        formulaBody: `${curVal} - (${prevTerm}) + (${nextCur} * ${prevTerm}) = ${mulVal}`,
                    }
                );
                dfs(idx + 1, newPrev, 0, mulVal, "mul", "MUL", "", "mul", "brass");
                tokens.pop();
                tokens.pop();
            }
        }

        dfs(0, 0, 0, 0, "start", "START", "", "idle", "neutral");

        steps.push(
            makeStep(
                `Complete: ${results.length} expression${results.length === 1 ? "" : "s"} found`,
                results.length > 0 ? `Results: ${results.join(", ")}` : `No valid expression for "${num}" evaluates to ${target}.`,
                {
                    num, target, idx: n, prevTerm: 0, curNum: 0, curVal: target,
                    tokens: [], exprDisplay: results.length > 0 ? `${results.length} match(es)` : "none",
                    results: [...results], kind: results.length > 0 ? "match" : "done", done: true,
                    badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                    formulaTitle: "SEARCH FINISHED",
                    formulaBody: `Returned ${results.length} valid expression(s) for target ${target}`,
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result: results, computationComplete: true });
        if (playbackTruncated) steps[steps.length - 1].playbackTruncated = true;
        return steps;
    },
};
