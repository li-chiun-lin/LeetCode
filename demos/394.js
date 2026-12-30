/**
 * Interactive atelier SVG visualization for LeetCode #394: Decode String.
 * Grounded strictly in `0/394. Decode String.md`:
 *   - Recursive descent decodeHelper(string& encoded, int& idx)
 *   - Plain letter -> result += encoded[idx++]
 *   - ']' -> break and return result
 *   - Digit run -> parse repeatCount up to '[', ++idx, inner = decodeHelper, ++idx, repeat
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

function truncateMiddle(text, maxChars) {
    const str = String(text ?? "");
    if (str.length <= maxChars) return str;
    const keepLeft = Math.ceil((maxChars - 3) / 2);
    const keepRight = Math.floor((maxChars - 3) / 2);
    return `${str.slice(0, keepLeft)}...${str.slice(str.length - keepRight)}`;
}

function computeTapeLayout(len, cardY) {
    const innerW = 812;
    if (len <= 18) {
        const gap = len <= 10 ? 8 : 5;
        const tileW = Math.min(44, Math.floor((innerW - Math.max(0, len - 1) * gap) / Math.max(1, len)));
        const tileH = 44;
        const totalW = len * tileW + Math.max(0, len - 1) * gap;
        const startX = (920 - totalW) / 2;
        const y0 = cardY + 56;
        const tiles = Array.from({ length: len }, (_, idx) => {
            const x = startX + idx * (tileW + gap);
            return { x, y: y0, w: tileW, h: tileH, cx: x + tileW / 2, cy: y0 + tileH / 2, row: 0 };
        });
        return { tiles, dyTape: 0, compact: false };
    }

    const perRow = Math.ceil(len / 2);
    const gap = 4;
    const tileW = Math.min(34, Math.floor((innerW - Math.max(0, perRow - 1) * gap) / Math.max(1, perRow)));
    const tileH = 36;
    const rowGap = 28;
    const tiles = [];
    for (let r = 0; r < 2; r += 1) {
        const startIdx = r * perRow;
        const endIdx = Math.min(len, startIdx + perRow);
        const count = endIdx - startIdx;
        const totalW = count * tileW + Math.max(0, count - 1) * gap;
        const startX = (920 - totalW) / 2;
        const y0 = cardY + 48 + r * (tileH + rowGap);
        for (let idx = startIdx; idx < endIdx; idx += 1) {
            const local = idx - startIdx;
            const x = startX + local * (tileW + gap);
            tiles.push({ x, y: y0, w: tileW, h: tileH, cx: x + tileW / 2, cy: y0 + tileH / 2, row: r });
        }
    }
    return { tiles, dyTape: 60, compact: true };
}

function renderDecodeSvg(snap) {
    const { encoded } = snap;
    const len = encoded.length;
    const cardY = 58;
    const { tiles, dyTape, compact } = computeTapeLayout(len, cardY);
    const tapeCardH = 136 + dyTape;

    const maxFrames = Math.max(4, Math.min(6, snap.stack.length));
    const frameH = 36;
    const frameGap = 7;
    const stackInnerH = maxFrames * frameH + (maxFrames - 1) * frameGap;
    const midY = cardY + tapeCardH + 14;
    const midH = Math.max(206, 56 + stackInnerH + 18);

    const outY = midY + midH + 14;
    const outH = 68;
    const totalH = outY + outH + 22;

    const svg = createAtelierCanvas(920, totalH, `Decode String state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "394. Decode String",
        subtitle: `|  idx = ${snap.idx} / ${len}  |  depth = ${snap.stack.length}`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 1. Top Card: encoded character tape
    drawCard(svg, 32, cardY, 856, tapeCardH);
    svg.appendChild(
        svgEl("text", { x: 52, y: cardY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14.5, "font-weight": 700, "dominant-baseline": "central" }, "encoded")
    );
    svg.appendChild(
        svgEl("text", { x: 124, y: cardY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" }, `(length = ${len})`)
    );

    const cursorLabel = `idx = ${snap.idx}`;
    drawPill(svg, 868 - 54, cardY + 20, 108, 22, cursorLabel, {
        fill: snap.done ? PALETTE.emeraldBg : PALETTE.brassBg,
        border: snap.done ? PALETTE.emerald : PALETTE.brass,
        fg: snap.done ? PALETTE.emerald : PALETTE.brassBright,
        fontFamily: FONT_MONO,
        fontSize: 11,
        fontWeight: 700,
    });

    const activeTone = TONES[snap.activeTone] || TONES.brass;
    const highlightSet = new Set(snap.highlightIndices || []);

    for (let i = 0; i < len; i += 1) {
        const ch = encoded[i];
        const t = tiles[i];
        const isCursor = !snap.done && i === snap.idx;
        const isHighlighted = highlightSet.has(i);
        const isConsumed = i < snap.idx && !isHighlighted;
        const isDigit = ch >= "0" && ch <= "9";
        const isBracket = ch === "[" || ch === "]";

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.2;

        if (isCursor || isHighlighted) {
            svg.appendChild(svgEl("rect", { x: t.x - 3, y: t.y - 3, width: t.w + 6, height: t.h + 6, rx: 9, fill: "none", stroke: activeTone.glow, "stroke-width": 3.5 }));
            fill = activeTone.fill;
            border = activeTone.border;
            fg = activeTone.fg;
            bw = 2.1;
        } else if (snap.done) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 1.4;
        } else if (isConsumed) {
            fill = PALETTE.card;
            border = PALETTE.border;
            fg = PALETTE.textSubtle;
        } else if (isBracket) {
            fill = PALETTE.indigoBg;
            border = PALETTE.indigo;
            fg = PALETTE.indigo;
        } else if (isDigit) {
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
        }

        svg.appendChild(svgEl("rect", { x: t.x, y: t.y, width: t.w, height: t.h, rx: compact ? 6 : 8, fill, stroke: border, "stroke-width": bw }));
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: t.cx,
                    y: t.cy,
                    fill: fg,
                    "font-family": FONT_MONO,
                    "font-size": compact ? 13 : 16,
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
                    x: t.cx,
                    y: t.y + t.h + (compact ? 10 : 13),
                    fill: isCursor ? activeTone.fg : PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": compact ? 8.5 : 9.5,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                String(i)
            )
        );
    }

    if (!snap.done && snap.idx >= 0 && snap.idx < len) {
        const curTile = tiles[snap.idx];
        drawPill(svg, curTile.cx, curTile.y - 19, compact ? 42 : 48, 17, `idx`, {
            fill: activeTone.fill,
            border: activeTone.border,
            fg: activeTone.fg,
            fontFamily: FONT_MONO,
            fontSize: 9.5,
            fontWeight: 700,
        });
        drawVectorIcon(svg, curTile.cx, curTile.y - 5.5, "down", activeTone.border, 0.65);
    }

    // 2. Middle Left Card: RECURSION CALL STACK
    const leftX = 32;
    const leftW = 420;
    drawCard(svg, leftX, midY, leftW, midH, snap.badgeTone === "indigo" ? PALETTE.indigo : PALETTE.border, 1.5);
    svg.appendChild(
        svgEl("text", { x: leftX + 18, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "CALL STACK (decodeHelper)")
    );
    drawPill(svg, leftX + leftW - 58, midY + 20, 82, 20, `depth ${snap.stack.length}`, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10,
    });

    const visibleStack = snap.stack.length > 6 ? snap.stack.slice(snap.stack.length - 6) : snap.stack;
    const hiddenFrames = snap.stack.length - visibleStack.length;
    const stackBottomY = midY + midH - 16;

    if (visibleStack.length === 0) {
        const emptyY = midY + midH / 2 + 8;
        drawCard(svg, leftX + 18, emptyY - 20, leftW - 36, 40, PALETTE.border, 1, PALETTE.cardInner, 8);
        svg.appendChild(
            svgEl("text", { x: leftX + leftW / 2, y: emptyY, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": 12, "text-anchor": "middle", "dominant-baseline": "central" }, "stack unwound — result returned")
        );
    } else {
        visibleStack.forEach((frame, vIdx) => {
            const isTop = vIdx === visibleStack.length - 1;
            const fy = stackBottomY - (vIdx + 1) * frameH - vIdx * frameGap;
            const fCy = fy + frameH / 2;
            const fTone = isTop ? activeTone : TONES.neutral;
            drawCard(svg, leftX + 18, fy, leftW - 36, frameH, isTop ? fTone.border : PALETTE.borderStrong, isTop ? 1.8 : 1.2, isTop ? fTone.fill : PALETTE.cardInner, 8);

            const lvlText = `L${frame.depth}`;
            drawPill(svg, leftX + 46, fCy, 34, 20, lvlText, {
                fill: isTop ? PALETTE.card : PALETTE.cardInner,
                border: isTop ? fTone.border : PALETTE.borderStrong,
                fg: isTop ? fTone.fg : PALETTE.textMuted,
                fontFamily: FONT_MONO,
                fontSize: 10,
            });

            const kText = frame.pendingRepeat !== null ? `k=${frame.pendingRepeat}` : "k=-";
            svg.appendChild(
                svgEl("text", { x: leftX + 74, y: fCy, fill: frame.pendingRepeat !== null ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "font-weight": 700, "dominant-baseline": "central" }, kText)
            );

            const resDisplay = `result="${truncateMiddle(frame.result, 20)}"`;
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: leftX + leftW - 28,
                        y: fCy,
                        fill: isTop ? PALETTE.text : PALETTE.textMuted,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(resDisplay, 240, 11.5, 9, true),
                        "text-anchor": "end",
                        "dominant-baseline": "central",
                    },
                    resDisplay
                )
            );
        });

        if (hiddenFrames > 0) {
            svg.appendChild(
                svgEl("text", { x: leftX + leftW / 2, y: midY + 42, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, `... ${hiddenFrames} outer frame${hiddenFrames === 1 ? "" : "s"} below ...`)
            );
        }
    }

    // 3. Middle Right Card: CURRENT OPERATION
    const rightX = 480;
    const rightW = 408;
    drawCard(svg, rightX, midY, rightW, midH, snap.done ? PALETTE.emerald : PALETTE.border, snap.done ? 1.8 : 1.5);
    svg.appendChild(
        svgEl("text", { x: rightX + 18, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "ACTIVE RULE")
    );

    const ruleY = midY + 42;
    drawCard(svg, rightX + 18, ruleY, rightW - 36, 40, activeTone.border, 1.4, activeTone.fill, 8);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: rightX + rightW / 2,
                y: ruleY + 20,
                fill: activeTone.fg,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(snap.ruleText, rightW - 60, 12.5, 9.5, true),
                "font-weight": 700,
                "text-anchor": "middle",
                "dominant-baseline": "central",
            },
            snap.ruleText
        )
    );

    const kvY = ruleY + 54;
    const boxW = (rightW - 48) / 2;
    drawCard(svg, rightX + 18, kvY, boxW, 44, PALETTE.border, 1.2, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: rightX + 30, y: kvY + 14, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.5, "font-weight": 700, "dominant-baseline": "central" }, "repeatCount"));
    svg.appendChild(svgEl("text", { x: rightX + 30, y: kvY + 30, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, String(snap.repeatCount)));

    drawCard(svg, rightX + 30 + boxW, kvY, boxW, 44, PALETTE.border, 1.2, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: rightX + 42 + boxW, y: kvY + 14, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.5, "font-weight": 700, "dominant-baseline": "central" }, "inner"));
    const innerStr = snap.inner === null ? "-" : `"${truncateMiddle(snap.inner, 14)}"`;
    svg.appendChild(
        svgEl("text", { x: rightX + 42 + boxW, y: kvY + 30, fill: snap.inner === null ? PALETTE.textSubtle : PALETTE.tealBright, "font-family": FONT_MONO, "font-size": fitFontSize(innerStr, boxW - 22, 13, 9, true), "font-weight": 700, "dominant-baseline": "central" }, innerStr)
    );

    const detailY = kvY + 56;
    drawCard(svg, rightX + 18, detailY, rightW - 36, Math.max(36, midY + midH - detailY - 16), PALETTE.border, 1.1, PALETTE.cardInner, 8);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: rightX + rightW / 2,
                y: detailY + Math.max(36, midY + midH - detailY - 16) / 2,
                fill: PALETTE.textMuted,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(snap.detailText, rightW - 56, 11, 8.8, true),
                "text-anchor": "middle",
                "dominant-baseline": "central",
            },
            snap.detailText
        )
    );

    // Connector arrow between call stack and active rule
    drawArrowSegment(svg, [rightX - 2, midY + 62], [leftX + leftW + 2, midY + 62], activeTone.border, { width: 1.8, headLen: 7, headHalfW: 4 });

    // 4. Bottom Card: RETURN / DECODED OUTPUT
    const retCy = outY + outH / 2;
    drawCard(svg, 32, outY, 856, outH, snap.done ? PALETTE.emerald : PALETTE.border, snap.done ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, snap.done ? "RETURN" : "OUTPUT SO FAR")
    );

    const outStr = `"${truncateMiddle(snap.outputText, 38)}"`;
    const outPillW = Math.max(160, Math.min(440, Math.ceil(estTextWidth(outStr, 14, true) + (snap.done ? 48 : 30))));
    drawPill(svg, 446, retCy, outPillW, 38, outStr, {
        fill: snap.done ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: snap.done ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.done ? PALETTE.emerald : PALETTE.text,
        fontFamily: FONT_MONO,
        fontSize: 14,
        fontWeight: 700,
        icon: snap.done ? "check" : null,
        strokeWidth: 1.5,
    });

    svg.appendChild(
        svgEl("text", { x: 868, y: retCy, fill: snap.done ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "end", "dominant-baseline": "central" }, `len = ${snap.outputText.length}`)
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
                    host.appendChild(renderDecodeSvg(snap));
                },
            },
        ],
    };
}

function validateEncoded(raw) {
    const s = String(raw ?? "").trim();
    if (!s) throw new Error("s must be a non-empty encoded string.");
    if (s.length > 36) throw new Error("Please enter at most 36 characters for clear visual layout.");
    if (!/^[a-zA-Z0-9\[\]]+$/.test(s)) throw new Error("s may only contain letters, digits, '[' and ']'.");
    let depth = 0;
    let i = 0;
    while (i < s.length) {
        const ch = s[i];
        if ((ch >= "a" && ch <= "z") || (ch >= "A" && ch <= "Z")) {
            i += 1;
        } else if (ch >= "0" && ch <= "9") {
            let num = 0;
            while (i < s.length && s[i] >= "0" && s[i] <= "9") {
                num = num * 10 + (s.charCodeAt(i) - 48);
                i += 1;
            }
            if (num <= 0 || num > 20) throw new Error("Keep repeat counts k between 1 and 20.");
            if (s[i] !== "[") throw new Error("Every repeat count must be followed by '['.");
            depth += 1;
            i += 1;
        } else if (ch === "]") {
            depth -= 1;
            if (depth < 0) throw new Error("Unmatched ']' in encoded string.");
            i += 1;
        } else {
            throw new Error("Unexpected '[' without a preceding repeat count.");
        }
    }
    if (depth !== 0) throw new Error("Unclosed '[' in encoded string.");
    return s;
}

export default {
    id: 394,
    title: "394. Decode String — Recursive Descent",
    subtitle:
        "Parses `k[encoded]` using `decodeHelper(encoded, idx)` with a shared reference cursor `idx` so nested brackets unwind naturally on the call stack.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { s: "3[a]2[bc]" } },
        { name: "Nested", input: { s: "3[a2[c]]" } },
        { name: "Mixed", input: { s: "2[abc]3[cd]ef" } },
        { name: "Multi-digit k", input: { s: "ab10[x]" } },
    ],
    fields: [
        { key: "s", label: "s (encoded string)", type: "text", placeholder: "3[a2[c]]" },
    ],
    code: [
        "string decodeHelper(string& encoded, int& idx) {",
        "    string result = \"\";",
        "    int repeatCount = 0;",
        "    while (idx < (int)encoded.size()) {",
        "        if (isalpha(encoded[idx])) result += encoded[idx++];",
        "        else if (encoded[idx] == ']') break;",
        "        else {",
        "            repeatCount = 0;",
        "            while (encoded[idx] != '[') repeatCount = repeatCount * 10 + (encoded[idx++] - '0');",
        "            ++idx;",
        "            string inner = decodeHelper(encoded, idx);",
        "            ++idx;",
        "            while (--repeatCount >= 0) result += inner;",
        "        }",
        "    }",
        "    return result;",
        "}",
        "string decodeString(string s) { int idx = 0; return decodeHelper(s, idx); }",
    ],
    randomInput() {
        const randInt = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
        const pick = (arr) => arr[randInt(0, arr.length - 1)];
        const letters = ["a", "b", "c", "d", "x", "y", "z"];
        const word = (len) => Array.from({ length: len }, () => pick(letters)).join("");
        const patterns = [
            () => `${randInt(2, 4)}[${word(randInt(1, 2))}]${randInt(2, 3)}[${word(randInt(1, 2))}]`,
            () => `${randInt(2, 3)}[${word(1)}${randInt(2, 3)}[${word(1)}]]`,
            () => `${word(1)}${randInt(2, 3)}[${word(2)}]${word(1)}`,
            () => `${randInt(2, 3)}[${word(1)}${randInt(2, 2)}[${word(2)}]]${word(1)}`,
        ];
        return { s: pick(patterns)() };
    },
    trace(input) {
        const encoded = validateEncoded(input?.s);
        const MAX_STEPS = 175;
        const steps = [];
        let idx = 0;
        const stack = [];

        const cloneStack = () => stack.map((f) => ({ ...f }));
        const currentOutput = () => (stack.length > 0 ? stack[0].result : "");

        let playbackTruncated = false;
        function pushStep(title, note, extra) {
            if (steps.length >= MAX_STEPS) {
                playbackTruncated = true;
                return;
            }
            steps.push(
                makeStep(title, note, {
                    encoded,
                    idx,
                    stack: cloneStack(),
                    outputText: extra.outputText !== undefined ? extra.outputText : currentOutput(),
                    badgeText: extra.badgeText || "SCAN",
                    badgeTone: extra.badgeTone || "brass",
                    badgeIcon: extra.badgeIcon || null,
                    activeTone: extra.activeTone || "brass",
                    highlightIndices: extra.highlightIndices || [],
                    ruleText: extra.ruleText || "while (idx < encoded.size())",
                    repeatCount: extra.repeatCount !== undefined ? extra.repeatCount : 0,
                    inner: extra.inner !== undefined ? extra.inner : null,
                    detailText: extra.detailText || "",
                    done: Boolean(extra.done),
                })
            );
        }

        function decodeHelper(depth) {
            const frame = { depth, result: "", pendingRepeat: null };
            stack.push(frame);
            let repeatCount = 0;

            pushStep(
                `Enter decodeHelper (depth ${depth})`,
                depth === 0 ? "Start parsing at `idx = 0`." : "Entered `'['` — start building nested `result`.",
                {
                    badgeText: depth === 0 ? "START" : "ENTER [",
                    badgeTone: depth === 0 ? "neutral" : "indigo",
                    badgeIcon: depth === 0 ? null : "down",
                    activeTone: depth === 0 ? "brass" : "indigo",
                    ruleText: depth === 0 ? "decodeHelper(s, idx = 0)" : "inner = decodeHelper(encoded, idx)",
                    repeatCount: 0,
                    detailText: `Initialized result = "" at depth ${depth}`,
                }
            );

            while (idx < encoded.length) {
                const ch = encoded[idx];
                if ((ch >= "a" && ch <= "z") || (ch >= "A" && ch <= "Z")) {
                    const pos = idx;
                    frame.result += ch;
                    idx += 1;
                    pushStep(
                        `Append letter '${ch}'`,
                        `\`encoded[${pos}]\` is a letter, so append to \`result\` and advance \`idx\` to ${idx}.`,
                        {
                            badgeText: "LETTER",
                            badgeTone: "teal",
                            badgeIcon: "right",
                            activeTone: "teal",
                            highlightIndices: [pos],
                            ruleText: `result += '${ch}'; idx++`,
                            repeatCount,
                            detailText: `depth ${depth} result is now "${truncateMiddle(frame.result, 24)}"`,
                        }
                    );
                } else if (ch === "]") {
                    const pos = idx;
                    pushStep(
                        `Hit ']' — return from depth ${depth}`,
                        `Closing bracket at \`idx = ${pos}\` ends this call and returns \`"${truncateMiddle(frame.result, 24)}"\`.`,
                        {
                            badgeText: "RETURN ]",
                            badgeTone: "indigo",
                            badgeIcon: "left",
                            activeTone: "indigo",
                            highlightIndices: [pos],
                            ruleText: "else if (encoded[idx] == ']') break;",
                            repeatCount,
                            inner: frame.result,
                            detailText: `Returning "${truncateMiddle(frame.result, 22)}" to depth ${depth - 1}`,
                        }
                    );
                    break;
                } else {
                    const digitIndices = [];
                    repeatCount = 0;
                    while (idx < encoded.length && encoded[idx] !== "[") {
                        digitIndices.push(idx);
                        repeatCount = repeatCount * 10 + (encoded.charCodeAt(idx) - 48);
                        idx += 1;
                    }
                    const kSaved = repeatCount;
                    frame.pendingRepeat = kSaved;
                    pushStep(
                        `Parse repeatCount = ${kSaved}`,
                        `Read digits at indices [${digitIndices[0]}..${digitIndices[digitIndices.length - 1]}] before \`'['\`.`,
                        {
                            badgeText: `PARSE k=${kSaved}`,
                            badgeTone: "brass",
                            activeTone: "brass",
                            highlightIndices: digitIndices,
                            ruleText: `repeatCount = ${kSaved}`,
                            repeatCount: kSaved,
                            detailText: `Next: skip '[' at idx = ${idx} and recurse`,
                        }
                    );

                    idx += 1; // skip '['
                    const inner = decodeHelper(depth + 1);
                    idx += 1; // skip ']'

                    const expanded = inner.repeat(kSaved);
                    frame.result += expanded;
                    frame.pendingRepeat = null;
                    pushStep(
                        `Repeat "${truncateMiddle(inner, 12)}" × ${kSaved}`,
                        `Appended \`inner\` ${kSaved} time${kSaved === 1 ? "" : "s"} to depth ${depth} \`result\`.`,
                        {
                            badgeText: `REPEAT ×${kSaved}`,
                            badgeTone: "teal",
                            badgeIcon: "check",
                            activeTone: "teal",
                            ruleText: `result += repeat("${truncateMiddle(inner, 10)}", ${kSaved})`,
                            repeatCount: kSaved,
                            inner,
                            detailText: `Added "${truncateMiddle(expanded, 22)}" (len +${expanded.length})`,
                        }
                    );
                }
            }

            stack.pop();
            return frame.result;
        }

        const finalResult = decodeHelper(0);
        steps.push(
            makeStep(
                `Complete: return "${truncateMiddle(finalResult, 28)}"`,
                `Finished scanning all ${encoded.length} characters. Final decoded length is ${finalResult.length}.`,
                {
                    encoded,
                    idx,
                    stack: [],
                    highlightIndices: [],
                    outputText: finalResult,
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    activeTone: "emerald",
                    ruleText: "return result;",
                    repeatCount: 0,
                    inner: null,
                    detailText: "O(output) time | O(depth + output) space",
                    done: true,
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result: finalResult, computationComplete: true });
        if (playbackTruncated) steps[steps.length - 1].playbackTruncated = true;
        return steps;
    },
};
