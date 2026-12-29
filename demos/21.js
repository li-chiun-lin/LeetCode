/**
 * Interactive Obsidian Atelier SVG visualization for LeetCode #21:
 * Merge Two Sorted Lists.
 * Grounded strictly in `0/21. Merge Two Sorted Lists.md`:
 *   - Approach 1: Iterative Sentinel Merge (dummy sentinel + tail pointer, O(1) space)
 *   - Approach 2: Recursive Splicing (no dummy sentinel, mergeTwoLists call stack)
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
    estTextWidth,
    fitFontSize,
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

const CANVAS_W = 920;

function validateSortedList(arr, name) {
    if (!Array.isArray(arr) || arr.length > 10) {
        throw new Error(`${name} must contain at most 10 integers.`);
    }
    if (!arr.every((x) => Number.isInteger(x))) {
        throw new Error(`${name} must contain only integers.`);
    }
    for (let i = 1; i < arr.length; i += 1) {
        if (arr[i] < arr[i - 1]) {
            throw new Error(`${name} must be sorted in non-decreasing order.`);
        }
    }
    return arr;
}

function drawMiniNode(svg, x, y, w, h, val, toneName, opts = {}) {
    const { isNull = false, isSentinel = false, sourceDot = null, dashed = false } = opts;
    if (isNull) {
        svg.appendChild(
            svgEl("rect", {
                x,
                y: y + 3,
                width: w,
                height: h - 6,
                rx: 7,
                fill: PALETTE.cardInner,
                stroke: PALETTE.borderStrong,
                "stroke-width": 1.1,
                "stroke-dasharray": "4 3",
            })
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: x + w / 2,
                    y: y + h / 2,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize("NULL", w - 8, 10, 8, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                "NULL"
            )
        );
        return;
    }

    const tone = TONES[toneName] || TONES.neutral;
    const isHighlighted = toneName === "brass" || toneName === "indigo" || toneName === "emerald" || toneName === "teal";
    const fill = toneName === "muted" ? "#0c131b" : isSentinel ? "#101822" : toneName === "neutral" ? PALETTE.cardInner : tone.fill;
    const border = toneName === "muted" ? PALETTE.border : isHighlighted ? tone.border : PALETTE.borderStrong;
    const fg = toneName === "muted" ? PALETTE.textSubtle : isSentinel ? PALETTE.textMuted : isHighlighted ? tone.fg : PALETTE.text;

    if (isHighlighted && opts.glow) {
        svg.appendChild(
            svgEl("rect", {
                x: x - 2.5,
                y: y - 2.5,
                width: w + 5,
                height: h + 5,
                rx: 10,
                fill: "none",
                stroke: tone.glow,
                "stroke-width": 3.5,
            })
        );
    }

    svg.appendChild(
        svgEl("rect", {
            x,
            y,
            width: w,
            height: h,
            rx: 8,
            fill,
            stroke: border,
            "stroke-width": isHighlighted ? 1.8 : 1.2,
            "stroke-dasharray": isSentinel || dashed ? "4 3" : null,
        })
    );

    if (sourceDot) {
        const dotColor = sourceDot === "list1" ? PALETTE.brass : PALETTE.indigo;
        svg.appendChild(svgEl("circle", { cx: x + w - 7, cy: y + 7, r: 2.6, fill: dotColor }));
    }

    const txt = String(val);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: x + w / 2,
                y: y + h / 2,
                fill: fg,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(txt, w - 10, h >= 36 ? 13 : 11.5, 8.5, true),
                "font-weight": 700,
                "text-anchor": "middle",
                "dominant-baseline": "central",
            },
            txt
        )
    );
}

function drawPointerBadge(svg, cx, cy, label, toneName, direction = "down", targetY = null) {
    const tone = TONES[toneName] || TONES.brass;
    const pw = Math.max(46, Math.ceil(estTextWidth(label, 9.2, true) + 14));
    const ph = 17;
    if (direction === "down") {
        drawPill(svg, cx, cy, pw, ph, label, {
            fill: tone.fill,
            border: tone.border,
            fg: tone.fg,
            fontFamily: FONT_MONO,
            fontSize: 9.2,
            fontWeight: 700,
        });
        if (targetY !== null) {
            drawArrowSegment(svg, [cx, cy + ph / 2 + 1], [cx, targetY - 1.5], tone.border, { width: 1.5, headLen: 5.5, headHalfW: 3.2 });
        }
    } else {
        if (targetY !== null) {
            drawArrowSegment(svg, [cx, cy - ph / 2 - 1], [cx, targetY + 1.5], tone.border, { width: 1.5, headLen: 5.5, headHalfW: 3.2 });
        }
        drawPill(svg, cx, cy, pw, ph, label, {
            fill: tone.fill,
            border: tone.border,
            fg: tone.fg,
            fontFamily: FONT_MONO,
            fontSize: 9.2,
            fontWeight: 700,
        });
    }
}

function drawInputLane(svg, laneY, laneX, laneW, label, arr, activeIdx, toneName, highlightPick) {
    const labelColor = toneName === "brass" ? PALETTE.brassBright : PALETTE.indigo;
    const labelBg = toneName === "brass" ? PALETTE.brassBg : PALETTE.indigoBg;
    const labelBorder = toneName === "brass" ? PALETTE.brass : PALETTE.indigo;

    drawPill(svg, laneX + 34, laneY + 18, 62, 22, label, {
        fill: labelBg,
        border: labelBorder,
        fg: labelColor,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
        fontWeight: 700,
    });

    const startX = laneX + 82;
    const availW = laneW - 92;
    const totalItems = arr.length + 1; // nodes + NULL
    const arrowGap = arr.length >= 8 ? 13 : arr.length >= 6 ? 16 : 22;
    const nodeW = Math.min(54, Math.max(38, Math.floor((availW - (totalItems - 1) * arrowGap) / totalItems)));
    const nullW = Math.min(48, Math.max(40, nodeW));
    const nodeH = 34;

    if (arr.length === 0) {
        drawMiniNode(svg, startX, laneY + 1, 56, nodeH, "NULL", "neutral", { isNull: true });
        svg.appendChild(
            svgEl(
                "text",
                { x: startX + 70, y: laneY + 18, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10.5, "dominant-baseline": "central" },
                "(empty)"
            )
        );
        return;
    }

    let cursorX = startX;
    for (let i = 0; i < arr.length; i += 1) {
        const isDone = i < activeIdx;
        const isCur = i === activeIdx;
        const nTone = isDone ? "muted" : isCur ? toneName : "neutral";
        drawMiniNode(svg, cursorX, laneY + 1, nodeW, nodeH, arr[i], nTone, { glow: isCur && highlightPick });

        if (isCur) {
            drawPointerBadge(svg, cursorX + nodeW / 2, laneY - 14, label, toneName, "down", laneY + 1);
        }

        const nextX = cursorX + nodeW + arrowGap;
        drawArrowSegment(svg, [cursorX + nodeW + 1, laneY + 1 + nodeH / 2], [nextX - 1.5, laneY + 1 + nodeH / 2], isDone ? PALETTE.border : PALETTE.borderStrong, {
            width: 1.5,
            headLen: 5.5,
            headHalfW: 3.1,
        });
        cursorX = nextX;
    }

    drawMiniNode(svg, cursorX, laneY + 1, nullW, nodeH, "NULL", "neutral", { isNull: true });
    if (activeIdx >= arr.length) {
        drawPointerBadge(svg, cursorX + nullW / 2, laneY - 14, "exhausted", "neutral", "down", laneY + 4);
    }
}

const MERGED_TOP_PAD = 72;
const MERGED_BOTTOM_PAD = 52;
const MERGED_ROW_GAP = 56;

function drawMergedChain(svg, cardX, cardY, cardW, mergedItems, opts = {}) {
    const {
        headerTitle = "dummy -> Merged List",
        headerSub = "",
        pillText = "",
        pillTone = "neutral",
        includeDummy = true,
        finalMode = false,
        showTail = true,
        emptyText = "NULL",
        highlightLast = false,
    } = opts;

    const chain = [];
    if (includeDummy) chain.push({ kind: "sentinel", value: "0", source: null });
    mergedItems.forEach((item) => chain.push({ kind: "node", value: item.val, source: item.source }));
    chain.push({ kind: "null", value: "NULL", source: null });

    const twoRows = chain.length > 11;
    const perRow = twoRows ? Math.ceil(chain.length / 2) : chain.length;
    const padX = 24;
    const usableW = cardW - padX * 2;
    const arrowGap = perRow >= 10 ? 12 : perRow >= 8 ? 16 : 22;
    const nodeW = Math.min(58, Math.max(38, Math.floor((usableW - (perRow - 1) * arrowGap) / perRow)));
    const nodeH = twoRows ? 34 : 38;
    const rowGap = MERGED_ROW_GAP;
    const topPad = MERGED_TOP_PAD;
    const bottomPad = MERGED_BOTTOM_PAD;
    const rows = twoRows ? 2 : 1;
    const cardH = topPad + rows * nodeH + (rows - 1) * rowGap + bottomPad;

    const outline = finalMode ? PALETTE.emerald : PALETTE.border;
    drawCard(svg, cardX, cardY, cardW, cardH, outline, finalMode ? 1.7 : 1.4);

    svg.appendChild(
        svgEl(
            "text",
            { x: cardX + 20, y: cardY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 13, "font-weight": 700, "dominant-baseline": "central" },
            headerTitle
        )
    );
    if (headerSub) {
        svg.appendChild(
            svgEl(
                "text",
                { x: cardX + 20 + estTextWidth(headerTitle, 13, true) + 12, y: cardY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" },
                headerSub
            )
        );
    }
    if (pillText) {
        const pw = Math.max(88, estTextWidth(pillText, 10, true) + 20);
        const pt = TONES[pillTone] || TONES.neutral;
        drawPill(svg, cardX + cardW - 18 - pw / 2, cardY + 20, pw, 21, pillText, {
            fill: pt.fill,
            border: pt.border,
            fg: pt.fg,
            fontFamily: FONT_MONO,
            fontSize: 10,
            fontWeight: 700,
        });
    }

    if (!includeDummy && mergedItems.length === 0) {
        drawMiniNode(svg, cardX + cardW / 2 - 34, cardY + topPad, 68, nodeH, emptyText, "neutral", { isNull: true });
        return cardH;
    }

    const rowCounts = twoRows ? [perRow, chain.length - perRow] : [chain.length];
    const placed = [];
    for (let r = 0; r < rowCounts.length; r += 1) {
        const start = r === 0 ? 0 : rowCounts[0];
        const len = rowCounts[r];
        const totalW = len * nodeW + (len - 1) * arrowGap;
        const startX = cardX + (cardW - totalW) / 2;
        const y = cardY + topPad + r * (nodeH + rowGap);
        for (let local = 0; local < len; local += 1) {
            const idx = start + local;
            const x = startX + local * (nodeW + arrowGap);
            placed.push({ ...chain[idx], idx, row: r, x, y, w: nodeW, h: nodeH, cx: x + nodeW / 2, cy: y + nodeH / 2 });
        }
    }

    // Draw connectors
    for (let i = 0; i < placed.length - 1; i += 1) {
        const from = placed[i];
        const to = placed[i + 1];
        const color = finalMode && (!includeDummy || i >= 1) ? PALETTE.emerald : PALETTE.borderStrong;
        const dashed = includeDummy && i === 0 && !finalMode ? "4 3" : null;
        if (from.row === to.row) {
            drawArrowSegment(svg, [from.x + from.w + 1, from.cy], [to.x - 1.5, to.cy], color, { width: 1.6, headLen: 5.5, headHalfW: 3.1, dashed });
        } else {
            const rx = Math.min(CANVAS_W - 46, from.x + from.w + 16);
            const lx = Math.max(46, to.x - 16);
            const my = from.y + from.h + rowGap / 2;
            const d = `M ${from.x + from.w + 1} ${from.cy} L ${rx} ${from.cy} L ${rx} ${my} L ${lx} ${my} L ${lx} ${to.cy} L ${to.x - 5} ${to.cy}`;
            svg.appendChild(svgEl("path", { d, fill: "none", stroke: color, "stroke-width": 1.6, "stroke-linejoin": "round", "stroke-linecap": "round" }));
            drawArrowhead(svg, [lx, to.cy], [to.x - 1.5, to.cy], color, 5.5, 3.1);
        }
    }

    // Draw nodes
    const lastRealIdx = includeDummy ? mergedItems.length : mergedItems.length - 1;
    placed.forEach((p, idx) => {
        if (p.kind === "null") {
            drawMiniNode(svg, p.x, p.y, p.w, p.h, "NULL", "neutral", { isNull: true });
            return;
        }
        if (p.kind === "sentinel") {
            drawMiniNode(svg, p.x, p.y, p.w, p.h, "0", "sentinel", { isSentinel: true });
            svg.appendChild(
                svgEl("text", { x: p.cx, y: p.y + p.h + 12, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 8.8, "text-anchor": "middle", "dominant-baseline": "central" }, "dummy")
            );
            return;
        }
        const isLast = idx === lastRealIdx;
        const tone = finalMode ? "emerald" : isLast && highlightLast ? (p.source === "list1" ? "brass" : "indigo") : "teal";
        drawMiniNode(svg, p.x, p.y, p.w, p.h, p.value, tone, {
            sourceDot: p.source,
            glow: isLast && highlightLast && !finalMode,
        });
    });

    // dummy.next arc on finalMode
    if (finalMode && includeDummy && placed.length > 1) {
        const dNode = placed[0];
        const hNode = placed[1];
        const p0 = [dNode.cx, dNode.y - 1];
        const p2 = [hNode.cx, hNode.y - 1];
        const p1 = [(p0[0] + p2[0]) / 2, dNode.y - 26];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 6, "stroke-linecap": "round" }));
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.emerald, "stroke-width": 2, "stroke-linecap": "round" }));
        drawArrowhead(svg, quadBezierPoint(p0, p1, p2, 0.8), p2, PALETTE.emerald, 6.5, 3.6);
        const lbl = hNode.kind === "null" ? "NULL" : "head";
        const apex = quadBezierPoint(p0, p1, p2, 0.5);
        drawPill(svg, apex[0], apex[1] - 2, 48, 16, lbl, {
            fill: PALETTE.emeraldBg,
            border: PALETTE.emerald,
            fg: PALETTE.emerald,
            fontFamily: FONT_MONO,
            fontSize: 8.8,
            fontWeight: 700,
        });
    } else if (showTail && includeDummy && lastRealIdx >= 0 && lastRealIdx < placed.length) {
        const tNode = placed[lastRealIdx];
        const extraY = tNode.kind === "sentinel" ? 36 : 26;
        drawPointerBadge(svg, tNode.cx, tNode.y + tNode.h + extraY, "tail", "teal", "up", tNode.y + tNode.h);
    }

    return cardH;
}

function renderIterativeSvg(snap) {
    const { list1, list2, i1, i2, merged, finalMode, badgeText, badgeTone, badgeIcon, opCode, opNote, pickedSide } = snap;
    const cardX = 32;
    const cardW = 856;
    const inputY = 58;
    const inputH = 162;
    const mergedY = inputY + inputH + 14;

    const mergedChainProbeLen = 1 + merged.length + 1;
    const mergedTwoRows = mergedChainProbeLen > 11;
    const estMergedH = MERGED_TOP_PAD + (mergedTwoRows ? 2 * 34 + MERGED_ROW_GAP : 38) + MERGED_BOTTOM_PAD;
    const narY = mergedY + estMergedH + 12;
    const narH = 64;
    const totalH = narY + narH + 20;

    const svg = createAtelierCanvas(CANVAS_W, totalH, `Merge Two Sorted Lists Iterative: ${badgeText}`);

    drawAtelierHeader(svg, {
        title: "",
        subtitle: "",
        badgeText,
        badgeTone,
        badgeIcon,
        width: CANVAS_W,
    });

    // Top Card: Input Sorted Lists
    drawCard(svg, cardX, inputY, cardW, inputH, PALETTE.border, 1.4);
    svg.appendChild(
        svgEl("text", { x: cardX + 20, y: inputY + 18, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "INPUT SORTED LISTS")
    );
    const legendText = `list1 (${list1.length})  |  list2 (${list2.length})`;
    svg.appendChild(
        svgEl("text", { x: cardX + cardW - 20, y: inputY + 18, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "end", "dominant-baseline": "central" }, legendText)
    );

    drawInputLane(svg, inputY + 56, cardX + 18, cardW - 36, "list1", list1, i1, "brass", pickedSide === "list1");
    drawInputLane(svg, inputY + 114, cardX + 18, cardW - 36, "list2", list2, i2, "indigo", pickedSide === "list2");

    // Middle Card: Merged Output Chain
    const totalExpected = list1.length + list2.length;
    drawMergedChain(svg, cardX, mergedY, cardW, merged, {
        headerTitle: finalMode ? "Result (dummy.next)" : "dummy -> Merged Chain",
        headerSub: `dot: brass=list1, indigo=list2`,
        pillText: finalMode ? `${merged.length} merged` : `${merged.length} / ${totalExpected} spliced`,
        pillTone: finalMode ? "emerald" : "teal",
        includeDummy: true,
        finalMode,
        showTail: !finalMode,
        highlightLast: Boolean(pickedSide) && !finalMode,
    });

    // Bottom Narration Bar
    const nTone = TONES[badgeTone] || TONES.neutral;
    drawCard(svg, cardX, narY, cardW, narH, finalMode ? PALETTE.emerald : badgeTone === "neutral" ? PALETTE.border : nTone.border, 1.3);
    svg.appendChild(
        svgEl("text", { x: cardX + 20, y: narY + 23, fill: nTone.fg, "font-family": FONT_MONO, "font-size": fitFontSize(opCode, 540, 13, 9.5, true), "font-weight": 700, "dominant-baseline": "central" }, opCode)
    );
    svg.appendChild(
        svgEl("text", { x: cardX + 20, y: narY + 46, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": fitFontSize(opNote, 560, 11.2, 8.8, false), "dominant-baseline": "central" }, opNote)
    );
    svg.appendChild(
        svgEl("text", { x: cardX + cardW - 20, y: narY + 32, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" }, "O(m + n) time  |  O(1) space")
    );

    return svg;
}

function renderRecursiveSvg(snap) {
    const { list1, list2, i1, i2, merged, callStack, phase, finalMode, badgeText, badgeTone, badgeIcon, opCode, opNote, subPreview } = snap;
    const cardX = 32;
    const cardW = 856;
    const inputY = 58;
    const inputH = 162;
    const midY = inputY + inputH + 14;
    const midH = 128;
    const mergedY = midY + midH + 14;

    const mergedTwoRows = merged.length + 1 > 11;
    const estMergedH = MERGED_TOP_PAD + (mergedTwoRows ? 2 * 34 + MERGED_ROW_GAP : 38) + MERGED_BOTTOM_PAD;
    const totalH = mergedY + estMergedH + 20;

    const svg = createAtelierCanvas(CANVAS_W, totalH, `Merge Two Sorted Lists Recursive: ${badgeText}`);

    drawAtelierHeader(svg, {
        title: "",
        subtitle: "",
        badgeText,
        badgeTone,
        badgeIcon,
        width: CANVAS_W,
    });

    // Top Card: Input Sorted Lists
    drawCard(svg, cardX, inputY, cardW, inputH, PALETTE.border, 1.4);
    svg.appendChild(
        svgEl("text", { x: cardX + 20, y: inputY + 18, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RECURSIVE CURSORS (list1, list2)")
    );
    svg.appendChild(
        svgEl("text", { x: cardX + cardW - 20, y: inputY + 18, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "end", "dominant-baseline": "central" }, `depth = ${callStack.length}`)
    );

    drawInputLane(svg, inputY + 56, cardX + 18, cardW - 36, "list1", list1, i1, "brass", phase === "pick1");
    drawInputLane(svg, inputY + 114, cardX + 18, cardW - 36, "list2", list2, i2, "indigo", phase === "pick2");

    // Middle Row: Call Stack Badges (Left) + Active Frame Rule (Right)
    const stackW = 496;
    const rightX = cardX + stackW + 14;
    const rightW = cardW - stackW - 14;

    drawCard(svg, cardX, midY, stackW, midH, PALETTE.border, 1.3);
    svg.appendChild(
        svgEl("text", { x: cardX + 18, y: midY + 18, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "CALL STACK: mergeTwoLists(l1, l2)")
    );

    if (callStack.length === 0) {
        drawCard(svg, cardX + 18, midY + 38, stackW - 36, 52, PALETTE.border, 1.1, PALETTE.cardInner, 8);
        svg.appendChild(
            svgEl("text", { x: cardX + stackW / 2, y: midY + 64, fill: finalMode ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" }, finalMode ? "all frames returned cleanly" : "stack empty")
        );
    } else {
        const MAX_FRAMES = 4;
        const hidden = Math.max(0, callStack.length - MAX_FRAMES);
        const visible = hidden > 0 ? callStack.slice(hidden) : callStack;
        const slots = visible.length + (hidden > 0 ? 1 : 0);
        const gap = 8;
        const fw = Math.min(112, Math.floor((stackW - 36 - (slots - 1) * gap) / slots));
        const fy = midY + 38;
        const fh = 58;
        let cx = cardX + 18;

        if (hidden > 0) {
            drawCard(svg, cx, fy, fw, fh, PALETTE.border, 1.1, PALETTE.cardInner, 8);
            svg.appendChild(svgEl("text", { x: cx + fw / 2, y: fy + fh / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, `+${hidden} below`));
            cx += fw + gap;
        }

        visible.forEach((f, idx) => {
            const isTop = idx === visible.length - 1;
            const tone = isTop ? (TONES[badgeTone] || TONES.teal) : TONES.neutral;
            drawCard(svg, cx, fy, fw, fh, tone.border, isTop ? 1.8 : 1.1, isTop ? tone.fill : PALETTE.cardInner, 8);
            svg.appendChild(
                svgEl("text", { x: cx + fw / 2, y: fy + 21, fill: isTop ? tone.fg : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(f, fw - 10, 10, 8, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, f)
            );
            svg.appendChild(
                svgEl("text", { x: cx + fw / 2, y: fy + 41, fill: isTop ? tone.fg : PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 8.6, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, isTop ? (phase === "unwind" ? "RETURN" : phase === "base" ? "BASE" : "ACTIVE") : "SPLICE")
            );
            if (!isTop) {
                const arrowColor = phase === "unwind" ? PALETTE.emerald : PALETTE.borderStrong;
                drawArrowSegment(svg, [cx + fw + 1, fy + fh / 2], [cx + fw + gap - 1, fy + fh / 2], arrowColor, { width: 1.4, headLen: 4.5, headHalfW: 2.6 });
            }
            cx += fw + gap;
        });
    }

    svg.appendChild(
        svgEl("text", { x: cardX + 18, y: midY + 111, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "dominant-baseline": "central" }, "O(m + n) time  |  O(m + n) call stack")
    );

    // Right Narration Card
    const nTone = TONES[badgeTone] || TONES.neutral;
    drawCard(svg, rightX, midY, rightW, midH, finalMode ? PALETTE.emerald : badgeTone === "neutral" ? PALETTE.border : nTone.border, 1.3);
    svg.appendChild(
        svgEl("text", { x: rightX + 18, y: midY + 18, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "SPLICE DECISION")
    );
    svg.appendChild(
        svgEl("text", { x: rightX + 18, y: midY + 46, fill: nTone.fg, "font-family": FONT_MONO, "font-size": fitFontSize(opCode, rightW - 36, 12, 8.8, true), "font-weight": 700, "dominant-baseline": "central" }, opCode)
    );
    svg.appendChild(
        svgEl("text", { x: rightX + 18, y: midY + 73, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": fitFontSize(opNote, rightW - 36, 11, 8.6, false), "dominant-baseline": "central" }, opNote)
    );
    if (subPreview) {
        svg.appendChild(
            svgEl("text", { x: rightX + 18, y: midY + 104, fill: finalMode ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(subPreview, rightW - 36, 10, 8.2, true), "dominant-baseline": "central" }, subPreview)
        );
    }

    // Bottom Card: Spliced Merged Output Chain (NO dummy sentinel!)
    drawMergedChain(svg, cardX, mergedY, cardW, merged, {
        headerTitle: finalMode ? "Final Merged List" : "Spliced Output Prefix",
        headerSub: "no dummy sentinel",
        pillText: finalMode ? `${merged.length} nodes` : `${merged.length} / ${list1.length + list2.length}`,
        pillTone: finalMode ? "emerald" : "teal",
        includeDummy: false,
        finalMode,
        showTail: false,
        emptyText: "NULL",
        highlightLast: phase === "pick1" || phase === "pick2",
    });

    return svg;
}

function makeCustomStep(title, note, activeLine, vars, renderFn) {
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
                    host.appendChild(renderFn());
                },
            },
        ],
    };
}

const approach1 = {
    name: "Approach 1: Iterative Sentinel Merge",
    subtitle:
        "Uses a sentinel `dummy(0)` and `tail` pointer to splice the smaller head node in $O(1)$ space, then attaches the remaining tail.",
    stageOnly: true,
    code: [
        "ListNode dummy(0);",
        "ListNode* tail = &dummy;",
        "while (list1 && list2) {",
        "    if (list1->val < list2->val) {",
        "        tail->next = list1;",
        "        list1 = list1->next;",
        "    } else {",
        "        tail->next = list2;",
        "        list2 = list2->next;",
        "    }",
        "    tail = tail->next;",
        "}",
        "tail->next = list1 ? list1 : list2;",
        "return dummy.next;",
    ],
    trace(input) {
        const list1 = validateSortedList(input?.list1, "list1");
        const list2 = validateSortedList(input?.list2, "list2");
        const steps = [];
        const merged = [];
        let i1 = 0;
        let i2 = 0;

        steps.push(
            makeCustomStep(
                "Init dummy(0) and tail = &dummy",
                `Both pointers start at head; list1 len=${list1.length}, list2 len=${list2.length}.`,
                1,
                { i1, i2, mergedLen: 0 },
                () =>
                    renderIterativeSvg({
                        list1,
                        list2,
                        i1,
                        i2,
                        merged: [...merged],
                        finalMode: false,
                        pickedSide: null,
                        badgeText: "INIT",
                        badgeTone: "neutral",
                        badgeIcon: null,
                        opCode: "ListNode dummy(0); ListNode* tail = &dummy;",
                        opNote: "Sentinel node avoids special-casing the merged head.",
                    })
            )
        );

        while (i1 < list1.length && i2 < list2.length) {
            const v1 = list1[i1];
            const v2 = list2[i2];
            const takeFirst = v1 < v2;
            const chosen = takeFirst ? v1 : v2;
            const side = takeFirst ? "list1" : "list2";
            merged.push({ val: chosen, source: side });
            if (takeFirst) i1 += 1;
            else i2 += 1;
            const snapMerged = merged.map((m) => ({ ...m }));
            const snapI1 = i1;
            const snapI2 = i2;

            steps.push(
                makeCustomStep(
                    takeFirst ? `${v1} < ${v2} -> attach ${v1} from list1` : `${v1} >= ${v2} -> attach ${v2} from list2`,
                    `Set tail->next to ${chosen}, advance ${side}, and move tail = tail->next.`,
                    takeFirst ? 5 : 8,
                    { "list1->val": v1, "list2->val": v2, appended: chosen },
                    () =>
                        renderIterativeSvg({
                            list1,
                            list2,
                            i1: snapI1,
                            i2: snapI2,
                            merged: snapMerged,
                            finalMode: false,
                            pickedSide: side,
                            badgeText: takeFirst ? "PICK LIST1" : "PICK LIST2",
                            badgeTone: takeFirst ? "brass" : "indigo",
                            badgeIcon: "right",
                            opCode: takeFirst
                                ? `${v1} < ${v2}  =>  tail->next = list1 (${v1});`
                                : `${v1} >= ${v2}  =>  tail->next = list2 (${v2});`,
                            opNote: `Spliced ${chosen} from ${side}; advancing ${side} and tail.`,
                        })
                )
            );
        }

        const remSide = i1 < list1.length ? "list1" : i2 < list2.length ? "list2" : null;
        const rem = remSide === "list1" ? list1.slice(i1) : remSide === "list2" ? list2.slice(i2) : [];
        if (rem.length > 0 && remSide) {
            rem.forEach((v) => merged.push({ val: v, source: remSide }));
            const snapMerged = merged.map((m) => ({ ...m }));
            steps.push(
                makeCustomStep(
                    `Attach remaining ${remSide}: [${rem.join(", ")}]`,
                    `Other list is NULL; splice entire remaining ${remSide} onto tail->next.`,
                    12,
                    { attachedFrom: remSide, remainingCount: rem.length },
                    () =>
                        renderIterativeSvg({
                            list1,
                            list2,
                            i1,
                            i2,
                            merged: snapMerged,
                            finalMode: false,
                            pickedSide: remSide,
                            badgeText: "ATTACH TAIL",
                            badgeTone: "teal",
                            badgeIcon: "right",
                            opCode: `tail->next = ${remSide};  // +${rem.length} node(s)`,
                            opNote: `Loop exited cleanly; linked remaining [${rem.join(", ")}].`,
                        })
                )
            );
        }

        const finalVals = merged.map((m) => m.val);
        const finalStr = finalVals.length > 0 ? `[${finalVals.join(", ")}]` : "NULL (empty)";
        steps.push(
            makeCustomStep(
                `Return dummy.next — ${finalStr}`,
                `Completed iterative merge of ${finalVals.length} node(s) using O(1) extra space.`,
                13,
                { totalNodes: finalVals.length },
                () =>
                    renderIterativeSvg({
                        list1,
                        list2,
                        i1: list1.length,
                        i2: list2.length,
                        merged: merged.map((m) => ({ ...m })),
                        finalMode: true,
                        pickedSide: null,
                        badgeText: "COMPLETE",
                        badgeTone: "emerald",
                        badgeIcon: "check",
                        opCode: "return dummy.next;",
                        opNote: `Merged result: ${finalStr}.`,
                    })
            )
        );

        Object.assign(steps.at(-1), { result: finalVals, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};

const approach2 = {
    name: "Approach 2: Recursive Splicing",
    subtitle:
        "Recursively compares `list1->val` and `list2->val`, attaching the smaller node to `mergeTwoLists(...)` of the rest.",
    stageOnly: true,
    code: [
        "ListNode* mergeTwoLists(ListNode* list1, ListNode* list2) {",
        "    if (!list1) return list2;",
        "    if (!list2) return list1;",
        "    if (list1->val < list2->val) {",
        "        list1->next = mergeTwoLists(list1->next, list2);",
        "        return list1;",
        "    } else {",
        "        list2->next = mergeTwoLists(list1, list2->next);",
        "        return list2;",
        "    }",
        "}",
    ],
    trace(input) {
        const list1 = validateSortedList(input?.list1, "list1");
        const list2 = validateSortedList(input?.list2, "list2");
        const steps = [];
        const callStack = [];
        const merged = [];

        function merge(i1, i2) {
            const label1 = i1 < list1.length ? list1[i1] : "NULL";
            const label2 = i2 < list2.length ? list2[i2] : "NULL";
            callStack.push(`merge(${label1},${label2})`);

            if (i1 >= list1.length) {
                const rem = list2.slice(i2);
                const snapStack = [...callStack];
                const snapMerged = merged.map((m) => ({ ...m }));
                steps.push(
                    makeCustomStep(
                        "!list1 — Base case returns remaining list2",
                        rem.length > 0 ? `Return remaining list2: [${rem.join(", ")}].` : "Both lists empty; return NULL.",
                        1,
                        { list1: "NULL", list2: label2, depth: snapStack.length },
                        () =>
                            renderRecursiveSvg({
                                list1,
                                list2,
                                i1,
                                i2,
                                merged: snapMerged,
                                callStack: snapStack,
                                phase: "base",
                                finalMode: false,
                                badgeText: "BASE (!list1)",
                                badgeTone: "teal",
                                badgeIcon: "left",
                                opCode: "if (!list1) return list2;",
                                opNote: rem.length > 0 ? `Returning tail [${rem.join(", ")}] up stack.` : "Both lists exhausted; return NULL.",
                                subPreview: rem.length > 0 ? `return: [${rem.join(", ")}]` : "return: NULL",
                            })
                    )
                );
                rem.forEach((v) => merged.push({ val: v, source: "list2" }));
                callStack.pop();
                return rem;
            }

            if (i2 >= list2.length) {
                const rem = list1.slice(i1);
                const snapStack = [...callStack];
                const snapMerged = merged.map((m) => ({ ...m }));
                steps.push(
                    makeCustomStep(
                        "!list2 — Base case returns remaining list1",
                        `Return remaining list1: [${rem.join(", ")}].`,
                        2,
                        { list1: label1, list2: "NULL", depth: snapStack.length },
                        () =>
                            renderRecursiveSvg({
                                list1,
                                list2,
                                i1,
                                i2,
                                merged: snapMerged,
                                callStack: snapStack,
                                phase: "base",
                                finalMode: false,
                                badgeText: "BASE (!list2)",
                                badgeTone: "teal",
                                badgeIcon: "left",
                                opCode: "if (!list2) return list1;",
                                opNote: `Returning tail [${rem.join(", ")}] up stack.`,
                                subPreview: `return: [${rem.join(", ")}]`,
                            })
                    )
                );
                rem.forEach((v) => merged.push({ val: v, source: "list1" }));
                callStack.pop();
                return rem;
            }

            const v1 = list1[i1];
            const v2 = list2[i2];
            const takeFirst = v1 < v2;
            const chosen = takeFirst ? v1 : v2;
            const side = takeFirst ? "list1" : "list2";
            merged.push({ val: chosen, source: side });

            const pStack = [...callStack];
            const pMerged = merged.map((m) => ({ ...m }));
            steps.push(
                makeCustomStep(
                    takeFirst ? `Compare ${v1} < ${v2} -> take ${v1} from list1` : `Compare ${v1} >= ${v2} -> take ${v2} from list2`,
                    takeFirst ? "Set list1->next = mergeTwoLists(list1->next, list2)." : "Set list2->next = mergeTwoLists(list1, list2->next).",
                    takeFirst ? 4 : 7,
                    { "list1->val": v1, "list2->val": v2, picked: side },
                    () =>
                        renderRecursiveSvg({
                            list1,
                            list2,
                            i1,
                            i2,
                            merged: pMerged,
                            callStack: pStack,
                            phase: takeFirst ? "pick1" : "pick2",
                            finalMode: false,
                            badgeText: takeFirst ? "PICK LIST1" : "PICK LIST2",
                            badgeTone: takeFirst ? "brass" : "indigo",
                            badgeIcon: "right",
                            opCode: takeFirst
                                ? `l1->next = merge(${i1 + 1 < list1.length ? list1[i1 + 1] : "NULL"}, ${v2});`
                                : `l2->next = merge(${v1}, ${i2 + 1 < list2.length ? list2[i2 + 1] : "NULL"});`,
                            opNote: `Smaller head is ${chosen} (${side}); recurse on rest.`,
                            subPreview: `prefix len = ${pMerged.length}`,
                        })
                )
            );

            const tail = takeFirst ? merge(i1 + 1, i2) : merge(i1, i2 + 1);
            const subMerged = [chosen, ...tail];
            const uStack = [...callStack];
            const uMerged = merged.map((m) => ({ ...m }));
            const preview = subMerged.length > 8 ? `[${subMerged.slice(0, 7).join(", ")}, ...]` : `[${subMerged.join(", ")}]`;

            steps.push(
                makeCustomStep(
                    `Unwind: return node ${chosen} -> [${subMerged.join(", ")}]`,
                    `Frame merge(${v1}, ${v2}) returns ${side} with spliced tail.`,
                    takeFirst ? 5 : 8,
                    { returnedNode: chosen, sublist: `[${subMerged.join(", ")}]` },
                    () =>
                        renderRecursiveSvg({
                            list1,
                            list2,
                            i1,
                            i2,
                            merged: uMerged,
                            callStack: uStack,
                            phase: "unwind",
                            finalMode: false,
                            badgeText: "UNWIND SPLICE",
                            badgeTone: "emerald",
                            badgeIcon: "left",
                            opCode: `return ${side} (node ${chosen});`,
                            opNote: `Spliced ${chosen} ahead of returned tail (${tail.length} nodes).`,
                            subPreview: `sublist: ${preview}`,
                        })
                )
            );

            callStack.pop();
            return subMerged;
        }

        const finalMerged = merge(0, 0);
        const finalStr = finalMerged.length > 0 ? `[${finalMerged.join(", ")}]` : "NULL (empty)";

        steps.push(
            makeCustomStep(
                `Done — Merged list: ${finalStr}`,
                `Completed recursive merge of ${list1.length + list2.length} total nodes.`,
                10,
                { totalNodes: finalMerged.length },
                () =>
                    renderRecursiveSvg({
                        list1,
                        list2,
                        i1: list1.length,
                        i2: list2.length,
                        merged: merged.map((m) => ({ ...m })),
                        callStack: [],
                        phase: "done",
                        finalMode: true,
                        badgeText: "COMPLETE",
                        badgeTone: "emerald",
                        badgeIcon: "check",
                        opCode: "return mergedHead;",
                        opNote: `All recursive splices resolved.`,
                        subPreview: `result: ${finalStr.length > 26 ? `${finalMerged.length} nodes` : finalStr}`,
                    })
            )
        );

        Object.assign(steps.at(-1), { result: finalMerged, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};

export default {
    id: 21,
    title: "21. Merge Two Sorted Lists",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { list1: [1, 2, 4], list2: [1, 3, 4] } },
        { name: "Interleaved", input: { list1: [1, 5, 9], list2: [2, 4, 6] } },
        { name: "One Empty", input: { list1: [], list2: [0] } },
        { name: "Both Empty", input: { list1: [], list2: [] } },
    ],
    fields: [
        { key: "list1", label: "list1 (sorted integers)", type: "array", placeholder: "1, 2, 4" },
        { key: "list2", label: "list2 (sorted integers)", type: "array", placeholder: "1, 3, 4" },
    ],
    approaches: [approach1, approach2],
};
