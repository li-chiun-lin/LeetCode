/**
 * Interactive atelier SVG stage for LeetCode #206: Reverse Linked List.
 * Grounded strictly in `0/206. Reverse Linked List.md`:
 *   - ListNode* prev = nullptr;
 *   - ListNode* curr = head;
 *   - ListNode* nextNode = nullptr;
 *   - while (curr) { nextNode = curr->next; curr->next = prev; prev = curr; curr = nextNode; }
 *   - return prev;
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

function computeNodeGeometry(n, stageY) {
    const slots = n + 2; // left nullptr sentinel + n nodes + right nullptr sentinel
    const availW = 816;
    const gap = n <= 4 ? 38 : n <= 6 ? 28 : n <= 8 ? 20 : 14;
    const nullW = n <= 6 ? 56 : 44;
    const nodeW = n === 0 ? 72 : Math.max(46, Math.min(82, Math.floor((availW - 2 * nullW - (slots - 1) * gap) / n)));
    const nodeH = n <= 6 ? 52 : 44;
    const totalW = 2 * nullW + n * nodeW + (slots - 1) * gap;
    const startX = (920 - totalW) / 2;
    const cy = stageY + 122;

    const leftNull = { x: startX, y: cy - 18, w: nullW, h: 36, cx: startX + nullW / 2, cy };
    const nodes = [];
    let cursor = startX + nullW + gap;
    for (let i = 0; i < n; i += 1) {
        nodes.push({ idx: i, x: cursor, y: cy - nodeH / 2, w: nodeW, h: nodeH, cx: cursor + nodeW / 2, cy });
        cursor += nodeW + gap;
    }
    const rightNull = { x: cursor, y: cy - 18, w: nullW, h: 36, cx: cursor + nullW / 2, cy };
    return { leftNull, nodes, rightNull, cy, nodeH };
}

function slotCenter(pos, geom) {
    if (pos === -1) return geom.leftNull;
    if (pos === geom.nodes.length) return geom.rightNull;
    return geom.nodes[pos];
}

function drawPointerStacks(svg, ptrEntries, geom, side = "top") {
    const grouped = new Map();
    for (const p of ptrEntries) {
        if (p.pos === null || p.pos === undefined) continue;
        if (!grouped.has(p.pos)) grouped.set(p.pos, []);
        grouped.get(p.pos).push(p);
    }

    for (const [pos, list] of grouped.entries()) {
        const box = slotCenter(pos, geom);
        const dir = side === "top" ? -1 : 1;
        const baseOffset = box.h / 2 + 16;

        // Draw tiny pointer indicator arrow once closest to box
        const tipY = side === "top" ? box.y - 3 : box.y + box.h + 3;
        const stemY = side === "top" ? box.y - 12 : box.y + box.h + 12;
        drawArrowSegment(svg, [box.cx, stemY], [box.cx, tipY], list[0].toneObj.border, {
            width: 1.6,
            headLen: 5.5,
            headHalfW: 3.4,
        });

        list.forEach((p, stackIdx) => {
            const pillW = Math.max(52, Math.ceil(estTextWidth(p.name, 10, true) + 18));
            const pillH = 20;
            const py = geom.cy + dir * (baseOffset + 10 + stackIdx * 24);
            drawPill(svg, box.cx, py, pillW, pillH, p.name, {
                fill: p.toneObj.fill,
                border: p.toneObj.border,
                fg: p.toneObj.fg,
                fontFamily: FONT_MONO,
                fontSize: 10,
                fontWeight: 700,
                strokeWidth: 1.3,
            });
        });
    }
}

function formatChain(values, startIdx, reversed) {
    if (startIdx === null || startIdx < 0 || startIdx >= values.length) return "nullptr";
    const slice = [];
    if (reversed) {
        for (let i = startIdx; i >= 0; i -= 1) slice.push(values[i]);
    } else {
        for (let i = startIdx; i < values.length; i += 1) slice.push(values[i]);
    }
    return `${slice.join(" -> ")} -> nullptr`;
}

function renderReverseListSvg(snap) {
    const { values } = snap;
    const n = values.length;
    const stageY = 58;
    const stageH = 248;
    const midY = stageY + stageH + 12;
    const midH = 166;
    const retY = midY + midH + 12;
    const totalH = retY + 66 + 22;

    const svg = createAtelierCanvas(920, totalH, `Reverse Linked List state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "206. Reverse Linked List",
        subtitle: "|  In-place 3-pointer reversal",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Main Linked-List Stage Card
    drawCard(svg, 32, stageY, 856, stageH);
    svg.appendChild(
        svgEl(
            "text",
            { x: 52, y: stageY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            "LINKED LIST POINTERS"
        )
    );
    drawPill(svg, 816, stageY + 18, 108, 22, `nodes = ${n}`, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
        fontWeight: 600,
    });

    const geom = computeNodeGeometry(n, stageY);

    // Subtle reversed vs unreversed zone labels
    if (n > 0) {
        if (snap.prev !== null && snap.prev >= 0) {
            const leftX = geom.leftNull.x - 6;
            const rightX = geom.nodes[snap.prev].x + geom.nodes[snap.prev].w + 6;
            svg.appendChild(
                svgEl("rect", {
                    x: leftX,
                    y: geom.cy - geom.nodeH / 2 - 8,
                    width: rightX - leftX,
                    height: geom.nodeH + 16,
                    rx: 12,
                    fill: PALETTE.emeraldBg,
                    "fill-opacity": "0.28",
                    stroke: PALETTE.emerald,
                    "stroke-opacity": "0.35",
                    "stroke-dasharray": "4 4",
                })
            );
        }
    }

    // Left nullptr sentinel
    svg.appendChild(
        svgEl("rect", {
            x: geom.leftNull.x,
            y: geom.leftNull.y,
            width: geom.leftNull.w,
            height: geom.leftNull.h,
            rx: 8,
            fill: PALETTE.cardInner,
            stroke: snap.prev === -1 ? PALETTE.emerald : PALETTE.border,
            "stroke-width": snap.prev === -1 ? 1.6 : 1.2,
            "stroke-dasharray": "4 3",
        })
    );
    svg.appendChild(
        svgEl(
            "text",
            { x: geom.leftNull.cx, y: geom.leftNull.cy, fill: snap.prev === -1 ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "font-weight": 600, "text-anchor": "middle", "dominant-baseline": "central" },
            "null"
        )
    );

    // Right nullptr sentinel
    svg.appendChild(
        svgEl("rect", {
            x: geom.rightNull.x,
            y: geom.rightNull.y,
            width: geom.rightNull.w,
            height: geom.rightNull.h,
            rx: 8,
            fill: PALETTE.cardInner,
            stroke: snap.curr === n || snap.nextNode === n ? PALETTE.indigo : PALETTE.border,
            "stroke-width": snap.curr === n || snap.nextNode === n ? 1.6 : 1.2,
            "stroke-dasharray": "4 3",
        })
    );
    svg.appendChild(
        svgEl(
            "text",
            { x: geom.rightNull.cx, y: geom.rightNull.cy, fill: snap.curr === n || snap.nextNode === n ? PALETTE.indigo : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "font-weight": 600, "text-anchor": "middle", "dominant-baseline": "central" },
            "null"
        )
    );

    // Draw outgoing next pointers for each node
    for (let i = 0; i < n; i += 1) {
        const targetPos = snap.nextPtr[i];
        const from = geom.nodes[i];
        const to = slotCenter(targetPos, geom);
        const isFreshRewire = snap.highlightRewire === i;
        const isReversed = targetPos < i;

        if (isFreshRewire) {
            const p0 = [from.x + 2, from.cy];
            const p2 = [to.x + to.w + 2, to.cy];
            const p1 = [(p0[0] + p2[0]) / 2, from.cy - 22];
            const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
            svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 7, "stroke-linecap": "round" }));
            svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.brassBright, "stroke-width": 2.4, "stroke-linecap": "round" }));
            drawArrowhead(svg, quadBezierPoint(p0, p1, p2, 0.8), p2, PALETTE.brassBright, 8, 4.5);
        } else if (isReversed) {
            drawArrowSegment(svg, [from.x - 1, from.cy], [to.x + to.w + 2, to.cy], PALETTE.emerald, {
                width: 2.0,
                headLen: 7.2,
                headHalfW: 4.1,
            });
        } else {
            const isSaved = snap.highlightSave === i;
            drawArrowSegment(svg, [from.x + from.w + 1, from.cy], [to.x - 2, to.cy], isSaved ? PALETTE.indigo : PALETTE.borderStrong, {
                width: isSaved ? 2.4 : 1.8,
                headLen: 7.2,
                headHalfW: 4.1,
            });
        }
    }

    // Draw saved link dashed bridge when curr->next has just been reversed while nextNode holds the suffix
    if (snap.showSeveredGap && snap.curr !== null && snap.curr >= 0 && snap.curr < n && snap.nextNode !== null && snap.nextNode > snap.curr) {
        const a = geom.nodes[snap.curr];
        const b = slotCenter(snap.nextNode, geom);
        const mx = (a.x + a.w + b.x) / 2;
        svg.appendChild(
            svgEl("line", {
                x1: mx,
                y1: geom.cy - 18,
                x2: mx,
                y2: geom.cy + 18,
                stroke: PALETTE.crimson,
                "stroke-width": 1.6,
                "stroke-dasharray": "3 3",
            })
        );
    }

    // Draw node boxes
    for (let i = 0; i < n; i += 1) {
        const node = geom.nodes[i];
        const isCurr = snap.curr === i;
        const isPrev = snap.prev === i;
        const isNext = snap.nextNode === i;
        const isReversed = snap.nextPtr[i] < i;

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.4;

        if (isCurr) {
            svg.appendChild(svgEl("rect", { x: node.x - 3.5, y: node.y - 3.5, width: node.w + 7, height: node.h + 7, rx: 13, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 3.5 }));
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            bw = 2.1;
        } else if (isPrev && snap.done) {
            svg.appendChild(svgEl("rect", { x: node.x - 3.5, y: node.y - 3.5, width: node.w + 7, height: node.h + 7, rx: 13, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 3.5 }));
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.1;
        } else if (isReversed) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 1.7;
        } else if (isNext) {
            fill = PALETTE.indigoBg;
            border = PALETTE.indigo;
            fg = PALETTE.indigo;
            bw = 1.8;
        }

        svg.appendChild(svgEl("rect", { x: node.x, y: node.y, width: node.w, height: node.h, rx: 10, fill, stroke: border, "stroke-width": bw }));

        const valStr = String(values[i]);
        svg.appendChild(
            svgEl(
                "text",
                { x: node.cx, y: node.cy - 2, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(valStr, node.w - 10, n <= 6 ? 19 : 14, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" },
                valStr
            )
        );
        svg.appendChild(
            svgEl(
                "text",
                { x: node.cx, y: node.y + node.h - 9, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 8.5, "text-anchor": "middle", "dominant-baseline": "central" },
                `#${i}`
            )
        );
    }

    // Pointer labels: curr & nextNode above, prev below
    const topPtrs = [
        { name: "curr", pos: snap.curr, toneObj: TONES.brass },
        { name: "nextNode", pos: snap.nextNode, toneObj: TONES.indigo },
    ];
    const bottomPtrs = [{ name: "prev", pos: snap.prev, toneObj: TONES.emerald }];
    drawPointerStacks(svg, topPtrs, geom, "top");
    drawPointerStacks(svg, bottomPtrs, geom, "bottom");

    // Legend row at bottom of stage card
    const legendY = stageY + stageH - 18;
    const legendItems = [
        { label: "reversed prefix", color: PALETTE.emerald },
        { label: "curr (rewiring)", color: PALETTE.brass },
        { label: "nextNode (saved)", color: PALETTE.indigo },
    ];
    let lx = 52;
    for (const item of legendItems) {
        svg.appendChild(svgEl("circle", { cx: lx + 4, cy: legendY, r: 4, fill: item.color }));
        svg.appendChild(
            svgEl("text", { x: lx + 14, y: legendY, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10.5, "dominant-baseline": "central" }, item.label)
        );
        lx += estTextWidth(item.label, 10.5, false) + 38;
    }

    // Middle Left Card: Active Assignment
    drawCard(svg, 32, midY, 420, midH, snap.done ? PALETTE.emerald : PALETTE.border, snap.done ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "WHILE (CURR) STEP")
    );

    const statements = [
        { id: "save", text: "nextNode = curr->next;" },
        { id: "rewire", text: "curr->next = prev;" },
        { id: "prev", text: "prev = curr;" },
        { id: "curr", text: "curr = nextNode;" },
    ];
    statements.forEach((st, i) => {
        const sy = midY + 38 + i * 28;
        const active = snap.activeStmt === st.id;
        drawCard(
            svg,
            50,
            sy,
            384,
            23,
            active ? (st.id === "rewire" ? PALETTE.brass : st.id === "prev" ? PALETTE.emerald : PALETTE.indigo) : PALETTE.border,
            active ? 1.5 : 1.0,
            active ? (st.id === "rewire" ? PALETTE.brassBg : st.id === "prev" ? PALETTE.emeraldBg : PALETTE.indigoBg) : PALETTE.cardInner,
            6
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: 64,
                    y: sy + 11.5,
                    fill: active ? PALETTE.text : PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 11.5,
                    "font-weight": active ? 700 : 400,
                    "dominant-baseline": "central",
                },
                st.text
            )
        );
        if (active) {
            svg.appendChild(
                svgEl(
                    "text",
                    { x: 422, y: sy + 11.5, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 9.5, "font-weight": 700, "text-anchor": "end", "dominant-baseline": "central" },
                    "ACTIVE"
                )
            );
        }
    });

    // Middle Right Card: List Partition
    drawCard(svg, 468, midY, 420, midH);
    svg.appendChild(
        svgEl("text", { x: 488, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "LIST PARTITION")
    );

    const revChain = snap.prev !== null && snap.prev >= 0 ? formatChain(values, snap.prev, true) : "nullptr";
    const remStart = snap.nextNode !== null && snap.activeStmt === "rewire" ? snap.nextNode : snap.curr;
    const remChain = remStart !== null && remStart < n ? formatChain(values, remStart, false) : "nullptr";

    const drawSubRow = (y, label, chain, border, fg) => {
        drawCard(svg, 486, y, 384, 48, border, 1.3, PALETTE.cardInner, 8);
        svg.appendChild(
            svgEl("text", { x: 500, y: y + 14, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.5, "font-weight": 700, "letter-spacing": "0.05em", "dominant-baseline": "central" }, label)
        );
        svg.appendChild(
            svgEl("text", { x: 500, y: y + 33, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(chain, 356, 12, 8.8, true), "font-weight": 600, "dominant-baseline": "central" }, chain)
        );
    };

    drawSubRow(midY + 38, "REVERSED PREFIX  (from prev)", revChain, PALETTE.emerald, PALETTE.emerald);
    drawSubRow(midY + 98, snap.activeStmt === "rewire" ? "SAVED SUFFIX  (from nextNode)" : "REMAINING SUFFIX  (from curr)", remChain, PALETTE.borderStrong, PALETTE.textMuted);

    // Bottom Return Card
    const retCy = retY + 33;
    drawCard(svg, 32, retY, 856, 66, snap.done ? PALETTE.emerald : PALETTE.border, snap.done ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN prev")
    );

    const outText = snap.done ? (n === 0 ? "nullptr" : formatChain(values, n - 1, true)) : "pending ...";
    const outW = Math.min(430, Math.max(150, Math.ceil(estTextWidth(outText, 12, true) + 44)));
    drawPill(svg, 412, retCy, outW, 34, outText, {
        fill: snap.done ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: snap.done ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.done ? PALETTE.emerald : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 12,
        fontWeight: 700,
        icon: snap.done ? "check" : null,
        iconScale: 0.85,
    });

    svg.appendChild(
        svgEl(
            "text",
            { x: 868, y: retCy, fill: snap.done ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "end", "dominant-baseline": "central" },
            snap.done ? "O(n) time  |  O(1) space" : `rewired: ${snap.rewiredCount} / ${n}`
        )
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
                    host.appendChild(renderReverseListSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 206,
    title: "206. Reverse Linked List — Iterative Three Pointers",
    subtitle: "Rewires each node's `next` link in place using `prev`, `curr`, and `nextNode` in $O(n)$ time and $O(1)$ space.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { values: [1, 2, 3, 4, 5] } },
        { name: "Two Nodes", input: { values: [1, 2] } },
        { name: "Single Node", input: { values: [42] } },
        { name: "Empty List", input: { values: [] } },
    ],
    fields: [
        {
            key: "values",
            label: "values (comma-separated integers, 0–10 nodes)",
            type: "array",
            placeholder: "1, 2, 3, 4, 5",
        },
    ],
    code: [
        "ListNode* prev = nullptr;",
        "ListNode* curr = head;",
        "ListNode* nextNode = nullptr;",
        "",
        "while (curr) {",
        "    nextNode = curr->next;",
        "    curr->next = prev;",
        "    prev = curr;",
        "    curr = nextNode;",
        "}",
        "",
        "return prev;",
    ],
    randomInput() {
        const len = 3 + Math.floor(Math.random() * 6);
        const values = Array.from({ length: len }, () => Math.floor(Math.random() * 90) + 1);
        return { values };
    },
    trace(input) {
        const rawValues = input?.values ?? [];
        if (!Array.isArray(rawValues)) {
            throw new Error("values must be a comma-separated list of integers.");
        }
        if (rawValues.length > 10) {
            throw new Error("Please enter at most 10 nodes for clear pointer visualization.");
        }
        if (!rawValues.every((x) => Number.isInteger(x))) {
            throw new Error("All node values must be integers.");
        }

        const values = [...rawValues];
        const n = values.length;
        const nextPtr = Array.from({ length: n }, (_, i) => i + 1); // initially i -> i+1 (n is nullptr)
        let prev = -1; // -1 represents left nullptr
        let curr = n === 0 ? n : 0; // n represents right nullptr
        let nextNode = null;
        let rewiredCount = 0;

        const steps = [];
        const snapshot = (overrides) => ({
            values,
            nextPtr: [...nextPtr],
            prev,
            curr,
            nextNode,
            rewiredCount,
            highlightSave: null,
            highlightRewire: null,
            showSeveredGap: false,
            activeStmt: null,
            done: false,
            badgeText: "READY",
            badgeTone: "neutral",
            badgeIcon: null,
            ...overrides,
        });

        steps.push(
            makeStep(
                "Initialize prev, curr, nextNode",
                n === 0 ? "List is empty (`head == nullptr`), so the loop never executes." : `Start with prev = nullptr, curr = node #0 (${values[0]}), nextNode = nullptr.`,
                snapshot({ badgeText: "INITIALIZE", badgeTone: "neutral" })
            )
        );

        while (curr < n) {
            // 1. nextNode = curr->next;
            nextNode = nextPtr[curr];
            steps.push(
                makeStep(
                    `Save nextNode = node #${curr}->next`,
                    nextNode < n ? `Save reference to node #${nextNode} (${values[nextNode]}) before reversing.` : "Save nullptr because curr is the original tail.",
                    snapshot({
                        activeStmt: "save",
                        highlightSave: curr,
                        badgeText: "SAVE NEXT",
                        badgeTone: "indigo",
                        badgeIcon: "right",
                    })
                )
            );

            // 2. curr->next = prev;
            nextPtr[curr] = prev;
            rewiredCount += 1;
            steps.push(
                makeStep(
                    `Rewire node #${curr}->next = prev`,
                    prev === -1 ? `Node #${curr} (${values[curr]}) now points to nullptr, becoming the new tail.` : `Node #${curr} (${values[curr]}) now points backward to node #${prev} (${values[prev]}).`,
                    snapshot({
                        activeStmt: "rewire",
                        highlightRewire: curr,
                        showSeveredGap: true,
                        badgeText: "REWIRE",
                        badgeTone: "brass",
                        badgeIcon: "left",
                    })
                )
            );

            // 3. prev = curr;
            prev = curr;
            steps.push(
                makeStep(
                    `Advance prev = node #${curr} (${values[curr]})`,
                    `The reversed prefix now starts at node #${prev} (${values[prev]}).`,
                    snapshot({
                        activeStmt: "prev",
                        showSeveredGap: true,
                        badgeText: "MOVE PREV",
                        badgeTone: "emerald",
                        badgeIcon: "right",
                    })
                )
            );

            // 4. curr = nextNode;
            curr = nextNode;
            steps.push(
                makeStep(
                    curr < n ? `Advance curr = node #${curr} (${values[curr]})` : "Advance curr = nullptr (end of list)",
                    curr < n ? "Continue loop with the saved successor." : "Loop condition `while (curr)` is now false.",
                    snapshot({
                        activeStmt: "curr",
                        badgeText: "MOVE CURR",
                        badgeTone: "teal",
                        badgeIcon: "right",
                    })
                )
            );
        }

        steps.push(
            makeStep(
                "Return prev",
                n === 0 ? "Returned nullptr for empty input list." : `All ${n} links reversed; return new head node #${prev} (${values[prev]}).`,
                snapshot({
                    nextNode: null,
                    curr: n,
                    done: true,
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                })
            )
        );

        Object.assign(steps[steps.length - 1], { result: [...values].reverse(), computationComplete: true });
        return steps;
    },
};
