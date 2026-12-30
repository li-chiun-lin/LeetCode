/**
 * Interactive obsidian atelier SVG stage for LeetCode #382:
 * Linked List Random Node.
 * Grounded strictly in `0/382. Linked List Random Node.md`:
 *   - ListNode* curr = listHead;
 *   - int chosen = 0, count = 1;
 *   - while (curr) { if (rand() % count == 0) chosen = curr->val; ++count; curr = curr->next; }
 *   - return chosen;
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
    fitFontSize,
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

const STAGE_W = 920;

function makeRng(seed) {
    let s = (Number(seed) | 0) || 42;
    return () => {
        s = (s + 0x6d2b79f5) | 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) % 100000;
    };
}

function randomInput() {
    const n = 4 + Math.floor(Math.random() * 5); // 4..8 nodes
    const head = Array.from({ length: n }, () => Math.floor(Math.random() * 30) - 5);
    const seed = 1 + Math.floor(Math.random() * 999);
    return { head, seed };
}

function renderReservoirSvg(snap) {
    const { head } = snap;
    const n = head.length;
    const listY = 60;
    const listH = 196;
    const regY = 270;
    const regH = 148;
    const retY = 432;
    const totalH = retY + 64 + 22;

    const svg = createAtelierCanvas(STAGE_W, totalH, `Linked List Random Node: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "382. Linked List Random Node",
        subtitle: `|  n = ${n} nodes  |  Single-pass reservoir sampling`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Singly Linked List Card
    drawCard(svg, 32, listY, 856, listH);
    svg.appendChild(svgEl("text", { x: 52, y: listY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "listHead"));
    svg.appendChild(svgEl("text", { x: 132, y: listY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" }, "(each node ends with uniform probability 1 / n)"));

    const maxVisible = 10;
    const countShown = Math.min(n, maxVisible);
    const nodeW = countShown <= 6 ? 86 : countShown <= 8 ? 72 : 58;
    const nodeH = 54;
    const arrowGap = countShown <= 6 ? 34 : countShown <= 8 ? 24 : 18;
    const totalListW = countShown * nodeW + (countShown - 1) * arrowGap + 56;
    const startX = Math.max(52, 460 - totalListW / 2);
    const ny = listY + 86;

    const nodeBoxes = [];
    for (let i = 0; i < countShown; i += 1) {
        const x = startX + i * (nodeW + arrowGap);
        const cx = x + nodeW / 2;
        const isCurr = snap.currIdx === i;
        const isChosen = snap.chosenIdx === i;
        const isVisited = snap.visitedCount > i;

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.4;

        if (isCurr && snap.replaced) {
            svg.appendChild(svgEl("rect", { x: x - 4, y: ny - 4, width: nodeW + 8, height: nodeH + 8, rx: 13, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4 }));
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.2;
        } else if (isCurr) {
            svg.appendChild(svgEl("rect", { x: x - 3.5, y: ny - 3.5, width: nodeW + 7, height: nodeH + 7, rx: 12, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 3.5 }));
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            bw = 2.1;
        } else if (isChosen) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 1.9;
        } else if (isVisited) {
            fill = PALETTE.indigoBg;
            border = PALETTE.borderStrong;
            fg = PALETTE.textMuted;
        }

        // Next-pointer divider inside node box
        svg.appendChild(svgEl("rect", { x, y: ny, width: nodeW, height: nodeH, rx: 10, fill, stroke: border, "stroke-width": bw }));
        const splitX = x + nodeW - 18;
        svg.appendChild(svgEl("line", { x1: splitX, y1: ny + 6, x2: splitX, y2: ny + nodeH - 6, stroke: border, "stroke-width": 1, "stroke-opacity": 0.65 }));
        svg.appendChild(svgEl("circle", { cx: splitX + 9, cy: ny + nodeH / 2, r: 2.6, fill: border }));

        const valStr = String(head[i]);
        svg.appendChild(
            svgEl("text", { x: x + (nodeW - 18) / 2, y: ny + nodeH / 2, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(valStr, nodeW - 26, 18, 10, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, valStr)
        );

        svg.appendChild(svgEl("text", { x: cx, y: ny + nodeH + 16, fill: isChosen ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, `c = ${i + 1}`));

        if (isCurr) {
            drawPill(svg, cx, ny - 26, Math.min(68, nodeW), 20, "curr", {
                fill: snap.replaced ? PALETTE.emeraldBg : PALETTE.brassBg,
                border: snap.replaced ? PALETTE.emerald : PALETTE.brass,
                fg: snap.replaced ? PALETTE.emerald : PALETTE.brassBright,
                fontFamily: FONT_MONO,
                fontSize: 10.5,
                fontWeight: 700,
            });
            drawVectorIcon(svg, cx, ny - 9, "down", snap.replaced ? PALETTE.emerald : PALETTE.brass, 0.78);
        } else if (isChosen) {
            drawPill(svg, cx, ny - 24, Math.min(72, nodeW + 4), 19, "chosen", {
                fill: PALETTE.emeraldBg,
                border: PALETTE.emerald,
                fg: PALETTE.emerald,
                fontFamily: FONT_MONO,
                fontSize: 9.8,
                fontWeight: 700,
            });
        }

        if (i < countShown - 1) {
            drawArrowSegment(svg, [x + nodeW - 4, ny + nodeH / 2], [x + nodeW + arrowGap - 2, ny + nodeH / 2], PALETTE.borderStrong, { width: 1.8, headLen: 7, headHalfW: 3.8 });
        } else {
            drawArrowSegment(svg, [x + nodeW - 4, ny + nodeH / 2], [x + nodeW + 20, ny + nodeH / 2], PALETTE.borderStrong, { width: 1.6, headLen: 6, headHalfW: 3.4 });
            svg.appendChild(svgEl("text", { x: x + nodeW + 26, y: ny + nodeH / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" }, n > maxVisible ? `...+${n - maxVisible}` : "null"));
        }

        nodeBoxes.push({ x, y: ny, w: nodeW, h: nodeH, cx, cy: ny + nodeH / 2 });
    }

    // Middle Card: Reservoir Decision & Probability Bars
    drawCard(svg, 32, regY, 856, regH);
    svg.appendChild(svgEl("text", { x: 52, y: regY + 22, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RESERVOIR DECISION"));

    const bY = regY + 46;
    drawCard(svg, 52, bY, 240, 48, PALETTE.borderStrong, 1.3, PALETTE.cardInner, 8);
    drawCard(svg, 310, bY, 300, 48, snap.replaced ? PALETTE.emerald : snap.phase === "step" ? PALETTE.crimson : PALETTE.borderStrong, 1.5, snap.replaced ? PALETTE.emeraldBg : snap.phase === "step" ? PALETTE.crimsonBg : PALETTE.cardInner, 8);
    drawCard(svg, 628, bY, 240, 48, snap.chosenIdx !== null ? PALETTE.emerald : PALETTE.borderStrong, 1.5, snap.chosenIdx !== null ? PALETTE.emeraldBg : PALETTE.cardInner, 8);

    svg.appendChild(svgEl("text", { x: 172, y: bY + 24, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.countLabel));
    svg.appendChild(svgEl("text", { x: 460, y: bY + 24, fill: snap.replaced ? PALETTE.emerald : snap.phase === "step" ? PALETTE.crimsonBright : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(snap.rollText, 276, 13, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.rollText));
    svg.appendChild(svgEl("text", { x: 748, y: bY + 24, fill: snap.chosenIdx !== null ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.chosenIdx !== null ? `chosen = ${head[snap.chosenIdx]}` : "chosen = 0"));

    // Probability progress bar inside middle card
    const barX = 52;
    const barY = regY + 114;
    const barW = 816;
    const barH = 14;
    drawCard(svg, barX, barY, barW, barH, PALETTE.border, 1, PALETTE.cardInner, 7);
    const segW = barW / Math.max(1, snap.visitedCount || 1);
    if (snap.visitedCount > 0) {
        for (let i = 0; i < snap.visitedCount; i += 1) {
            const isSel = i === snap.chosenIdx;
            svg.appendChild(svgEl("rect", { x: barX + i * segW + 1, y: barY + 1, width: Math.max(2, segW - 2), height: barH - 2, rx: 5, fill: isSel ? PALETTE.emerald : PALETTE.indigoBg, stroke: isSel ? PALETTE.emerald : PALETTE.borderStrong, "stroke-width": 1 }));
        }
        svg.appendChild(
            svgEl("text", { x: 460, y: barY - 11, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, `After ${snap.visitedCount} node${snap.visitedCount === 1 ? "" : "s"}, each seen node has exact probability 1 / ${snap.visitedCount}`)
        );
    }

    // Arc connecting chosen node to chosen register box
    if (snap.chosenIdx !== null && snap.chosenIdx < nodeBoxes.length && snap.replaced) {
        const nb = nodeBoxes[snap.chosenIdx];
        const p0 = [nb.cx, nb.y + nb.h + 4];
        const p2 = [748, bY - 2];
        const p1 = [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2 + 12];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 5.5, "stroke-linecap": "round" }));
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.emerald, "stroke-width": 2.2, "stroke-linecap": "round" }));
        drawArrowhead(svg, quadBezierPoint(p0, p1, p2, 0.88), p2, PALETTE.emerald, 8, 4.4);
    }

    // Return Card
    const done = snap.phase === "done";
    drawCard(svg, 32, retY, 856, 64, done ? PALETTE.emerald : PALETTE.border, done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retY + 32, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    drawPill(svg, 220, retY + 32, 168, 34, done ? `chosen = ${head[snap.chosenIdx]}` : "chosen = ?", {
        fill: done ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: done ? PALETTE.emerald : PALETTE.borderStrong,
        fg: done ? PALETTE.emerald : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 15,
        fontWeight: 700,
        icon: done ? "check" : null,
        iconScale: 0.9,
    });
    svg.appendChild(svgEl("text", { x: 868, y: retY + 32, fill: done ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "end", "dominant-baseline": "central" }, snap.footerRight));

    return svg;
}

export default {
    id: 382,
    title: "382. Linked List Random Node",
    subtitle: "Traverse the linked list once and replace `chosen` with probability `1 / count` at each node.",
    stageOnly: true,
    presets: [
        { name: "Example 1 [1, 2, 3]", input: { head: [1, 2, 3], seed: 42 } },
        { name: "Five Nodes (seed 7)", input: { head: [10, 20, 30, 40, 50], seed: 7 } },
        { name: "Six Nodes (seed 13)", input: { head: [4, 8, 15, 16, 23, 42], seed: 13 } },
        { name: "Single Node", input: { head: [99], seed: 1 } },
    ],
    fields: [
        {
            key: "head",
            label: "Linked list values (comma-separated integers)",
            type: "array",
            placeholder: "1, 2, 3",
        },
        {
            key: "seed",
            label: "Random seed (reproducible rand() draws)",
            type: "number",
            placeholder: "42",
        },
    ],
    code: [
        "ListNode* curr = listHead;",
        "int chosen = 0;",
        "int count = 1;",
        "",
        "while (curr) {",
        "    if (rand() % count == 0)",
        "        chosen = curr->val;",
        "",
        "    ++count;",
        "    curr = curr->next;",
        "}",
        "",
        "return chosen;",
    ],
    randomInput,
    trace(input) {
        const head = input?.head;
        if (!Array.isArray(head) || head.length < 1) {
            throw new Error("head must contain at least 1 integer.");
        }
        if (head.length > 24) {
            throw new Error("Please enter at most 24 nodes for clear visualization.");
        }
        if (!head.every((v) => Number.isInteger(v))) {
            throw new Error("All node values must be integers.");
        }
        const rng = makeRng(input?.seed ?? 42);
        const steps = [];

        const push = (title, note, extra) => {
            if (steps.length >= 180) return;
            steps.push({
                title,
                note,
                views: [
                    {
                        type: "custom",
                        frameless: true,
                        render(host) {
                            host.appendChild(renderReservoirSvg({ head, ...extra }));
                        },
                    },
                ],
            });
        };

        push("Initialize curr = listHead, count = 1", "Walk the list once; replace chosen whenever rand() % count == 0.", {
            phase: "init", badgeText: "INIT", badgeTone: "neutral", badgeIcon: null,
            currIdx: null, chosenIdx: null, visitedCount: 0, replaced: false,
            countLabel: "count = 1", rollText: "rand() % count == 0",
            footerRight: "O(n) time  |  O(1) extra space",
        });

        let chosenIdx = null;
        for (let i = 0; i < head.length; i += 1) {
            const count = i + 1;
            const r = rng();
            const mod = r % count;
            const hit = mod === 0;
            if (hit) chosenIdx = i;

            push(
                `Node c = ${count} (val = ${head[i]}): ${hit ? "REPLACE" : "KEEP"}`,
                `rand() % ${count} = ${mod} -> ${hit ? `update chosen = ${head[i]}` : `keep chosen = ${head[chosenIdx]}`}.`,
                {
                    phase: "step",
                    badgeText: hit ? "REPLACE" : "KEEP",
                    badgeTone: hit ? "emerald" : "brass",
                    badgeIcon: hit ? "check" : null,
                    currIdx: i,
                    chosenIdx,
                    visitedCount: count,
                    replaced: hit,
                    countLabel: `count = ${count} (p = 1/${count})`,
                    rollText: `${r} % ${count} = ${mod} (${hit ? "HIT" : "MISS"})`,
                    footerRight: `visited ${count} / ${head.length}`,
                }
            );
        }

        push(
            `Return chosen = ${head[chosenIdx]}`,
            `Traversal complete. Every node had final selection probability 1/${head.length}.`,
            {
                phase: "done",
                badgeText: "COMPLETE",
                badgeTone: "emerald",
                badgeIcon: "check",
                currIdx: null,
                chosenIdx,
                visitedCount: head.length,
                replaced: false,
                countLabel: `count = ${head.length + 1} (done)`,
                rollText: "curr == nullptr",
                footerRight: `Uniform probability: 1 / ${head.length}`,
            }
        );

        Object.assign(steps[steps.length - 1], { result: head[chosenIdx], computationComplete: true });
        return steps;
    },
};
