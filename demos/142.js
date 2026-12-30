/**
 * Interactive obsidian atelier SVG visualization for LeetCode #142: Linked List Cycle II.
 * Grounded strictly in `0/142. Linked List Cycle II.md`:
 *   - Phase 1: fast (+2) and slow (+1) until slow == fast (or NULL).
 *   - Phase 2: slow = head; while (slow != fast) { slow = slow->next; fast = fast->next; }
 *   - return slow; (or NULL if no cycle)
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
    const y0 = cardY + 76;
    const nodes = Array.from({ length: n }, (_, i) => {
        const x = startX + i * (nodeW + gap);
        return { x, y: y0, w: nodeW, h: nodeH, cx: x + nodeW / 2, cy: y0 + nodeH / 2 };
    });
    return { nodes };
}

function renderDetectCycleSvg(snap) {
    const { values, pos } = snap;
    const n = values.length;
    const hasBackEdge = pos >= 0 && pos < n;

    const listCardY = 58;
    const listCardH = hasBackEdge ? 214 : 172;
    const midY = listCardY + listCardH + 14;
    const midH = 172;
    const retY = midY + midH + 14;
    const totalH = retY + 66 + 22;

    const svg = createAtelierCanvas(920, totalH, `Linked List Cycle II state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "142. Linked List Cycle II",
        subtitle: `|  pos = ${pos}  |  Two-Phase Floyd Entry Finder`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 1. Top Card: Linked List Stage
    drawCard(svg, 32, listCardY, 856, listCardH);
    const phaseLabel = snap.phase === 2 ? "PHASE 2: LOCATE ENTRY (1x vs 1x)" : snap.phase === 1 ? "PHASE 1: DETECT CYCLE (2x vs 1x)" : "DONE";
    const phaseColor = snap.phase === 2 ? PALETTE.indigo : snap.phase === 1 ? PALETTE.brassBright : snap.entryNode !== null ? PALETTE.emerald : PALETTE.crimsonBright;
    const phaseBg = snap.phase === 2 ? PALETTE.indigoBg : snap.phase === 1 ? PALETTE.brassBg : snap.entryNode !== null ? PALETTE.emeraldBg : PALETTE.crimsonBg;
    drawPill(svg, 174, listCardY + 19, 246, 23, phaseLabel, {
        fill: phaseBg,
        border: phaseColor,
        fg: phaseColor,
        fontFamily: FONT_UI,
        fontSize: 10.2,
        fontWeight: 700,
        letterSpacing: "0.04em",
    });

    if (snap.meetNode !== null) {
        const meetTxt = `meet = node[${snap.meetNode}]`;
        drawPill(svg, 788, listCardY + 19, Math.max(122, Math.ceil(estTextWidth(meetTxt, 10.8, true) + 22)), 23, meetTxt, {
            fill: PALETTE.indigoBg,
            border: PALETTE.indigo,
            fg: PALETTE.indigo,
            fontFamily: FONT_MONO,
            fontSize: 10.8,
            fontWeight: 700,
        });
    } else {
        const cycleTxt = hasBackEdge ? `tail->next = node[${pos}]` : "tail->next = NULL";
        drawPill(svg, 786, listCardY + 19, Math.max(132, Math.ceil(estTextWidth(cycleTxt, 10.8, true) + 22)), 23, cycleTxt, {
            fill: hasBackEdge ? PALETTE.brassBg : PALETTE.cardInner,
            border: hasBackEdge ? PALETTE.brass : PALETTE.borderStrong,
            fg: hasBackEdge ? PALETTE.brassBright : PALETTE.textMuted,
            fontFamily: FONT_MONO,
            fontSize: 10.8,
            fontWeight: 600,
        });
    }

    if (n === 0) {
        svg.appendChild(svgEl("text", { x: 460, y: listCardY + listCardH / 2 + 8, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 15, "text-anchor": "middle", "dominant-baseline": "central" }, "head = NULL  (empty list)"));
    } else {
        const { nodes } = computeNodeLayout(n, listCardY);

        for (let i = 0; i < n - 1; i += 1) {
            const a = nodes[i];
            const b = nodes[i + 1];
            const inCycle = hasBackEdge && i >= pos;
            const arrowColor = snap.entryNode !== null && inCycle ? PALETTE.emerald : inCycle ? PALETTE.brass : PALETTE.borderStrong;
            drawArrowSegment(svg, [a.x + a.w + 2, a.cy], [b.x - 2, b.cy], arrowColor, { width: inCycle ? 2.1 : 1.7, headLen: 7, headHalfW: 3.9 });
        }

        if (!hasBackEdge) {
            const last = nodes[n - 1];
            if (last.x + last.w + 54 < 874) {
                drawArrowSegment(svg, [last.x + last.w + 2, last.cy], [last.x + last.w + 26, last.cy], PALETTE.textSubtle, { width: 1.6, headLen: 6.5, headHalfW: 3.6, dashed: "4 3" });
                svg.appendChild(svgEl("text", { x: last.x + last.w + 32, y: last.cy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "font-weight": 600, "dominant-baseline": "central" }, "NULL"));
            }
        }

        if (hasBackEdge) {
            const tail = nodes[n - 1];
            const target = nodes[pos];
            const isFound = snap.entryNode !== null;
            const arcColor = isFound ? PALETTE.emerald : PALETTE.brass;
            const glowColor = isFound ? PALETTE.emeraldGlow : PALETTE.brassGlow;
            const isSelfLoop = pos === n - 1;
            let lblX;
            let lblY;

            if (isSelfLoop) {
                const x1 = tail.cx + tail.w * 0.24;
                const x2 = tail.cx - tail.w * 0.24;
                const yb = tail.y + tail.h + 2;
                const yCtrl = yb + 56;
                const d = `M ${x1} ${yb} C ${x1 + 36} ${yCtrl}, ${x2 - 36} ${yCtrl}, ${x2} ${yb + 2}`;
                svg.appendChild(svgEl("path", { d, fill: "none", stroke: glowColor, "stroke-width": 6, "stroke-linecap": "round" }));
                svg.appendChild(svgEl("path", { d, fill: "none", stroke: arcColor, "stroke-width": 2.3, "stroke-linecap": "round" }));
                drawArrowhead(svg, [x2 - 6, yb + 18], [x2, yb + 2], arcColor, 8, 4.4);
                lblX = tail.cx;
                lblY = yb + 49;
            } else {
                const p0 = [tail.cx, tail.y + tail.h + 2];
                const p2 = [target.cx, target.y + target.h + 2];
                const depth = Math.min(64, 36 + (n - 1 - pos) * 5);
                const cY = tail.y + tail.h + depth;
                const d = `M ${p0[0]} ${p0[1]} C ${p0[0]} ${cY}, ${p2[0]} ${cY}, ${p2[0]} ${p2[1]}`;
                svg.appendChild(svgEl("path", { d, fill: "none", stroke: glowColor, "stroke-width": 6.5, "stroke-linecap": "round" }));
                svg.appendChild(svgEl("path", { d, fill: "none", stroke: arcColor, "stroke-width": 2.4, "stroke-linecap": "round" }));
                drawArrowhead(svg, [p2[0], p2[1] + 16], p2, arcColor, 8.5, 4.6);
                lblX = (p0[0] + p2[0]) / 2;
                lblY = tail.y + tail.h + depth * 0.78 + 8;
            }

            const arcLbl = isSelfLoop ? "self-loop" : `entry idx ${pos}`;
            drawPill(svg, lblX, lblY, Math.max(94, Math.ceil(estTextWidth(arcLbl, 10, true) + 20)), 20, arcLbl, {
                fill: isFound ? PALETTE.emeraldBg : PALETTE.brassBg,
                border: arcColor,
                fg: isFound ? PALETTE.emerald : PALETTE.brassBright,
                fontFamily: FONT_MONO,
                fontSize: 10,
                fontWeight: 700,
            });
        }

        for (let i = 0; i < n; i += 1) {
            const nd = nodes[i];
            const isSlow = snap.slow === i;
            const isFast = snap.fast === i;
            const isEntry = snap.entryNode === i;
            const isMeet = snap.meetNode === i && !isEntry;
            const inCycle = hasBackEdge && i >= pos;

            let fill = PALETTE.cardInner;
            let border = inCycle ? PALETTE.brass : PALETTE.borderStrong;
            let fg = PALETTE.text;
            let bw = 1.4;

            if (isEntry) {
                svg.appendChild(svgEl("rect", { x: nd.x - 5, y: nd.y - 5, width: nd.w + 10, height: nd.h + 10, rx: 14, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 5 }));
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 2.5;
            } else if (isSlow && isFast) {
                svg.appendChild(svgEl("rect", { x: nd.x - 4.5, y: nd.y - 4.5, width: nd.w + 9, height: nd.h + 9, rx: 13, fill: "none", stroke: PALETTE.indigoGlow, "stroke-width": 4.5 }));
                fill = PALETTE.indigoBg;
                border = PALETTE.indigo;
                fg = PALETTE.indigo;
                bw = 2.3;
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
            svg.appendChild(svgEl("text", { x: nd.cx, y: nd.cy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(valStr, nd.w - 10, 17, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, valStr));

            if (isMeet) {
                svg.appendChild(svgEl("circle", { cx: nd.x + nd.w - 7, cy: nd.y + 7, r: 3.4, fill: PALETTE.indigo }));
            }

            svg.appendChild(svgEl("text", { x: nd.cx, y: nd.y + nd.h + 13, fill: isEntry ? PALETTE.emerald : inCycle ? PALETTE.brass : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" }, `${i}`));
        }

        // Pointer pills above nodes
        if (snap.slow !== null && snap.fast !== null && snap.slow === snap.fast && snap.slow < n) {
            const nd = nodes[snap.slow];
            const isEntry = snap.entryNode === snap.slow;
            const pillLbl = isEntry ? "ENTRY (s==f)" : "slow == fast";
            drawPill(svg, nd.cx, nd.y - 25, isEntry ? 98 : 88, 20, pillLbl, {
                fill: isEntry ? PALETTE.emeraldBg : PALETTE.indigoBg,
                border: isEntry ? PALETTE.emerald : PALETTE.indigo,
                fg: isEntry ? PALETTE.emerald : PALETTE.indigo,
                fontFamily: FONT_MONO,
                fontSize: 9.8,
                fontWeight: 700,
                icon: isEntry ? "check" : null,
                iconScale: 0.72,
            });
            drawVectorIcon(svg, nd.cx, nd.y - 7, "down", isEntry ? PALETTE.emerald : PALETTE.indigo, 0.78);
        } else {
            if (snap.slow !== null && snap.slow < n) {
                const nd = nodes[snap.slow];
                drawPill(svg, nd.cx, nd.y - 24, 52, 19, "slow", {
                    fill: PALETTE.tealBg, border: PALETTE.teal, fg: PALETTE.tealBright, fontFamily: FONT_MONO, fontSize: 10, fontWeight: 700,
                });
                drawVectorIcon(svg, nd.cx, nd.y - 7, "down", PALETTE.teal, 0.74);
            }
            if (snap.fast !== null && snap.fast < n) {
                const nd = nodes[snap.fast];
                drawPill(svg, nd.cx, nd.y - 24, 52, 19, "fast", {
                    fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 10, fontWeight: 700,
                });
                drawVectorIcon(svg, nd.cx, nd.y - 7, "down", PALETTE.brass, 0.74);
            }
        }
    }

    // 2. Middle Left Card: Pointer State & Check
    drawCard(svg, 32, midY, 418, midH, snap.entryNode !== null ? PALETTE.emerald : snap.noCycle ? PALETTE.crimson : PALETTE.border, snap.phase === 0 ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "POINTER STATE & CHECK"));

    const slowSpeed = snap.phase === 2 ? "+1 / iter" : "+1 / iter";
    const fastSpeed = snap.phase === 2 ? "+1 / iter" : "+2 / iter";
    const slowLbl = snap.slow === null ? "NULL" : `node[${snap.slow}] = ${values[snap.slow]}`;
    const fastLbl = snap.fast === null ? "NULL" : `node[${snap.fast}] = ${values[snap.fast]}`;

    drawCard(svg, 50, midY + 38, 184, 44, PALETTE.teal, 1.3, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: 64, y: midY + 51, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 9.8, "font-weight": 700, "dominant-baseline": "central" }, `slow (${slowSpeed})`));
    svg.appendChild(svgEl("text", { x: 64, y: midY + 68, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(slowLbl, 158, 12.2, 9.5, true), "font-weight": 700, "dominant-baseline": "central" }, slowLbl));

    drawCard(svg, 248, midY + 38, 184, 44, PALETTE.brass, 1.3, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: 262, y: midY + 51, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 9.8, "font-weight": 700, "dominant-baseline": "central" }, `fast (${fastSpeed})`));
    svg.appendChild(svgEl("text", { x: 262, y: midY + 68, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(fastLbl, 158, 12.2, 9.5, true), "font-weight": 700, "dominant-baseline": "central" }, fastLbl));

    const condBorder = snap.condTone === "emerald" ? PALETTE.emerald : snap.condTone === "crimson" ? PALETTE.crimson : snap.condTone === "indigo" ? PALETTE.indigo : PALETTE.border;
    const condBg = snap.condTone === "emerald" ? PALETTE.emeraldBg : snap.condTone === "crimson" ? PALETTE.crimsonBg : snap.condTone === "indigo" ? PALETTE.indigoBg : PALETTE.cardInner;
    drawCard(svg, 50, midY + 94, 382, 36, condBorder, 1.4, condBg, 8);
    svg.appendChild(svgEl("text", { x: 64, y: midY + 112, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(snap.condExpr, 246, 11.8, 9.0, true), "dominant-baseline": "central" }, snap.condExpr));
    const cpTone = TONES[snap.condPillTone] || TONES.neutral;
    drawPill(svg, 376, midY + 112, 96, 22, snap.condPillText, {
        fill: cpTone.fill, border: cpTone.border, fg: cpTone.fg, fontFamily: FONT_UI, fontSize: 10, icon: snap.condPillIcon, iconScale: 0.78,
    });

    svg.appendChild(svgEl("text", { x: 52, y: midY + 150, fill: snap.actionColor, "font-family": FONT_MONO, "font-size": fitFontSize(snap.actionText, 378, 11, 8.8, true), "dominant-baseline": "central" }, snap.actionText));

    // 3. Middle Right Card: Floyd Distance Invariant
    drawCard(svg, 470, midY, 418, midH);
    svg.appendChild(svgEl("text", { x: 490, y: midY + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "FLOYD INVARIANT"));
    drawPill(svg, 822, midY + 19, 102, 22, `step = ${snap.stepNum}`, {
        fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 10.2,
    });

    if (hasBackEdge) {
        const a = pos;
        const L = n - pos;
        const formulaY = midY + 46;
        drawCard(svg, 488, formulaY, 382, 46, PALETTE.borderStrong, 1.2, PALETTE.cardInner, 8);
        svg.appendChild(svgEl("text", { x: 679, y: formulaY + 15, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 11.2, "text-anchor": "middle", "dominant-baseline": "central" }, "a = (k - 1)L + c   =>   dist(head, entry) == dist(meet, entry)"));
        const valsTxt = `a = ${a}  |  L = ${L}${snap.meetNode !== null ? `  |  b = ${(snap.meetNode - pos + L) % L}  |  c = ${(L - ((snap.meetNode - pos + L) % L)) % L}` : ""}`;
        svg.appendChild(svgEl("text", { x: 679, y: formulaY + 34, fill: snap.meetNode !== null ? PALETTE.indigo : PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 11, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, valsTxt));
    } else {
        drawCard(svg, 488, midY + 46, 382, 46, PALETTE.border, 1.2, PALETTE.cardInner, 8);
        svg.appendChild(svgEl("text", { x: 679, y: midY + 69, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.2, "text-anchor": "middle", "dominant-baseline": "central" }, "No back-edge: fast reaches NULL in Phase 1"));
    }

    const hist = snap.history.slice(-2);
    for (let r = 0; r < 2; r += 1) {
        const ry = midY + 106 + r * 28;
        const entry = hist[r];
        drawCard(svg, 488, ry, 382, 24, entry ? (entry.tone === "emerald" ? PALETTE.emerald : entry.tone === "indigo" ? PALETTE.indigo : entry.tone === "crimson" ? PALETTE.crimson : PALETTE.borderStrong) : PALETTE.border, 1.1, PALETTE.cardInner, 6);
        if (entry) {
            svg.appendChild(svgEl("text", { x: 504, y: ry + 12, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 10.2, "dominant-baseline": "central" }, entry.label));
            svg.appendChild(svgEl("text", { x: 854, y: ry + 12, fill: entry.fg, "font-family": FONT_MONO, "font-size": 10.2, "font-weight": 700, "text-anchor": "end", "dominant-baseline": "central" }, entry.val));
        }
    }

    // 4. Bottom Return Card
    const retCy = retY + 33;
    const retBorder = snap.entryNode !== null ? PALETTE.emerald : snap.noCycle ? PALETTE.crimson : PALETTE.border;
    drawCard(svg, 32, retY, 856, 66, retBorder, snap.phase === 0 ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 118, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.2, "dominant-baseline": "central" }, "detectCycle(head)"));

    if (snap.entryNode !== null) {
        const resTxt = `node[${snap.entryNode}] (${values[snap.entryNode]})`;
        drawPill(svg, 434, retCy, Math.max(170, Math.ceil(estTextWidth(resTxt, 14.5, true) + 36)), 36, resTxt, {
            fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 14.5, fontWeight: 700, icon: "check", iconScale: 0.92, strokeWidth: 1.6,
        });
    } else if (snap.noCycle) {
        drawPill(svg, 434, retCy, 132, 36, "NULL", {
            fill: PALETTE.crimsonBg, border: PALETTE.crimson, fg: PALETTE.crimsonBright, fontFamily: FONT_MONO, fontSize: 17, fontWeight: 700, icon: "cross", iconScale: 0.9, strokeWidth: 1.6,
        });
    } else {
        drawPill(svg, 434, retCy, 142, 36, "searching", {
            fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textSubtle, fontFamily: FONT_MONO, fontSize: 14, fontWeight: 600, strokeWidth: 1.4,
        });
    }

    svg.appendChild(svgEl("text", { x: 868, y: retCy, fill: snap.returnRightColor, "font-family": FONT_MONO, "font-size": fitFontSize(snap.returnRight, 310, 11.4, 8.8, true), "text-anchor": "end", "dominant-baseline": "central" }, snap.returnRight));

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
                    host.appendChild(renderDetectCycleSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 142,
    title: "142. Linked List Cycle II — Two-Phase Floyd Entry Finder",
    subtitle: "Phase 1 detects the collision (`slow == fast`); Phase 2 resets `slow = head` and advances both by 1 to meet at the cycle entry.",
    stageOnly: true,
    presets: [
        { name: "Example 1 (Entry at 1)", input: { values: [3, 2, 0, -4], pos: 1 } },
        { name: "Long Tail Entry", input: { values: [1, 2, 3, 4, 5, 6], pos: 2 } },
        { name: "Full Cycle (Entry at 0)", input: { values: [10, 20, 30, 40], pos: 0 } },
        { name: "No Cycle", input: { values: [4, 7, 1, 9], pos: -1 } },
    ],
    fields: [
        { key: "values", label: "values (comma-separated integers)", type: "array", placeholder: "3, 2, 0, -4" },
        { key: "pos", label: "pos (cycle target index, -1 for none)", type: "number", placeholder: "1" },
    ],
    code: [
        "if (!head || !head->next)",
        "    return NULL;",
        "",
        "ListNode *slow = head;",
        "ListNode *fast = head;",
        "",
        "while (fast && fast->next) {",
        "    fast = fast->next->next;",
        "    slow = slow->next;",
        "",
        "    if (slow == fast) {",
        "        slow = head;",
        "        while (slow != fast) {",
        "            slow = slow->next;",
        "            fast = fast->next;",
        "        }",
        "",
        "        return slow;",
        "    }",
        "}",
        "",
        "return NULL;",
    ],
    randomInput() {
        const len = 4 + Math.floor(Math.random() * 6);
        const values = Array.from({ length: len }, () => Math.floor(Math.random() * 41) - 10);
        const pos = Math.random() < 0.78 ? Math.floor(Math.random() * len) : -1;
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
        let stepNum = 0;

        if (n === 0 || nextOf(0) === null) {
            steps.push(
                makeStep("Guard: fewer than two nodes", "if (!head || !head->next) returns NULL immediately.", {
                    values, pos, phase: 0, stepNum: 0,
                    badgeText: "NULL", badgeTone: "crimson", badgeIcon: "cross",
                    slow: n === 0 ? null : 0, fast: n === 0 ? null : 0, meetNode: null, entryNode: null, noCycle: true,
                    condExpr: "!head || !head->next", condTone: "crimson", condPillText: "TRUE", condPillTone: "crimson", condPillIcon: "cross",
                    actionText: "List has fewer than 2 nodes -> return NULL", actionColor: PALETTE.crimsonBright,
                    history: [{ label: "Guard", val: "return NULL", tone: "crimson", fg: PALETTE.crimsonBright }],
                    returnRight: "O(1) time  |  O(1) space", returnRightColor: PALETTE.crimsonBright,
                })
            );
            Object.assign(steps.at(-1), { result: -1, computationComplete: true, playbackTruncated: false });
            return steps;
        }

        let slow = 0;
        let fast = 0;
        steps.push(
            makeStep("Initialize Phase 1 at head", "Start both slow and fast at node[0]. Advance fast by 2 and slow by 1 until collision.", {
                values, pos, phase: 1, stepNum,
                badgeText: "PHASE 1", badgeTone: "brass", badgeIcon: null,
                slow, fast, meetNode: null, entryNode: null, noCycle: false,
                condExpr: "while (fast && fast->next)", condTone: "neutral", condPillText: "READY", condPillTone: "neutral", condPillIcon: null,
                actionText: "slow = head; fast = head;", actionColor: PALETTE.textMuted,
                history: [{ label: "Init", val: "slow=0, fast=0", tone: "neutral", fg: PALETTE.textMuted }],
                returnRight: "O(n) time  |  O(1) space", returnRightColor: PALETTE.textSubtle,
            })
        );

        let meetNode = null;
        for (let iter = 1; iter <= 60; iter += 1) {
            stepNum += 1;
            const fastNext = nextOf(fast);
            if (fast === null || fastNext === null) {
                history.push({ label: `P1 #${iter}`, val: "fast reached NULL", tone: "crimson", fg: PALETTE.crimsonBright });
                steps.push(
                    makeStep("No cycle detected: return NULL", "fast or fast->next is NULL, so Phase 2 is never entered.", {
                        values, pos, phase: 0, stepNum,
                        badgeText: "NO CYCLE", badgeTone: "crimson", badgeIcon: "cross",
                        slow, fast, meetNode: null, entryNode: null, noCycle: true,
                        condExpr: "fast && fast->next", condTone: "crimson", condPillText: "FALSE", condPillTone: "crimson", condPillIcon: "cross",
                        actionText: "Loop exited -> return NULL", actionColor: PALETTE.crimsonBright,
                        history: [...history],
                        returnRight: "No cycle exists", returnRightColor: PALETTE.crimsonBright,
                    })
                );
                Object.assign(steps.at(-1), { result: -1, computationComplete: true, playbackTruncated: false });
                return steps;
            }

            fast = nextOf(fastNext);
            slow = nextOf(slow);

            if (fast !== null && fast === slow) {
                meetNode = slow;
                history.push({ label: `P1 #${iter}`, val: `collision at node[${meetNode}]`, tone: "indigo", fg: PALETTE.indigo });
                steps.push(
                    makeStep(`Phase 1 collision at node[${meetNode}]`, "slow == fast! Now reset slow = head to begin Phase 2.", {
                        values, pos, phase: 1, stepNum,
                        badgeText: "COLLISION", badgeTone: "indigo", badgeIcon: "check",
                        slow, fast, meetNode, entryNode: null, noCycle: false,
                        condExpr: `slow == fast  (${slow} == ${fast})`, condTone: "indigo", condPillText: "HIT", condPillTone: "indigo", condPillIcon: "check",
                        actionText: "Next: reset slow = head (Phase 2)", actionColor: PALETTE.indigo,
                        history: [...history],
                        returnRight: `Phase 1 met at idx ${meetNode}`, returnRightColor: PALETTE.indigo,
                    })
                );
                break;
            }

            history.push({ label: `P1 #${iter}`, val: `slow=${slow}, fast=${fast === null ? "NULL" : fast}`, tone: "neutral", fg: PALETTE.brassBright });
            steps.push(
                makeStep(`Phase 1 step ${iter}: slow=${slow}, fast=${fast === null ? "NULL" : fast}`, "Advance fast by 2 and slow by 1 looking for collision.", {
                    values, pos, phase: 1, stepNum,
                    badgeText: `P1 #${iter}`, badgeTone: "brass", badgeIcon: "right",
                    slow, fast, meetNode: null, entryNode: null, noCycle: false,
                    condExpr: `slow == fast  (${slow} != ${fast === null ? "NULL" : fast})`, condTone: "neutral", condPillText: "DIFF", condPillTone: "teal", condPillIcon: null,
                    actionText: "fast = fast->next->next; slow = slow->next;", actionColor: PALETTE.brassBright,
                    history: [...history],
                    returnRight: `Searching in Phase 1`, returnRightColor: PALETTE.textSubtle,
                })
            );
        }

        if (meetNode === null) {
            Object.assign(steps.at(-1), { result: -1, computationComplete: false, playbackTruncated: true });
            return steps;
        }

        // Phase 2: reset slow = head
        slow = 0;
        stepNum += 1;
        history.push({ label: "P2 reset", val: `slow=0, fast=${fast}`, tone: "indigo", fg: PALETTE.indigo });
        steps.push(
            makeStep("Phase 2: reset slow = head", "Both pointers now advance 1 step at a time. Distance to entry is equal from head and from meet.", {
                values, pos, phase: 2, stepNum,
                badgeText: "PHASE 2", badgeTone: "indigo", badgeIcon: "right",
                slow, fast, meetNode, entryNode: null, noCycle: false,
                condExpr: `slow != fast  (${slow} ${slow !== fast ? "!=" : "=="} ${fast})`, condTone: "indigo", condPillText: slow === fast ? "MATCH" : "LOOP", condPillTone: slow === fast ? "emerald" : "indigo", condPillIcon: slow === fast ? "check" : null,
                actionText: "slow = head; (keep fast at collision node)", actionColor: PALETTE.indigo,
                history: [...history],
                returnRight: `Entry distance a = ${pos}`, returnRightColor: PALETTE.indigo,
            })
        );

        let p2Iter = 0;
        while (slow !== fast && p2Iter < 60) {
            p2Iter += 1;
            stepNum += 1;
            slow = nextOf(slow);
            fast = nextOf(fast);
            history.push({ label: `P2 #${p2Iter}`, val: `slow=${slow}, fast=${fast}`, tone: slow === fast ? "emerald" : "indigo", fg: slow === fast ? PALETTE.emerald : PALETTE.tealBright });
            if (slow !== fast) {
                steps.push(
                    makeStep(`Phase 2 step ${p2Iter}: slow=${slow}, fast=${fast}`, "Both advance by 1 step toward the cycle entrance.", {
                        values, pos, phase: 2, stepNum,
                        badgeText: `P2 #${p2Iter}`, badgeTone: "indigo", badgeIcon: "right",
                        slow, fast, meetNode, entryNode: null, noCycle: false,
                        condExpr: `slow != fast  (${slow} != ${fast})`, condTone: "indigo", condPillText: "MOVE", condPillTone: "teal", condPillIcon: null,
                        actionText: "slow = slow->next; fast = fast->next;", actionColor: PALETTE.tealBright,
                        history: [...history],
                        returnRight: `${pos - p2Iter} step(s) to entry`, returnRightColor: PALETTE.indigo,
                    })
                );
            }
        }

        stepNum += 1;
        steps.push(
            makeStep(`Entry found: node[${slow}] (val = ${values[slow]})`, "slow == fast at the exact node where the cycle begins. Return slow.", {
                values, pos, phase: 0, stepNum,
                badgeText: "ENTRY FOUND", badgeTone: "emerald", badgeIcon: "check",
                slow, fast, meetNode, entryNode: slow, noCycle: false,
                condExpr: `slow == fast  (${slow} == ${fast})`, condTone: "emerald", condPillText: "FOUND", condPillTone: "emerald", condPillIcon: "check",
                actionText: `return slow  (node[${slow}], val = ${values[slow]})`, actionColor: PALETTE.emerald,
                history: [...history],
                returnRight: `Phase 2 took ${p2Iter} ${p2Iter === 1 ? "step" : "steps"}`, returnRightColor: PALETTE.emerald,
            })
        );

        Object.assign(steps.at(-1), { result: slow, computationComplete: slow === fast, playbackTruncated: slow !== fast });
        return steps;
    },
};
