/**
 * Interactive Obsidian Atelier SVG visualization for LeetCode #19:
 * Remove Nth Node From End of List.
 * Grounded strictly in `0/19. Remove Nth Node From End of List.md`:
 *   - Approach 1: Two-Pointer One Pass (dummy sentinel, fast/slow gap, unlink)
 *   - Approach 2: Recursive Unwinding (DFS) (no dummy sentinel, --n on unwind)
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

const CANVAS_W = 920;

function validateListInput(input) {
    const list = input?.list;
    const n = input?.n;
    if (!Array.isArray(list) || list.length < 1 || list.length > 15) {
        throw new Error("list must contain 1 to 15 integers.");
    }
    if (!list.every((x) => Number.isInteger(x))) {
        throw new Error("All list node values must be integers.");
    }
    if (!Number.isInteger(n) || n < 1 || n > list.length) {
        throw new Error(`n must be an integer between 1 and ${list.length}.`);
    }
    return { list, n };
}

/**
 * Computes responsive 1-row or 2-row layout for a linked list chain
 * including optional sentinel and trailing NULL terminal.
 */
function computeChainLayout(items, cardX, cardY, cardW, opts = {}) {
    const { padX = 24, topPad = 78, bottomPad = 62, rowGap = 76 } = opts;
    const count = items.length;
    const usableW = cardW - padX * 2;
    const twoRows = count > 9;
    const perRow = twoRows ? Math.ceil(count / 2) : count;

    const arrowGap = twoRows ? 18 : count <= 5 ? 34 : count <= 7 ? 24 : 18;
    const nodeW = Math.min(twoRows ? 66 : 82, Math.max(46, Math.floor((usableW - (perRow - 1) * arrowGap) / perRow)));
    const nodeH = twoRows ? 38 : 44;

    const rowCounts = twoRows ? [perRow, count - perRow] : [count];
    const nodes = [];
    for (let r = 0; r < rowCounts.length; r += 1) {
        const start = r === 0 ? 0 : rowCounts[0];
        const len = rowCounts[r];
        const totalW = len * nodeW + (len - 1) * arrowGap;
        const startX = cardX + (cardW - totalW) / 2;
        const y = cardY + topPad + r * (nodeH + rowGap);
        for (let local = 0; local < len; local += 1) {
            const idx = start + local;
            const x = startX + local * (nodeW + arrowGap);
            nodes.push({
                ...items[idx],
                idx,
                row: r,
                local,
                x,
                y,
                w: nodeW,
                h: nodeH,
                cx: x + nodeW / 2,
                cy: y + nodeH / 2,
                rightX: x + nodeW,
                leftX: x,
            });
        }
    }

    const totalRows = rowCounts.length;
    const cardH = topPad + totalRows * nodeH + (totalRows - 1) * rowGap + bottomPad;
    return { nodes, cardH, twoRows, nodeW, nodeH, arrowGap, rowGap };
}

function drawPointerPill(svg, x, y, label, toneName, position = "top", targetY = null) {
    const tone = TONES[toneName] || TONES.brass;
    const pillW = Math.max(52, Math.ceil(estTextWidth(label, 10, true) + 18));
    const pillH = 20;
    const clampedX = Math.max(38 + pillW / 2, Math.min(CANVAS_W - 38 - pillW / 2, x));

    if (position === "top") {
        drawPill(svg, clampedX, y, pillW, pillH, label, {
            fill: tone.fill,
            border: tone.border,
            fg: tone.fg,
            fontFamily: FONT_MONO,
            fontSize: 10,
            fontWeight: 700,
        });
        if (targetY !== null) {
            drawArrowSegment(svg, [x, y + pillH / 2 + 1], [x, targetY - 2], tone.border, {
                width: 1.7,
                headLen: 6.2,
                headHalfW: 3.6,
            });
        }
    } else {
        if (targetY !== null) {
            drawArrowSegment(svg, [x, y - pillH / 2 - 1], [x, targetY + 2], tone.border, {
                width: 1.7,
                headLen: 6.2,
                headHalfW: 3.6,
            });
        }
        drawPill(svg, clampedX, y, pillW, pillH, label, {
            fill: tone.fill,
            border: tone.border,
            fg: tone.fg,
            fontFamily: FONT_MONO,
            fontSize: 10,
            fontWeight: 700,
        });
    }
}

function drawLinkedEdge(svg, from, to, color, dashed = null, broken = false) {
    if (from.row === to.row) {
        const p0 = [from.rightX + 1, from.cy];
        const p1 = [to.leftX - 2, to.cy];
        drawArrowSegment(svg, p0, p1, color, { width: broken ? 1.6 : 2, headLen: 6.8, headHalfW: 3.8, dashed });
        if (broken) {
            const mx = (p0[0] + p1[0]) / 2;
            const my = (p0[1] + p1[1]) / 2;
            drawVectorIcon(svg, mx, my, "cross", PALETTE.crimsonBright, 0.85);
        }
    } else {
        // Wrap elbow from end of row 0 to start of row 1
        const startX = from.rightX + 1;
        const startY = from.cy;
        const midY = from.y + from.h + (to.y - (from.y + from.h)) / 2;
        const rightTurnX = Math.min(CANVAS_W - 48, startX + 20);
        const leftTurnX = Math.max(48, to.leftX - 20);
        const d = [
            `M ${startX} ${startY}`,
            `L ${rightTurnX} ${startY}`,
            `L ${rightTurnX} ${midY}`,
            `L ${leftTurnX} ${midY}`,
            `L ${leftTurnX} ${to.cy}`,
            `L ${to.leftX - 6} ${to.cy}`,
        ].join(" ");
        svg.appendChild(
            svgEl("path", {
                d,
                fill: "none",
                stroke: color,
                "stroke-width": broken ? 1.5 : 1.9,
                "stroke-linejoin": "round",
                "stroke-linecap": "round",
                "stroke-dasharray": dashed,
            })
        );
        drawArrowhead(svg, [leftTurnX, to.cy], [to.leftX - 2, to.cy], color, 6.8, 3.8);
        if (broken) {
            drawVectorIcon(svg, (rightTurnX + leftTurnX) / 2, midY, "cross", PALETTE.crimsonBright, 0.85);
        }
    }
}

