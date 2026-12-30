/**
 * Bespoke obsidian atelier SVG visualization for LeetCode #234: Palindrome Linked List.
 * Grounded strictly in `0/234. Palindrome Linked List.md`:
 *   Approach 1: Push all nodes onto nodeStack, then compare head vs nodeStack.top().
 *   Approach 2: Find middle with fast/slow, reverse from slow->next with prev=slow, compare prev vs head.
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

function computeLinearNodes(n, startX, endX, cy) {
    const availW = endX - startX;
    const gap = n <= 4 ? 34 : n <= 6 ? 24 : n <= 8 ? 16 : 11;
    const nodeW = Math.max(38, Math.min(72, Math.floor((availW - (n - 1) * gap) / Math.max(1, n))));
    const nodeH = n <= 7 ? 48 : 42;
    const totalW = n * nodeW + (n - 1) * gap;
    const x0 = startX + (availW - totalW) / 2;
    const nodes = [];
    for (let i = 0; i < n; i += 1) {
        const x = x0 + i * (nodeW + gap);
        nodes.push({ idx: i, x, y: cy - nodeH / 2, w: nodeW, h: nodeH, cx: x + nodeW / 2, cy });
    }
    return { nodes, nodeH };
}

function drawPointerTags(svg, entries, nodes, cy, side = "top") {
    const groups = new Map();
    for (const e of entries) {
        if (e.idx === null || e.idx === undefined || e.idx < 0 || e.idx >= nodes.length) continue;
        if (!groups.has(e.idx)) groups.set(e.idx, []);
        groups.get(e.idx).push(e);
    }
    for (const [idx, list] of groups.entries()) {
        const box = nodes[idx];
        const dir = side === "top" ? -1 : 1;
        const tipY = side === "top" ? box.y - 3 : box.y + box.h + 3;
        const stemY = side === "top" ? box.y - 12 : box.y + box.h + 12;
        drawArrowSegment(svg, [box.cx, stemY], [box.cx, tipY], list[0].tone.border, {
            width: 1.5, headLen: 5.5, headHalfW: 3.3,
        });
        list.forEach((p, k) => {
            const pw = Math.max(48, Math.ceil(estTextWidth(p.name, 9.8, true) + 16));
            const py = cy + dir * (box.h / 2 + 24 + k * 23);
            drawPill(svg, box.cx, py, pw, 19, p.name, {
                fill: p.tone.fill, border: p.tone.border, fg: p.tone.fg, fontFamily: FONT_MONO, fontSize: 9.8, fontWeight: 700,
            });
        });
    }
}

function renderStackApproachSvg(snap) {
    const { values, stack, currIdx, headIdx, phase, matchedCount, mismatchPair, done, result, badgeText, badgeTone, badgeIcon } = snap;
    const n = values.length;
    const W = 920;
    const H = 524;
    const svg = createAtelierCanvas(W, H, `Palindrome Linked List (Stack): ${badgeText}`);

    drawAtelierHeader(svg, {
        title: "234. Palindrome Linked List",
        subtitle: "|  Approach 1: Stack comparison",
        badgeText, badgeTone, badgeIcon, width: W,
    });

    // Left Card: Linked List
    const listY = 60;
    const listH = 266;
    drawCard(svg, 32, listY, 616, listH, done ? (result ? PALETTE.emerald : PALETTE.crimson) : PALETTE.border, done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: listY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.8, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "SINGLY LINKED LIST"));
    drawPill(svg, 574, listY + 20, 108, 22, `n = ${n}`, {
        fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 10.2,
    });

    const cy = listY + 140;
    const { nodes } = computeLinearNodes(n, 58, 622, cy);

    for (let i = 0; i < n - 1; i += 1) {
        drawArrowSegment(svg, [nodes[i].x + nodes[i].w + 1, cy], [nodes[i + 1].x - 2, cy], PALETTE.borderStrong, { width: 1.7, headLen: 6.8, headHalfW: 3.8 });
    }

    // Match/mismatch arc during compare phase
    if (mismatchPair) {
        const [a, b] = mismatchPair;
        const p0 = [nodes[a].cx, nodes[a].y - 3];
        const p2 = [nodes[b].cx, nodes[b].y - 3];
        const p1 = [(p0[0] + p2[0]) / 2, listY + 52];
        svg.appendChild(svgEl("path", { d: `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`, fill: "none", stroke: PALETTE.crimson, "stroke-width": 2.4, "stroke-dasharray": "5 4" }));
    } else if (phase === "compare" && headIdx !== null && stack.length > 0) {
        const topIdx = stack[stack.length - 1];
        if (headIdx !== topIdx) {
            const p0 = [nodes[headIdx].cx, nodes[headIdx].y - 3];
            const p2 = [nodes[topIdx].cx, nodes[topIdx].y - 3];
            const p1 = [(p0[0] + p2[0]) / 2, listY + 56];
            svg.appendChild(svgEl("path", { d: `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 6 }));
            svg.appendChild(svgEl("path", { d: `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`, fill: "none", stroke: PALETTE.emerald, "stroke-width": 2.3 }));
        }
    }

    const topStackIdx = stack.length > 0 ? stack[stack.length - 1] : null;
    for (let i = 0; i < n; i += 1) {
        const nd = nodes[i];
        const isMismatch = mismatchPair && (i === mismatchPair[0] || i === mismatchPair[1]);
        const isActiveCompare = phase === "compare" && !mismatchPair && (i === headIdx || i === topStackIdx);
        const isPushing = phase === "push" && i === currIdx;
        const isMatchedPrefix = phase === "compare" && i < matchedCount;

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.4;
        if (isMismatch) {
            fill = PALETTE.crimsonBg; border = PALETTE.crimson; fg = PALETTE.crimsonBright; bw = 2.2;
        } else if (isActiveCompare) {
            fill = PALETTE.emeraldBg; border = PALETTE.emerald; fg = PALETTE.emerald; bw = 2.1;
        } else if (isPushing) {
            fill = PALETTE.brassBg; border = PALETTE.brass; fg = PALETTE.brassBright; bw = 2.1;
        } else if (isMatchedPrefix || (done && result)) {
            fill = PALETTE.tealBg; border = PALETTE.teal; fg = PALETTE.tealBright;
        }

        drawCard(svg, nd.x, nd.y, nd.w, nd.h, border, bw, fill, 9);
        const s = String(values[i]);
        svg.appendChild(svgEl("text", { x: nd.cx, y: nd.cy - 2, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(s, nd.w - 10, n <= 6 ? 17 : 13, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, s));
        svg.appendChild(svgEl("text", { x: nd.cx, y: nd.y + nd.h - 9, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 8.5, "text-anchor": "middle", "dominant-baseline": "central" }, `#${i}`));
    }

    const bottomPtrs = [];
    if (phase === "push" && currIdx !== null && currIdx < n) bottomPtrs.push({ name: "curr", idx: currIdx, tone: TONES.brass });
    if (phase === "compare" && headIdx !== null && headIdx < n) bottomPtrs.push({ name: "head", idx: headIdx, tone: TONES.teal });
    drawPointerTags(svg, bottomPtrs, nodes, cy, "bottom");

    // Right Card: nodeStack
    drawCard(svg, 664, listY, 224, listH);
    svg.appendChild(svgEl("text", { x: 682, y: listY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 13, "font-weight": 700, "dominant-baseline": "central" }, "nodeStack"));
    svg.appendChild(svgEl("text", { x: 870, y: listY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "end", "dominant-baseline": "central" }, `size = ${stack.length}`));

    const floorY = listY + listH - 22;
    svg.appendChild(svgEl("line", { x1: 696, y1: floorY, x2: 856, y2: floorY, stroke: PALETTE.borderStrong, "stroke-width": 2 }));

    if (stack.length === 0) {
        svg.appendChild(svgEl("text", { x: 776, y: listY + 142, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "middle", "dominant-baseline": "central" }, "empty"));
    } else {
        const maxVis = 6;
        const hidden = Math.max(0, stack.length - maxVis);
        const vis = hidden > 0 ? stack.slice(hidden) : stack;
        const cellH = 26;
        const gap = 5;
        for (let i = 0; i < vis.length; i += 1) {
            const nodeIdx = vis[i];
            const isTop = i === vis.length - 1;
            const sy = floorY - 6 - (i + 1) * cellH - i * gap;
            const fill = isTop ? (mismatchPair ? PALETTE.crimsonBg : phase === "compare" ? PALETTE.emeraldBg : PALETTE.brassBg) : PALETTE.indigoBg;
            const border = isTop ? (mismatchPair ? PALETTE.crimson : phase === "compare" ? PALETTE.emerald : PALETTE.brass) : PALETTE.borderStrong;
            const fg = isTop ? (mismatchPair ? PALETTE.crimsonBright : phase === "compare" ? PALETTE.emerald : PALETTE.brassBright) : PALETTE.text;
            drawCard(svg, 706, sy, 140, cellH, border, isTop ? 1.8 : 1.1, fill, 6);
            svg.appendChild(svgEl("text", { x: 776, y: sy + cellH / 2, fill: fg, "font-family": FONT_MONO, "font-size": 11.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `val=${values[nodeIdx]} (#${nodeIdx})`));
        }
        if (hidden > 0) {
            svg.appendChild(svgEl("text", { x: 776, y: floorY + 11, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 8.8, "text-anchor": "middle", "dominant-baseline": "central" }, `+${hidden} below`));
        }
    }

    // Bottom status card
    const retY = listY + listH + 16;
    drawCard(svg, 32, retY, W - 64, 152, done ? (result ? PALETTE.emerald : PALETTE.crimson) : PALETTE.border, done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retY + 24, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.8, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "COMPARISON & RETURN"));
    svg.appendChild(svgEl("text", { x: 52, y: retY + 62, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(snap.actionText, 810, 13.5, 9.5, true), "font-weight": 700, "dominant-baseline": "central" }, snap.actionText));
    const pillTone = done ? (result ? TONES.emerald : TONES.crimson) : TONES.neutral;
    drawPill(svg, 150, retY + 114, 196, 36, done ? `return ${result}` : "in progress ...", {
        fill: pillTone.fill, border: pillTone.border, fg: pillTone.fg, fontFamily: FONT_MONO, fontSize: 13.5, fontWeight: 700, icon: done ? (result ? "check" : "cross") : null,
    });
    svg.appendChild(svgEl("text", { x: W - 52, y: retY + 114, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "end", "dominant-baseline": "central" }, "O(n) time  |  O(n) space"));

    return svg;
}

function renderInPlaceApproachSvg(snap) {
    const {
        values, nextPtr, fastIdx, slowIdx, prevIdx, currIdx, nextNodeIdx, headIdx,
        phase, severedAfter, mismatchPair, matchPair, done, result, badgeText, badgeTone, badgeIcon, actionText,
    } = snap;
    const n = values.length;
    const W = 920;
    const H = 524;
    const svg = createAtelierCanvas(W, H, `Palindrome Linked List (O(1) space): ${badgeText}`);

    drawAtelierHeader(svg, {
        title: "234. Palindrome Linked List",
        subtitle: "|  Approach 2: Fast/slow + in-place reverse",
        badgeText, badgeTone, badgeIcon, width: W,
    });

    const stageY = 60;
    const stageH = 290;
    drawCard(svg, 32, stageY, W - 64, stageH, done ? (result ? PALETTE.emerald : PALETTE.crimson) : PALETTE.border, done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: stageY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.8, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, `PHASE: ${phase.toUpperCase()}`));
    drawPill(svg, W - 102, stageY + 20, 108, 22, `n = ${n}`, {
        fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 10.2,
    });

    const cy = stageY + 148;
    const { nodes } = computeLinearNodes(n, 72, W - 72, cy);

    // Severed divider line after slow
    if (severedAfter !== null && severedAfter >= 0 && severedAfter < n - 1) {
        const mx = (nodes[severedAfter].x + nodes[severedAfter].w + nodes[severedAfter + 1].x) / 2;
        svg.appendChild(svgEl("line", { x1: mx, y1: cy - 36, x2: mx, y2: cy + 36, stroke: PALETTE.crimson, "stroke-width": 1.8, "stroke-dasharray": "4 4" }));
        svg.appendChild(svgEl("text", { x: mx, y: cy - 44, fill: PALETTE.crimsonBright, "font-family": FONT_MONO, "font-size": 8.6, "text-anchor": "middle" }, "null"));
    }

    // Draw edges according to nextPtr
    for (let i = 0; i < n; i += 1) {
        const to = nextPtr[i];
        if (to === null || to === undefined || to < 0 || to >= n) continue;
        const fromN = nodes[i];
        const toN = nodes[to];
        if (to > i) {
            drawArrowSegment(svg, [fromN.x + fromN.w + 1, cy], [toN.x - 2, cy], PALETTE.borderStrong, { width: 1.8, headLen: 7, headHalfW: 4 });
        } else if (to < i) {
            const p0 = [fromN.x + 2, cy];
            const p2 = [toN.x + toN.w + 2, cy];
            const p1 = [(p0[0] + p2[0]) / 2, cy - 20];
            const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
            svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.emerald, "stroke-width": 2.2, "stroke-linecap": "round" }));
            drawArrowhead(svg, quadBezierPoint(p0, p1, p2, 0.82), p2, PALETTE.emerald, 7.5, 4.2);
        }
    }

    // Compare arc
    const pair = mismatchPair || matchPair;
    if (pair && pair[0] !== pair[1]) {
        const [a, b] = pair;
        const color = mismatchPair ? PALETTE.crimson : PALETTE.emerald;
        const glow = mismatchPair ? PALETTE.crimsonGlow : PALETTE.emeraldGlow;
        const p0 = [nodes[a].cx, nodes[a].y - 4];
        const p2 = [nodes[b].cx, nodes[b].y - 4];
        const p1 = [(p0[0] + p2[0]) / 2, stageY + 46];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: glow, "stroke-width": 7, "stroke-linecap": "round" }));
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: color, "stroke-width": 2.5, "stroke-linecap": "round", "stroke-dasharray": mismatchPair ? "6 4" : null }));
    }

    // Draw nodes
    for (let i = 0; i < n; i += 1) {
        const nd = nodes[i];
        const isMismatch = mismatchPair && (i === mismatchPair[0] || i === mismatchPair[1]);
        const isMatch = matchPair && (i === matchPair[0] || i === matchPair[1]);
        const isRev = nextPtr[i] !== null && nextPtr[i] < i;
        const isMid = severedAfter !== null && i === severedAfter;

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.4;
        if (isMismatch) {
            fill = PALETTE.crimsonBg; border = PALETTE.crimson; fg = PALETTE.crimsonBright; bw = 2.2;
        } else if (isMatch) {
            fill = PALETTE.emeraldBg; border = PALETTE.emerald; fg = PALETTE.emerald; bw = 2.2;
        } else if (phase === "reverse" && i === currIdx) {
            fill = PALETTE.brassBg; border = PALETTE.brass; fg = PALETTE.brassBright; bw = 2.1;
        } else if (isRev || (done && result)) {
            fill = PALETTE.emeraldBg; border = PALETTE.emerald; fg = PALETTE.emerald; bw = 1.6;
        } else if (isMid) {
            fill = PALETTE.indigoBg; border = PALETTE.indigo; fg = PALETTE.text; bw = 1.8;
        } else if (phase === "find mid" && (i === fastIdx || i === slowIdx)) {
            fill = i === fastIdx ? PALETTE.brassBg : PALETTE.tealBg;
            border = i === fastIdx ? PALETTE.brass : PALETTE.teal;
            fg = i === fastIdx ? PALETTE.brassBright : PALETTE.tealBright;
            bw = 2.0;
        }

        drawCard(svg, nd.x, nd.y, nd.w, nd.h, border, bw, fill, 9);
        const s = String(values[i]);
        svg.appendChild(svgEl("text", { x: nd.cx, y: nd.cy - 2, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(s, nd.w - 10, n <= 6 ? 17 : 13, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, s));
        svg.appendChild(svgEl("text", { x: nd.cx, y: nd.y + nd.h - 9, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 8.5, "text-anchor": "middle", "dominant-baseline": "central" }, `#${i}`));
    }

    const topPtrs = [];
    const botPtrs = [];
    if (phase === "find mid") {
        if (fastIdx !== null && fastIdx < n) topPtrs.push({ name: "fast", idx: fastIdx, tone: TONES.brass });
        if (slowIdx !== null && slowIdx < n) botPtrs.push({ name: "slow", idx: slowIdx, tone: TONES.teal });
    } else if (phase === "reverse") {
        if (currIdx !== null && currIdx < n) topPtrs.push({ name: "curr", idx: currIdx, tone: TONES.brass });
        if (nextNodeIdx !== null && nextNodeIdx < n) topPtrs.push({ name: "nextNode", idx: nextNodeIdx, tone: TONES.indigo });
        if (prevIdx !== null && prevIdx < n) botPtrs.push({ name: "prev", idx: prevIdx, tone: TONES.emerald });
    } else {
        if (headIdx !== null && headIdx < n) botPtrs.push({ name: "head", idx: headIdx, tone: TONES.teal });
        if (prevIdx !== null && prevIdx < n) topPtrs.push({ name: "prev", idx: prevIdx, tone: TONES.emerald });
    }
    drawPointerTags(svg, topPtrs, nodes, cy, "top");
    drawPointerTags(svg, botPtrs, nodes, cy, "bottom");

    // Bottom status card
    const retY = stageY + stageH + 16;
    drawCard(svg, 32, retY, W - 64, 136, done ? (result ? PALETTE.emerald : PALETTE.crimson) : PALETTE.border, done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retY + 24, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.8, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "ACTIVE STEP & RETURN"));
    svg.appendChild(svgEl("text", { x: 52, y: retY + 58, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(actionText, 810, 13.5, 9.5, true), "font-weight": 700, "dominant-baseline": "central" }, actionText));
    const pillTone = done ? (result ? TONES.emerald : TONES.crimson) : TONES.neutral;
    drawPill(svg, 150, retY + 102, 196, 34, done ? `return ${result}` : "in progress ...", {
        fill: pillTone.fill, border: pillTone.border, fg: pillTone.fg, fontFamily: FONT_MONO, fontSize: 13, fontWeight: 700, icon: done ? (result ? "check" : "cross") : null,
    });
    svg.appendChild(svgEl("text", { x: W - 52, y: retY + 102, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "end", "dominant-baseline": "central" }, "O(n) time  |  O(1) space"));

    return svg;
}

function validateValues(input) {
    const values = input?.values;
    if (!Array.isArray(values) || values.length < 1) {
        throw new Error("values must contain at least 1 integer (n >= 1).");
    }
    if (values.length > 10) {
        throw new Error("Please enter at most 10 nodes for clear visualization.");
    }
    if (!values.every((x) => Number.isInteger(x))) {
        throw new Error("All node values must be integers.");
    }
    return values.slice();
}

function makeCustomStep(title, note, renderFn) {
    return {
        title,
        note,
        views: [{ type: "custom", frameless: true, render(host) { host.appendChild(renderFn()); } }],
    };
}

function traceStack(input) {
    const values = validateValues(input);
    const n = values.length;
    const stack = [];
    const steps = [];

    const snap = (over) => renderStackApproachSvg({
        values, stack: stack.slice(), currIdx: null, headIdx: null, phase: "push",
        matchedCount: 0, mismatchPair: null, done: false, result: null,
        badgeText: "PUSH", badgeTone: "brass", badgeIcon: null, actionText: "", ...over,
    });

    steps.push(makeCustomStep("Initialize empty nodeStack", `Walk \`curr\` from node #0 to #${n - 1}, pushing every node pointer onto \`nodeStack\`.`, () => snap({
        currIdx: 0, badgeText: "INIT", badgeTone: "neutral", actionText: "stack<ListNode*> nodeStack; ListNode* curr = head;",
    })));

    for (let i = 0; i < n; i += 1) {
        stack.push(i);
        steps.push(makeCustomStep(`Push node #${i} (${values[i]})`, `\`nodeStack.push(curr)\` — stack top is now \`#${i} (${values[i]})\`.`, () => {
            const frozen = stack.slice(0, i + 1);
            return renderStackApproachSvg({
                values, stack: frozen, currIdx: i, headIdx: null, phase: "push",
                matchedCount: 0, mismatchPair: null, done: false, result: null,
                badgeText: "PUSH", badgeTone: "brass", badgeIcon: null,
                actionText: `nodeStack.push(node #${i} [val=${values[i]}]);`,
            });
        }));
    }

    let head = 0;
    const workStack = stack.slice();
    let matchedCount = 0;
    while (head < n && workStack.length > 0) {
        const topIdx = workStack[workStack.length - 1];
        const leftVal = values[head];
        const rightVal = values[topIdx];
        const stackCopy = workStack.slice();

        if (leftVal !== rightVal) {
            const hCopy = head;
            const mCopy = matchedCount;
            steps.push(makeCustomStep(`Mismatch: ${leftVal} != ${rightVal} -> return false`, `\`head->val (${leftVal}) != nodeStack.top()->val (${rightVal})\`. Return \`false\`.`, () => renderStackApproachSvg({
                values, stack: stackCopy, currIdx: null, headIdx: hCopy, phase: "compare",
                matchedCount: mCopy, mismatchPair: [hCopy, topIdx], done: true, result: false,
                badgeText: "MISMATCH", badgeTone: "crimson", badgeIcon: "cross",
                actionText: `head->val (${leftVal}) != nodeStack.top()->val (${rightVal}) -> return false`,
            })));
            Object.assign(steps.at(-1), { result: false, computationComplete: true });
            return steps;
        }

        const hCopy = head;
        matchedCount += 1;
        const mCopy = matchedCount;
        steps.push(makeCustomStep(`Match #${mCopy}: ${leftVal} == ${rightVal}`, `\`node #${hCopy}\` matches popped \`node #${topIdx}\`. Advance \`head\` and pop \`nodeStack\`.`, () => renderStackApproachSvg({
            values, stack: stackCopy, currIdx: null, headIdx: hCopy, phase: "compare",
            matchedCount: mCopy, mismatchPair: null, done: false, result: null,
            badgeText: "MATCH", badgeTone: "emerald", badgeIcon: "check",
            actionText: `node #${hCopy} (${leftVal}) == node #${topIdx} (${rightVal}) -> head = head->next; nodeStack.pop();`,
        })));
        head += 1;
        workStack.pop();
    }

    steps.push(makeCustomStep("Return true", "Every node matched its mirrored counterpart from `nodeStack`.", () => renderStackApproachSvg({
        values, stack: [], currIdx: null, headIdx: null, phase: "compare",
        matchedCount: n, mismatchPair: null, done: true, result: true,
        badgeText: "PALINDROME", badgeTone: "emerald", badgeIcon: "check",
        actionText: "All nodes matched -> return true",
    })));
    Object.assign(steps.at(-1), { result: true, computationComplete: true });
    return steps;
}

function traceInPlace(input) {
    const values = validateValues(input);
    const n = values.length;
    const nextPtr = Array.from({ length: n }, (_, i) => (i + 1 < n ? i + 1 : null));
    let fast = 0;
    let slow = 0;
    const steps = [];

    const capture = (over) => {
        const frozenNext = nextPtr.slice();
        return renderInPlaceApproachSvg({
            values, nextPtr: frozenNext, fastIdx: null, slowIdx: null,
            prevIdx: null, currIdx: null, nextNodeIdx: null, headIdx: null,
            phase: "find mid", severedAfter: null, mismatchPair: null, matchPair: null,
            done: false, result: null, badgeText: "FIND MID", badgeTone: "teal", badgeIcon: null,
            actionText: "", ...over,
        });
    };

    steps.push(makeCustomStep("Start fast = head, slow = head", "Advance `fast` by 2 and `slow` by 1 until `fast` or `fast->next` is null.", () => capture({
        fastIdx: 0, slowIdx: 0, actionText: "ListNode* fast = head; ListNode* slow = head;",
    })));

    while (fast !== null && fast < n && nextPtr[fast] !== null) {
        const f1 = nextPtr[fast];
        fast = f1 !== null && f1 < n ? nextPtr[f1] : null;
        slow = nextPtr[slow];
        const fSnap = fast;
        const sSnap = slow;
        steps.push(makeCustomStep(`Advance fast & slow (slow = #${sSnap})`, `\`fast\` moved to ${fSnap === null ? "nullptr" : `#${fSnap}`}, \`slow\` moved to \`#${sSnap} (${values[sSnap]})\`.`, () => capture({
            fastIdx: fSnap, slowIdx: sSnap, badgeText: "FIND MID", badgeTone: "teal",
            actionText: `fast = ${fSnap === null ? "nullptr" : `#${fSnap}`}; slow = #${sSnap} (${values[sSnap]});`,
        })));
    }

    const mid = slow;
    let curr = nextPtr[mid];
    nextPtr[mid] = null;
    let prev = mid;
    let nextNode = null;

    {
        const pSnap = prev;
        const cSnap = curr;
        const npSnap = nextPtr.slice();
        steps.push(makeCustomStep(`Split at middle node #${mid} (${values[mid]})`, `Set \`curr = slow->next\`, \`slow->next = nullptr\`, and anchor \`prev = slow\`.`, () => renderInPlaceApproachSvg({
            values, nextPtr: npSnap, fastIdx: null, slowIdx: null,
            prevIdx: pSnap, currIdx: cSnap, nextNodeIdx: null, headIdx: null,
            phase: "reverse", severedAfter: mid, mismatchPair: null, matchPair: null,
            done: false, result: null, badgeText: "SPLIT", badgeTone: "indigo", badgeIcon: null,
            actionText: `curr = ${cSnap === null ? "nullptr" : `#${cSnap}`}; slow->next = nullptr; prev = #${mid};`,
        })));
    }

    while (curr !== null && curr < n) {
        nextNode = nextPtr[curr];
        nextPtr[curr] = prev;
        const oldCurr = curr;
        const oldPrev = prev;
        prev = curr;
        curr = nextNode;

        const pSnap = prev;
        const cSnap = curr;
        const nSnap = nextNode;
        const npSnap = nextPtr.slice();
        steps.push(makeCustomStep(`Reverse #${oldCurr}->next = #${oldPrev}`, `Saved \`nextNode\`, pointed \`#${oldCurr}\` backward to \`#${oldPrev}\`, shifted \`prev = #${pSnap}\` and \`curr = ${cSnap === null ? "nullptr" : `#${cSnap}`}\`.`, () => renderInPlaceApproachSvg({
            values, nextPtr: npSnap, fastIdx: null, slowIdx: null,
            prevIdx: pSnap, currIdx: cSnap, nextNodeIdx: nSnap, headIdx: null,
            phase: "reverse", severedAfter: mid, mismatchPair: null, matchPair: null,
            done: false, result: null, badgeText: "REVERSE", badgeTone: "brass", badgeIcon: "left",
            actionText: `node #${oldCurr}->next = #${oldPrev}; prev = #${pSnap}; curr = ${cSnap === null ? "nullptr" : `#${cSnap}`};`,
        })));
    }

    let head = 0;
    const revNext = nextPtr.slice();
    while (prev !== null && head !== null) {
        const pSnap = prev;
        const hSnap = head;
        if (values[pSnap] !== values[hSnap]) {
            steps.push(makeCustomStep(`Mismatch: ${values[pSnap]} != ${values[hSnap]} -> return false`, `\`prev->val (${values[pSnap]}) != head->val (${values[hSnap]})\`. Not a palindrome.`, () => renderInPlaceApproachSvg({
                values, nextPtr: revNext, fastIdx: null, slowIdx: null,
                prevIdx: pSnap, currIdx: null, nextNodeIdx: null, headIdx: hSnap,
                phase: "compare", severedAfter: mid, mismatchPair: [hSnap, pSnap], matchPair: null,
                done: true, result: false, badgeText: "MISMATCH", badgeTone: "crimson", badgeIcon: "cross",
                actionText: `prev->val (${values[pSnap]}) != head->val (${values[hSnap]}) -> return false`,
            })));
            Object.assign(steps.at(-1), { result: false, computationComplete: true });
            return steps;
        }
        steps.push(makeCustomStep(`Match: ${values[pSnap]} == ${values[hSnap]}`, `\`head (#${hSnap})\` and \`prev (#${pSnap})\` match; move both pointers inward.`, () => renderInPlaceApproachSvg({
            values, nextPtr: revNext, fastIdx: null, slowIdx: null,
            prevIdx: pSnap, currIdx: null, nextNodeIdx: null, headIdx: hSnap,
            phase: "compare", severedAfter: mid, mismatchPair: null, matchPair: [hSnap, pSnap],
            done: false, result: null, badgeText: "MATCH", badgeTone: "emerald", badgeIcon: "check",
            actionText: `prev (#${pSnap}) == head (#${hSnap}) == ${values[hSnap]} -> advance both`,
        })));
        prev = revNext[prev];
        head = revNext[head];
    }

    steps.push(makeCustomStep("Return true", "Both halves matched inward until `prev` reached `nullptr`.", () => renderInPlaceApproachSvg({
        values, nextPtr: revNext, fastIdx: null, slowIdx: null,
        prevIdx: null, currIdx: null, nextNodeIdx: null, headIdx: null,
        phase: "compare", severedAfter: mid, mismatchPair: null, matchPair: null,
        done: true, result: true, badgeText: "PALINDROME", badgeTone: "emerald", badgeIcon: "check",
        actionText: "All compared pairs matched -> return true",
    })));
    Object.assign(steps.at(-1), { result: true, computationComplete: true });
    return steps;
}

export default {
    id: 234,
    title: "234. Palindrome Linked List",
    subtitle: "Compare $O(n)$-space stack reversal with $O(1)$-space fast/slow midpoint detection and in-place second-half reversal.",
    stageOnly: true,
    presets: [
        { name: "Even Palindrome", input: { values: [1, 2, 2, 1] } },
        { name: "Odd Palindrome", input: { values: [1, 2, 3, 2, 1] } },
        { name: "Not Palindrome", input: { values: [1, 2, 3, 4] } },
        { name: "Single Node", input: { values: [7] } },
    ],
    fields: [
        {
            key: "values",
            label: "values (comma-separated integers, 1–10 nodes)",
            type: "array",
            placeholder: "1, 2, 2, 1",
        },
    ],
    randomInput() {
        const len = 3 + Math.floor(Math.random() * 5);
        const makePal = Math.random() < 0.6;
        if (makePal) {
            const half = Array.from({ length: Math.ceil(len / 2) }, () => 1 + Math.floor(Math.random() * 9));
            const mirror = half.slice(0, Math.floor(len / 2)).reverse();
            return { values: half.concat(mirror) };
        }
        return { values: Array.from({ length: len }, () => 1 + Math.floor(Math.random() * 9)) };
    },
    approaches: [
        {
            name: "Approach 1: Stack Comparison",
            subtitle: "Push all node pointers onto `nodeStack`, then compare popped reverse order against `head`.",
            code: [
                "stack<ListNode*> nodeStack;",
                "ListNode* curr = head;",
                "while (curr) {",
                "    nodeStack.push(curr);",
                "    curr = curr->next;",
                "}",
                "while (head && nodeStack.size()) {",
                "    if (head->val != nodeStack.top()->val)",
                "        return false;",
                "    head = head->next;",
                "    nodeStack.pop();",
                "}",
                "return true;",
            ],
            trace: traceStack,
        },
        {
            name: "Approach 2: Fast/Slow + Reverse Second Half",
            subtitle: "Find middle via `fast`/`slow`, reverse `slow->next` onward anchored at `prev = slow`, then compare inward.",
            code: [
                "ListNode* fast = head;",
                "ListNode* slow = head;",
                "while (fast && fast->next) {",
                "    fast = fast->next->next;",
                "    slow = slow->next;",
                "}",
                "ListNode* curr = slow->next;",
                "slow->next = nullptr;",
                "ListNode* prev = slow;",
                "ListNode* nextNode = nullptr;",
                "while (curr) {",
                "    nextNode = curr->next;",
                "    curr->next = prev;",
                "    prev = curr;",
                "    curr = nextNode;",
                "}",
                "while (prev && head) {",
                "    if (prev->val != head->val)",
                "        return false;",
                "    prev = prev->next;",
                "    head = head->next;",
                "}",
                "return true;",
            ],
            trace: traceInPlace,
        },
    ],
};
