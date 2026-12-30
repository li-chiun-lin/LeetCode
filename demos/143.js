/**
 * Interactive obsidian atelier SVG visualization for LeetCode #143: Reorder List.
 * Grounded strictly in `0/143. Reorder List.md`:
 *   - Phase 1: fast (+2) and mid (+1) to find midpoint.
 *   - Phase 2: reverse suffix starting at curr = mid->next using second, curr, nextNode; set mid->next = NULL.
 *   - Phase 3: interleave first (head) and second using nextSecond.
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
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

function traverseChain(head, nextArr, limit = 16) {
    const out = [];
    const seen = new Set();
    let cur = head;
    while (cur !== null && cur !== undefined && !seen.has(cur) && out.length < limit) {
        seen.add(cur);
        out.push(cur);
        cur = nextArr[cur];
    }
    return out;
}

function drawChainRow(svg, ids, values, y, opts = {}) {
    const {
        label = "",
        labelColor = PALETTE.textMuted,
        highlight = {},
        arrowColor = PALETTE.borderStrong,
        endLabel = "NULL",
        nodeW = 68,
        nodeH = 44,
        gap = 30,
        startX = null,
    } = opts;

    const coords = new Map();
    const count = ids.length;
    const xBase = startX !== null ? startX : Math.max(122, (920 - (count * nodeW + Math.max(0, count - 1) * gap)) / 2);

    if (label) {
        svg.appendChild(
            svgEl("text", { x: 52, y: y + nodeH / 2, fill: labelColor, "font-family": FONT_MONO, "font-size": 11.5, "font-weight": 700, "dominant-baseline": "central" }, label)
        );
    }

    if (count === 0) {
        svg.appendChild(
            svgEl("text", { x: xBase + 20, y: y + nodeH / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "dominant-baseline": "central" }, "NULL")
        );
        return coords;
    }

    for (let i = 0; i < count; i += 1) {
        const id = ids[i];
        const x = xBase + i * (nodeW + gap);
        const cx = x + nodeW / 2;
        const cy = y + nodeH / 2;
        coords.set(id, { x, y, w: nodeW, h: nodeH, cx, cy });

        if (i < count - 1) {
            drawArrowSegment(svg, [x + nodeW + 2, cy], [x + nodeW + gap - 2, cy], arrowColor, { width: 1.8, headLen: 6.8, headHalfW: 3.7 });
        } else if (endLabel) {
            const ex = Math.min(846, x + nodeW + 24);
            if (ex > x + nodeW + 10) {
                drawArrowSegment(svg, [x + nodeW + 2, cy], [ex, cy], PALETTE.textSubtle, { width: 1.4, headLen: 6, headHalfW: 3.2, dashed: "4 3" });
                svg.appendChild(svgEl("text", { x: ex + 6, y: cy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.2, "dominant-baseline": "central" }, endLabel));
            }
        }

        const st = highlight[id] || null;
        const fill = st ? st.fill : PALETTE.cardInner;
        const border = st ? st.border : PALETTE.borderStrong;
        const fg = st ? st.fg : PALETTE.text;
        const bw = st ? 2.1 : 1.4;

        if (st && st.glow) {
            svg.appendChild(svgEl("rect", { x: x - 3.5, y: y - 3.5, width: nodeW + 7, height: nodeH + 7, rx: 12, fill: "none", stroke: st.glow, "stroke-width": 3.5 }));
        }
        svg.appendChild(svgEl("rect", { x, y, width: nodeW, height: nodeH, rx: 9, fill, stroke: border, "stroke-width": bw }));

        const valStr = String(values[id]);
        svg.appendChild(
            svgEl("text", { x: cx, y: cy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(valStr, nodeW - 10, 16, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, valStr)
        );

        // Original index badge
        svg.appendChild(
            svgEl("text", { x: x + 7, y: y + 9, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 8.4, "dominant-baseline": "central" }, `L${id}`)
        );
    }

    return coords;
}

function drawPointerBadge(svg, coord, text, color, bg, above = true, offset = 0) {
    if (!coord) return;
    const w = Math.max(46, Math.ceil(estTextWidth(text, 9.5, true) + 16));
    const py = above ? coord.y - 20 - offset : coord.y + coord.h + 20 + offset;
    drawPill(svg, coord.cx, py, w, 17, text, {
        fill: bg,
        border: color,
        fg: color,
        fontFamily: FONT_MONO,
        fontSize: 9.5,
        fontWeight: 700,
    });
    if (above && offset === 0) {
        drawVectorIcon(svg, coord.cx, coord.y - 6.5, "down", color, 0.68);
    }
}

function renderReorderSvg(snap) {
    const { values, nextArr, phase, ptrs } = snap;
    const n = values.length;
    const twoRowMode = phase === 2 || phase === 3;
    const listCardY = 58;
    const listCardH = twoRowMode ? 242 : 168;
    const midY = listCardY + listCardH + 14;
    const midH = 140;
    const retY = midY + midH + 14;
    const totalH = retY + 64 + 22;

    const svg = createAtelierCanvas(920, totalH, `Reorder List state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "143. Reorder List",
        subtitle: `|  n = ${n}  |  Find Mid  ->  Reverse  ->  Interleave`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Top Card: List stage
    drawCard(svg, 32, listCardY, 856, listCardH);

    // Phase progress pills inside card header
    const phases = [
        { num: 1, lbl: "1. Find Mid" },
        { num: 2, lbl: "2. Reverse" },
        { num: 3, lbl: "3. Interleave" },
    ];
    phases.forEach((p, idx) => {
        const px = 114 + idx * 124;
        const isAct = phase === p.num;
        const isDone = phase === 4 || (phase > p.num);
        drawPill(svg, px, listCardY + 19, 108, 22, p.lbl, {
            fill: isDone ? PALETTE.emeraldBg : isAct ? PALETTE.brassBg : PALETTE.cardInner,
            border: isDone ? PALETTE.emerald : isAct ? PALETTE.brass : PALETTE.border,
            fg: isDone ? PALETTE.emerald : isAct ? PALETTE.brassBright : PALETTE.textSubtle,
            fontFamily: FONT_UI,
            fontSize: 10,
            fontWeight: 700,
            icon: isDone ? "check" : null,
            iconScale: 0.72,
        });
    });

    const nodeW = Math.min(72, Math.max(46, Math.floor((700 - (n - 1) * 20) / Math.max(1, n))));
    const gap = Math.min(30, Math.max(16, Math.floor((740 - n * nodeW) / Math.max(1, n - 1))));

    const hl = {};
    if (ptrs.mid !== null && ptrs.mid !== undefined) hl[ptrs.mid] = { fill: PALETTE.tealBg, border: PALETTE.teal, fg: PALETTE.tealBright, glow: PALETTE.tealGlow };
    if (ptrs.fast !== null && ptrs.fast !== undefined) hl[ptrs.fast] = { fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, glow: PALETTE.brassGlow };
    if (ptrs.second !== null && ptrs.second !== undefined) hl[ptrs.second] = { fill: PALETTE.indigoBg, border: PALETTE.indigo, fg: PALETTE.indigo, glow: PALETTE.indigoGlow };
    if (ptrs.curr !== null && ptrs.curr !== undefined) hl[ptrs.curr] = { fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, glow: PALETTE.brassGlow };
    if (ptrs.first !== null && ptrs.first !== undefined) hl[ptrs.first] = { fill: PALETTE.tealBg, border: PALETTE.teal, fg: PALETTE.tealBright, glow: PALETTE.tealGlow };
    if (phase === 4) {
        for (let i = 0; i < n; i += 1) {
            hl[i] = { fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, glow: i === 0 ? PALETTE.emeraldGlow : null };
        }
    }

    if (!twoRowMode) {
        const chain = traverseChain(0, nextArr, n + 2);
        const coords = drawChainRow(svg, chain, values, listCardY + 78, {
            label: "head",
            labelColor: PALETTE.text,
            highlight: hl,
            arrowColor: phase === 4 ? PALETTE.emerald : PALETTE.borderStrong,
            nodeW,
            nodeH: 48,
            gap,
        });
        if (phase === 1) {
            if (ptrs.mid !== null && ptrs.fast === ptrs.mid) {
                drawPointerBadge(svg, coords.get(ptrs.mid), "mid, fast", PALETTE.brassBright, PALETTE.brassBg, true);
            } else {
                drawPointerBadge(svg, coords.get(ptrs.mid), "mid", PALETTE.tealBright, PALETTE.tealBg, true);
                drawPointerBadge(svg, coords.get(ptrs.fast), "fast", PALETTE.brassBright, PALETTE.brassBg, true);
            }
        }
    } else if (phase === 2) {
        const firstIds = traverseChain(0, nextArr, n);
        const revIds = traverseChain(ptrs.second, nextArr, n);
        const remIds = traverseChain(ptrs.curr, nextArr, n);

        const row1Coords = drawChainRow(svg, firstIds, values, listCardY + 68, {
            label: "first",
            labelColor: PALETTE.tealBright,
            highlight: hl,
            arrowColor: PALETTE.teal,
            endLabel: snap.splitDone ? "NULL" : "...",
            nodeW: Math.min(68, nodeW + 4),
            nodeH: 42,
            gap: 24,
            startX: 132,
        });

        // Second row: reversed prefix on left, unreversed remaining on right
        const c2a = drawChainRow(svg, revIds, values, listCardY + 158, {
            label: "second",
            labelColor: PALETTE.indigo,
            highlight: hl,
            arrowColor: PALETTE.indigo,
            endLabel: "NULL",
            nodeW: Math.min(66, nodeW + 2),
            nodeH: 42,
            gap: 22,
            startX: 132,
        });

        const remStart = Math.max(460, 132 + Math.max(1, revIds.length) * (Math.min(66, nodeW + 2) + 22) + 56);
        const c2b = drawChainRow(svg, remIds, values, listCardY + 158, {
            label: "",
            highlight: hl,
            arrowColor: PALETTE.brass,
            endLabel: remIds.length > 0 ? "NULL" : "",
            nodeW: Math.min(64, nodeW),
            nodeH: 42,
            gap: 20,
            startX: Math.min(remStart, 820 - remIds.length * 76),
        });

        drawPointerBadge(svg, row1Coords.get(ptrs.mid), "mid", PALETTE.tealBright, PALETTE.tealBg, true);
        drawPointerBadge(svg, c2a.get(ptrs.second), "second", PALETTE.indigo, PALETTE.indigoBg, true);
        drawPointerBadge(svg, c2b.get(ptrs.curr), "curr", PALETTE.brassBright, PALETTE.brassBg, true);
        drawPointerBadge(svg, c2b.get(ptrs.nextNode), "nextNode", PALETTE.textMuted, PALETTE.card, true);
    } else if (phase === 3) {
        const firstIds = traverseChain(0, nextArr, n);
        const secIds = traverseChain(ptrs.second, nextArr, n);

        const c1 = drawChainRow(svg, firstIds, values, listCardY + 68, {
            label: "first",
            labelColor: PALETTE.tealBright,
            highlight: hl,
            arrowColor: PALETTE.emerald,
            endLabel: "NULL",
            nodeW: Math.min(68, nodeW + 4),
            nodeH: 42,
            gap: 22,
            startX: 132,
        });

        const c2 = drawChainRow(svg, secIds, values, listCardY + 162, {
            label: "second",
            labelColor: PALETTE.indigo,
            highlight: hl,
            arrowColor: PALETTE.indigo,
            endLabel: "NULL",
            nodeW: Math.min(68, nodeW + 4),
            nodeH: 42,
            gap: 22,
            startX: 132,
        });

        drawPointerBadge(svg, c1.get(ptrs.first), "first", PALETTE.tealBright, PALETTE.tealBg, true);
        drawPointerBadge(svg, c2.get(ptrs.second), "second", PALETTE.indigo, PALETTE.indigoBg, true);

        const fc = c1.get(ptrs.first);
        const sc = c2.get(ptrs.second);
        if (fc && sc) {
            drawArrowSegment(svg, [fc.cx, fc.y + fc.h + 2], [sc.cx, sc.y - 2], PALETTE.brassBright, {
                width: 2.2,
                headLen: 7.5,
                headHalfW: 4.1,
                dashed: "5 4",
            });
        }
    }

    // Middle Card Split: Pointer Table & Active Operation
    drawCard(svg, 32, midY, 418, midH);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "ACTIVE POINTERS"));

    const ptrRows = snap.ptrSummary;
    ptrRows.forEach((pr, i) => {
        const py = midY + 38 + i * 23;
        drawCard(svg, 50, py, 382, 20, PALETTE.border, 1, PALETTE.cardInner, 5);
        svg.appendChild(svgEl("text", { x: 62, y: py + 10, fill: pr.color, "font-family": FONT_MONO, "font-size": 10.5, "font-weight": 700, "dominant-baseline": "central" }, pr.name));
        svg.appendChild(svgEl("text", { x: 420, y: py + 10, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" }, pr.value));
    });

    drawCard(svg, 470, midY, 418, midH, phase === 4 ? PALETTE.emerald : PALETTE.border, phase === 4 ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 490, y: midY + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "STEP ACTION"));
    svg.appendChild(svgEl("text", { x: 490, y: midY + 56, fill: snap.actionColor, "font-family": FONT_MONO, "font-size": fitFontSize(snap.actionCode, 378, 12.2, 9.2, true), "font-weight": 700, "dominant-baseline": "central" }, snap.actionCode));
    svg.appendChild(svgEl("text", { x: 490, y: midY + 90, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": fitFontSize(snap.actionDesc, 378, 12, 9.6, false), "dominant-baseline": "central" }, snap.actionDesc));

    // Bottom Result Card
    const retCy = retY + 32;
    drawCard(svg, 32, retY, 856, 64, phase === 4 ? PALETTE.emerald : PALETTE.border, phase === 4 ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "LIST ORDER"));

    const orderStr = snap.orderText;
    const orderW = Math.max(190, Math.min(440, Math.ceil(estTextWidth(orderStr, 12.5, true) + 30)));
    drawPill(svg, 380, retCy, orderW, 34, orderStr, {
        fill: phase === 4 ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: phase === 4 ? PALETTE.emerald : PALETTE.borderStrong,
        fg: phase === 4 ? PALETTE.emerald : PALETTE.text,
        fontFamily: FONT_MONO,
        fontSize: 12.5,
        fontWeight: 700,
        icon: phase === 4 ? "check" : null,
        iconScale: 0.85,
    });

    svg.appendChild(svgEl("text", { x: 868, y: retCy, fill: phase === 4 ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.4, "text-anchor": "end", "dominant-baseline": "central" }, "O(n) time  |  O(1) space"));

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
                    host.appendChild(renderReorderSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 143,
    title: "143. Reorder List — Find Mid, Reverse, Interleave",
    subtitle: "Finds `mid` with two pointers, reverses the suffix after `mid`, splits with `mid->next = NULL`, and interleaves in place.",
    stageOnly: true,
    presets: [
        { name: "Example 1 (Even)", input: { values: [1, 2, 3, 4] } },
        { name: "Example 2 (Odd)", input: { values: [1, 2, 3, 4, 5] } },
        { name: "Six Nodes", input: { values: [10, 20, 30, 40, 50, 60] } },
        { name: "Two Nodes", input: { values: [7, 9] } },
    ],
    fields: [
        { key: "values", label: "values (comma-separated integers)", type: "array", placeholder: "1, 2, 3, 4, 5" },
    ],
    code: [
        "if (!head || !head->next)",
        "    return;",
        "",
        "ListNode *fast = head;",
        "ListNode *mid = head;",
        "",
        "while (fast && fast->next) {",
        "    fast = fast->next->next;",
        "    mid = mid->next;",
        "}",
        "",
        "ListNode *second = NULL;",
        "ListNode *curr = mid->next;",
        "ListNode *nextNode = NULL;",
        "",
        "while (curr) {",
        "    nextNode = curr->next;",
        "    curr->next = second;",
        "    second = curr;",
        "    curr = nextNode;",
        "}",
        "",
        "mid->next = NULL;",
        "",
        "ListNode *first = head;",
        "ListNode *nextSecond = NULL;",
        "",
        "while (first && second) {",
        "    nextSecond = second->next;",
        "    second->next = first->next;",
        "    first->next = second;",
        "    second = nextSecond;",
        "    first = first->next->next;",
        "}",
    ],
    randomInput() {
        const len = 3 + Math.floor(Math.random() * 6);
        return { values: Array.from({ length: len }, (_, i) => (i + 1) * 2 + Math.floor(Math.random() * 5)) };
    },
    trace(input) {
        const values = input?.values;
        if (!Array.isArray(values)) {
            throw new Error("values must be an array of integers.");
        }
        if (values.length > 10) {
            throw new Error("Please enter at most 10 nodes for clear two-row visualization.");
        }
        if (!values.every((v) => Number.isInteger(v))) {
            throw new Error("All node values must be integers.");
        }

        const n = values.length;
        const nextArr = Array.from({ length: n }, (_, i) => (i + 1 < n ? i + 1 : null));
        const fmt = (id) => (id === null || id === undefined ? "NULL" : `L${id} (${values[id]})`);
        const chainStr = (head) => traverseChain(head, nextArr, n).map((id) => values[id]).join(" -> ") || "NULL";

        const steps = [];

        if (n < 2) {
            steps.push(
                makeStep("Guard: already reordered", "Lists with 0 or 1 node require no rewiring.", {
                    values, nextArr: [...nextArr], phase: 4, splitDone: false,
                    ptrs: { fast: null, mid: null, second: null, curr: null, nextNode: null, first: null },
                    badgeText: "DONE", badgeTone: "emerald", badgeIcon: "check",
                    ptrSummary: [{ name: "head", value: n === 0 ? "NULL" : fmt(0), color: PALETTE.tealBright }],
                    actionCode: "if (!head || !head->next) return;",
                    actionDesc: "No pointer changes needed.",
                    actionColor: PALETTE.emerald,
                    orderText: chainStr(0),
                })
            );
            Object.assign(steps.at(-1), { result: values.slice(), computationComplete: true, playbackTruncated: false });
            return steps;
        }

        // Phase 1: Find Mid
        let fast = 0;
        let mid = 0;
        steps.push(
            makeStep("Phase 1: initialize fast and mid", "Both start at head. Move fast by 2 and mid by 1 to locate the split point.", {
                values, nextArr: [...nextArr], phase: 1, splitDone: false,
                ptrs: { fast, mid, second: null, curr: null, nextNode: null, first: null },
                badgeText: "PHASE 1", badgeTone: "brass", badgeIcon: null,
                ptrSummary: [
                    { name: "fast", value: fmt(fast), color: PALETTE.brassBright },
                    { name: "mid", value: fmt(mid), color: PALETTE.tealBright },
                ],
                actionCode: "ListNode *fast = head; ListNode *mid = head;",
                actionDesc: "Begin midpoint search across the list.",
                actionColor: PALETTE.brassBright,
                orderText: chainStr(0),
            })
        );

        while (fast !== null && nextArr[fast] !== null) {
            fast = nextArr[nextArr[fast]];
            mid = nextArr[mid];
            steps.push(
                makeStep(`Advance: mid=${fmt(mid)}, fast=${fmt(fast)}`, "fast jumps two nodes while mid advances one node.", {
                    values, nextArr: [...nextArr], phase: 1, splitDone: false,
                    ptrs: { fast, mid, second: null, curr: null, nextNode: null, first: null },
                    badgeText: "FIND MID", badgeTone: "brass", badgeIcon: "right",
                    ptrSummary: [
                        { name: "fast", value: fmt(fast), color: PALETTE.brassBright },
                        { name: "mid", value: fmt(mid), color: PALETTE.tealBright },
                    ],
                    actionCode: "fast = fast->next->next; mid = mid->next;",
                    actionDesc: fast === null || nextArr[fast] === null ? `Loop ends; mid is at ${fmt(mid)}.` : "Continue advancing both pointers.",
                    actionColor: PALETTE.tealBright,
                    orderText: chainStr(0),
                })
            );
        }

        // Phase 2: Reverse suffix starting at mid->next
        let second = null;
        let curr = nextArr[mid];
        let nextNode = null;
        const preSplitNext = [...nextArr];

        steps.push(
            makeStep("Phase 2: prepare suffix reversal", `Set curr = mid->next (${fmt(curr)}) and second = NULL.`, {
                values, nextArr: preSplitNext, phase: 2, splitDone: false,
                ptrs: { fast, mid, second, curr, nextNode, first: 0 },
                badgeText: "PHASE 2", badgeTone: "indigo", badgeIcon: null,
                ptrSummary: [
                    { name: "mid", value: fmt(mid), color: PALETTE.tealBright },
                    { name: "second", value: fmt(second), color: PALETTE.indigo },
                    { name: "curr", value: fmt(curr), color: PALETTE.brassBright },
                    { name: "nextNode", value: fmt(nextNode), color: PALETTE.textMuted },
                ],
                actionCode: "second = NULL; curr = mid->next;",
                actionDesc: "Flip each node's next link onto the reversed `second` chain.",
                actionColor: PALETTE.indigo,
                orderText: chainStr(0),
            })
        );

        while (curr !== null) {
            nextNode = nextArr[curr];
            nextArr[curr] = second;
            second = curr;
            curr = nextNode;

            const displayNext = [...nextArr];
            displayNext[mid] = null; // render first half cleanly without crossing into reversed nodes
            steps.push(
                makeStep(`Reverse step: second = ${fmt(second)}`, `Flipped link; remaining suffix starts at curr = ${fmt(curr)}.`, {
                    values, nextArr: displayNext, phase: 2, splitDone: false,
                    ptrs: { fast, mid, second, curr, nextNode, first: 0 },
                    badgeText: "REVERSE", badgeTone: "indigo", badgeIcon: "left",
                    ptrSummary: [
                        { name: "mid", value: fmt(mid), color: PALETTE.tealBright },
                        { name: "second", value: fmt(second), color: PALETTE.indigo },
                        { name: "curr", value: fmt(curr), color: PALETTE.brassBright },
                        { name: "nextNode", value: fmt(nextNode), color: PALETTE.textMuted },
                    ],
                    actionCode: "curr->next = second; second = curr; curr = nextNode;",
                    actionDesc: curr === null ? "Reversal complete; split first half next." : "Prepended node onto reversed `second` half.",
                    actionColor: PALETTE.indigo,
                    orderText: `${traverseChain(0, displayNext, n).map((id) => values[id]).join(" -> ")} | ${traverseChain(second, displayNext, n).map((id) => values[id]).join(" -> ")}`,
                })
            );
        }

        // Split first half
        nextArr[mid] = null;
        steps.push(
            makeStep("Split list: mid->next = NULL", "First half terminates cleanly at mid; reversed suffix starts at second.", {
                values, nextArr: [...nextArr], phase: 2, splitDone: true,
                ptrs: { fast: null, mid, second, curr: null, nextNode: null, first: 0 },
                badgeText: "SPLIT", badgeTone: "teal", badgeIcon: "check",
                ptrSummary: [
                    { name: "first", value: fmt(0), color: PALETTE.tealBright },
                    { name: "mid", value: `${fmt(mid)} -> NULL`, color: PALETTE.tealBright },
                    { name: "second", value: fmt(second), color: PALETTE.indigo },
                ],
                actionCode: "mid->next = NULL;",
                actionDesc: "Two disjoint halves are ready to be interleaved.",
                actionColor: PALETTE.tealBright,
                orderText: `${chainStr(0)}  ||  ${chainStr(second)}`,
            })
        );

        // Phase 3: Interleave
        let first = 0;
        let nextSecond = null;

        while (first !== null && second !== null) {
            const spliced = second;
            nextSecond = nextArr[second];
            nextArr[second] = nextArr[first];
            nextArr[first] = second;
            second = nextSecond;
            const afterSpliceFirst = nextArr[nextArr[first]];

            steps.push(
                makeStep(`Splice ${fmt(spliced)} after ${fmt(first)}`, `Inserted ${values[spliced]} between ${values[first]} and its former next node.`, {
                    values, nextArr: [...nextArr], phase: 3, splitDone: true,
                    ptrs: { fast: null, mid: null, second, curr: null, nextNode: null, first: afterSpliceFirst },
                    badgeText: "INTERLEAVE", badgeTone: "brass", badgeIcon: "right",
                    ptrSummary: [
                        { name: "spliced", value: fmt(spliced), color: PALETTE.brassBright },
                        { name: "first", value: fmt(afterSpliceFirst), color: PALETTE.tealBright },
                        { name: "second", value: fmt(second), color: PALETTE.indigo },
                        { name: "nextSecond", value: fmt(nextSecond), color: PALETTE.textMuted },
                    ],
                    actionCode: "second->next = first->next; first->next = second;",
                    actionDesc: "Advance second = nextSecond and first = first->next->next.",
                    actionColor: PALETTE.brassBright,
                    orderText: chainStr(0),
                })
            );
            first = afterSpliceFirst;
        }

        steps.push(
            makeStep("Reorder complete", "All nodes interleaved in place with O(1) extra space.", {
                values, nextArr: [...nextArr], phase: 4, splitDone: true,
                ptrs: { fast: null, mid: null, second: null, curr: null, nextNode: null, first: null },
                badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                ptrSummary: [
                    { name: "head", value: fmt(0), color: PALETTE.emerald },
                    { name: "length", value: `${n} nodes`, color: PALETTE.text },
                ],
                actionCode: "reorderList(head) finished",
                actionDesc: "Result matches L0 -> Ln -> L1 -> Ln-1 -> ...",
                actionColor: PALETTE.emerald,
                orderText: chainStr(0),
            })
        );

        Object.assign(steps.at(-1), { result: traverseChain(0, nextArr, n).map((id) => values[id]), computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
