/**
 * Interactive Atelier SVG visualization for LeetCode #20: Valid Parentheses.
 * Grounded strictly in `0/20. Valid Parentheses.md`:
 *   - stack<char> expectedClosers storing the expected closing bracket
 *   - On '(', '[', '{', push ')', ']', '}' respectively
 *   - On any closing bracket ch, return false if stack is empty or top() != ch; else pop()
 *   - After scanning all chars, return expectedClosers.empty()
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    TONES,
    createAtelierCanvas,
    drawArrowSegment,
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

const EXPECTED_CLOSER = { "(": ")", "[": "]", "{": "}" };
const OPEN_LINE = { "(": 2, "[": 3, "{": 4 };
const VALID_CHARS = new Set(["(", ")", "[", "]", "{", "}"]);

const PAIR_COLOR = {
    "(": PALETTE.brassBright,
    ")": PALETTE.brassBright,
    "[": PALETTE.tealBright,
    "]": PALETTE.tealBright,
    "{": PALETTE.indigo,
    "}": PALETTE.indigo,
};

function computeArcDepths(pairs) {
    // Assign each matched pair a visual layer >= 1 so nested arcs don't collide
    const sorted = [...pairs].sort((a, b) => a.open - b.open);
    const depths = new Map();
    for (const p of sorted) {
        let maxInner = 0;
        for (const q of sorted) {
            if (q.open > p.open && q.close < p.close) {
                maxInner = Math.max(maxInner, depths.get(`${q.open}:${q.close}`) || 1);
            }
        }
        depths.set(`${p.open}:${p.close}`, maxInner + 1);
    }
    return depths;
}

function selectStackWindow(stackItems, maxVisible = 7) {
    if (stackItems.length <= maxVisible) {
        return {
            rows: stackItems.map((item, idx) => ({ kind: "item", item, idx })),
            hiddenBottom: 0,
        };
    }
    const keepTop = maxVisible - 1;
    const hiddenBottom = stackItems.length - keepTop;
    const rows = [{ kind: "ellipsis", count: hiddenBottom }];
    for (let idx = hiddenBottom; idx < stackItems.length; idx += 1) {
        rows.push({ kind: "item", item: stackItems[idx], idx });
    }
    return { rows, hiddenBottom };
}

function wrapTextLines(text, maxWidth, fontSize, mono = false, maxLines = 2) {
    const words = String(text ?? "").split(/\s+/).filter(Boolean);
    if (words.length === 0) return [""];
    const lines = [];
    let cur = words[0];
    for (let i = 1; i < words.length; i += 1) {
        const next = `${cur} ${words[i]}`;
        if (estTextWidth(next, fontSize, mono) <= maxWidth) {
            cur = next;
        } else {
            lines.push(cur);
            cur = words[i];
            if (lines.length === maxLines - 1) {
                const rest = [cur, ...words.slice(i + 1)].join(" ");
                cur = rest;
                break;
            }
        }
    }
    lines.push(cur);
    return lines.slice(0, maxLines);
}

function renderValidParensSvg(snap) {
    const {
        chars,
        curIdx,
        stack,
        matchedPairs,
        activeMatchPair,
        poppedItem,
        mismatchIdx,
        unclosedSet,
        actionKind,
        actionTitle,
        actionDetail,
        badgeText,
        badgeTone,
        badgeIcon,
        pushedCloser,
        expectedTop,
        curChar,
        finalStatus,
    } = snap;

    const n = chars.length;
    const W = 920;

    // Arc layout above bracket tape
    const arcDepths = computeArcDepths(matchedPairs);
    let maxArcDepth = 0;
    for (const d of arcDepths.values()) maxArcDepth = Math.max(maxArcDepth, d);
    const arcStepY = maxArcDepth <= 3 ? 16 : maxArcDepth <= 6 ? 12 : 9;
    const arcHeadroom = maxArcDepth === 0 ? 16 : Math.min(82, 22 + maxArcDepth * arcStepY);

    // Top tape card geometry (single row handles up to 24 chars cleanly)
    const tapeCardY = 56;
    const innerTapeW = 816;
    const gap = n <= 8 ? 14 : n <= 12 ? 9 : n <= 18 ? 6 : 4;
    const tileW = Math.max(28, Math.min(60, Math.floor((innerTapeW - (n - 1) * gap) / Math.max(1, n))));
    const tileH = n <= 12 ? 48 : 42;
    const totalTapeW = n * tileW + (n - 1) * gap;
    const tapeStartX = (W - totalTapeW) / 2;
    const tapeY = tapeCardY + 40 + arcHeadroom;
    const idxRowY = tapeY + tileH + 14;
    const pointerRowY = idxRowY + 23;
    const tapeCardH = pointerRowY + 18 - tapeCardY;

    const tiles = chars.map((ch, idx) => {
        const x = tapeStartX + idx * (tileW + gap);
        return { x, y: tapeY, w: tileW, h: tileH, cx: x + tileW / 2, cy: tapeY + tileH / 2, ch };
    });

    // Middle split cards
    const midY = tapeCardY + tapeCardH + 14;
    const slotH = 34;
    const slotGap = 6;
    const slotPitch = slotH + slotGap;
    const maxVisibleStack = 7;
    const stackWindow = selectStackWindow(stack, maxVisibleStack);
    const showGhostPop = poppedItem !== null;
    const stackDisplayCount = Math.max(
        4,
        stackWindow.rows.length + (showGhostPop ? 1 : 0)
    );
    const midH = Math.max(236, 74 + stackDisplayCount * slotPitch + 24);

    const leftX = 32;
    const leftW = 480;
    const rightX = 556;
    const rightW = 332;

    const retY = midY + midH + 12;
    const retH = 60;
    const totalH = retY + retH + 18;

    const svg = createAtelierCanvas(W, totalH, `Valid Parentheses interactive state: ${badgeText}`);

    // 1. Header (badge only, no title/subtitle inside SVG)
    drawAtelierHeader(svg, {
        title: "",
        subtitle: "",
        badgeText,
        badgeTone,
        badgeIcon,
        width: W,
    });

    // 2. Top Card: Bracket Tape s
    drawCard(svg, 32, tapeCardY, 856, tapeCardH);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: 52,
                y: tapeCardY + 20,
                fill: PALETTE.text,
                "font-family": FONT_MONO,
                "font-size": 15,
                "font-weight": 700,
                "dominant-baseline": "central",
            },
            "s"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            {
                x: 68,
                y: tapeCardY + 20,
                fill: PALETTE.textSubtle,
                "font-family": FONT_UI,
                "font-size": 12,
                "dominant-baseline": "central",
            },
            `(length = ${n})`
        )
    );

    const totalOpenCount = chars.filter((c) => c in EXPECTED_CLOSER).length;
    const matchedText = `matched: ${matchedPairs.length} / ${totalOpenCount}`;
    const matchedPillW = Math.max(114, Math.ceil(estTextWidth(matchedText, 11, true) + 24));
    drawPill(svg, 868 - matchedPillW / 2, tapeCardY + 20, matchedPillW, 22, matchedText, {
        fill: matchedPairs.length > 0 ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: matchedPairs.length > 0 ? PALETTE.emerald : PALETTE.borderStrong,
        fg: matchedPairs.length > 0 ? PALETTE.emerald : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
        fontWeight: 600,
    });

    const stackOpenSet = new Set(stack.map((item) => item.openIdx));
    const matchedSet = new Set();
    for (const p of matchedPairs) {
        matchedSet.add(p.open);
        matchedSet.add(p.close);
    }

    // Draw matched arcs behind active pointers, above tiles
    for (const p of matchedPairs) {
        const ta = tiles[p.open];
        const tb = tiles[p.close];
        const isFresh =
            activeMatchPair &&
            activeMatchPair.open === p.open &&
            activeMatchPair.close === p.close;
        const depth = arcDepths.get(`${p.open}:${p.close}`) || 1;
        const peakOffset = Math.min(arcHeadroom - 6, 14 + depth * arcStepY);
        const p0 = [ta.cx, ta.y - 2];
        const p2 = [tb.cx, tb.y - 2];
        const p1 = [(p0[0] + p2[0]) / 2, ta.y - peakOffset * 1.42];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;

        if (isFresh) {
            svg.appendChild(
                svgEl("path", {
                    d,
                    fill: "none",
                    stroke: PALETTE.emeraldGlow,
                    "stroke-width": 7,
                    "stroke-linecap": "round",
                })
            );
            svg.appendChild(
                svgEl("path", {
                    d,
                    fill: "none",
                    stroke: PALETTE.emerald,
                    "stroke-width": 2.4,
                    "stroke-linecap": "round",
                })
            );
            svg.appendChild(svgEl("circle", { cx: p0[0], cy: p0[1], r: 3.6, fill: PALETTE.emerald }));
            svg.appendChild(svgEl("circle", { cx: p2[0], cy: p2[1], r: 3.6, fill: PALETTE.emerald }));
        } else {
            svg.appendChild(
                svgEl("path", {
                    d,
                    fill: "none",
                    stroke: PALETTE.emerald,
                    "stroke-opacity": finalStatus === "valid" ? 0.55 : 0.34,
                    "stroke-width": finalStatus === "valid" ? 1.8 : 1.35,
                    "stroke-linecap": "round",
                    "stroke-dasharray": finalStatus === "valid" ? null : "4 3",
                })
            );
        }
    }

    // Draw bracket tape tiles
    const charFontBase = tileW >= 46 ? 22 : tileW >= 36 ? 19 : 16;
    for (let idx = 0; idx < n; idx += 1) {
        const t = tiles[idx];
        const isMismatch = mismatchIdx === idx;
        const isUnclosed = unclosedSet.has(idx);
        const isFreshMatch =
            activeMatchPair && (idx === activeMatchPair.open || idx === activeMatchPair.close);
        const isMatched = matchedSet.has(idx);
        const isWaitingOpen = stackOpenSet.has(idx);
        const isCur = curIdx === idx;

        let fill = PALETTE.cardInner;
        let border = PALETTE.border;
        let fg = PALETTE.textSubtle;
        let bw = 1.2;

        if (isMismatch) {
            svg.appendChild(
                svgEl("rect", {
                    x: t.x - 3.5,
                    y: t.y - 3.5,
                    width: t.w + 7,
                    height: t.h + 7,
                    rx: 12,
                    fill: "none",
                    stroke: PALETTE.crimsonGlow,
                    "stroke-width": 4,
                })
            );
            fill = PALETTE.crimsonBg;
            border = PALETTE.crimson;
            fg = PALETTE.crimsonBright;
            bw = 2.2;
        } else if (isUnclosed) {
            svg.appendChild(
                svgEl("rect", {
                    x: t.x - 3,
                    y: t.y - 3,
                    width: t.w + 6,
                    height: t.h + 6,
                    rx: 11,
                    fill: "none",
                    stroke: PALETTE.crimsonGlow,
                    "stroke-width": 3,
                })
            );
            fill = PALETTE.crimsonBg;
            border = PALETTE.crimson;
            fg = PALETTE.crimsonBright;
            bw = 1.9;
        } else if (isFreshMatch) {
            svg.appendChild(
                svgEl("rect", {
                    x: t.x - 3.5,
                    y: t.y - 3.5,
                    width: t.w + 7,
                    height: t.h + 7,
                    rx: 12,
                    fill: "none",
                    stroke: PALETTE.emeraldGlow,
                    "stroke-width": 3.8,
                })
            );
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.1;
        } else if (isCur && actionKind === "push") {
            svg.appendChild(
                svgEl("rect", {
                    x: t.x - 3.5,
                    y: t.y - 3.5,
                    width: t.w + 7,
                    height: t.h + 7,
                    rx: 12,
                    fill: "none",
                    stroke: PALETTE.brassGlow,
                    "stroke-width": 3.6,
                })
            );
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            bw = 2.1;
        } else if (isMatched) {
            fill = finalStatus === "valid" ? PALETTE.emeraldBg : "#11221c";
            border = finalStatus === "valid" ? PALETTE.emerald : "#275340";
            fg = finalStatus === "valid" ? PALETTE.emerald : "#74b891";
            bw = finalStatus === "valid" ? 1.5 : 1.2;
        } else if (isWaitingOpen) {
            fill = PALETTE.indigoBg;
            border = PALETTE.borderStrong;
            fg = PAIR_COLOR[t.ch] || PALETTE.text;
            bw = 1.4;
        } else if (curIdx >= 0 && idx > curIdx && mismatchIdx !== null) {
            // Unreached after early return false
            fill = "#0a0f15";
            border = "#1e2936";
            fg = "#4f5e6e";
            bw = 1.0;
        } else if (curIdx === -1 || idx > curIdx) {
            fill = PALETTE.cardInner;
            border = PALETTE.borderStrong;
            fg = PALETTE.textMuted;
            bw = 1.2;
        }

        svg.appendChild(
            svgEl("rect", {
                x: t.x,
                y: t.y,
                width: t.w,
                height: t.h,
                rx: tileW >= 36 ? 9 : 7,
                fill,
                stroke: border,
                "stroke-width": bw,
            })
        );

        svg.appendChild(
            svgEl(
                "text",
                {
                    x: t.cx,
                    y: t.cy,
                    fill: fg,
                    "font-family": FONT_MONO,
                    "font-size": charFontBase,
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                t.ch
            )
        );

        // Index label under tile
        const idxColor = isMismatch
            ? PALETTE.crimsonBright
            : isFreshMatch
              ? PALETTE.emerald
              : isCur
                ? PALETTE.brassBright
                : isUnclosed
                  ? PALETTE.crimsonBright
                  : PALETTE.textSubtle;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: t.cx,
                    y: idxRowY,
                    fill: idxColor,
                    "font-family": FONT_MONO,
                    "font-size": tileW >= 36 ? 10.5 : 9.2,
                    "font-weight": isCur || isMismatch ? 700 : 400,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                String(idx)
            )
        );
    }

    // Active cursor pill below index row (never collides with top arcs!)
    if (curIdx !== null && curIdx >= 0 && curIdx < n) {
        const ct = tiles[curIdx];
        const ptrTone =
            mismatchIdx !== null
                ? TONES.crimson
                : actionKind === "match"
                  ? TONES.emerald
                  : TONES.brass;
        const ptrLabel = mismatchIdx !== null ? `i = ${curIdx} !` : `i = ${curIdx}`;
        const ptrW = Math.max(54, Math.ceil(estTextWidth(ptrLabel, 10, true) + 18));
        const clampedCx = Math.max(46 + ptrW / 2, Math.min(W - 46 - ptrW / 2, ct.cx));
        drawArrowSegment(svg, [clampedCx, pointerRowY - 9], [ct.cx, idxRowY + 6], ptrTone.border, {
            width: 1.5,
            headLen: 5.5,
            headHalfW: 3.2,
        });
        drawPill(svg, clampedCx, pointerRowY + 1, ptrW, 18, ptrLabel, {
            fill: ptrTone.fill,
            border: ptrTone.border,
            fg: ptrTone.fg,
            fontFamily: FONT_MONO,
            fontSize: 10,
            fontWeight: 700,
        });
    } else if (finalStatus === "valid") {
        drawPill(svg, W / 2, pointerRowY, 210, 19, "scan complete — all matched", {
            fill: PALETTE.emeraldBg,
            border: PALETTE.emerald,
            fg: PALETTE.emerald,
            fontFamily: FONT_MONO,
            fontSize: 10,
            fontWeight: 700,
        });
    } else if (finalStatus === "invalid") {
        drawPill(svg, W / 2, pointerRowY, 224, 19, "scan complete — stack non-empty", {
            fill: PALETTE.crimsonBg,
            border: PALETTE.crimson,
            fg: PALETTE.crimsonBright,
            fontFamily: FONT_MONO,
            fontSize: 10,
            fontWeight: 700,
        });
    } else {
        drawPill(svg, W / 2, pointerRowY, 178, 19, "ready to scan from i = 0", {
            fill: PALETTE.cardInner,
            border: PALETTE.borderStrong,
            fg: PALETTE.textMuted,
            fontFamily: FONT_MONO,
            fontSize: 10,
            fontWeight: 600,
        });
    }

    // 3. Middle Left Card: Decision Narration
    const leftOutline =
        actionKind === "mismatch" || finalStatus === "invalid"
            ? PALETTE.crimson
            : actionKind === "match" || finalStatus === "valid"
              ? PALETTE.emerald
              : actionKind === "push"
                ? PALETTE.brass
                : PALETTE.border;
    drawCard(svg, leftX, midY, leftW, midH, leftOutline, actionKind === "init" ? 1.4 : 1.7);

    svg.appendChild(
        svgEl(
            "text",
            {
                x: leftX + 20,
                y: midY + 20,
                fill: PALETTE.textMuted,
                "font-family": FONT_UI,
                "font-size": 11,
                "font-weight": 700,
                "letter-spacing": "0.06em",
                "dominant-baseline": "central",
            },
            "DECISION & INVARIANT"
        )
    );

    const opPillMeta = {
        init: { text: "INITIALIZE", tone: TONES.neutral },
        push: { text: "PUSH CLOSER", tone: TONES.brass },
        match: { text: "MATCH & POP", tone: TONES.emerald },
        mismatch: { text: "MISMATCH", tone: TONES.crimson },
        final: finalStatus === "valid"
            ? { text: "VALID", tone: TONES.emerald }
            : { text: "INVALID", tone: TONES.crimson },
    }[actionKind] || { text: "STEP", tone: TONES.neutral };

    const opW = Math.max(98, Math.ceil(estTextWidth(opPillMeta.text, 10, false) + 22));
    drawPill(svg, leftX + leftW - 18 - opW / 2, midY + 20, opW, 22, opPillMeta.text, {
        fill: opPillMeta.tone.fill,
        border: opPillMeta.tone.border,
        fg: opPillMeta.tone.fg,
        fontFamily: FONT_UI,
        fontSize: 10,
        fontWeight: 700,
        letterSpacing: "0.05em",
    });

    // Main expression / visual comparison strip
    const exprY = midY + 46;
    const exprH = 66;
    const exprX = leftX + 18;
    const exprW = leftW - 36;
    const exprCy = exprY + exprH / 2;
    const exprBg =
        actionKind === "mismatch" || finalStatus === "invalid"
            ? PALETTE.crimsonBg
            : actionKind === "match" || finalStatus === "valid"
              ? PALETTE.emeraldBg
              : actionKind === "push"
                ? PALETTE.brassBg
                : PALETTE.cardInner;
    const exprBorder =
        actionKind === "mismatch" || finalStatus === "invalid"
            ? PALETTE.crimson
            : actionKind === "match" || finalStatus === "valid"
              ? PALETTE.emerald
              : actionKind === "push"
                ? PALETTE.brass
                : PALETTE.borderStrong;
    drawCard(svg, exprX, exprY, exprW, exprH, exprBorder, 1.4, exprBg, 10);

    if (actionKind === "init") {
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: exprX + exprW / 2,
                    y: exprCy,
                    fill: PALETTE.textMuted,
                    "font-family": FONT_MONO,
                    "font-size": 14,
                    "font-weight": 600,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                "stack<char> expectedClosers;  // size = 0"
            )
        );
    } else if (actionKind === "push") {
        // Show ch badge -> push expected closer badge
        const leftBadgeX = exprX + 94;
        const rightBadgeX = exprX + exprW - 110;
        svg.appendChild(
            svgEl("text", { x: leftBadgeX, y: exprY + 14, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.5, "font-weight": 700, "text-anchor": "middle", "letter-spacing": "0.06em" }, `SEEN s[${curIdx}]`)
        );
        drawPill(svg, leftBadgeX, exprCy + 8, 66, 32, `'${curChar}'`, {
            fill: PALETTE.card,
            border: PAIR_COLOR[curChar] || PALETTE.brass,
            fg: PAIR_COLOR[curChar] || PALETTE.brassBright,
            fontFamily: FONT_MONO,
            fontSize: 18,
            fontWeight: 700,
        });
        drawArrowSegment(svg, [leftBadgeX + 44, exprCy + 8], [rightBadgeX - 54, exprCy + 8], PALETTE.brass, {
            width: 2.2,
            headLen: 8,
            headHalfW: 4.5,
        });
        svg.appendChild(
            svgEl("text", { x: exprX + exprW / 2 - 8, y: exprCy - 8, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 10.5, "font-weight": 600, "text-anchor": "middle" }, "expect later")
        );
        svg.appendChild(
            svgEl("text", { x: rightBadgeX, y: exprY + 14, fill: PALETTE.brassBright, "font-family": FONT_UI, "font-size": 9.5, "font-weight": 700, "text-anchor": "middle", "letter-spacing": "0.06em" }, "PUSH TO TOP")
        );
        drawPill(svg, rightBadgeX, exprCy + 8, 76, 32, `'${pushedCloser}'`, {
            fill: PALETTE.card,
            border: PALETTE.brassBright,
            fg: PALETTE.brassBright,
            fontFamily: FONT_MONO,
            fontSize: 18,
            fontWeight: 700,
        });
    } else if (actionKind === "match") {
        const cx = exprX + exprW / 2;
        svg.appendChild(
            svgEl("text", { x: exprX + 94, y: exprY + 14, fill: PALETTE.emerald, "font-family": FONT_UI, "font-size": 9.5, "font-weight": 700, "text-anchor": "middle", "letter-spacing": "0.06em" }, "STACK TOP")
        );
        drawPill(svg, exprX + 94, exprCy + 8, 70, 32, `'${expectedTop}'`, {
            fill: PALETTE.card,
            border: PALETTE.emerald,
            fg: PALETTE.emerald,
            fontFamily: FONT_MONO,
            fontSize: 18,
            fontWeight: 700,
        });
        svg.appendChild(
            svgEl("text", { x: cx - 10, y: exprCy + 8, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": 20, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "==")
        );
        svg.appendChild(
            svgEl("text", { x: exprX + exprW - 154, y: exprY + 14, fill: PALETTE.emerald, "font-family": FONT_UI, "font-size": 9.5, "font-weight": 700, "text-anchor": "middle", "letter-spacing": "0.06em" }, `s[${curIdx}]`)
        );
        drawPill(svg, exprX + exprW - 154, exprCy + 8, 70, 32, `'${curChar}'`, {
            fill: PALETTE.card,
            border: PALETTE.emerald,
            fg: PALETTE.emerald,
            fontFamily: FONT_MONO,
            fontSize: 18,
            fontWeight: 700,
        });
        drawPill(svg, exprX + exprW - 58, exprCy + 8, 78, 28, "POP", {
            fill: PALETTE.emeraldGlow,
            border: PALETTE.emerald,
            fg: PALETTE.emerald,
            icon: "check",
            fontSize: 11,
        });
    } else if (actionKind === "mismatch") {
        if (expectedTop === null) {
            svg.appendChild(
                svgEl("text", { x: exprX + 126, y: exprCy + 2, fill: PALETTE.crimsonBright, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "expectedClosers.empty()")
            );
            drawPill(svg, exprX + exprW - 108, exprCy + 2, 134, 28, `on '${curChar}'  FAIL`, {
                fill: PALETTE.crimsonGlow,
                border: PALETTE.crimson,
                fg: PALETTE.crimsonBright,
                icon: "cross",
                fontFamily: FONT_MONO,
                fontSize: 11,
            });
        } else {
            const cx = exprX + exprW / 2 - 26;
            svg.appendChild(
                svgEl("text", { x: exprX + 86, y: exprY + 14, fill: PALETTE.crimsonBright, "font-family": FONT_UI, "font-size": 9.5, "font-weight": 700, "text-anchor": "middle", "letter-spacing": "0.06em" }, "EXPECTED")
            );
            drawPill(svg, exprX + 86, exprCy + 8, 68, 32, `'${expectedTop}'`, {
                fill: PALETTE.card,
                border: PALETTE.crimson,
                fg: PALETTE.crimsonBright,
                fontFamily: FONT_MONO,
                fontSize: 18,
                fontWeight: 700,
            });
            svg.appendChild(
                svgEl("text", { x: cx - 10, y: exprCy + 8, fill: PALETTE.crimsonBright, "font-family": FONT_MONO, "font-size": 20, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "!=")
            );
            svg.appendChild(
                svgEl("text", { x: exprX + exprW - 166, y: exprY + 14, fill: PALETTE.crimsonBright, "font-family": FONT_UI, "font-size": 9.5, "font-weight": 700, "text-anchor": "middle", "letter-spacing": "0.06em" }, `GOT s[${curIdx}]`)
            );
            drawPill(svg, exprX + exprW - 166, exprCy + 8, 68, 32, `'${curChar}'`, {
                fill: PALETTE.card,
                border: PALETTE.crimson,
                fg: PALETTE.crimsonBright,
                fontFamily: FONT_MONO,
                fontSize: 18,
                fontWeight: 700,
            });
            drawPill(svg, exprX + exprW - 60, exprCy + 8, 86, 28, "FALSE", {
                fill: PALETTE.crimsonGlow,
                border: PALETTE.crimson,
                fg: PALETTE.crimsonBright,
                icon: "cross",
                fontSize: 11,
            });
        }
    } else if (actionKind === "final") {
        if (finalStatus === "valid") {
            svg.appendChild(
                svgEl("text", { x: exprX + 150, y: exprCy, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "expectedClosers.empty() == true")
            );
            drawPill(svg, exprX + exprW - 76, exprCy, 114, 30, "VALID", {
                fill: PALETTE.emeraldGlow,
                border: PALETTE.emerald,
                fg: PALETTE.emerald,
                icon: "check",
                fontSize: 12,
            });
        } else {
            svg.appendChild(
                svgEl("text", { x: exprX + 154, y: exprCy, fill: PALETTE.crimsonBright, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `leftover stack size = ${stack.length} != 0`)
            );
            drawPill(svg, exprX + exprW - 76, exprCy, 118, 30, "INVALID", {
                fill: PALETTE.crimsonGlow,
                border: PALETTE.crimson,
                fg: PALETTE.crimsonBright,
                icon: "cross",
                fontSize: 12,
            });
        }
    }

    // Narration lines
    const titleY = exprY + exprH + 22;
    svg.appendChild(
        svgEl(
            "text",
            {
                x: leftX + 20,
                y: titleY,
                fill: PALETTE.text,
                "font-family": FONT_UI,
                "font-size": fitFontSize(actionTitle, leftW - 40, 13, 10.5, false),
                "font-weight": 700,
                "dominant-baseline": "central",
            },
            actionTitle
        )
    );
    const detailLines = wrapTextLines(actionDetail, leftW - 40, 11.5, false, 2);
    detailLines.forEach((line, li) => {
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: leftX + 20,
                    y: titleY + 20 + li * 16,
                    fill: PALETTE.textMuted,
                    "font-family": FONT_UI,
                    "font-size": 11.5,
                    "dominant-baseline": "central",
                },
                line
            )
        );
    });

    // Bottom expected-closer mapping reference chips inside Left Card
    const mapBarY = midY + midH - 44;
    const chipSpecs = [
        { open: "(", close: ")", color: PALETTE.brassBright, bg: PALETTE.brassBg },
        { open: "[", close: "]", color: PALETTE.tealBright, bg: PALETTE.tealBg },
        { open: "{", close: "}", color: PALETTE.indigo, bg: PALETTE.indigoBg },
    ];
    const chipW = 136;
    const chipGap = 16;
    const chipStartX = leftX + (leftW - (3 * chipW + 2 * chipGap)) / 2;
    chipSpecs.forEach((cs, idx) => {
        const cx = chipStartX + idx * (chipW + chipGap) + chipW / 2;
        const active =
            (actionKind === "push" && curChar === cs.open) ||
            (actionKind === "match" && curChar === cs.close);
        drawPill(svg, cx, mapBarY + 14, chipW, 24, `'${cs.open}'  ->  push '${cs.close}'`, {
            fill: active ? cs.bg : PALETTE.cardInner,
            border: active ? cs.color : PALETTE.border,
            fg: active ? cs.color : PALETTE.textSubtle,
            fontFamily: FONT_MONO,
            fontSize: 10.2,
            fontWeight: active ? 700 : 500,
        });
    });

    // 4. Middle Right Card: Live Vertical expectedClosers Stack
    const stackOutline =
        actionKind === "mismatch" || finalStatus === "invalid"
            ? PALETTE.crimson
            : finalStatus === "valid"
              ? PALETTE.emerald
              : actionKind === "push"
                ? PALETTE.brass
                : PALETTE.border;
    drawCard(svg, rightX, midY, rightW, midH, stackOutline, stackOutline === PALETTE.border ? 1.4 : 1.7);

    svg.appendChild(
        svgEl(
            "text",
            {
                x: rightX + 18,
                y: midY + 20,
                fill: PALETTE.text,
                "font-family": FONT_MONO,
                "font-size": 14,
                "font-weight": 700,
                "dominant-baseline": "central",
            },
            "expectedClosers"
        )
    );
    drawPill(svg, rightX + rightW - 52, midY + 20, 72, 22, `size = ${stack.length}`, {
        fill: stack.length > 0 ? PALETTE.indigoBg : PALETTE.cardInner,
        border: stack.length > 0 ? PALETTE.indigo : PALETTE.borderStrong,
        fg: stack.length > 0 ? PALETTE.indigo : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 10.2,
        fontWeight: 600,
    });

    // Column container inside stack card (bottom anchored)
    const colX = rightX + 74;
    const colW = 196;
    const colBottomY = midY + midH - 28;
    const colTopY = midY + 48;

    // Base plate for stack bottom
    svg.appendChild(
        svgEl("line", {
            x1: colX - 10,
            y1: colBottomY + 2,
            x2: colX + colW + 10,
            y2: colBottomY + 2,
            stroke: PALETTE.borderStrong,
            "stroke-width": 2.4,
            "stroke-linecap": "round",
        })
    );
    svg.appendChild(
        svgEl(
            "text",
            {
                x: colX + colW / 2,
                y: colBottomY + 14,
                fill: PALETTE.textSubtle,
                "font-family": FONT_UI,
                "font-size": 9.5,
                "font-weight": 700,
                "text-anchor": "middle",
                "letter-spacing": "0.08em",
            },
            "BOTTOM"
        )
    );

    // Draw vertical rails of the stack well
    svg.appendChild(
        svgEl("line", {
            x1: colX - 6,
            y1: colTopY,
            x2: colX - 6,
            y2: colBottomY + 2,
            stroke: PALETTE.border,
            "stroke-width": 1.3,
        })
    );
    svg.appendChild(
        svgEl("line", {
            x1: colX + colW + 6,
            y1: colTopY,
            x2: colX + colW + 6,
            y2: colBottomY + 2,
            stroke: PALETTE.border,
            "stroke-width": 1.3,
        })
    );

    let arrowTargetY = colBottomY - slotH / 2;

    if (stack.length === 0 && !showGhostPop) {
        const emptyH = 44;
        const emptyY = colBottomY - emptyH - 4;
        svg.appendChild(
            svgEl("rect", {
                x: colX + 2,
                y: emptyY,
                width: colW - 4,
                height: emptyH,
                rx: 8,
                fill: finalStatus === "valid" ? PALETTE.emeraldBg : actionKind === "mismatch" ? PALETTE.crimsonBg : PALETTE.cardInner,
                stroke: finalStatus === "valid" ? PALETTE.emerald : actionKind === "mismatch" ? PALETTE.crimson : PALETTE.borderStrong,
                "stroke-width": 1.4,
                "stroke-dasharray": "5 4",
            })
        );
        const emptyLabel =
            finalStatus === "valid"
                ? "EMPTY  (VALID)"
                : actionKind === "mismatch"
                  ? "EMPTY  (NO TOP)"
                  : "empty stack";
        const emptyColor =
            finalStatus === "valid"
                ? PALETTE.emerald
                : actionKind === "mismatch"
                  ? PALETTE.crimsonBright
                  : PALETTE.textSubtle;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: colX + colW / 2,
                    y: emptyY + emptyH / 2,
                    fill: emptyColor,
                    "font-family": FONT_MONO,
                    "font-size": 11.5,
                    "font-weight": finalStatus === "valid" || actionKind === "mismatch" ? 700 : 500,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                emptyLabel
            )
        );
        arrowTargetY = emptyY + emptyH / 2;
    } else {
        // Draw slots bottom-to-top from stackWindow.rows
        stackWindow.rows.forEach((row, rIdx) => {
            const sy = colBottomY - 4 - (rIdx + 1) * slotH - rIdx * slotGap;
            const scy = sy + slotH / 2;

            if (row.kind === "ellipsis") {
                svg.appendChild(
                    svgEl("rect", {
                        x: colX + 2,
                        y: sy,
                        width: colW - 4,
                        height: slotH,
                        rx: 7,
                        fill: PALETTE.cardInner,
                        stroke: PALETTE.border,
                        "stroke-width": 1.1,
                        "stroke-dasharray": "4 3",
                    })
                );
                svg.appendChild(
                    svgEl(
                        "text",
                        {
                            x: colX + colW / 2,
                            y: scy,
                            fill: PALETTE.textSubtle,
                            "font-family": FONT_MONO,
                            "font-size": 10.5,
                            "text-anchor": "middle",
                            "dominant-baseline": "central",
                        },
                        `... ${row.count} deeper ...`
                    )
                );
                return;
            }

            const isTop = row.idx === stack.length - 1;
            const isFreshPush = isTop && actionKind === "push";
            const isMismatchTop = isTop && actionKind === "mismatch" && expectedTop !== null;
            const isLeftover = finalStatus === "invalid";

            let sFill = PALETTE.cardInner;
            let sBorder = PALETTE.borderStrong;
            let sFg = PAIR_COLOR[row.item.closer] || PALETTE.text;
            let sBw = 1.3;

            if (isFreshPush) {
                svg.appendChild(
                    svgEl("rect", {
                        x: colX - 1,
                        y: sy - 2.5,
                        width: colW + 2,
                        height: slotH + 5,
                        rx: 10,
                        fill: "none",
                        stroke: PALETTE.brassGlow,
                        "stroke-width": 3.5,
                    })
                );
                sFill = PALETTE.brassBg;
                sBorder = PALETTE.brass;
                sFg = PALETTE.brassBright;
                sBw = 2.0;
            } else if (isMismatchTop) {
                svg.appendChild(
                    svgEl("rect", {
                        x: colX - 1,
                        y: sy - 2.5,
                        width: colW + 2,
                        height: slotH + 5,
                        rx: 10,
                        fill: "none",
                        stroke: PALETTE.crimsonGlow,
                        "stroke-width": 3.5,
                    })
                );
                sFill = PALETTE.crimsonBg;
                sBorder = PALETTE.crimson;
                sFg = PALETTE.crimsonBright;
                sBw = 2.0;
            } else if (isLeftover) {
                sFill = PALETTE.crimsonBg;
                sBorder = PALETTE.crimson;
                sFg = PALETTE.crimsonBright;
                sBw = 1.5;
            } else if (isTop) {
                sFill = PALETTE.indigoBg;
                sBorder = PALETTE.indigo;
                sBw = 1.6;
            }

            drawCard(svg, colX + 2, sy, colW - 4, slotH, sBorder, sBw, sFill, 8);

            // Expected closer pill inside slot
            drawPill(svg, colX + 34, scy, 44, 24, row.item.closer, {
                fill: PALETTE.bg,
                border: sBorder,
                fg: sFg,
                fontFamily: FONT_MONO,
                fontSize: 15,
                fontWeight: 700,
                strokeWidth: 1.2,
            });

            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: colX + 66,
                        y: scy,
                        fill: isMismatchTop || isLeftover ? PALETTE.crimsonBright : PALETTE.textMuted,
                        "font-family": FONT_MONO,
                        "font-size": 10.5,
                        "dominant-baseline": "central",
                    },
                    `from '${row.item.opener}' [${row.item.openIdx}]`
                )
            );

            if (isTop && !showGhostPop) {
                arrowTargetY = scy;
                // Left TOP pointer badge
                drawPill(svg, rightX + 38, scy, 48, 20, "TOP", {
                    fill: isFreshPush ? PALETTE.brassBg : isMismatchTop ? PALETTE.crimsonBg : PALETTE.indigoBg,
                    border: sBorder,
                    fg: sFg,
                    fontFamily: FONT_UI,
                    fontSize: 9.2,
                    fontWeight: 700,
                    letterSpacing: "0.06em",
                });
                if (isFreshPush) {
                    svg.appendChild(
                        svgEl(
                            "text",
                            {
                                x: rightX + rightW - 30,
                                y: scy,
                                fill: PALETTE.brassBright,
                                "font-family": FONT_UI,
                                "font-size": 8.8,
                                "font-weight": 700,
                                "text-anchor": "middle",
                                "dominant-baseline": "central",
                            },
                            "NEW"
                        )
                    );
                } else if (isMismatchTop) {
                    svg.appendChild(
                        svgEl(
                            "text",
                            {
                                x: rightX + rightW - 30,
                                y: scy,
                                fill: PALETTE.crimsonBright,
                                "font-family": FONT_MONO,
                                "font-size": 9.8,
                                "font-weight": 700,
                                "text-anchor": "middle",
                                "dominant-baseline": "central",
                            },
                            `!= '${curChar}'`
                        )
                    );
                }
            }
        });

        // Ghost popped slot above current top when popping
        if (showGhostPop) {
            const topRowIdx = stackWindow.rows.length;
            const gy = colBottomY - 4 - (topRowIdx + 1) * slotH - topRowIdx * slotGap;
            const gcy = gy + slotH / 2;
            arrowTargetY = gcy;

            svg.appendChild(
                svgEl("rect", {
                    x: colX + 2,
                    y: gy,
                    width: colW - 4,
                    height: slotH,
                    rx: 8,
                    fill: PALETTE.emeraldBg,
                    "fill-opacity": 0.65,
                    stroke: PALETTE.emerald,
                    "stroke-width": 1.6,
                    "stroke-dasharray": "5 3",
                })
            );
            drawPill(svg, colX + 34, gcy, 44, 24, poppedItem.closer, {
                fill: PALETTE.bg,
                border: PALETTE.emerald,
                fg: PALETTE.emerald,
                fontFamily: FONT_MONO,
                fontSize: 15,
                fontWeight: 700,
                strokeWidth: 1.2,
            });
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: colX + 66,
                        y: gcy,
                        fill: PALETTE.emerald,
                        "font-family": FONT_MONO,
                        "font-size": 10.5,
                        "font-weight": 700,
                        "dominant-baseline": "central",
                    },
                    `matched [${poppedItem.openIdx}]`
                )
            );
            drawPill(svg, rightX + 38, gcy, 48, 20, "POP", {
                fill: PALETTE.emeraldBg,
                border: PALETTE.emerald,
                fg: PALETTE.emerald,
                fontFamily: FONT_UI,
                fontSize: 9.2,
                fontWeight: 700,
                letterSpacing: "0.06em",
            });
        }
    }

    // Connecting bezier arrow between Decision Card and Stack Top
    if (actionKind === "push" || actionKind === "match" || actionKind === "mismatch") {
        const p0 = [leftX + leftW + 2, exprCy];
        const p2 = [rightX - 2, arrowTargetY];
        const p1 = [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        const arrowColor =
            actionKind === "push"
                ? PALETTE.brass
                : actionKind === "match"
                  ? PALETTE.emerald
                  : PALETTE.crimson;
        if (actionKind === "push") {
            svg.appendChild(svgEl("path", { d, fill: "none", stroke: arrowColor, "stroke-width": 2.4, "stroke-linecap": "round" }));
            drawArrowhead(svg, quadBezierPoint(p0, p1, p2, 0.8), p2, arrowColor, 8.5, 4.5);
            svg.appendChild(svgEl("circle", { cx: p0[0], cy: p0[1], r: 3.5, fill: arrowColor }));
        } else if (actionKind === "match") {
            // Arrow flows from stack popped slot back to Decision Card
            const rd = `M ${p2[0]} ${p2[1]} Q ${p1[0]} ${p1[1]} ${p0[0]} ${p0[1]}`;
            svg.appendChild(svgEl("path", { d: rd, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 6, "stroke-linecap": "round" }));
            svg.appendChild(svgEl("path", { d: rd, fill: "none", stroke: arrowColor, "stroke-width": 2.4, "stroke-linecap": "round" }));
            drawArrowhead(svg, quadBezierPoint(p2, p1, p0, 0.8), p0, arrowColor, 8.5, 4.5);
            svg.appendChild(svgEl("circle", { cx: p2[0], cy: p2[1], r: 3.5, fill: arrowColor }));
        } else {
            svg.appendChild(svgEl("path", { d, fill: "none", stroke: arrowColor, "stroke-width": 2.1, "stroke-dasharray": "5 4", "stroke-linecap": "round" }));
            drawArrowhead(svg, quadBezierPoint(p0, p1, p2, 0.8), p2, arrowColor, 8.5, 4.5);
        }
    }

    // 5. Bottom Card: RETURN / Summary
    const retCy = retY + retH / 2;
    const retBorder =
        finalStatus === "valid"
            ? PALETTE.emerald
            : finalStatus === "invalid" || actionKind === "mismatch"
              ? PALETTE.crimson
              : PALETTE.border;
    drawCard(svg, 32, retY, 856, retH, retBorder, retBorder === PALETTE.border ? 1.4 : 1.8);

    svg.appendChild(
        svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN")
    );
    const sigStr = n <= 14 ? `isValid("${chars.join("")}")` : `isValid("${chars.slice(0, 11).join("")}...")`;
    svg.appendChild(
        svgEl("text", { x: 118, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(sigStr, 200, 12, 9.5, true), "dominant-baseline": "central" }, sigStr)
    );

    if (finalStatus === "valid") {
        drawPill(svg, 434, retCy, 168, 34, "VALID  (true)", {
            fill: PALETTE.emeraldBg,
            border: PALETTE.emerald,
            fg: PALETTE.emerald,
            fontFamily: FONT_MONO,
            fontSize: 13.5,
            fontWeight: 700,
            icon: "check",
            strokeWidth: 1.6,
        });
    } else if (finalStatus === "invalid" || actionKind === "mismatch") {
        drawPill(svg, 434, retCy, 176, 34, "INVALID  (false)", {
            fill: PALETTE.crimsonBg,
            border: PALETTE.crimson,
            fg: PALETTE.crimsonBright,
            fontFamily: FONT_MONO,
            fontSize: 13.5,
            fontWeight: 700,
            icon: "cross",
            strokeWidth: 1.6,
        });
    } else {
        drawPill(svg, 434, retCy, 142, 32, "SCANNING ...", {
            fill: PALETTE.cardInner,
            border: PALETTE.borderStrong,
            fg: PALETTE.textSubtle,
            fontFamily: FONT_MONO,
            fontSize: 12,
            fontWeight: 700,
            strokeWidth: 1.3,
        });
    }

    const rightSummary =
        finalStatus === "valid"
            ? `${matchedPairs.length} pair(s) matched  |  stack empty`
            : actionKind === "mismatch"
              ? `early return false at i = ${curIdx}`
              : finalStatus === "invalid"
                ? `${stack.length} unclosed opener(s) left`
                : "O(n) time  |  O(n) space";
    const rightColor =
        finalStatus === "valid"
            ? PALETTE.emerald
            : finalStatus === "invalid" || actionKind === "mismatch"
              ? PALETTE.crimsonBright
              : PALETTE.textSubtle;
    svg.appendChild(
        svgEl("text", { x: 868, y: retCy, fill: rightColor, "font-family": FONT_MONO, "font-size": fitFontSize(rightSummary, 310, 11.5, 9, true), "text-anchor": "end", "dominant-baseline": "central" }, rightSummary)
    );

    return svg;
}

function makeStep(title, note, activeLine, vars, snap) {
    return {
        title,
        note,
        activeLine,
        vars,
        views: [
            {
                type: "custom",
                frameless: true,
                render(host) {
                    host.appendChild(renderValidParensSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 20,
    title: "20. Valid Parentheses — Expected-Closer Stack Trace",
    subtitle:
        "Pushes the expected closer (`')'`, `']'`, `'}'`) onto `expectedClosers` and matches `expectedClosers.top() == ch`.",
    stageOnly: true,
    presets: [
        { name: "Simple", input: { s: "()[]{}" } },
        { name: "Nested", input: { s: "{[()]}" } },
        { name: "Mismatch", input: { s: "(]" } },
        { name: "Unclosed", input: { s: "(((" } },
    ],
    fields: [{ key: "s", label: "s (characters from ()[]{})", type: "text", placeholder: "{[()]}" }],
    code: [
        "stack<char> expectedClosers;",
        "for (char ch : s) {",
        "    if (ch == '(') expectedClosers.push(')');",
        "    else if (ch == '[') expectedClosers.push(']');",
        "    else if (ch == '{') expectedClosers.push('}');",
        "    else {",
        "        if (expectedClosers.empty() || expectedClosers.top() != ch) return false;",
        "        expectedClosers.pop();",
        "    }",
        "}",
        "return expectedClosers.empty();",
    ],
    trace(input) {
        const s = input?.s;
        if (typeof s !== "string" || s.length === 0 || s.length > 24) {
            throw new Error("s must be 1 to 24 bracket characters.");
        }
        const chars = [...s];
        if (!chars.every((c) => VALID_CHARS.has(c))) {
            throw new Error("s may only contain '(', ')', '[', ']', '{', '}'.");
        }

        const steps = [];
        const stack = [];
        const matchedPairs = [];

        const cloneStack = () => stack.map((x) => ({ ...x }));
        const clonePairs = () => matchedPairs.map((x) => ({ ...x }));

        steps.push(
            makeStep(
                "Initialize empty `stack<char> expectedClosers`",
                "Scan `" + s + "` left to right, pushing expected closing brackets and matching closers against `expectedClosers.top()`.",
                0,
                { stackSize: 0 },
                {
                    chars,
                    curIdx: -1,
                    stack: [],
                    matchedPairs: [],
                    activeMatchPair: null,
                    poppedItem: null,
                    mismatchIdx: null,
                    unclosedSet: new Set(),
                    actionKind: "init",
                    actionTitle: "Start with an empty expected-closer stack",
                    actionDetail: "Every opener pushes the closing character it expects to match later; every closer must equal the stack top.",
                    badgeText: "READY",
                    badgeTone: "neutral",
                    badgeIcon: null,
                    pushedCloser: null,
                    expectedTop: null,
                    curChar: null,
                    finalStatus: "pending",
                }
            )
        );

        for (let i = 0; i < chars.length; i += 1) {
            const ch = chars[i];
            if (ch in EXPECTED_CLOSER) {
                const closer = EXPECTED_CLOSER[ch];
                stack.push({ opener: ch, closer, openIdx: i });
                steps.push(
                    makeStep(
                        "`i = " + i + "`: Open `'" + ch + "'` — Push expected `'" + closer + "'`",
                        "Push expected closer `'" + closer + "'`; stack size is now `" + stack.length + "`.",
                        OPEN_LINE[ch],
                        { i, ch, pushed: closer, stackSize: stack.length },
                        {
                            chars,
                            curIdx: i,
                            stack: cloneStack(),
                            matchedPairs: clonePairs(),
                            activeMatchPair: null,
                            poppedItem: null,
                            mismatchIdx: null,
                            unclosedSet: new Set(),
                            actionKind: "push",
                            actionTitle: `Push expected '${closer}' for opener '${ch}' at i = ${i}`,
                            actionDetail: `expectedClosers now holds ${stack.length} pending closer(s); '${closer}' must appear before any outer closer.`,
                            badgeText: `PUSH '${closer}'`,
                            badgeTone: "brass",
                            badgeIcon: "right",
                            pushedCloser: closer,
                            expectedTop: null,
                            curChar: ch,
                            finalStatus: "pending",
                        }
                    )
                );
            } else {
                const top = stack.length > 0 ? stack[stack.length - 1] : null;
                if (!top || top.closer !== ch) {
                    const reason = !top
                        ? "`expectedClosers` is empty when encountering `'" + ch + "'`"
                        : "`expectedClosers.top() = '" + top.closer + "'` does not match `'" + ch + "'`";
                    const unclosedSet = new Set(stack.map((x) => x.openIdx));
                    steps.push(
                        makeStep(
                            "`i = " + i + "`: Mismatch on `'" + ch + "'` — Return `false`",
                            reason + ".",
                            6,
                            { i, ch, result: "false" },
                            {
                                chars,
                                curIdx: i,
                                stack: cloneStack(),
                                matchedPairs: clonePairs(),
                                activeMatchPair: null,
                                poppedItem: null,
                                mismatchIdx: i,
                                unclosedSet,
                                actionKind: "mismatch",
                                actionTitle: !top
                                    ? `Stack empty on closing '${ch}' at i = ${i}`
                                    : `Expected '${top.closer}' on top, got '${ch}' at i = ${i}`,
                                actionDetail: !top
                                    ? "No unmatched opener remains to pair with this closer, so return false immediately."
                                    : `Crossing/mismatched pair: opener '${top.opener}' at s[${top.openIdx}] cannot be closed by '${ch}'.`,
                                badgeText: "INVALID",
                                badgeTone: "crimson",
                                badgeIcon: "cross",
                                pushedCloser: null,
                                expectedTop: top ? top.closer : null,
                                curChar: ch,
                                finalStatus: "invalid",
                            }
                        )
                    );
                    Object.assign(steps.at(-1), { result: false, computationComplete: true, playbackTruncated: false });
                    return steps;
                }

                const popped = stack.pop();
                const pair = { open: popped.openIdx, close: i };
                matchedPairs.push(pair);
                steps.push(
                    makeStep(
                        "`i = " + i + "`: Close `'" + ch + "'` matches `top()` — Pop stack",
                        "`expectedClosers.top() == '" + ch + "'`; pop it (`size = " + stack.length + "`).",
                        7,
                        { i, ch, stackSize: stack.length },
                        {
                            chars,
                            curIdx: i,
                            stack: cloneStack(),
                            matchedPairs: clonePairs(),
                            activeMatchPair: pair,
                            poppedItem: popped,
                            mismatchIdx: null,
                            unclosedSet: new Set(),
                            actionKind: "match",
                            actionTitle: `Matched s[${popped.openIdx}] '${popped.opener}' with s[${i}] '${ch}'`,
                            actionDetail: `Top expected closer '${popped.closer}' equals '${ch}', so pop it. Stack size drops to ${stack.length}.`,
                            badgeText: "MATCH & POP",
                            badgeTone: "emerald",
                            badgeIcon: "check",
                            pushedCloser: null,
                            expectedTop: popped.closer,
                            curChar: ch,
                            finalStatus: "pending",
                        }
                    )
                );
            }
        }

        const isValid = stack.length === 0;
        const unclosedSet = new Set(stack.map((x) => x.openIdx));
        steps.push(
            makeStep(
                "Return `expectedClosers.empty()` $\\to$ `" + isValid + "`",
                isValid
                    ? "Stack is empty: every opening bracket was properly closed."
                    : "`" + stack.length + "` expected closer(s) remain in `expectedClosers`, so return `false`.",
                10,
                { stackSize: stack.length, result: String(isValid) },
                {
                    chars,
                    curIdx: -1,
                    stack: cloneStack(),
                    matchedPairs: clonePairs(),
                    activeMatchPair: null,
                    poppedItem: null,
                    mismatchIdx: null,
                    unclosedSet,
                    actionKind: "final",
                    actionTitle: isValid
                        ? "All brackets closed in valid LIFO order"
                        : `${stack.length} opening bracket(s) never closed`,
                    actionDetail: isValid
                        ? `Reached end of string with an empty stack, so return true (${matchedPairs.length} matched pair(s)).`
                        : `Unmatched expected closer(s) remain in the stack, so return false.`,
                    badgeText: isValid ? "VALID" : "INVALID",
                    badgeTone: isValid ? "emerald" : "crimson",
                    badgeIcon: isValid ? "check" : "cross",
                    pushedCloser: null,
                    expectedTop: null,
                    curChar: null,
                    finalStatus: isValid ? "valid" : "invalid",
                }
            )
        );

        Object.assign(steps.at(-1), { result: isValid, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