function drawBypassArc(svg, fromNode, toNode, label, toneName = "crimson", isDashed = true, lift = 34) {
    const tone = TONES[toneName] || TONES.crimson;
    const g = svgEl("g", { class: "pv-atelier-beam" });

    let p0;
    let p1;
    let p2;
    let pillX;
    let pillY;
    let d;

    if (fromNode.row === toNode.row) {
        p0 = [fromNode.cx, fromNode.y - 2];
        p2 = [toNode.cx, toNode.y - 2];
        const archY = fromNode.y - lift;
        p1 = [(p0[0] + p2[0]) / 2, archY - 12];
        d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        const apex = quadBezierPoint(p0, p1, p2, 0.5);
        pillX = apex[0];
        pillY = apex[1] - 2;
    } else {
        // Cross-row bypass: hop smoothly through the inter-row gutter
        p0 = [fromNode.cx, fromNode.y + fromNode.h + 2];
        p2 = [toNode.cx, toNode.y - 2];
        const midY = (p0[1] + p2[1]) / 2;
        p1 = [(p0[0] + p2[0]) / 2, midY];
        d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        pillX = (p0[0] + p2[0]) / 2;
        pillY = midY;
    }

    if (!isDashed) {
        g.appendChild(svgEl("path", { d, fill: "none", stroke: tone.glow, "stroke-width": 7, "stroke-linecap": "round" }));
    }
    g.appendChild(
        svgEl("path", {
            d,
            fill: "none",
            stroke: tone.border,
            "stroke-width": 2.4,
            "stroke-dasharray": isDashed ? "6 4" : null,
            "stroke-linecap": "round",
        })
    );
    drawArrowhead(g, quadBezierPoint(p0, p1, p2, 0.85), p2, tone.border, 8, 4.4);
    g.appendChild(svgEl("circle", { cx: p0[0], cy: p0[1], r: 3.4, fill: tone.border }));

    const pillW = Math.max(66, Math.ceil(estTextWidth(label, 9.5, true) + 18));
    const clampedX = Math.max(46 + pillW / 2, Math.min(CANVAS_W - 46 - pillW / 2, pillX));
    drawPill(g, clampedX, pillY, pillW, 18, label, {
        fill: tone.fill,
        border: tone.border,
        fg: tone.fg,
        fontFamily: FONT_MONO,
        fontSize: 9.5,
        fontWeight: 700,
    });
    svg.appendChild(g);
}

function drawNodeBox(svg, node, state, opts = {}) {
    const { isSentinel = false, isNull = false, sublabel = "", badgeTag = null, badgeTone = "crimson" } = opts;

    if (isNull) {
        svg.appendChild(
            svgEl("rect", {
                x: node.x,
                y: node.y + 4,
                width: node.w,
                height: node.h - 8,
                rx: 8,
                fill: state === "active" ? PALETTE.brassBg : PALETTE.cardInner,
                stroke: state === "active" ? PALETTE.brass : PALETTE.borderStrong,
                "stroke-width": state === "active" ? 1.8 : 1.2,
                "stroke-dasharray": "4 3",
            })
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: node.cx,
                    y: node.cy,
                    fill: state === "active" ? PALETTE.brassBright : PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize("NULL", node.w - 10, 12, 9, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                "NULL"
            )
        );
        return;
    }

    let fill = PALETTE.cardInner;
    let border = PALETTE.borderStrong;
    let fg = PALETTE.text;
    let bw = 1.4;
    let dashed = isSentinel ? "5 3" : null;
    let glow = null;

    if (state === "removed") {
        glow = PALETTE.crimsonGlow;
        fill = PALETTE.crimsonBg;
        border = PALETTE.crimson;
        fg = PALETTE.crimsonBright;
        bw = 2.1;
        dashed = "4 3";
    } else if (state === "brass") {
        glow = PALETTE.brassGlow;
        fill = PALETTE.brassBg;
        border = PALETTE.brass;
        fg = PALETTE.brassBright;
        bw = 2;
    } else if (state === "teal") {
        glow = PALETTE.tealGlow;
        fill = PALETTE.tealBg;
        border = PALETTE.teal;
        fg = PALETTE.tealBright;
        bw = 2;
    } else if (state === "indigo") {
        glow = PALETTE.indigoGlow;
        fill = PALETTE.indigoBg;
        border = PALETTE.indigo;
        fg = PALETTE.indigo;
        bw = 2;
    } else if (state === "emerald") {
        glow = PALETTE.emeraldGlow;
        fill = PALETTE.emeraldBg;
        border = PALETTE.emerald;
        fg = PALETTE.emerald;
        bw = 1.9;
    } else if (state === "sentinel") {
        fill = "#101822";
        border = PALETTE.borderStrong;
        fg = PALETTE.textMuted;
        bw = 1.4;
        dashed = "5 3";
    } else if (state === "muted") {
        fill = "#0c131b";
        border = PALETTE.border;
        fg = PALETTE.textSubtle;
        bw = 1.2;
    }

    if (glow) {
        svg.appendChild(
            svgEl("rect", {
                x: node.x - 3.5,
                y: node.y - 3.5,
                width: node.w + 7,
                height: node.h + 7,
                rx: 12,
                fill: "none",
                stroke: glow,
                "stroke-width": 4,
            })
        );
    }

    svg.appendChild(
        svgEl("rect", {
            x: node.x,
            y: node.y,
            width: node.w,
            height: node.h,
            rx: 9,
            fill,
            stroke: border,
            "stroke-width": bw,
            "stroke-dasharray": dashed,
        })
    );

    // Classic linked-list next-pointer divider dot on right edge (when wide enough)
    const showPort = node.w >= 52 && !isSentinel;
    const valCenterX = showPort ? node.x + (node.w - 13) / 2 : node.cx;
    if (showPort) {
        const divX = node.rightX - 13;
        svg.appendChild(
            svgEl("line", {
                x1: divX,
                y1: node.y + 5,
                x2: divX,
                y2: node.y + node.h - 5,
                stroke: border,
                "stroke-width": 1,
                "stroke-opacity": 0.55,
            })
        );
        svg.appendChild(
            svgEl("circle", {
                cx: divX + 6.5,
                cy: node.cy,
                r: 2.3,
                fill: border,
                "fill-opacity": 0.85,
            })
        );
    }

    const displayVal = isSentinel ? "0" : String(node.value);
    const valMaxW = showPort ? node.w - 22 : node.w - 10;
    svg.appendChild(
        svgEl(
            "text",
            {
                x: valCenterX,
                y: node.cy,
                fill: fg,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(displayVal, valMaxW, 15, 9.5, true),
                "font-weight": 700,
                "text-anchor": "middle",
                "dominant-baseline": "central",
            },
            displayVal
        )
    );

    if (state === "removed") {
        svg.appendChild(
            svgEl("line", {
                x1: node.x + 6,
                y1: node.y + 6,
                x2: node.x + node.w - 6,
                y2: node.y + node.h - 6,
                stroke: PALETTE.crimson,
                "stroke-width": 1.3,
                "stroke-opacity": 0.35,
            })
        );
    }

    if (sublabel) {
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: node.cx,
                    y: node.y + node.h + 13,
                    fill: isSentinel ? PALETTE.textMuted : state === "removed" ? PALETTE.crimsonBright : PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 9.2,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                sublabel
            )
        );
    }

    if (badgeTag) {
        const t = TONES[badgeTone] || TONES.crimson;
        drawPill(svg, node.cx, node.y + node.h + 26, Math.max(46, estTextWidth(badgeTag, 8.5, true) + 12), 15, badgeTag, {
            fill: t.fill,
            border: t.border,
            fg: t.fg,
            fontFamily: FONT_MONO,
            fontSize: 8.5,
            fontWeight: 700,
        });
    }
}

