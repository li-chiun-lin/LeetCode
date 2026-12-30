/**
 * Bespoke obsidian atelier SVG visualization for LeetCode #116:
 * Populating Next Right Pointers in Each Node.
 * Grounded strictly in `0/116. Populating Next Right Pointers in Each Node.md`:
 *   - queue<Node*> levelQueue;
 *   - Right-to-left level-order BFS: levelSize = levelQueue.size(), nextRight = NULL
 *   - current->next = nextRight; nextRight = current;
 *   - Push current->right BEFORE current->left.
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

function parsePerfectTree(raw) {
    const str = String(raw ?? "").trim();
    if (!str) return { root: null, nodes: [], levels: [], height: 0 };

    const tokens = str.split(",").map((t) => t.trim()).filter((t) => t !== "");
    if (tokens.length === 1 && tokens[0].toLowerCase() === "null") {
        return { root: null, nodes: [], levels: [], height: 0 };
    }

    const validSizes = new Set([1, 3, 7, 15]);
    if (!validSizes.has(tokens.length)) {
        throw new Error(
            `Perfect binary tree must have 1, 3, 7, or 15 nodes (got ${tokens.length}).`
        );
    }

    const vals = tokens.map((t, i) => {
        if (t.toLowerCase() === "null") {
            throw new Error(`Node at index ${i} cannot be null in a perfect binary tree.`);
        }
        const num = Number(t);
        if (!Number.isInteger(num)) {
            throw new Error(`Invalid integer "${t}" at index ${i}.`);
        }
        if (Math.abs(num) > 999) {
            throw new Error(`Please keep node values between -999 and 999 (got ${num}).`);
        }
        return num;
    });

    const nodes = vals.map((val, id) => ({
        id,
        val,
        level: Math.floor(Math.log2(id + 1)),
        posInLevel: id - (Math.pow(2, Math.floor(Math.log2(id + 1))) - 1),
        left: 2 * id + 1 < vals.length ? 2 * id + 1 : null,
        right: 2 * id + 2 < vals.length ? 2 * id + 2 : null,
    }));

    const height = Math.round(Math.log2(vals.length + 1));
    const levels = Array.from({ length: height }, () => []);
    for (const node of nodes) {
        levels[node.level].push(node);
    }

    return { root: nodes[0], nodes, levels, height };
}

function layoutPerfectTree(tree, cardX, cardY, cardW, cardH) {
    const coords = new Map();
    if (!tree.root) return { coords, radius: 22, levelYs: [] };

    const h = tree.height;
    const radius = h <= 2 ? 24 : h === 3 ? 21 : 17;
    const padLeft = 64;
    const padRight = 104; // reserve room for "-> NULL" cap on rightmost node
    const usableW = cardW - padLeft - padRight;
    const topY = cardY + (h === 1 ? cardH / 2 : 58);
    const botY = cardY + cardH - (h === 1 ? cardH / 2 : 46);
    const levelGap = h === 1 ? 0 : (botY - topY) / (h - 1);
    const levelYs = [];

    for (let lv = 0; lv < h; lv += 1) {
        const y = h === 1 ? topY : topY + lv * levelGap;
        levelYs.push(y);
        const count = 1 << lv;
        for (let p = 0; p < count; p += 1) {
            const id = (1 << lv) - 1 + p;
            const x = cardX + padLeft + ((p + 0.5) / count) * usableW;
            coords.set(id, { x, y, level: lv, pos: p });
        }
    }
    return { coords, radius, levelYs };
}

function renderQueueWindow(queueIds, nodes, cardX, cardY, cardW, cardH, highlightIds) {
    const g = svgEl("g");
    const MAX_SLOTS = 8;
    const innerX = cardX + 18;
    const innerW = cardW - 36;
    const slotY = cardY + 52;
    const slotH = 38;

    if (queueIds.length === 0) {
        drawCard(g, innerX, slotY, innerW, slotH, PALETTE.border, 1.1, PALETTE.cardInner, 8);
        g.appendChild(
            svgEl(
                "text",
                {
                    x: innerX + innerW / 2,
                    y: slotY + slotH / 2,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 11.5,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                "empty queue"
            )
        );
        return g;
    }

    let items = [];
    if (queueIds.length <= MAX_SLOTS) {
        items = queueIds.map((id, i) => ({ kind: "node", id, idx: i }));
    } else {
        const head = queueIds.slice(0, 4).map((id, i) => ({ kind: "node", id, idx: i }));
        const tail = queueIds.slice(-3).map((id, i) => ({
            kind: "node",
            id,
            idx: queueIds.length - 3 + i,
        }));
        items = [
            ...head,
            { kind: "ellipsis", text: `+${queueIds.length - 7}` },
            ...tail,
        ];
    }

    const gap = 7;
    const count = items.length;
    const slotW = Math.min(54, Math.floor((innerW - (count - 1) * gap) / count));
    const totalW = count * slotW + (count - 1) * gap;
    const startX = innerX + (innerW - totalW) / 2;

    g.appendChild(
        svgEl(
            "text",
            {
                x: startX,
                y: slotY - 9,
                fill: PALETTE.brassBright,
                "font-family": FONT_UI,
                "font-size": 9.5,
                "font-weight": 700,
                "letter-spacing": "0.05em",
            },
            "FRONT"
        )
    );
    g.appendChild(
        svgEl(
            "text",
            {
                x: startX + totalW,
                y: slotY - 9,
                fill: PALETTE.textSubtle,
                "font-family": FONT_UI,
                "font-size": 9.5,
                "font-weight": 700,
                "text-anchor": "end",
                "letter-spacing": "0.05em",
            },
            "BACK"
        )
    );

    items.forEach((item, pos) => {
        const x = startX + pos * (slotW + gap);
        if (item.kind === "ellipsis") {
            g.appendChild(
                svgEl("rect", {
                    x,
                    y: slotY,
                    width: slotW,
                    height: slotH,
                    rx: 7,
                    fill: PALETTE.cardInner,
                    stroke: PALETTE.border,
                    "stroke-width": 1,
                    "stroke-dasharray": "3 3",
                })
            );
            g.appendChild(
                svgEl(
                    "text",
                    {
                        x: x + slotW / 2,
                        y: slotY + slotH / 2,
                        fill: PALETTE.textSubtle,
                        "font-family": FONT_MONO,
                        "font-size": 10.5,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    item.text
                )
            );
            return;
        }

        const valStr = String(nodes[item.id].val);
        const isJustEnq = highlightIds.has(item.id);
        const isFront = pos === 0;
        let fill = PALETTE.indigoBg;
        let border = PALETTE.indigo;
        let fg = PALETTE.text;
        let bw = 1.4;

        if (isJustEnq) {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
            bw = 1.9;
        } else if (isFront) {
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            bw = 1.8;
        }

        drawCard(g, x, slotY, slotW, slotH, border, bw, fill, 7);
        g.appendChild(
            svgEl(
                "text",
                {
                    x: x + slotW / 2,
                    y: slotY + slotH / 2,
                    fill: fg,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(valStr, slotW - 10, 13.5, 9.5, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                valStr
            )
        );
    });

    return g;
}

function renderConnectSvg(snap) {
    const { tree } = snap;
    const h = Math.max(1, tree.height);
    const treeCardY = 60;
    const treeCardH = h === 1 ? 190 : h === 2 ? 236 : h === 3 ? 286 : 332;
    const bottomY = treeCardY + treeCardH + 14;
    const bottomH = 122;
    const totalH = bottomY + bottomH + 22;

    const svg = createAtelierCanvas(
        920,
        totalH,
        `Populating Next Right Pointers state: ${snap.badgeText}`
    );

    drawAtelierHeader(svg, {
        title: "116. Next Right Pointers",
        subtitle: `|  n = ${tree.nodes.length}  |  Right-to-left BFS`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Main tree card
    drawCard(svg, 32, treeCardY, 856, treeCardH);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: 52,
                y: treeCardY + 18,
                fill: PALETTE.textMuted,
                "font-family": FONT_UI,
                "font-size": 10.5,
                "font-weight": 700,
                "letter-spacing": "0.06em",
                "dominant-baseline": "central",
            },
            "PERFECT BINARY TREE  +  NEXT POINTERS"
        )
    );

    const linkedCount = snap.nextLinks.size;
    drawPill(
        svg,
        806,
        treeCardY + 18,
        124,
        22,
        `linked ${linkedCount}/${tree.nodes.length}`,
        {
            fill: linkedCount === tree.nodes.length && tree.nodes.length > 0 ? PALETTE.emeraldBg : PALETTE.cardInner,
            border: linkedCount === tree.nodes.length && tree.nodes.length > 0 ? PALETTE.emerald : PALETTE.borderStrong,
            fg: linkedCount === tree.nodes.length && tree.nodes.length > 0 ? PALETTE.emerald : PALETTE.textMuted,
            fontFamily: FONT_MONO,
            fontSize: 10.2,
            fontWeight: 600,
        }
    );

    if (!tree.root) {
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: 460,
                    y: treeCardY + treeCardH / 2,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 16,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                "root == NULL  ->  return NULL"
            )
        );
    } else {
        const { coords, radius, levelYs } = layoutPerfectTree(
            tree,
            32,
            treeCardY,
            856,
            treeCardH
        );

        // Active level band
        if (snap.activeLevel !== null && snap.activeLevel < levelYs.length) {
            const ly = levelYs[snap.activeLevel];
            svg.appendChild(
                svgEl("rect", {
                    x: 46,
                    y: ly - radius - 11,
                    width: 828,
                    height: (radius + 11) * 2,
                    rx: 12,
                    fill: PALETTE.brassBg,
                    "fill-opacity": 0.42,
                    stroke: PALETTE.brass,
                    "stroke-opacity": 0.35,
                    "stroke-width": 1,
                    "stroke-dasharray": "5 4",
                })
            );
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: 56,
                        y: ly,
                        fill: PALETTE.brassBright,
                        "font-family": FONT_MONO,
                        "font-size": 9.5,
                        "font-weight": 700,
                        "dominant-baseline": "central",
                    },
                    `L${snap.activeLevel}`
                )
            );
        } else {
            for (let lv = 0; lv < levelYs.length; lv += 1) {
                svg.appendChild(
                    svgEl(
                        "text",
                        {
                            x: 56,
                            y: levelYs[lv],
                            fill: PALETTE.textSubtle,
                            "font-family": FONT_MONO,
                            "font-size": 9.5,
                            "dominant-baseline": "central",
                        },
                        `L${lv}`
                    )
                );
            }
        }

        // Tree structural edges
        for (const node of tree.nodes) {
            const p = coords.get(node.id);
            for (const childId of [node.left, node.right]) {
                if (childId === null) continue;
                const c = coords.get(childId);
                const isJustEnqEdge =
                    node.id === snap.currentId && snap.enqueuedIds.has(childId);
                svg.appendChild(
                    svgEl("line", {
                        x1: p.x,
                        y1: p.y,
                        x2: c.x,
                        y2: c.y,
                        stroke: isJustEnqEdge ? PALETTE.teal : PALETTE.borderStrong,
                        "stroke-width": isJustEnqEdge ? 2.4 : 1.5,
                        "stroke-opacity": isJustEnqEdge ? 0.95 : 0.72,
                    })
                );
            }
        }

        // Draw already-established next links (and highlight active newly wired link)
        const arrowLayer = svgEl("g");
        for (const [fromId, toId] of snap.nextLinks.entries()) {
            const fromPos = coords.get(fromId);
            const isFresh = snap.justLinkedFrom === fromId;
            const color = isFresh ? PALETTE.emerald : PALETTE.tealBright;
            const glow = isFresh ? PALETTE.emeraldGlow : PALETTE.tealGlow;
            const width = isFresh ? 2.8 : 1.9;

            if (toId === null) {
                const startX = fromPos.x + radius + 3;
                const endX = Math.min(826, startX + (h <= 2 ? 42 : h === 3 ? 34 : 24));
                if (isFresh) {
                    arrowLayer.appendChild(
                        svgEl("line", {
                            x1: startX,
                            y1: fromPos.y,
                            x2: endX,
                            y2: fromPos.y,
                            stroke: glow,
                            "stroke-width": 6,
                            "stroke-linecap": "round",
                        })
                    );
                }
                drawArrowSegment(arrowLayer, [startX, fromPos.y], [endX, fromPos.y], color, {
                    width,
                    headLen: 6.8,
                    headHalfW: 3.8,
                });
                const nullW = 34;
                const nullH = 18;
                drawPill(arrowLayer, endX + nullW / 2 + 3, fromPos.y, nullW, nullH, "NULL", {
                    fill: isFresh ? PALETTE.emeraldBg : PALETTE.cardInner,
                    border: isFresh ? PALETTE.emerald : PALETTE.borderStrong,
                    fg: isFresh ? PALETTE.emerald : PALETTE.textMuted,
                    fontFamily: FONT_MONO,
                    fontSize: 8.5,
                    fontWeight: 700,
                    strokeWidth: 1.1,
                });
            } else {
                const toPos = coords.get(toId);
                const p0 = [fromPos.x + radius + 3, fromPos.y];
                const p1 = [toPos.x - radius - 3, toPos.y];
                if (isFresh) {
                    arrowLayer.appendChild(
                        svgEl("line", {
                            x1: p0[0],
                            y1: p0[1],
                            x2: p1[0],
                            y2: p1[1],
                            stroke: glow,
                            "stroke-width": 6.5,
                            "stroke-linecap": "round",
                        })
                    );
                }
                drawArrowSegment(arrowLayer, p0, p1, color, {
                    width,
                    headLen: 7.5,
                    headHalfW: 4.1,
                });
            }
        }

        // Nodes
        const queueSet = new Set(snap.queueIds);
        for (const node of tree.nodes) {
            const p = coords.get(node.id);
            const isCurrent = node.id === snap.currentId;
            const isNextRight = node.id === snap.nextRightId && !isCurrent;
            const isLinked = snap.nextLinks.has(node.id);
            const isJustEnq = snap.enqueuedIds.has(node.id);
            const inQueue = queueSet.has(node.id);

            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.text;
            let bw = 1.6;

            if (isCurrent) {
                svg.appendChild(
                    svgEl("circle", {
                        cx: p.x,
                        cy: p.y,
                        r: radius + 5,
                        fill: "none",
                        stroke: snap.phase === "enqueue" ? PALETTE.tealGlow : PALETTE.brassGlow,
                        "stroke-width": 4,
                    })
                );
                fill = snap.phase === "enqueue" ? PALETTE.tealBg : PALETTE.brassBg;
                border = snap.phase === "enqueue" ? PALETTE.teal : PALETTE.brass;
                fg = snap.phase === "enqueue" ? PALETTE.tealBright : PALETTE.brassBright;
                bw = 2.4;
            } else if (isJustEnq) {
                fill = PALETTE.tealBg;
                border = PALETTE.teal;
                fg = PALETTE.tealBright;
                bw = 2.2;
            } else if (isLinked) {
                fill = snap.done ? PALETTE.emeraldBg : PALETTE.indigoBg;
                border = snap.done ? PALETTE.emerald : PALETTE.teal;
                fg = snap.done ? PALETTE.emerald : PALETTE.text;
                bw = 1.8;
            } else if (inQueue) {
                fill = PALETTE.indigoBg;
                border = PALETTE.indigo;
                fg = PALETTE.text;
                bw = 1.7;
            }

            svg.appendChild(
                svgEl("circle", {
                    cx: p.x,
                    cy: p.y,
                    r: radius,
                    fill,
                    stroke: border,
                    "stroke-width": bw,
                })
            );

            const valStr = String(node.val);
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: p.x,
                        y: p.y,
                        fill: fg,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(valStr, radius * 1.6, h <= 3 ? 14 : 11.5, 8.5, true),
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    valStr
                )
            );

            if (isCurrent) {
                drawPill(svg, p.x, p.y - radius - 14, 54, 16, "current", {
                    fill: snap.phase === "enqueue" ? PALETTE.tealBg : PALETTE.brassBg,
                    border: snap.phase === "enqueue" ? PALETTE.teal : PALETTE.brass,
                    fg: snap.phase === "enqueue" ? PALETTE.tealBright : PALETTE.brassBright,
                    fontFamily: FONT_MONO,
                    fontSize: 8.8,
                    fontWeight: 700,
                    strokeWidth: 1.1,
                });
            } else if (isNextRight) {
                drawPill(svg, p.x, p.y - radius - 14, 64, 16, "nextRight", {
                    fill: PALETTE.emeraldBg,
                    border: PALETTE.emerald,
                    fg: PALETTE.emerald,
                    fontFamily: FONT_MONO,
                    fontSize: 8.4,
                    fontWeight: 700,
                    strokeWidth: 1.1,
                });
            }
        }

        // Top-layer next-pointer arrows
        svg.appendChild(arrowLayer);
    }

    // Bottom Left Card: Level State
    drawCard(svg, 32, bottomY, 404, bottomH, snap.done ? PALETTE.emerald : PALETTE.border, snap.done ? 1.8 : 1.4);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: 52,
                y: bottomY + 19,
                fill: PALETTE.textMuted,
                "font-family": FONT_UI,
                "font-size": 10.5,
                "font-weight": 700,
                "letter-spacing": "0.06em",
                "dominant-baseline": "central",
            },
            "LEVEL STATE"
        )
    );

    const curLabel = snap.currentId !== null ? `${tree.nodes[snap.currentId].val}` : "NULL";
    const nxtLabel = snap.nextRightId !== null ? `${tree.nodes[snap.nextRightId].val}` : "NULL";

    const chipY = bottomY + 54;
    const chipSpecs = [
        { k: "levelSize", v: String(snap.levelSize), tone: "brass" },
        { k: "current", v: curLabel, tone: snap.currentId !== null ? "teal" : "neutral" },
        { k: "nextRight", v: nxtLabel, tone: snap.nextRightId !== null ? "emerald" : "neutral" },
    ];
    chipSpecs.forEach((chip, idx) => {
        const cx = 50 + idx * 124;
        const cw = 114;
        const t = TONES[chip.tone];
        drawCard(svg, cx, chipY - 18, cw, 38, t.border, 1.2, t.fill, 8);
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: cx + cw / 2,
                    y: chipY - 7,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 9,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                chip.k
            )
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: cx + cw / 2,
                    y: chipY + 9,
                    fill: t.fg,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(chip.v, cw - 12, 13, 9.5, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                chip.v
            )
        );
    });

    svg.appendChild(
        svgEl(
            "text",
            {
                x: 52,
                y: bottomY + 98,
                fill: snap.actionColor,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(snap.actionText, 366, 11.2, 8.8, true),
                "font-weight": 600,
                "dominant-baseline": "central",
            },
            snap.actionText
        )
    );

    // Bottom Right Card: Queue
    drawCard(svg, 456, bottomY, 432, bottomH);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: 476,
                y: bottomY + 19,
                fill: PALETTE.text,
                "font-family": FONT_MONO,
                "font-size": 14,
                "font-weight": 700,
                "dominant-baseline": "central",
            },
            "levelQueue"
        )
    );
    drawPill(svg, 818, bottomY + 19, 88, 22, `size = ${snap.queueIds.length}`, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10.2,
        fontWeight: 600,
    });

    svg.appendChild(
        renderQueueWindow(
            snap.queueIds,
            tree.nodes,
            456,
            bottomY,
            432,
            bottomH,
            snap.enqueuedIds
        )
    );

    svg.appendChild(
        svgEl(
            "text",
            {
                x: 476,
                y: bottomY + 104,
                fill: PALETTE.textSubtle,
                "font-family": FONT_UI,
                "font-size": 10.5,
                "dominant-baseline": "central",
            },
            "Enqueue right child before left child for right-to-left order"
        )
    );
    drawVectorIcon(svg, 862, bottomY + 104, "left", PALETTE.teal, 0.85);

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
                    host.appendChild(renderConnectSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 116,
    title: "116. Populating Next Right Pointers in Each Node",
    subtitle:
        "Right-to-left BFS wires each `current->next = nextRight` in one pass, pushing `right` before `left`.",
    stageOnly: true,
    presets: [
        { name: "Example 1 (7 nodes)", input: { nodes: "1, 2, 3, 4, 5, 6, 7" } },
        {
            name: "Full 4-level (15 nodes)",
            input: { nodes: "1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15" },
        },
        { name: "Small (3 nodes)", input: { nodes: "10, 20, 30" } },
        { name: "Single node", input: { nodes: "42" } },
    ],
    fields: [
        {
            key: "nodes",
            label: "nodes (level-order perfect tree, 1/3/7/15 ints)",
            type: "text",
            placeholder: "1, 2, 3, 4, 5, 6, 7",
        },
    ],
    code: [
        "queue<Node*> levelQueue;",
        "int levelSize = 0;",
        "Node* nextRight = NULL;",
        "Node* current = NULL;",
        "",
        "if (root)",
        "    levelQueue.push(root);",
        "",
        "while (levelSize = levelQueue.size()) {",
        "    nextRight = NULL;",
        "    while (--levelSize >= 0) {",
        "        current = levelQueue.front();",
        "        levelQueue.pop();",
        "        current->next = nextRight;",
        "        nextRight = current;",
        "        if (current->right) levelQueue.push(current->right);",
        "        if (current->left)  levelQueue.push(current->left);",
        "    }",
        "}",
        "return root;",
    ],
    randomInput() {
        const heights = [2, 3, 3, 4];
        const h = heights[Math.floor(Math.random() * heights.length)];
        const count = (1 << h) - 1;
        const base = Math.floor(Math.random() * 20) + 1;
        const vals = Array.from({ length: count }, (_, i) => base + i);
        return { nodes: vals.join(", ") };
    },
    trace(input) {
        const tree = parsePerfectTree(input?.nodes);
        const steps = [];
        const levelQueue = [];
        const nextLinks = new Map();
        const result = [];

        const snapBase = (overrides) => ({
            tree,
            badgeText: "READY",
            badgeTone: "neutral",
            badgeIcon: null,
            phase: "idle",
            activeLevel: null,
            levelSize: 0,
            currentId: null,
            nextRightId: null,
            justLinkedFrom: null,
            queueIds: [...levelQueue],
            enqueuedIds: new Set(),
            nextLinks: new Map(nextLinks),
            actionText: "Push root into levelQueue to begin",
            actionColor: PALETTE.textMuted,
            done: false,
            ...overrides,
        });

        if (!tree.root) {
            steps.push(
                makeStep(
                    "Empty tree: return NULL",
                    "`if (root)` is false, so `levelQueue` stays empty and `root` (`NULL`) is returned.",
                    snapBase({
                        badgeText: "COMPLETE",
                        badgeTone: "emerald",
                        badgeIcon: "check",
                        actionText: "root is NULL -> return NULL",
                        actionColor: PALETTE.emerald,
                        done: true,
                    })
                )
            );
            Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: false });
            return steps;
        }

        levelQueue.push(tree.root.id);
        steps.push(
            makeStep(
                `Push root (${tree.root.val})`,
                `Initialize \`levelQueue\` with root node \`${tree.root.val}\`. Each level will be popped right-to-left.`,
                snapBase({
                    badgeText: "INIT",
                    badgeTone: "indigo",
                    queueIds: [...levelQueue],
                    enqueuedIds: new Set([tree.root.id]),
                    actionText: `levelQueue.push(${tree.root.val})`,
                    actionColor: PALETTE.indigo,
                })
            )
        );

        let levelSize = 0;
        let currentLevel = 0;
        while ((levelSize = levelQueue.length) > 0) {
            let nextRightId = null;
            steps.push(
                makeStep(
                    `Start level ${currentLevel} (levelSize = ${levelSize})`,
                    `Captured \`levelSize = ${levelSize}\` and reset \`nextRight = NULL\` before scanning level ${currentLevel} right-to-left.`,
                    snapBase({
                        badgeText: `LEVEL ${currentLevel}`,
                        badgeTone: "brass",
                        activeLevel: currentLevel,
                        levelSize,
                        nextRightId: null,
                        actionText: `levelSize = ${levelSize}; nextRight = NULL`,
                        actionColor: PALETTE.brassBright,
                    })
                )
            );

            while (--levelSize >= 0) {
                const currentId = levelQueue.shift();
                const currentNode = tree.nodes[currentId];
                nextLinks.set(currentId, nextRightId);
                const prevNextLabel = nextRightId !== null ? tree.nodes[nextRightId].val : "NULL";
                nextRightId = currentId;

                steps.push(
                    makeStep(
                        `Link ${currentNode.val}->next = ${prevNextLabel}`,
                        `Popped \`${currentNode.val}\` from \`levelQueue\`, wired \`current->next = ${prevNextLabel}\`, and moved \`nextRight = ${currentNode.val}\`.`,
                        snapBase({
                            badgeText: "LINKING",
                            badgeTone: "emerald",
                            badgeIcon: "right",
                            phase: "link",
                            activeLevel: currentLevel,
                            levelSize,
                            currentId,
                            nextRightId,
                            justLinkedFrom: currentId,
                            actionText: `${currentNode.val}->next = ${prevNextLabel}; nextRight = ${currentNode.val}`,
                            actionColor: PALETTE.emerald,
                        })
                    )
                );

                const newlyEnqueued = new Set();
                if (currentNode.right !== null) {
                    levelQueue.push(currentNode.right);
                    newlyEnqueued.add(currentNode.right);
                }
                if (currentNode.left !== null) {
                    levelQueue.push(currentNode.left);
                    newlyEnqueued.add(currentNode.left);
                }

                if (newlyEnqueued.size > 0) {
                    const rVal = tree.nodes[currentNode.right].val;
                    const lVal = tree.nodes[currentNode.left].val;
                    steps.push(
                        makeStep(
                            `Enqueue children of ${currentNode.val}: ${rVal}, ${lVal}`,
                            `Pushed right child \`${rVal}\` before left child \`${lVal}\` so level ${currentLevel + 1} pops right-to-left.`,
                            snapBase({
                                badgeText: "ENQUEUE",
                                badgeTone: "teal",
                                phase: "enqueue",
                                activeLevel: currentLevel,
                                levelSize,
                                currentId,
                                nextRightId,
                                enqueuedIds: newlyEnqueued,
                                actionText: `push(${rVal}), push(${lVal})`,
                                actionColor: PALETTE.tealBright,
                            })
                        )
                    );
                }
            }
            // Right-to-left BFS leaves the leftmost node at the head of the chain.
            for (let id = nextRightId; id !== null; id = nextLinks.get(id)) {
                result.push(tree.nodes[id].val);
            }
            result.push("#");
            currentLevel += 1;
        }

        steps.push(
            makeStep(
                "All next pointers connected",
                `Queue is empty after populating all ${tree.nodes.length} nodes across ${tree.height} level(s). Returning \`root\`.`,
                snapBase({
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    actionText: `All ${tree.nodes.length} nodes linked -> return root`,
                    actionColor: PALETTE.emerald,
                    done: true,
                })
            )
        );

        Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
