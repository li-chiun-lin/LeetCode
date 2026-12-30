/**
 * Interactive obsidian atelier SVG visualization for LeetCode #141: Linked List Cycle.
 * Grounded strictly in `0/141. Linked List Cycle.md`:
 *   - if (!head || !head->next) return false;
 *   - ListNode *slow = head; ListNode *fast = head;
 *   - while (fast && fast->next) {
 *       fast = fast->next->next;
 *       slow = slow->next;
 *       if (fast == slow) return true;
 *     }
 *   - return false;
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
    svgEl,
} from "../site/atelier_svg.js";

function computeNodeLayout(n, cardY) {
    const usableW = 796;
    const gap = n <= 5 ? 42 : n <= 8 ? 28 : 18;
    const nodeW = Math.min(78, Math.max(44, Math.floor((usableW - (n - 1) * gap) / n)));
    const nodeH = n <= 8 ? 50 : 44;
    const totalW = n * nodeW + (n - 1) * gap;
    const startX = (920 - totalW) / 2;
    const y0 = cardY + 72;
    const nodes = Array.from({ length: n }, (_, i) => {
        const x = startX + i * (nodeW + gap);
        return { x, y: y0, w: nodeW, h: nodeH, cx: x + nodeW / 2, cy: y0 + nodeH / 2 };
    });
    return { nodes, nodeW, nodeH, y0 };
}

function renderCycleSvg(snap) {
    const { values, pos } = snap;
    const n = values.length;
    const hasBackEdge = pos >= 0 && pos < n;

    const listCardY = 58;
    const listCardH = hasBackEdge ? 206 : 168;
    const midY = listCardY + listCardH + 14;
    const midH = 166;
    const retY = midY + midH + 14;
    const totalH = retY + 66 + 22;

    const svg = createAtelierCanvas(920, totalH, `Linked List Cycle state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "141. Linked List Cycle",
        subtitle: `|  pos = ${pos}  |  Floyd's Tortoise & Hare`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 1. Top Card: Linked List Stage
    drawCard(svg, 32, listCardY, 856, listCardH);
    svg.appendChild(
        svgEl("text", { x: 52, y: listCardY + 19, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "head")
    );
    svg.appendChild(
        svgEl("text", { x: 96, y: listCardY + 19, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 12, "dominant-baseline": "central" }, `(${n} ${n === 1 ? "node" : "nodes"})`)
    );

    const cycleTag = hasBackEdge ? `tail->next = node[${pos}]` : "tail->next = NULL";
    const tagW = Math.max(126, Math.ceil(estTextWidth(cycleTag, 11.2, true) + 24));
    drawPill(svg, 868 - tagW / 2, listCardY + 19, tagW, 24, cycleTag, {
        fill: hasBackEdge ? PALETTE.brassBg : PALETTE.cardInner,
        border: hasBackEdge ? PALETTE.brass : PALETTE.borderStrong,
        fg: hasBackEdge ? PALETTE.brassBright : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 11.2,
        fontWeight: 600,
    });

    if (n === 0) {
        svg.appendChild(
            svgEl("text", { x: 460, y: listCardY + listCardH / 2 + 8, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 15, "text-anchor": "middle", "dominant-baseline": "central" }, "head = NULL  (empty list)")
        );
    } else {
        const { nodes } = computeNodeLayout(n, listCardY);

        // Next arrows between adjacent nodes
        for (let i = 0; i < n - 1; i += 1) {
            const a = nodes[i];
            const b = nodes[i + 1];
            const isInCycle = hasBackEdge && i >= pos;
            const arrowColor = snap.result === true && isInCycle ? PALETTE.emerald : isInCycle ? PALETTE.brass : PALETTE.borderStrong;
            drawArrowSegment(svg, [a.x + a.w + 2, a.cy], [b.x - 2, b.cy], arrowColor, {
                width: isInCycle ? 2.1 : 1.7,
                headLen: 7,
                headHalfW: 3.9,
            });
        }

        // NULL tail cap when acyclic
        if (!hasBackEdge) {
            const last = nodes[n - 1];
            if (last.x + last.w + 54 < 874) {
                drawArrowSegment(svg, [last.x + last.w + 2, last.cy], [last.x + last.w + 26, last.cy], PALETTE.textSubtle, {
                    width: 1.6,
                    headLen: 6.5,
                    headHalfW: 3.6,
                    dashed: "4 3",
                });
                svg.appendChild(
                    svgEl("text", { x: last.x + last.w + 32, y: last.cy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "font-weight": 600, "dominant-baseline": "central" }, "NULL")
                );
            }
        }

        // Cycle back-edge arc underneath
        if (hasBackEdge) {
            const tail = nodes[n - 1];
            const target = nodes[pos];
            const arcColor = snap.result === true ? PALETTE.emerald : PALETTE.brass;
            const glowColor = snap.result === true ? PALETTE.emeraldGlow : PALETTE.brassGlow;
            const isSelfLoop = pos === n - 1;
            let d;
            let lblX;
            let lblY;

            if (isSelfLoop) {
                const x1 = tail.cx + tail.w * 0.24;
                const x2 = tail.cx - tail.w * 0.24;
                const yb = tail.y + tail.h + 2;
                const yCtrl = yb + 56;
                d = `M ${x1} ${yb} C ${x1 + 36} ${yCtrl}, ${x2 - 36} ${yCtrl}, ${x2} ${yb + 2}`;
                svg.appendChild(svgEl("path", { d, fill: "none", stroke: glowColor, "stroke-width": 6, "stroke-linecap": "round" }));
                svg.appendChild(svgEl("path", { d, fill: "none", stroke: arcColor, "stroke-width": 2.3, "stroke-linecap": "round" }));
                drawArrowhead(svg, [x2 - 6, yb + 18], [x2, yb + 2], arcColor, 8, 4.4);
                lblX = tail.cx;
                lblY = yb + 49;
            } else {
                const p0 = [tail.cx, tail.y + tail.h + 2];
                const p2 = [target.cx, target.y + target.h + 2];
                const depth = Math.min(62, 34 + (n - 1 - pos) * 5);
                const cY = tail.y + tail.h + depth;
                d = `M ${p0[0]} ${p0[1]} C ${p0[0]} ${cY}, ${p2[0]} ${cY}, ${p2[0]} ${p2[1]}`;
                svg.appendChild(svgEl("path", { d, fill: "none", stroke: glowColor, "stroke-width": 6.5, "stroke-linecap": "round" }));
                svg.appendChild(svgEl("path", { d, fill: "none", stroke: arcColor, "stroke-width": 2.4, "stroke-linecap": "round" }));
                drawArrowhead(svg, [p2[0], p2[1] + 16], p2, arcColor, 8.5, 4.6);
                lblX = (p0[0] + p2[0]) / 2;
                lblY = tail.y + tail.h + depth * 0.78 + 8;
            }

            const arcLbl = isSelfLoop ? "self-loop" : `cycle -> idx ${pos}`;
            drawPill(svg, lblX, lblY, Math.max(94, Math.ceil(estTextWidth(arcLbl, 10, true) + 20)), 20, arcLbl, {
                fill: snap.result === true ? PALETTE.emeraldBg : PALETTE.brassBg,
                border: arcColor,
                fg: snap.result === true ? PALETTE.emerald : PALETTE.brassBright,
                fontFamily: FONT_MONO,
                fontSize: 10,
                fontWeight: 700,
            });
        }

        // Render nodes
        for (let i = 0; i < n; i += 1) {
            const nd = nodes[i];
            const isSlow = snap.slow === i;
            const isFast = snap.fast === i;
            const isMet = snap.result === true && isSlow && isFast;
            const inCycle = hasBackEdge && i >= pos;

            let fill = PALETTE.cardInner;
            let border = inCycle ? PALETTE.brass : PALETTE.borderStrong;
            let fg = PALETTE.text;
            let bw = 1.4;

            if (isMet) {
                svg.appendChild(svgEl("rect", { x: nd.x - 5, y: nd.y - 5, width: nd.w + 10, height: nd.h + 10, rx: 14, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 5 }));
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 2.4;
            } else if (isSlow && isFast) {
                svg.appendChild(svgEl("rect", { x: nd.x - 4, y: nd.y - 4, width: nd.w + 8, height: nd.h + 8, rx: 13, fill: "none", stroke: PALETTE.tealGlow, "stroke-width": 4 }));
                fill = PALETTE.tealBg;
                border = PALETTE.brass;
                fg = PALETTE.text;
                bw = 2.2;
            } else if (isFast) {
                svg.appendChild(svgEl("rect", { x: nd.x - 3.5, y: nd.y - 3.5, width: nd.w + 7, height: nd.h + 7, rx: 12, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 3.5 }));
                fill = PALETTE.brassBg;
                border = PALETTE.brass;
                fg = PALETTE.brassBright;
                bw = 2.1;
            } else if (isSlow) {
                svg.appendChild(svgEl("rect", { x: nd.x - 3.5, y: nd.y - 3.5, width: nd.w + 7, height: nd.h + 7, rx: 12, fill: "none", stroke: PALETTE.tealGlow, "stroke-width": 3.5 }));
                fill = PALETTE.tealBg;
                border = PALETTE.teal;
                fg = PALETTE.tealBright;
                bw = 2.1;
            }

            svg.appendChild(svgEl("rect", { x: nd.x, y: nd.y, width: nd.w, height: nd.h, rx: 10, fill, stroke: border, "stroke-width": bw }));

            const valStr = String(values[i]);
            svg.appendChild(
                svgEl("text", { x: nd.cx, y: nd.cy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(valStr, nd.w - 10, 17, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, valStr)
            );

            // Node index label tucked inside bottom-right or under node
            svg.appendChild(
                svgEl("text", { x: nd.cx, y: nd.y + nd.h + 13, fill: inCycle ? PALETTE.brass : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" }, `${i}`)
            );
        }

        // Pointer pills above nodes
        if (snap.slow !== null && snap.fast !== null && snap.slow === snap.fast && snap.slow < n) {
            const nd = nodes[snap.slow];
            const isMet = snap.result === true;
            drawPill(svg, nd.cx, nd.y - 25, 92, 20, isMet ? "slow == fast" : "slow, fast", {
                fill: isMet ? PALETTE.emeraldBg : PALETTE.indigoBg,
                border: isMet ? PALETTE.emerald : PALETTE.brass,
                fg: isMet ? PALETTE.emerald : PALETTE.brassBright,
                fontFamily: FONT_MONO,
                fontSize: 10,
                fontWeight: 700,
                icon: isMet ? "check" : null,
                iconScale: 0.72,
            });
            drawVectorIcon(svg, nd.cx, nd.y - 7, "down", isMet ? PALETTE.emerald : PALETTE.brass, 0.78);
        } else {
            if (snap.slow !== null && snap.slow >= 0 && snap.slow < n) {
                const nd = nodes[snap.slow];
                drawPill(svg, nd.cx, nd.y - 24, 52, 19, "slow", {
                    fill: PALETTE.tealBg,
                    border: PALETTE.teal,
                    fg: PALETTE.tealBright,
                    fontFamily: FONT_MONO,
                    fontSize: 10,
                    fontWeight: 700,
                });
                drawVectorIcon(svg, nd.cx, nd.y - 7, "down", PALETTE.teal, 0.74);
            }
            if (snap.fast !== null && snap.fast >= 0 && snap.fast < n) {
                const nd = nodes[snap.fast];
                drawPill(svg, nd.cx, nd.y - 24, 52, 19, "fast", {
                    fill: PALETTE.brassBg,
                    border: PALETTE.brass,
                    fg: PALETTE.brassBright,
                    fontFamily: FONT_MONO,
                    fontSize: 10,
                    fontWeight: 700,
                });
                drawVectorIcon(svg, nd.cx, nd.y - 7, "down", PALETTE.brass, 0.74);
            } else if (snap.fast === null && snap.fastOut) {
                const last = nodes[n - 1];
                const fx = Math.min(842, last.x + last.w + 46);
                drawPill(svg, fx, last.cy - 28, 66, 19, "fast=NULL", {
                    fill: PALETTE.crimsonBg,
                    border: PALETTE.crimson,
                    fg: PALETTE.crimsonBright,
                    fontFamily: FONT_MONO,
                    fontSize: 9.2,
                    fontWeight: 700,
                });
            }
        }
    }

    // 2. Middle Left Card: Pointer Motion & Guard
    drawCard(svg, 32, midY, 418, midH, snap.result === true ? PALETTE.emerald : snap.result === false ? PALETTE.crimson : PALETTE.border, snap.result !== null ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "POINTER STATE & CHECK"));

    const slowLbl = snap.slow === null ? "NULL" : `node[${snap.slow}] = ${values[snap.slow]}`;
    const fastLbl = snap.fast === null ? "NULL" : `node[${snap.fast}] = ${values[snap.fast]}`;

    drawCard(svg, 50, midY + 38, 184, 42, PALETTE.teal, 1.3, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: 64, y: midY + 51, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 9.8, "font-weight": 700, "dominant-baseline": "central" }, "slow (+1 / iter)"));
    svg.appendChild(svgEl("text", { x: 64, y: midY + 67, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(slowLbl, 158, 12.5, 9.5, true), "font-weight": 700, "dominant-baseline": "central" }, slowLbl));

    drawCard(svg, 248, midY + 38, 184, 42, PALETTE.brass, 1.3, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: 262, y: midY + 51, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 9.8, "font-weight": 700, "dominant-baseline": "central" }, "fast (+2 / iter)"));
    svg.appendChild(svgEl("text", { x: 262, y: midY + 67, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(fastLbl, 158, 12.5, 9.5, true), "font-weight": 700, "dominant-baseline": "central" }, fastLbl));

    const condTone = snap.condTone === "emerald" ? PALETTE.emerald : snap.condTone === "crimson" ? PALETTE.crimson : PALETTE.border;
    const condBg = snap.condTone === "emerald" ? PALETTE.emeraldBg : snap.condTone === "crimson" ? PALETTE.crimsonBg : PALETTE.cardInner;
    drawCard(svg, 50, midY + 92, 382, 36, condTone, 1.4, condBg, 8);
    svg.appendChild(svgEl("text", { x: 64, y: midY + 110, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(snap.condExpr, 246, 12, 9.2, true), "dominant-baseline": "central" }, snap.condExpr));
    const cpTone = TONES[snap.condPillTone] || TONES.neutral;
    drawPill(svg, 376, midY + 110, 96, 22, snap.condPillText, {
        fill: cpTone.fill,
        border: cpTone.border,
        fg: cpTone.fg,
        fontFamily: FONT_UI,
        fontSize: 10,
        icon: snap.condPillIcon,
        iconScale: 0.78,
    });

    svg.appendChild(svgEl("text", { x: 52, y: midY + 148, fill: snap.actionColor, "font-family": FONT_MONO, "font-size": fitFontSize(snap.actionText, 378, 11.2, 8.8, true), "dominant-baseline": "central" }, snap.actionText));

    // 3. Middle Right Card: Race History
    drawCard(svg, 470, midY, 418, midH);
    svg.appendChild(svgEl("text", { x: 490, y: midY + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "ITERATION TRACE"));
    drawPill(svg, 824, midY + 19, 96, 22, `iter = ${snap.iter}`, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
    });

    const hist = snap.history.slice(-4);
    const hdrY = midY + 42;
    svg.appendChild(svgEl("text", { x: 522, y: hdrY, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.8, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "ITER"));
    svg.appendChild(svgEl("text", { x: 618, y: hdrY, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.8, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "SLOW"));
    svg.appendChild(svgEl("text", { x: 720, y: hdrY, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.8, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "FAST"));
    svg.appendChild(svgEl("text", { x: 820, y: hdrY, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.8, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "STATUS"));

    for (let r = 0; r < 4; r += 1) {
        const ry = midY + 54 + r * 26;
        const entry = hist[r];
        const isLast = entry && r === hist.length - 1;
        const rBorder = entry && entry.status === "CYCLE" ? PALETTE.emerald : entry && entry.status === "NULL" ? PALETTE.crimson : isLast ? PALETTE.brass : PALETTE.border;
        const rFill = entry && entry.status === "CYCLE" ? PALETTE.emeraldBg : entry && entry.status === "NULL" ? PALETTE.crimsonBg : PALETTE.cardInner;
        drawCard(svg, 488, ry, 382, 22, rBorder, isLast ? 1.3 : 1, rFill, 6);
        if (entry) {
            svg.appendChild(svgEl("text", { x: 522, y: ry + 11, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 10.2, "text-anchor": "middle", "dominant-baseline": "central" }, `#${entry.iter}`));
            svg.appendChild(svgEl("text", { x: 618, y: ry + 11, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 10.2, "text-anchor": "middle", "dominant-baseline": "central" }, entry.slowText));
            svg.appendChild(svgEl("text", { x: 720, y: ry + 11, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 10.2, "text-anchor": "middle", "dominant-baseline": "central" }, entry.fastText));
            const stColor = entry.status === "CYCLE" ? PALETTE.emerald : entry.status === "NULL" ? PALETTE.crimsonBright : PALETTE.textSubtle;
            svg.appendChild(svgEl("text", { x: 820, y: ry + 11, fill: stColor, "font-family": FONT_MONO, "font-size": 9.8, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, entry.status));
        } else if (r === 0 && hist.length === 0) {
            svg.appendChild(svgEl("text", { x: 679, y: ry + 11, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, "awaiting first step"));
        }
    }

    // 4. Bottom Return Card
    const retCy = retY + 33;
    const retBorder = snap.result === true ? PALETTE.emerald : snap.result === false ? PALETTE.crimson : PALETTE.border;
    drawCard(svg, 32, retY, 856, 66, retBorder, snap.result !== null ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 118, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "dominant-baseline": "central" }, "hasCycle(head)"));

    if (snap.result === true) {
        drawPill(svg, 418, retCy, 142, 36, "true", { fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 18, fontWeight: 700, icon: "check", iconScale: 0.96, strokeWidth: 1.6 });
    } else if (snap.result === false) {
        drawPill(svg, 418, retCy, 142, 36, "false", { fill: PALETTE.crimsonBg, border: PALETTE.crimson, fg: PALETTE.crimsonBright, fontFamily: FONT_MONO, fontSize: 18, fontWeight: 700, icon: "cross", iconScale: 0.92, strokeWidth: 1.6 });
    } else {
        drawPill(svg, 418, retCy, 142, 36, "pending", { fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textSubtle, fontFamily: FONT_MONO, fontSize: 15, fontWeight: 600, strokeWidth: 1.4 });
    }

    svg.appendChild(svgEl("text", { x: 868, y: retCy, fill: snap.returnRightColor, "font-family": FONT_MONO, "font-size": fitFontSize(snap.returnRight, 340, 11.8, 9, true), "text-anchor": "end", "dominant-baseline": "central" }, snap.returnRight));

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
                    host.appendChild(renderCycleSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 141,
    title: "141. Linked List Cycle — Floyd's Tortoise & Hare",
    subtitle: "Advances `slow` by 1 and `fast` by 2 each iteration; a collision proves a cycle in $O(n)$ time and $O(1)$ space.",
    stageOnly: true,
    presets: [
        { name: "Example 1 (Cycle at 1)", input: { values: [3, 2, 0, -4], pos: 1 } },
        { name: "Example 2 (2-Node Cycle)", input: { values: [1, 2], pos: 0 } },
        { name: "No Cycle", input: { values: [1, 2, 3, 4, 5], pos: -1 } },
        { name: "Self-Loop Tail", input: { values: [5, 8, 12, 7], pos: 3 } },
    ],
    fields: [
        { key: "values", label: "values (comma-separated integers)", type: "array", placeholder: "3, 2, 0, -4" },
        { key: "pos", label: "pos (cycle target index, -1 for none)", type: "number", placeholder: "1" },
    ],
    code: [
        "if (!head || !head->next)",
        "    return false;",
        "",
        "ListNode *slow = head;",
        "ListNode *fast = head;",
        "",
        "while (fast && fast->next) {",
        "    fast = fast->next->next;",
        "    slow = slow->next;",
        "",
        "    if (fast == slow)",
        "        return true;",
        "}",
        "",
        "return false;",
    ],
    randomInput() {
        const len = 4 + Math.floor(Math.random() * 6);
        const values = Array.from({ length: len }, () => Math.floor(Math.random() * 41) - 10);
        const hasCycle = Math.random() < 0.7;
        const pos = hasCycle ? Math.floor(Math.random() * len) : -1;
        return { values, pos };
    },
    trace(input) {
        const values = input?.values;
        const pos = input?.pos;

        if (!Array.isArray(values)) {
            throw new Error("values must be an array of integers.");
        }
        if (values.length > 14) {
            throw new Error("Please enter at most 14 nodes for clear visualization.");
        }
        if (!values.every((v) => Number.isInteger(v))) {
            throw new Error("All node values must be integers.");
        }
        if (!Number.isInteger(pos) || pos < -1 || pos >= values.length) {
            throw new Error(`pos must be -1 or an index in [0, ${Math.max(0, values.length - 1)}].`);
        }

        const n = values.length;
        const nextOf = (idx) => {
            if (idx === null || idx < 0 || idx >= n) return null;
            if (idx === n - 1) return pos >= 0 ? pos : null;
            return idx + 1;
        };

        const steps = [];
        const history = [];

        if (n === 0 || nextOf(0) === null) {
            steps.push(
                makeStep("Guard: fewer than two nodes", "if (!head || !head->next) triggers immediately, returning false.", {
                    values, pos, iter: 0,
                    badgeText: "FALSE", badgeTone: "crimson", badgeIcon: "cross",
                    slow: n === 0 ? null : 0, fast: n === 0 ? null : 0, fastOut: false,
                    condExpr: "!head || !head->next", condTone: "crimson", condPillText: "TRUE", condPillTone: "crimson", condPillIcon: "cross",
                    actionText: "List has fewer than 2 nodes -> return false", actionColor: PALETTE.crimsonBright,
                    history: [], result: false,
                    returnRight: "O(1) time  |  O(1) space", returnRightColor: PALETTE.crimsonBright,
                })
            );
            Object.assign(steps.at(-1), { result: false, computationComplete: true, playbackTruncated: false });
            return steps;
        }

        let slow = 0;
        let fast = 0;
        history.push({ iter: 0, slowText: `idx 0 (${values[0]})`, fastText: `idx 0 (${values[0]})`, status: "START" });

        steps.push(
            makeStep("Initialize slow and fast at head", "Both pointers start at index 0. Each iteration moves fast by 2 and slow by 1.", {
                values, pos, iter: 0,
                badgeText: "READY", badgeTone: "neutral", badgeIcon: null,
                slow, fast, fastOut: false,
                condExpr: "while (fast && fast->next)", condTone: "neutral", condPillText: "ENTER", condPillTone: "teal", condPillIcon: "right",
                actionText: "slow = head; fast = head;", actionColor: PALETTE.textMuted,
                history: [...history], result: null,
                returnRight: "O(n) time  |  O(1) space", returnRightColor: PALETTE.textSubtle,
            })
        );

        const maxIter = 80;
        for (let iter = 1; iter <= maxIter; iter += 1) {
            const fastNext = nextOf(fast);
            if (fast === null || fastNext === null) {
                steps.push(
                    makeStep("Loop exits: fast reached end", "Either fast or fast->next is NULL, so the list has no cycle.", {
                        values, pos, iter,
                        badgeText: "NO CYCLE", badgeTone: "crimson", badgeIcon: "cross",
                        slow, fast, fastOut: fast === null,
                        condExpr: "fast && fast->next", condTone: "crimson", condPillText: "FALSE", condPillTone: "crimson", condPillIcon: "cross",
                        actionText: "Reached list terminator -> return false", actionColor: PALETTE.crimsonBright,
                        history: [...history, { iter, slowText: `idx ${slow}`, fastText: fast === null ? "NULL" : `idx ${fast}`, status: "NULL" }],
                        result: false,
                        returnRight: "Terminated cleanly at NULL", returnRightColor: PALETTE.crimsonBright,
                    })
                );
                Object.assign(steps.at(-1), { result: false, computationComplete: true, playbackTruncated: false });
                return steps;
            }

            fast = nextOf(fastNext);
            slow = nextOf(slow);
            const slowStr = slow === null ? "NULL" : `idx ${slow} (${values[slow]})`;
            const fastStr = fast === null ? "NULL" : `idx ${fast} (${values[fast]})`;

            if (fast !== null && fast === slow) {
                history.push({ iter, slowText: slowStr, fastText: fastStr, status: "CYCLE" });
                steps.push(
                    makeStep(`Collision at node[${slow}] (val = ${values[slow]})`, "fast == slow inside the cycle, so hasCycle returns true immediately.", {
                        values, pos, iter,
                        badgeText: "CYCLE FOUND", badgeTone: "emerald", badgeIcon: "check",
                        slow, fast, fastOut: false,
                        condExpr: `fast == slow  (${fast} == ${slow})`, condTone: "emerald", condPillText: "TRUE", condPillTone: "emerald", condPillIcon: "check",
                        actionText: `fast caught slow at node[${slow}] -> return true`, actionColor: PALETTE.emerald,
                        history: [...history], result: true,
                        returnRight: `Met at node[${slow}] after ${iter} ${iter === 1 ? "iteration" : "iterations"}`, returnRightColor: PALETTE.emerald,
                    })
                );
                Object.assign(steps.at(-1), { result: true, computationComplete: true, playbackTruncated: false });
                return steps;
            }

            history.push({ iter, slowText: slowStr, fastText: fastStr, status: fast === null ? "NULL" : "MOVE" });
            steps.push(
                makeStep(`Iteration ${iter}: slow -> ${slow}, fast -> ${fast === null ? "NULL" : fast}`, `Moved fast by 2 and slow by 1. ${fast === null ? "fast is now NULL." : "Pointers are at distinct nodes."}`, {
                    values, pos, iter,
                    badgeText: `ITER ${iter}`, badgeTone: "brass", badgeIcon: "right",
                    slow, fast, fastOut: fast === null,
                    condExpr: `fast == slow  (${fast === null ? "NULL" : fast} != ${slow})`, condTone: "neutral", condPillText: "DIFF", condPillTone: "teal", condPillIcon: null,
                    actionText: fast === null ? "fast became NULL; loop check fails next" : "fast = fast->next->next; slow = slow->next;", actionColor: fast === null ? PALETTE.crimsonBright : PALETTE.brassBright,
                    history: [...history], result: null,
                    returnRight: `slow=${slow}  |  fast=${fast === null ? "NULL" : fast}`, returnRightColor: PALETTE.textSubtle,
                })
            );
        }

        Object.assign(steps.at(-1), { result: false, computationComplete: false, playbackTruncated: true });
        return steps;
    },
};