function renderTwoPointerSvg(snap) {
    const { list, n, fastIdx, slowIdx, removedIdx, showBypass, finalMode, badgeText, badgeTone, badgeIcon } = snap;
    const chainItems = [
        { kind: "sentinel", value: 0 },
        ...list.map((v, i) => ({ kind: "node", value: v, listIdx: i })),
        { kind: "null", value: "NULL" },
    ];
    const cardX = 32;
    const cardW = 856;
    const listCardY = 58;
    const layout = computeChainLayout(chainItems, cardX, listCardY, cardW, {
        topPad: showBypass ? 104 : 78,
        bottomPad: 66,
        rowGap: 86,
    });
    const listCardH = layout.cardH;

    const infoY = listCardY + listCardH + 14;
    const infoH = 98;
    const retY = infoY + infoH + 12;
    const retH = 54;
    const totalH = retY + retH + 20;

    const svg = createAtelierCanvas(CANVAS_W, totalH, `Remove Nth Node Two-Pointer: ${badgeText}`);

    drawAtelierHeader(svg, {
        title: "",
        subtitle: "",
        badgeText,
        badgeTone,
        badgeIcon,
        width: CANVAS_W,
    });

    // Main Linked List Card
    const cardOutline = finalMode ? PALETTE.emerald : showBypass ? PALETTE.crimson : PALETTE.border;
    drawCard(svg, cardX, listCardY, cardW, listCardH, cardOutline, finalMode || showBypass ? 1.7 : 1.4);

    svg.appendChild(
        svgEl(
            "text",
            { x: cardX + 20, y: listCardY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 13.5, "font-weight": 700, "dominant-baseline": "central" },
            "dummy -> head"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            { x: cardX + 136, y: listCardY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" },
            `L = ${list.length}  |  remove ${n}th from end`
        )
    );

    const gapVal = !finalMode && fastIdx >= 0 && slowIdx >= 0 ? fastIdx - slowIdx : n;
    const gapLabel = finalMode ? "unlinked" : `gap = ${gapVal} / n = ${n}`;
    const gapPillW = Math.max(108, estTextWidth(gapLabel, 10.5, true) + 22);
    drawPill(svg, cardX + cardW - 18 - gapPillW / 2, listCardY + 20, gapPillW, 22, gapLabel, {
        fill: finalMode ? PALETTE.emeraldBg : gapVal === n ? PALETTE.brassBg : PALETTE.cardInner,
        border: finalMode ? PALETTE.emerald : gapVal === n ? PALETTE.brass : PALETTE.borderStrong,
        fg: finalMode ? PALETTE.emerald : gapVal === n ? PALETTE.brassBright : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
        fontWeight: 700,
    });

    // Draw edges first so nodes sit crisply above arrowheads
    for (let i = 0; i < layout.nodes.length - 1; i += 1) {
        const from = layout.nodes[i];
        const to = layout.nodes[i + 1];
        const isBrokenPrev = showBypass && removedIdx >= 1 && i === removedIdx - 1;
        const isBrokenOut = showBypass && removedIdx >= 1 && i === removedIdx;
        if (isBrokenPrev || isBrokenOut) {
            drawLinkedEdge(svg, from, to, PALETTE.crimson, "4 3", true);
        } else if (finalMode && i >= 1 && i !== removedIdx) {
            drawLinkedEdge(svg, from, to, PALETTE.emerald);
        } else if (i === 0 && !finalMode) {
            drawLinkedEdge(svg, from, to, PALETTE.borderStrong, "4 3");
        } else {
            drawLinkedEdge(svg, from, to, PALETTE.borderStrong);
        }
    }

    // Draw nodes
    for (let i = 0; i < layout.nodes.length; i += 1) {
        const node = layout.nodes[i];
        if (node.kind === "null") {
            const isFastAtNull = false;
            drawNodeBox(svg, node, isFastAtNull ? "active" : "default", { isNull: true });
            continue;
        }
        const isSentinel = node.kind === "sentinel";
        let state = isSentinel ? "sentinel" : "default";
        if (finalMode) {
            state = i === removedIdx ? "removed" : isSentinel ? "sentinel" : "emerald";
        } else if (i === removedIdx) {
            state = "removed";
        } else if (i === fastIdx && i === slowIdx) {
            state = "brass";
        } else if (i === fastIdx) {
            state = "brass";
        } else if (i === slowIdx) {
            state = "teal";
        }
        const sublabel = isSentinel ? "dummy" : `[${i - 1}]`;
        const showRemovedTag = i === removedIdx && showBypass;
        drawNodeBox(svg, node, state, {
            isSentinel,
            sublabel: showRemovedTag ? "" : sublabel,
            badgeTag: showRemovedTag ? "UNLINKED" : null,
            badgeTone: "crimson",
        });
    }

    // Bypass arc when unlinking or finalized
    if (showBypass && removedIdx >= 1 && removedIdx < layout.nodes.length - 1) {
        const prevNode = layout.nodes[removedIdx - 1];
        const targetNode = layout.nodes[removedIdx + 1];
        drawBypassArc(
            svg,
            prevNode,
            targetNode,
            finalMode ? "bypass" : "slow->next",
            finalMode ? "emerald" : "crimson",
            !finalMode,
            34
        );
    }

    // Pointers
    if (!finalMode) {
        if (fastIdx >= 0 && fastIdx < layout.nodes.length) {
            const fNode = layout.nodes[fastIdx];
            const collideBypass = showBypass && removedIdx >= 1 && (fastIdx === removedIdx || fastIdx === removedIdx - 1);
            const fY = collideBypass ? fNode.y - 54 : fNode.y - 26;
            drawPointerPill(svg, fNode.cx, fY, "fast", "brass", "top", fNode.y);
        }
        if (slowIdx >= 0 && slowIdx < layout.nodes.length) {
            const sNode = layout.nodes[slowIdx];
            const sY = sNode.y + sNode.h + 38;
            drawPointerPill(svg, sNode.cx, sY, "slow", "teal", "bottom", sNode.y + sNode.h);
        }
    } else {
        const newHeadIdx = removedIdx === 1 ? 2 : 1;
        if (newHeadIdx < layout.nodes.length) {
            const hNode = layout.nodes[newHeadIdx];
            const label = hNode.kind === "null" ? "NULL" : "new head";
            drawPointerPill(svg, hNode.cx, hNode.y - 26, label, "emerald", "top", hNode.y);
        }
    }

    // Bottom Info Row: Left (Pointer State), Right (Step Narration)
    const leftW = 392;
    const rightX = cardX + leftW + 14;
    const rightW = cardW - leftW - 14;
    drawCard(svg, cardX, infoY, leftW, infoH, PALETTE.border, 1.3);
    svg.appendChild(
        svgEl(
            "text",
            { x: cardX + 18, y: infoY + 18, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            "POINTER STATE"
        )
    );

    const tileY = infoY + 34;
    const tileH = 48;
    const statItems = [
        { label: "fast", val: snap.fastText, tone: "brass" },
        { label: "slow", val: snap.slowText, tone: "teal" },
        { label: "gap", val: snap.gapText, tone: finalMode ? "emerald" : "indigo" },
    ];
    const statW = Math.floor((leftW - 36 - 16) / 3);
    statItems.forEach((st, idx) => {
        const tx = cardX + 18 + idx * (statW + 8);
        const t = TONES[st.tone];
        drawCard(svg, tx, tileY, statW, tileH, t.border, 1.2, PALETTE.cardInner, 8);
        svg.appendChild(
            svgEl("text", { x: tx + statW / 2, y: tileY + 14, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, st.label)
        );
        svg.appendChild(
            svgEl(
                "text",
                { x: tx + statW / 2, y: tileY + 33, fill: t.fg, "font-family": FONT_MONO, "font-size": fitFontSize(st.val, statW - 12, 13.5, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" },
                st.val
            )
        );
    });

    const narrTone = TONES[badgeTone] || TONES.neutral;
    drawCard(svg, rightX, infoY, rightW, infoH, badgeTone === "neutral" ? PALETTE.border : narrTone.border, 1.3);
    svg.appendChild(
        svgEl(
            "text",
            { x: rightX + 18, y: infoY + 18, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            "STEP OPERATION"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            { x: rightX + 18, y: infoY + 46, fill: narrTone.fg, "font-family": FONT_MONO, "font-size": fitFontSize(snap.opCode, rightW - 36, 13, 9.5, true), "font-weight": 700, "dominant-baseline": "central" },
            snap.opCode
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            { x: rightX + 18, y: infoY + 72, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": fitFontSize(snap.opNote, rightW - 36, 11.5, 9, false), "dominant-baseline": "central" },
            snap.opNote
        )
    );

    // Return Bar
    drawCard(svg, cardX, retY, cardW, retH, finalMode ? PALETTE.emerald : PALETTE.border, finalMode ? 1.7 : 1.3);
    svg.appendChild(
        svgEl(
            "text",
            { x: cardX + 18, y: retY + retH / 2, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            "RETURN"
        )
    );
    const resStr = snap.resultText;
    const resPillW = Math.min(430, Math.max(118, Math.ceil(estTextWidth(resStr, 12.5, true) + 28)));
    drawPill(svg, cardX + 92 + resPillW / 2, retY + retH / 2, resPillW, 28, resStr, {
        fill: finalMode ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: finalMode ? PALETTE.emerald : PALETTE.borderStrong,
        fg: finalMode ? PALETTE.emerald : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 12.5,
        fontWeight: 700,
        icon: finalMode ? "check" : null,
        iconScale: 0.86,
    });
    svg.appendChild(
        svgEl(
            "text",
            { x: cardX + cardW - 18, y: retY + retH / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" },
            "O(L) time  |  O(1) space"
        )
    );

    return svg;
}

function renderDfsSvg(snap) {
    const {
        list,
        nInit,
        nRemaining,
        distFromEnd,
        curIdx,
        removedIdx,
        showBypass,
        finalMode,
        callStack,
        phase,
        badgeText,
        badgeTone,
        badgeIcon,
    } = snap;

    const chainItems = [
        ...list.map((v, i) => ({ kind: "node", value: v, listIdx: i })),
        { kind: "null", value: "NULL" },
    ];
    const cardX = 32;
    const cardW = 856;
    const listCardY = 58;
    const layout = computeChainLayout(chainItems, cardX, listCardY, cardW, {
        topPad: showBypass ? 104 : 78,
        bottomPad: 66,
        rowGap: 86,
    });
    const listCardH = layout.cardH;

    const midY = listCardY + listCardH + 14;
    const midH = 122;
    const retY = midY + midH + 12;
    const retH = 54;
    const totalH = retY + retH + 20;

    const svg = createAtelierCanvas(CANVAS_W, totalH, `Remove Nth Node DFS Unwinding: ${badgeText}`);

    drawAtelierHeader(svg, {
        title: "",
        subtitle: "",
        badgeText,
        badgeTone,
        badgeIcon,
        width: CANVAS_W,
    });

    // Main Linked List Card (NO dummy sentinel for Approach 2!)
    const cardOutline = finalMode ? PALETTE.emerald : phase === "bypass" ? PALETTE.crimson : PALETTE.border;
    drawCard(svg, cardX, listCardY, cardW, listCardH, cardOutline, finalMode || phase === "bypass" ? 1.7 : 1.4);

    svg.appendChild(
        svgEl(
            "text",
            { x: cardX + 20, y: listCardY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 13.5, "font-weight": 700, "dominant-baseline": "central" },
            "dfs(head, n)"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            { x: cardX + 128, y: listCardY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" },
            `L = ${list.length}  |  target n = ${nInit} from end`
        )
    );

    const ctrLabel = distFromEnd !== null ? `distFromEnd = ${distFromEnd}  |  n = ${nRemaining}` : `n = ${nRemaining} (descending)`;
    const ctrW = Math.max(152, estTextWidth(ctrLabel, 10, true) + 22);
    drawPill(svg, cardX + cardW - 18 - ctrW / 2, listCardY + 20, ctrW, 22, ctrLabel, {
        fill: phase === "bypass" ? PALETTE.crimsonBg : distFromEnd !== null ? PALETTE.tealBg : PALETTE.indigoBg,
        border: phase === "bypass" ? PALETTE.crimson : distFromEnd !== null ? PALETTE.teal : PALETTE.indigo,
        fg: phase === "bypass" ? PALETTE.crimsonBright : distFromEnd !== null ? PALETTE.tealBright : PALETTE.indigo,
        fontFamily: FONT_MONO,
        fontSize: 10,
        fontWeight: 700,
    });

    // Draw edges
    for (let i = 0; i < layout.nodes.length - 1; i += 1) {
        const from = layout.nodes[i];
        const to = layout.nodes[i + 1];
        const isBrokenPrev = showBypass && removedIdx >= 1 && i === removedIdx - 1;
        const isBrokenOut = showBypass && removedIdx >= 0 && i === removedIdx;
        if (isBrokenPrev || isBrokenOut) {
            drawLinkedEdge(svg, from, to, PALETTE.crimson, "4 3", true);
        } else if (finalMode && i !== removedIdx) {
            drawLinkedEdge(svg, from, to, PALETTE.emerald);
        } else {
            drawLinkedEdge(svg, from, to, PALETTE.borderStrong);
        }
    }

    // Draw nodes
    for (let i = 0; i < layout.nodes.length; i += 1) {
        const node = layout.nodes[i];
        if (node.kind === "null") {
            drawNodeBox(svg, node, phase === "base" ? "active" : "default", { isNull: true });
            continue;
        }
        let state = "default";
        if (finalMode) {
            state = i === removedIdx ? "removed" : "emerald";
        } else if (i === removedIdx) {
            state = "removed";
        } else if (i === curIdx) {
            state = phase === "unwind-keep" ? "teal" : phase === "bypass" ? "removed" : "indigo";
        } else if (snap.keptSet.has(i)) {
            state = "teal";
        } else if (snap.visitedSet.has(i)) {
            state = "muted";
        }

        const showTag = i === removedIdx && showBypass;
        drawNodeBox(svg, node, state, {
            sublabel: showTag ? "" : `[${i}]`,
            badgeTag: showTag ? "BYPASSED" : null,
            badgeTone: "crimson",
        });
    }

    // Bypass arc (when removedIdx >= 1: prev -> next; when removedIdx === 0: show head->next return badge)
    if (showBypass && removedIdx >= 1 && removedIdx < layout.nodes.length - 1) {
        drawBypassArc(
            svg,
            layout.nodes[removedIdx - 1],
            layout.nodes[removedIdx + 1],
            finalMode ? "bypass" : "return next",
            finalMode ? "emerald" : "crimson",
            !finalMode,
            34
        );
    } else if (showBypass && removedIdx === 0) {
        const targetNode = layout.nodes[1];
        if (targetNode) {
            const label = targetNode.kind === "null" ? "return NULL" : "new head";
            drawPointerPill(svg, targetNode.cx, targetNode.y - 26, label, finalMode ? "emerald" : "crimson", "top", targetNode.y);
        }
    }

    // Active head pointer
    if (!finalMode) {
        if (phase === "base") {
            const nullNode = layout.nodes[layout.nodes.length - 1];
            drawPointerPill(svg, nullNode.cx, nullNode.y - 24, "head == NULL", "brass", "top", nullNode.y);
        } else if (curIdx >= 0 && curIdx < layout.nodes.length - 1) {
            const cNode = layout.nodes[curIdx];
            const ptrTone = phase === "bypass" ? "crimson" : phase === "unwind-keep" ? "teal" : "indigo";
            const liftMore = showBypass && removedIdx >= 1 && (curIdx === removedIdx || curIdx === removedIdx - 1);
            drawPointerPill(svg, cNode.cx, liftMore ? cNode.y - 54 : cNode.y - 26, `head (${cNode.value})`, ptrTone, "top", cNode.y);
        }
    }

    // Middle Row: Call Stack Strip (Left) + Step Narration (Right)
    const stackW = 508;
    const rightX = cardX + stackW + 14;
    const rightW = cardW - stackW - 14;

    drawCard(svg, cardX, midY, stackW, midH, PALETTE.border, 1.3);
    svg.appendChild(
        svgEl(
            "text",
            { x: cardX + 18, y: midY + 18, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            "ACTIVE DFS CALL STACK"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            { x: cardX + stackW - 18, y: midY + 18, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "end", "dominant-baseline": "central" },
            `depth = ${callStack.length}`
        )
    );

    if (callStack.length === 0) {
        drawCard(svg, cardX + 18, midY + 38, stackW - 36, 44, PALETTE.border, 1.1, PALETTE.cardInner, 8);
        svg.appendChild(
            svgEl(
                "text",
                { x: cardX + stackW / 2, y: midY + 60, fill: finalMode ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" },
                finalMode ? "all frames unwound cleanly" : "stack empty"
            )
        );
    } else {
        const MAX_FRAMES = 5;
        const hiddenCount = Math.max(0, callStack.length - MAX_FRAMES);
        const visible = hiddenCount > 0 ? callStack.slice(hiddenCount) : callStack;
        const totalSlots = visible.length + (hiddenCount > 0 ? 1 : 0);
        const slotGap = 8;
        const slotW = Math.min(92, Math.floor((stackW - 36 - (totalSlots - 1) * slotGap) / totalSlots));
        const startX = cardX + 18;
        const fY = midY + 38;
        const fH = 54;

        let cursorX = startX;
        if (hiddenCount > 0) {
            drawCard(svg, cursorX, fY, slotW, fH, PALETTE.border, 1.1, PALETTE.cardInner, 8);
            svg.appendChild(
                svgEl("text", { x: cursorX + slotW / 2, y: fY + fH / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, `+${hiddenCount} below`)
            );
            cursorX += slotW + slotGap;
        }

        visible.forEach((frame, vIdx) => {
            const isTop = vIdx === visible.length - 1;
            const fTone = isTop
                ? phase === "bypass"
                    ? TONES.crimson
                    : phase === "base"
                      ? TONES.brass
                      : phase === "unwind-keep"
                        ? TONES.teal
                        : TONES.indigo
                : TONES.neutral;
            drawCard(svg, cursorX, fY, slotW, fH, fTone.border, isTop ? 1.8 : 1.1, isTop ? fTone.fill : PALETTE.cardInner, 8);
            svg.appendChild(
                svgEl("text", { x: cursorX + slotW / 2, y: fY + 19, fill: isTop ? fTone.fg : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(frame, slotW - 10, 10.5, 8.2, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, frame)
            );
            svg.appendChild(
                svgEl(
                    "text",
                    { x: cursorX + slotW / 2, y: fY + 38, fill: isTop ? fTone.fg : PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 8.8, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" },
                    isTop ? (phase.startsWith("unwind") || phase === "bypass" ? "UNWIND" : "TOP") : "WAIT"
                )
            );
            if (!isTop) {
                drawArrowSegment(svg, [cursorX + slotW + 1, fY + fH / 2], [cursorX + slotW + slotGap - 1, fY + fH / 2], PALETTE.borderStrong, { width: 1.3, headLen: 4.5, headHalfW: 2.6 });
            }
            cursorX += slotW + slotGap;
        });
    }

    svg.appendChild(
        svgEl(
            "text",
            { x: cardX + 18, y: midY + 106, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "dominant-baseline": "central" },
            "bottom (head)  ->  top (current frame)  |  unwinds right-to-left"
        )
    );

    const narrTone = TONES[badgeTone] || TONES.neutral;
    drawCard(svg, rightX, midY, rightW, midH, badgeTone === "neutral" ? PALETTE.border : narrTone.border, 1.3);
    svg.appendChild(
        svgEl(
            "text",
            { x: rightX + 18, y: midY + 18, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            "UNWIND COUNTER & STEP"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            { x: rightX + 18, y: midY + 46, fill: narrTone.fg, "font-family": FONT_MONO, "font-size": fitFontSize(snap.opCode, rightW - 36, 12.2, 9, true), "font-weight": 700, "dominant-baseline": "central" },
            snap.opCode
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            { x: rightX + 18, y: midY + 73, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": fitFontSize(snap.opNote, rightW - 36, 11.2, 8.8, false), "dominant-baseline": "central" },
            snap.opNote
        )
    );
    const invText = distFromEnd !== null ? `distFromEnd = ${distFromEnd}  |  --n = ${nRemaining}` : `descending toward NULL`;
    svg.appendChild(
        svgEl(
            "text",
            { x: rightX + 18, y: midY + 101, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "dominant-baseline": "central" },
            invText
        )
    );

    // Return Bar
    drawCard(svg, cardX, retY, cardW, retH, finalMode ? PALETTE.emerald : PALETTE.border, finalMode ? 1.7 : 1.3);
    svg.appendChild(
        svgEl(
            "text",
            { x: cardX + 18, y: retY + retH / 2, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            "RETURN"
        )
    );
    const resStr = snap.resultText;
    const resPillW = Math.min(430, Math.max(118, Math.ceil(estTextWidth(resStr, 12.5, true) + 28)));
    drawPill(svg, cardX + 92 + resPillW / 2, retY + retH / 2, resPillW, 28, resStr, {
        fill: finalMode ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: finalMode ? PALETTE.emerald : PALETTE.borderStrong,
        fg: finalMode ? PALETTE.emerald : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 12.5,
        fontWeight: 700,
        icon: finalMode ? "check" : null,
        iconScale: 0.86,
    });
    svg.appendChild(
        svgEl(
            "text",
            { x: cardX + cardW - 18, y: retY + retH / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" },
            "O(L) time  |  O(L) stack"
        )
    );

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
    name: "Approach 1: Two-Pointer One Pass",
    subtitle:
        "Attaches `dummy(0, head)`, advances `fast` by `n` steps, slides both until `fast->next == NULL`, and unlinks `slow->next`.",
    stageOnly: true,
    code: [
        "ListNode dummy(0, head);",
        "ListNode *fast = &dummy, *slow = &dummy;",
        "for (int i = 0; i < n; ++i)",
        "    fast = fast->next;",
        "while (fast->next) {",
        "    fast = fast->next;",
        "    slow = slow->next;",
        "}",
        "slow->next = slow->next->next;",
        "return dummy.next;",
    ],
    trace(input) {
        const { list, n } = validateListInput(input);
        const nodes = ["dummy(0)", ...list];
        const steps = [];
        let fast = 0;
        let slow = 0;
        const labelAt = (idx) => (idx === 0 ? "dummy" : String(list[idx - 1]));

        steps.push(
            makeCustomStep(
                "Init `dummy(0, head)`, `fast = &dummy`, `slow = &dummy`",
                "Both pointers start at sentinel `dummy` so removing the original head uses the exact same logic.",
                1,
                { n, fast, slow },
                () =>
                    renderTwoPointerSvg({
                        list,
                        n,
                        fastIdx: fast,
                        slowIdx: slow,
                        removedIdx: -1,
                        showBypass: false,
                        finalMode: false,
                        badgeText: "INIT",
                        badgeTone: "neutral",
                        badgeIcon: null,
                        fastText: "dummy",
                        slowText: "dummy",
                        gapText: `0 / ${n}`,
                        opCode: "fast = slow = &dummy;",
                        opNote: "Sentinel handles head removal uniformly.",
                        resultText: "pending...",
                    })
            )
        );

        for (let i = 0; i < n; i += 1) {
            fast += 1;
            steps.push(
                makeCustomStep(
                    `Step i = ${i}: Advance fast to ${nodes[fast]}`,
                    `Advance fast ${i + 1} of ${n} steps to establish an n-node gap.`,
                    3,
                    { i, n, fast, slow },
                    () =>
                        renderTwoPointerSvg({
                            list,
                            n,
                            fastIdx: fast,
                            slowIdx: slow,
                            removedIdx: -1,
                            showBypass: false,
                            finalMode: false,
                            badgeText: "CREATE GAP",
                            badgeTone: "brass",
                            badgeIcon: "right",
                            fastText: labelAt(fast),
                            slowText: labelAt(slow),
                            gapText: `${fast - slow} / ${n}`,
                            opCode: `fast = fast->next;  // i = ${i}`,
                            opNote: `Building gap of n = ${n} nodes between fast and slow.`,
                            resultText: "pending...",
                        })
                )
            );
        }

        while (fast + 1 < nodes.length) {
            fast += 1;
            slow += 1;
            steps.push(
                makeCustomStep(
                    `Slide both: fast -> ${nodes[fast]}, slow -> ${nodes[slow]}`,
                    "fast->next is non-null, so advance fast and slow together.",
                    5,
                    { fast, slow },
                    () =>
                        renderTwoPointerSvg({
                            list,
                            n,
                            fastIdx: fast,
                            slowIdx: slow,
                            removedIdx: -1,
                            showBypass: false,
                            finalMode: false,
                            badgeText: "SLIDE GAP",
                            badgeTone: "indigo",
                            badgeIcon: "right",
                            fastText: labelAt(fast),
                            slowText: labelAt(slow),
                            gapText: `${fast - slow} / ${n}`,
                            opCode: "fast = fast->next; slow = slow->next;",
                            opNote: `Maintaining ${n}-node gap until fast reaches the last node.`,
                            resultText: "pending...",
                        })
                )
            );
        }

        const removedIdx = slow + 1;
        const removedVal = list[removedIdx - 1];
        const after = list.filter((_, idx) => idx !== removedIdx - 1);
        const afterStr = after.length > 0 ? `[${after.join(", ")}]` : "NULL (empty)";

        steps.push(
            makeCustomStep(
                `Unlink slow->next (node ${removedVal})`,
                `fast->next is NULL, so slow (${labelAt(slow)}) sits directly before node ${removedVal}.`,
                8,
                { slow, removedVal },
                () =>
                    renderTwoPointerSvg({
                        list,
                        n,
                        fastIdx: fast,
                        slowIdx: slow,
                        removedIdx,
                        showBypass: true,
                        finalMode: false,
                        badgeText: "UNLINK NODE",
                        badgeTone: "crimson",
                        badgeIcon: "cross",
                        fastText: labelAt(fast),
                        slowText: labelAt(slow),
                        gapText: `cut ${removedVal}`,
                        opCode: "slow->next = slow->next->next;",
                        opNote: `Bypassing node ${removedVal} (${n}th from end).`,
                        resultText: afterStr,
                    })
            )
        );

        steps.push(
            makeCustomStep(
                `Return dummy.next — ${afterStr}`,
                `Completed in one pass with O(1) auxiliary space.`,
                9,
                { result: afterStr },
                () =>
                    renderTwoPointerSvg({
                        list,
                        n,
                        fastIdx: -1,
                        slowIdx: -1,
                        removedIdx,
                        showBypass: true,
                        finalMode: true,
                        badgeText: "COMPLETE",
                        badgeTone: "emerald",
                        badgeIcon: "check",
                        fastText: "done",
                        slowText: "done",
                        gapText: "O(1) aux",
                        opCode: "return dummy.next;",
                        opNote: `Removed ${removedVal}; ${after.length} node(s) remain.`,
                        resultText: afterStr,
                    })
            )
        );

        Object.assign(steps.at(-1), { result: after, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};

const approach2 = {
    name: "Approach 2: Recursive Unwinding (DFS)",
    subtitle:
        "Recurses to `NULL`, decrements reference `n` while unwinding, and returns `head->next` when `--n == 0`.",
    stageOnly: true,
    code: [
        "ListNode* dfs(ListNode* head, int& n) {",
        "    if (!head) return head;",
        "    head->next = dfs(head->next, n);",
        "    if (--n == 0)",
        "        return head->next;",
        "    return head;",
        "}",
    ],
    trace(input) {
        const { list, n: nInit } = validateListInput(input);
        const steps = [];
        const callStack = [];
        const visitedSet = new Set();
        const keptSet = new Set();
        let n = nInit;
        let removedIdx = -1;
        let distFromEnd = 0;

        function dfs(idx) {
            if (idx === list.length) {
                callStack.push("dfs(NULL)");
                const snapStack = [...callStack];
                const snapVisited = new Set(visitedSet);
                const snapKept = new Set(keptSet);
                steps.push(
                    makeCustomStep(
                        "Base case head == NULL — Return NULL",
                        "Reached tail; begin unwinding and decrementing reference n.",
                        1,
                        { n, depth: snapStack.length },
                        () =>
                            renderDfsSvg({
                                list,
                                nInit,
                                nRemaining: n,
                                distFromEnd: 0,
                                curIdx: -1,
                                removedIdx,
                                showBypass: removedIdx >= 0,
                                finalMode: false,
                                callStack: snapStack,
                                visitedSet: snapVisited,
                                keptSet: snapKept,
                                phase: "base",
                                badgeText: "BASE (NULL)",
                                badgeTone: "brass",
                                badgeIcon: "left",
                                opCode: "if (!head) return NULL;",
                                opNote: "Tail reached; start counting backward on unwind.",
                                resultText: "unwinding...",
                            })
                    )
                );
                callStack.pop();
                return;
            }

            visitedSet.add(idx);
            callStack.push(`dfs(${list[idx]})`);
            const dStack = [...callStack];
            const dVisited = new Set(visitedSet);
            const dKept = new Set(keptSet);
            const curVal = list[idx];
            const curN = n;

            steps.push(
                makeCustomStep(
                    `Descend into dfs(node ${curVal})`,
                    `Recurse on head->next before decrementing n = ${curN}.`,
                    2,
                    { node: curVal, idx, n: curN },
                    () =>
                        renderDfsSvg({
                            list,
                            nInit,
                            nRemaining: curN,
                            distFromEnd: null,
                            curIdx: idx,
                            removedIdx,
                            showBypass: removedIdx >= 0,
                            finalMode: false,
                            callStack: dStack,
                            visitedSet: dVisited,
                            keptSet: dKept,
                            phase: "descend",
                            badgeText: "DESCEND",
                            badgeTone: "indigo",
                            badgeIcon: "right",
                            opCode: `dfs(node ${curVal}, n = ${curN});`,
                            opNote: "Push frame and follow head->next toward tail.",
                            resultText: "descending...",
                        })
                )
            );

            dfs(idx + 1);

            distFromEnd += 1;
            n -= 1;
            const uStack = [...callStack];
            const uVisited = new Set(visitedSet);
            const uN = n;
            const uDist = distFromEnd;

            if (uN === 0) {
                removedIdx = idx;
                const uKept = new Set(keptSet);
                steps.push(
                    makeCustomStep(
                        `Unwind node ${curVal}: --n == 0 — Bypass node`,
                        `distFromEnd = ${uDist} matches target n = ${nInit}; return head->next to unlink ${curVal}.`,
                        4,
                        { node: curVal, n: 0, distFromEnd: uDist },
                        () =>
                            renderDfsSvg({
                                list,
                                nInit,
                                nRemaining: 0,
                                distFromEnd: uDist,
                                curIdx: idx,
                                removedIdx: idx,
                                showBypass: true,
                                finalMode: false,
                                callStack: uStack,
                                visitedSet: uVisited,
                                keptSet: uKept,
                                phase: "bypass",
                                badgeText: "BYPASS (--n==0)",
                                badgeTone: "crimson",
                                badgeIcon: "cross",
                                opCode: "if (--n == 0) return head->next;",
                                opNote: `Node ${curVal} is ${uDist}th from end — unlink it.`,
                                resultText: `bypassing ${curVal}`,
                            })
                    )
                );
            } else {
                keptSet.add(idx);
                const uKept = new Set(keptSet);
                const curRem = removedIdx;
                steps.push(
                    makeCustomStep(
                        `Unwind node ${curVal}: --n = ${uN} != 0 — Keep node`,
                        `distFromEnd = ${uDist}; keep node ${curVal} and return head.`,
                        5,
                        { node: curVal, n: uN, distFromEnd: uDist },
                        () =>
                            renderDfsSvg({
                                list,
                                nInit,
                                nRemaining: uN,
                                distFromEnd: uDist,
                                curIdx: idx,
                                removedIdx: curRem,
                                showBypass: curRem >= 0,
                                finalMode: false,
                                callStack: uStack,
                                visitedSet: uVisited,
                                keptSet: uKept,
                                phase: "unwind-keep",
                                badgeText: "UNWIND: KEEP",
                                badgeTone: "teal",
                                badgeIcon: "left",
                                opCode: `--n => ${uN} != 0; return head;`,
                                opNote: `Keep node ${curVal} (${uDist}th from end).`,
                                resultText: curRem >= 0 ? `relinked around ${list[curRem]}` : "unwinding...",
                            })
                    )
                );
            }
            callStack.pop();
        }

        dfs(0);

        const after = list.filter((_, idx) => idx !== removedIdx);
        const afterStr = after.length > 0 ? `[${after.join(", ")}]` : "NULL (empty)";
        steps.push(
            makeCustomStep(
                `Return ${afterStr}`,
                `All recursive frames unwound; node ${list[removedIdx]} was removed.`,
                5,
                { result: afterStr },
                () =>
                    renderDfsSvg({
                        list,
                        nInit,
                        nRemaining: n,
                        distFromEnd: list.length,
                        curIdx: -1,
                        removedIdx,
                        showBypass: removedIdx >= 0,
                        finalMode: true,
                        callStack: [],
                        visitedSet: new Set(visitedSet),
                        keptSet: new Set(keptSet),
                        phase: "done",
                        badgeText: "COMPLETE",
                        badgeTone: "emerald",
                        badgeIcon: "check",
                        opCode: "return dfs(head, n);",
                        opNote: `Removed ${list[removedIdx]}; ${after.length} node(s) remain.`,
                        resultText: afterStr,
                    })
            )
        );

        Object.assign(steps.at(-1), { result: after, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};

export default {
    id: 19,
    title: "19. Remove Nth Node From End of List",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { list: [1, 2, 3, 4, 5], n: 2 } },
        { name: "Remove Head", input: { list: [1, 2], n: 2 } },
        { name: "Single Node", input: { list: [1], n: 1 } },
        { name: "Remove Tail", input: { list: [1, 2, 3], n: 1 } },
    ],
    fields: [
        { key: "list", label: "list nodes (integers)", type: "array", placeholder: "1, 2, 3, 4, 5" },
        { key: "n", label: "n (1 to list.length)", type: "number", min: 1, placeholder: "2" },
    ],
    approaches: [approach1, approach2],
};
