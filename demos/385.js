/**
 * Interactive atelier SVG visualization for LeetCode #385: Mini Parser.
 * Grounded strictly in `0/385. Mini Parser.md`:
 *   - stack<NestedInteger> st; st.push(NestedInteger()); (sentinel wrapper)
 *   - sign = 1; while (i < n): handle '-', digits -> st.top().add(num * sign),
 *     '[' -> st.push(NestedInteger()), ']' -> pop completed, st.top().add(completed).
 *   - return st.top().getList().front();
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

function formatNI(node) {
    if (node.kind === "int") return String(node.value);
    return `[${node.items.map(formatNI).join(",")}]`;
}

function cloneStack(stack) {
    return stack.map((frame) => cloneNI(frame));
}

function cloneNI(node) {
    if (node.kind === "int") return { kind: "int", value: node.value };
    return { kind: "list", items: node.items.map(cloneNI) };
}

function validateNestedInput(s) {
    if (typeof s !== "string" || s.length === 0) {
        throw new Error("Input string s must be non-empty.");
    }
    if (s.length > 48) {
        throw new Error("Please enter at most 48 characters in s for clear layout.");
    }
    if (!/^[0-9,\-\[\]]+$/.test(s)) {
        throw new Error("s may only contain digits, '-', ',', '[', and ']'.");
    }
    if (/^-?\d+$/.test(s)) return;
    if (s[0] !== "[" || s[s.length - 1] !== "]") {
        throw new Error("s must be either a single integer or a balanced [...] list.");
    }
    let depth = 0;
    let i = 0;
    while (i < s.length) {
        const ch = s[i];
        if (ch === "[") {
            depth += 1;
            i += 1;
        } else if (ch === "]") {
            depth -= 1;
            if (depth < 0) throw new Error("Unmatched ']' in s.");
            if (depth === 0 && i !== s.length - 1) {
                throw new Error("Multiple top-level elements are not valid.");
            }
            i += 1;
        } else if (ch === ",") {
            if (depth === 0) throw new Error("Unexpected comma outside list.");
            const prev = s[i - 1];
            const next = s[i + 1];
            if (!prev || prev === "[" || prev === "," || !next || next === "]" || next === ",") {
                throw new Error("Invalid comma placement in s.");
            }
            i += 1;
        } else if (ch === "-" || (ch >= "0" && ch <= "9")) {
            let j = i;
            if (s[j] === "-") {
                j += 1;
                if (j >= s.length || s[j] < "0" || s[j] > "9") {
                    throw new Error("'-' must be followed by digits.");
                }
            }
            while (j < s.length && s[j] >= "0" && s[j] <= "9") j += 1;
            i = j;
        } else {
            throw new Error(`Unexpected character '${ch}' in s.`);
        }
    }
    if (depth !== 0) throw new Error("Unclosed '[' in s.");
}

function generateRandomNested(depth = 0, budget = { left: 28 }) {
    if (depth >= 2 || budget.left <= 6) {
        const val = Math.floor(Math.random() * 199) - 99;
        budget.left -= String(val).length + 1;
        return String(val);
    }
    const count = 1 + Math.floor(Math.random() * 3);
    const parts = [];
    for (let k = 0; k < count; k += 1) {
        if (budget.left <= 4) break;
        const makeList = Math.random() < (depth === 0 ? 0.55 : 0.35);
        if (makeList) {
            parts.push(generateRandomNested(depth + 1, budget));
        } else {
            const val = Math.floor(Math.random() * 199) - 99;
            parts.push(String(val));
            budget.left -= String(val).length + 1;
        }
    }
    return `[${parts.join(",")}]`;
}

function renderMiniParserSvg(snap) {
    const { s, cursor, spanStart, spanEnd, sign, num, stack, topTone, actionTitle, actionDetail, badgeText, badgeTone, badgeIcon, complete } = snap;
    const n = s.length;

    const maxVisibleCells = 24;
    let winStart = 0;
    let winEnd = n;
    if (n > maxVisibleCells) {
        const anchor = cursor === null ? 0 : Math.min(cursor, n - 1);
        winStart = Math.max(0, Math.min(n - maxVisibleCells, anchor - Math.floor(maxVisibleCells / 2)));
        winEnd = winStart + maxVisibleCells;
    }
    const shownCount = winEnd - winStart;

    const tapeCardY = 58;
    const tapeCardH = 118;

    const maxFrames = Math.max(3, Math.min(6, stack.length));
    const frameH = 32;
    const frameGap = 7;
    const midY = tapeCardY + tapeCardH + 12;
    const midH = Math.max(204, 62 + maxFrames * (frameH + frameGap));
    const retY = midY + midH + 12;
    const totalH = retY + 66 + 22;

    const svg = createAtelierCanvas(920, totalH, `Mini Parser state: ${badgeText}`);

    drawAtelierHeader(svg, {
        title: "385. Mini Parser",
        subtitle: `|  n = ${n}  |  Sentinel stack parser`,
        badgeText,
        badgeTone,
        badgeIcon,
    });

    // 1. Input string tape card
    drawCard(svg, 32, tapeCardY, 856, tapeCardH);
    svg.appendChild(
        svgEl("text", { x: 52, y: tapeCardY + 18, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14.5, "font-weight": 700, "dominant-baseline": "central" }, "s")
    );
    svg.appendChild(
        svgEl("text", { x: 72, y: tapeCardY + 18, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 12, "dominant-baseline": "central" }, winStart > 0 || winEnd < n ? `(showing [${winStart}..${winEnd - 1}] of ${n})` : `(length = ${n})`)
    );

    const gap = shownCount > 18 ? 4 : 6;
    const cellW = Math.min(40, Math.floor((804 - (shownCount - 1) * gap) / Math.max(1, shownCount)));
    const cellH = 38;
    const rowW = shownCount * cellW + (shownCount - 1) * gap;
    const startX = (920 - rowW) / 2;
    const cellY = tapeCardY + 52;
    const activeToneObj = TONES[topTone] || TONES.brass;

    for (let k = 0; k < shownCount; k += 1) {
        const idx = winStart + k;
        const ch = s[idx];
        const cx = startX + k * (cellW + gap);
        const isInSpan = spanStart !== null && spanEnd !== null && idx >= spanStart && idx <= spanEnd;
        const isCursor = cursor === idx;
        const isDone = cursor !== null && idx < cursor && !isInSpan;

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.2;

        if (isInSpan || isCursor) {
            svg.appendChild(svgEl("rect", { x: cx - 3, y: cellY - 3, width: cellW + 6, height: cellH + 6, rx: 8, fill: "none", stroke: activeToneObj.glow, "stroke-width": 3 }));
            fill = activeToneObj.fill;
            border = activeToneObj.border;
            fg = activeToneObj.fg;
            bw = 1.9;
        } else if (isDone || complete) {
            fill = PALETTE.indigoBg;
            border = PALETTE.border;
            fg = PALETTE.textMuted;
        } else if (ch === "[" || ch === "]") {
            fg = PALETTE.brassBright;
        } else if (ch === "-") {
            fg = PALETTE.crimsonBright;
        }

        drawCard(svg, cx, cellY, cellW, cellH, border, bw, fill, 6);
        svg.appendChild(
            svgEl("text", { x: cx + cellW / 2, y: cellY + cellH / 2, fill: fg, "font-family": FONT_MONO, "font-size": cellW < 28 ? 13 : 16, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, ch)
        );
        svg.appendChild(
            svgEl("text", { x: cx + cellW / 2, y: cellY + cellH + 12, fill: isCursor || isInSpan ? activeToneObj.fg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9, "text-anchor": "middle", "dominant-baseline": "central" }, String(idx))
        );

        if (isCursor) {
            drawPill(svg, cx + cellW / 2, cellY - 19, Math.max(42, cellW + 6), 17, `i=${idx}`, {
                fill: activeToneObj.fill, border: activeToneObj.border, fg: activeToneObj.fg, fontFamily: FONT_MONO, fontSize: 9.5,
            });
            drawVectorIcon(svg, cx + cellW / 2, cellY - 6, "down", activeToneObj.border, 0.7);
        }
    }

    // 2. Left Middle Card: Parser Registers
    drawCard(svg, 32, midY, 356, midH, complete ? PALETTE.emerald : PALETTE.border, complete ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: midY + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "PARSER STATE")
    );

    const regY = midY + 40;
    const regBoxes = [
        { lbl: "i", val: cursor === null ? String(n) : String(cursor), color: PALETTE.text },
        { lbl: "sign", val: sign === -1 ? "-1" : "+1", color: sign === -1 ? PALETTE.crimsonBright : PALETTE.tealBright },
        { lbl: "num", val: num === null ? "-" : String(num), color: num !== null ? PALETTE.brassBright : PALETTE.textSubtle },
    ];
    regBoxes.forEach((b, idx) => {
        const bx = 50 + idx * 110;
        drawCard(svg, bx, regY, 100, 48, PALETTE.border, 1.2, PALETTE.cardInner, 8);
        svg.appendChild(svgEl("text", { x: bx + 50, y: regY + 14, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, b.lbl));
        svg.appendChild(svgEl("text", { x: bx + 50, y: regY + 33, fill: b.color, "font-family": FONT_MONO, "font-size": fitFontSize(b.val, 86, 16, 10, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, b.val));
    });

    const actBoxY = regY + 62;
    drawCard(svg, 50, actBoxY, 320, 72, activeToneObj.border, 1.3, activeToneObj.fill, 8);
    svg.appendChild(
        svgEl("text", { x: 64, y: actBoxY + 23, fill: activeToneObj.fg, "font-family": FONT_MONO, "font-size": fitFontSize(actionTitle, 292, 13, 9.5, true), "font-weight": 700, "dominant-baseline": "central" }, actionTitle)
    );
    svg.appendChild(
        svgEl("text", { x: 64, y: actBoxY + 48, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": fitFontSize(actionDetail, 292, 11.2, 8.8, false), "dominant-baseline": "central" }, actionDetail)
    );

    // 3. Right Middle Card: NestedInteger Stack
    drawCard(svg, 404, midY, 484, midH, complete ? PALETTE.emerald : PALETTE.border, complete ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 424, y: midY + 19, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14.5, "font-weight": 700, "dominant-baseline": "central" }, "st (stack<NestedInteger>)")
    );
    drawPill(svg, 830, midY + 19, 82, 22, `size = ${stack.length}`, {
        fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 10.5,
    });

    let visibleFrames = stack.map((f, idx) => ({ frame: f, idx }));
    let hiddenBelow = 0;
    if (visibleFrames.length > 6) {
        hiddenBelow = visibleFrames.length - 6;
        visibleFrames = visibleFrames.slice(hiddenBelow);
    }

    const baseLineY = midY + midH - 22;
    if (hiddenBelow > 0) {
        svg.appendChild(
            svgEl("text", { x: 646, y: midY + 44, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, `... ${hiddenBelow} deeper frame${hiddenBelow === 1 ? "" : "s"} below ...`)
        );
    }

    visibleFrames.forEach((entry, vIdx) => {
        const isTop = entry.idx === stack.length - 1;
        const isSentinel = entry.idx === 0;
        const fy = baseLineY - (vIdx + 1) * frameH - vIdx * frameGap;
        const frameText = formatNI(entry.frame);
        const label = isSentinel ? "sentinel" : `depth ${entry.idx}`;

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.textMuted;
        if (isTop) {
            fill = activeToneObj.fill;
            border = activeToneObj.border;
            fg = activeToneObj.fg;
            svg.appendChild(svgEl("rect", { x: 421, y: fy - 2, width: 450, height: frameH + 4, rx: 8, fill: "none", stroke: activeToneObj.glow, "stroke-width": 2.5 }));
        } else if (isSentinel) {
            border = PALETTE.border;
            fg = PALETTE.textSubtle;
        }

        drawCard(svg, 424, fy, 444, frameH, border, isTop ? 1.7 : 1.2, fill, 7);
        drawPill(svg, 466, fy + frameH / 2, 68, 20, label, {
            fill: PALETTE.card, border: isTop ? border : PALETTE.border, fg: isTop ? fg : PALETTE.textSubtle, fontFamily: FONT_MONO, fontSize: 9.5,
        });
        svg.appendChild(
            svgEl("text", { x: 512, y: fy + frameH / 2, fill: isTop ? PALETTE.text : fg, "font-family": FONT_MONO, "font-size": fitFontSize(frameText, 276, 12.5, 9, true), "font-weight": isTop ? 700 : 500, "dominant-baseline": "central" }, frameText)
        );
        if (isTop) {
            drawPill(svg, 830, fy + frameH / 2, 54, 18, "TOP", {
                fill: activeToneObj.fill, border: activeToneObj.border, fg: activeToneObj.fg, fontFamily: FONT_UI, fontSize: 9,
            });
        }
    });

    // 4. Bottom Return Card
    const retCy = retY + 33;
    drawCard(svg, 32, retY, 856, 66, complete ? PALETTE.emerald : PALETTE.border, complete ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN")
    );
    const sentinelFirst = stack[0]?.items?.[0];
    const retVal = sentinelFirst ? formatNI(sentinelFirst) : "pending...";
    const pillW = Math.max(150, Math.min(520, Math.ceil(estTextWidth(retVal, 14, true) + 46)));
    drawPill(svg, 130 + pillW / 2, retCy, pillW, 36, retVal, {
        fill: complete ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: complete ? PALETTE.emerald : PALETTE.borderStrong,
        fg: complete ? PALETTE.emerald : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 14,
        icon: complete ? "check" : null,
        strokeWidth: 1.5,
    });
    svg.appendChild(
        svgEl("text", { x: 868, y: retCy, fill: complete ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "end", "dominant-baseline": "central" }, "st.top().getList().front()")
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
                    host.appendChild(renderMiniParserSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 385,
    title: "385. Mini Parser — Sentinel Stack",
    subtitle:
        "Parses serialized nested integers in one pass using a stack `st` seeded with a sentinel `NestedInteger` wrapper.",
    stageOnly: true,
    presets: [
        { name: "Nested Example", input: { s: "[123,[456,[789]]]" } },
        { name: "Negatives & Empty", input: { s: "[-1,[],[2,-34],5]" } },
        { name: "Single Integer", input: { s: "324" } },
        { name: "Sibling Lists", input: { s: "[[1,2],[3,[4,5]]]" } },
    ],
    fields: [
        {
            key: "s",
            label: "s (serialized NestedInteger)",
            type: "text",
            placeholder: "[123,[456,[789]]]",
        },
    ],
    code: [
        "NestedInteger deserialize(string s) {",
        "    int sign = 1, i = 0, n = s.size();",
        "    stack<NestedInteger> st;",
        "    st.push(NestedInteger());  // Sentinel wrapper",
        "",
        "    while (i < n) {",
        "        if (s[i] == '-') {",
        "            sign = -1; ++i;",
        "        }",
        "        if (i < n && isdigit(s[i])) {",
        "            int num = 0;",
        "            while (i < n && isdigit(s[i]))",
        "                num = num * 10 + (s[i++] - '0');",
        "            st.top().add(NestedInteger(num * sign));",
        "            sign = 1;",
        "        }",
        "        if (i < n && s[i] == '[') {",
        "            st.push(NestedInteger());",
        "        } else if (i < n && s[i] == ']') {",
        "            NestedInteger completed = st.top();",
        "            st.pop();",
        "            st.top().add(completed);",
        "        }",
        "        ++i;",
        "    }",
        "    return st.top().getList().front();",
        "}",
    ],
    randomInput() {
        return { s: generateRandomNested(0, { left: 26 }) };
    },
    trace(input) {
        const s = String(input?.s ?? "").trim();
        validateNestedInput(s);

        const n = s.length;
        const st = [{ kind: "list", items: [] }];
        let sign = 1;
        let i = 0;
        const steps = [];
        const pushStep = (title, note, snap) => {
            if (steps.length < 179) steps.push(makeStep(title, note, snap));
        };

        pushStep("Push sentinel wrapper onto st", "Sentinel holds the final parsed integer or list uniformly.", {
            s, cursor: 0, spanStart: null, spanEnd: null, sign, num: null,
            stack: cloneStack(st), topTone: "neutral",
            actionTitle: "st.push(NestedInteger())", actionDetail: "Ready to scan s left-to-right.",
            badgeText: "INIT", badgeTone: "neutral", badgeIcon: null, complete: false,
        });

        while (i < n) {
            if (s[i] === "-") {
                sign = -1;
                pushStep(`i = ${i}: negative sign`, "Set `sign = -1` and advance to digits.", {
                    s, cursor: i, spanStart: i, spanEnd: i, sign, num: null,
                    stack: cloneStack(st), topTone: "crimson",
                    actionTitle: "s[i] == '-' -> sign = -1", actionDetail: "Next integer will be negated.",
                    badgeText: "SIGN -1", badgeTone: "crimson", badgeIcon: null, complete: false,
                });
                i += 1;
            }

            if (i < n && s[i] >= "0" && s[i] <= "9") {
                const start = i;
                let num = 0;
                while (i < n && s[i] >= "0" && s[i] <= "9") {
                    num = num * 10 + (s.charCodeAt(i) - 48);
                    i += 1;
                }
                const signedVal = num * sign;
                st[st.length - 1].items.push({ kind: "int", value: signedVal });
                pushStep(
                    `Parse integer ${signedVal}`,
                    `Read digits s[${start}..${i - 1}] = ${num}, apply sign ${sign}, append ${signedVal} to st.top(), reset sign = 1.`,
                    {
                        s, cursor: i - 1, spanStart: start, spanEnd: i - 1, sign: 1, num: signedVal,
                        stack: cloneStack(st), topTone: "teal",
                        actionTitle: `st.top().add(${signedVal})`, actionDetail: `num=${num}, sign=${sign} -> reset sign = 1.`,
                        badgeText: "ADD INT", badgeTone: "teal", badgeIcon: "right", complete: false,
                    }
                );
                sign = 1;
            }

            if (i < n && s[i] === "[") {
                st.push({ kind: "list", items: [] });
                pushStep(`i = ${i}: open list '['`, "Push a new empty list container onto `st`.", {
                    s, cursor: i, spanStart: i, spanEnd: i, sign, num: null,
                    stack: cloneStack(st), topTone: "brass",
                    actionTitle: "st.push(NestedInteger())", actionDetail: `Entered nesting depth ${st.length - 1}.`,
                    badgeText: "PUSH [", badgeTone: "brass", badgeIcon: null, complete: false,
                });
            } else if (i < n && s[i] === "]") {
                const completed = st.pop();
                st[st.length - 1].items.push(completed);
                pushStep(
                    `i = ${i}: close list ']'`,
                    `Pop ${formatNI(completed)} and append it to the parent frame on top of \`st\`.`,
                    {
                        s, cursor: i, spanStart: i, spanEnd: i, sign, num: null,
                        stack: cloneStack(st), topTone: "indigo",
                        actionTitle: "pop -> parent.add(completed)", actionDetail: `Attached ${formatNI(completed)} to depth ${st.length - 1}.`,
                        badgeText: "POP ]", badgeTone: "indigo", badgeIcon: "left", complete: false,
                    }
                );
            }

            i += 1;
        }

        const unwrap = (node) => node.kind === "int" ? node.value | 0 : node.items.map(unwrap);
        const resultStr = formatNI(st[0].items[0]);
        steps.push(
            makeStep(
                `Complete: return ${resultStr}`,
                "Loop finished; return `st.top().getList().front()` from the sentinel wrapper.",
                {
                    s, cursor: null, spanStart: null, spanEnd: null, sign, num: null,
                    stack: cloneStack(st), topTone: "emerald",
                    actionTitle: "return st.top().getList().front()", actionDetail: `Deserialized result: ${resultStr}`,
                    badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check", complete: true,
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result: unwrap(st[0].items[0]), computationComplete: true });
        return steps;
    },
};
