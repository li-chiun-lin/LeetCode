/**
 * Bespoke obsidian atelier SVG visualization for LeetCode #117:
 * Populating Next Right Pointers in Each Node II.
 * Grounded strictly in `0/117. Populating Next Right Pointers in Each Node II.md`:
 *   - Early guard: if (!root) return root;
 *   - queue<Node*> levelQueue;
 *   - levelSize = levelQueue.size(), Node* prevRight = NULL;
 *   - current->next = prevRight; prevRight = current;
 *   - Enqueue non-null current->right before current->left.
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

function parseGeneralTree(raw) {
    const str = String(raw ?? "").trim();
    if (!str) return { root: null, nodes: [], levels: [], height: 0 };

    const tokens = str.split(",").map((t) => t.trim());
    if (tokens.length > 31) {
        throw new Error("Please enter at most 31 level-order tokens.");
    }
    const vals = tokens.map((t, i) => {
        if (t === "" || t.toLowerCase() === "null") return null;
        const num = Number(t);
        if (!Number.isInteger(num)) {
            throw new Error(`Invalid token "${t}" at index ${i}. Use integers or "null".`);
        }
        if (Math.abs(num) > 999) {
            throw new Error(`Please keep node values between -999 and 999 (got ${num}).`);
        }
        return num;
    });

    if (vals.length === 0 || vals[0] === null) {
        return { root: null, nodes: [], levels: [], height: 0 };
    }

    const nodes = [];
    const makeNode = (val, level) => {
        const node = { id: nodes.length, val, level, left: null, right: null, parent: null };
        nodes.push(node);
        return node;
    };

    const root = makeNode(vals[0], 0);
    const q = [root];
    let idx = 1;
    while (q.length > 0 && idx < vals.length) {
        const cur = q.shift();
        if (idx < vals.length) {
            if (vals[idx] !== null) {
                if (cur.level + 1 >= 5) {
                    throw new Error("Please keep tree depth at most 5 levels for clear layout.");
                }
                const leftNode = makeNode(vals[idx], cur.level + 1);
                leftNode.parent = cur.id;
                cur.left = leftNode.id;
                q.push(leftNode);
            }
            idx += 1;
        }
        if (idx < vals.length) {
            if (vals[idx] !== null) {
                if (cur.level + 1 >= 5) {
                    throw new Error("Please keep tree depth at most 5 levels for clear layout.");
                }
                const rightNode = makeNode(vals[idx], cur.level + 1);
                rightNode.parent = cur.id;
                cur.right = rightNode.id;
                q.push(rightNode);
            }
            idx += 1;
        }
    }

    if (nodes.length > 16) {
        throw new Error(`Please keep at most 16 non-null nodes (got ${nodes.length}).`);
    }

    let maxLv = 0;
    for (const node of nodes) {
        if (node.level > maxLv) maxLv = node.level;
    }
    const height = maxLv + 1;
    const levels = Array.from({ length: height }, () => []);
    for (const node of nodes) {
        levels[node.level].push(node);
    }

    return { root, nodes, levels, height };
}

function layoutGeneralTree(tree, cardX, cardY, cardW, cardH) {
    const coords = new Map();
    if (!tree.root) return { coords, radius: 22, levelYs: [] };

    // Assign inorder horizontal slots so sparse and skewed trees never overlap
    const inorderX = new Map();
    let slot = 0;
    function dfs(id) {
        if (id === null) return;
        const node = tree.nodes[id];
        dfs(node.left);
        inorderX.set(id, slot);
        slot += 1;
        dfs(node.right);
    }
    dfs(tree.root.id);

    const h = tree.height;
    const n = tree.nodes.length;
    const radius = h <= 2 ? 23 : h === 3 ? 20 : h === 4 ? 17 : 15;
    const padLeft = 72;
    const padRight = 104;
    const usableW = cardW - padLeft - padRight;
    const topY = cardY + (h === 1 ? cardH / 2 : 58);
    const botY = cardY + cardH - (h === 1 ? cardH / 2 : 44);
    const levelGap = h === 1 ? 0 : (botY - topY) / (h - 1);
    const levelYs = Array.from({ length: h }, (_, lv) =>
        h === 1 ? topY : topY + lv * levelGap
    );

    for (const node of tree.nodes) {
        const ix = inorderX.get(node.id);
        const x =
            n === 1
                ? cardX + padLeft + usableW / 2
                : cardX + padLeft + (ix / (n - 1)) * usableW;
        coords.set(node.id, { x, y: levelYs[node.level], level: node.level });
    }
    return { coords, radius, levelYs };
}

function isGapBridge(tree, fromId, toId) {
    if (toId === null) return false;
    const a = tree.nodes[fromId];
    const b = tree.nodes[toId];
    if (a.parent === b.parent) return false;
    // If parents are adjacent on their level and a is parent.right while b is parent.left, no gap
    const pA = a.parent !== null ? tree.nodes[a.parent] : null;
    const pB = b.parent !== null ? tree.nodes[b.parent] : null;
    if (pA && pB && pA.right === fromId && pB.left === toId) {
        const parentLv = tree.levels[pA.level];
        const iA = parentLv.findIndex((x) => x.id === pA.id);
        const iB = parentLv.findIndex((x) => x.id === pB.id);
        if (iB === iA + 1) return false;
    }
    return true;
}

function renderQueueWindow(queueIds, nodes, cardX, cardY, cardW, highlightIds) {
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
        items = queueIds.map((id) => ({ kind: "node", id }));
    } else {
        items = [
            ...queueIds.slice(0, 4).map((id) => ({ kind: "node", id })),
            { kind: "ellipsis", text: `+${queueIds.length - 7}` },
            ...queueIds.slice(-3).map((id) => ({ kind: "node", id })),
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

function renderConnectIISvg(snap) {
    const { tree } = snap;
    const h = Math.max(1, tree.height);
    const treeCardY = 60;
    const treeCardH = h === 1 ? 196 : h === 2 ? 236 : h === 3 ? 286 : h === 4 ? 330 : 374;
    const bottomY = treeCardY + treeCardH + 14;
    const bottomH = 122;
    const totalH = bottomY + bottomH + 22;

    const svg = createAtelierCanvas(
        920,
        totalH,
        `Populating Next Right Pointers II state: ${snap.badgeText}`
    );

    drawAtelierHeader(svg, {
        title: "117. Next Right Pointers II",
        subtitle: `|  n = ${tree.nodes.length}  |  Gap-bridging BFS`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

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
            "GENERAL BINARY TREE  (DASHED ARC = GAP BRIDGE)"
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
            fill: snap.done ? PALETTE.emeraldBg : PALETTE.cardInner,
            border: snap.done ? PALETTE.emerald : PALETTE.borderStrong,
            fg: snap.done ? PALETTE.emerald : PALETTE.textMuted,
            fontFamily: FONT_MONO,
            fontSize: 10.2,
            fontWeight: 600,
        }
    );

    if (!tree.root) {
        drawPill(svg, 460, treeCardY + treeCardH / 2, 260, 44, "if (!root) return NULL;", {
            fill: PALETTE.emeraldBg,
            border: PALETTE.emerald,
            fg: PALETTE.emerald,
            fontFamily: FONT_MONO,
            fontSize: 14,
            fontWeight: 700,
            icon: "check",
        });
    } else {
        const { coords, radius, levelYs } = layoutGeneralTree(
            tree,
            32,
            treeCardY,
            856,
            treeCardH
        );

        // Level bands & labels
        for (let lv = 0; lv < levelYs.length; lv += 1) {
            const ly = levelYs[lv];
            if (snap.activeLevel === lv) {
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
            }
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: 56,
                        y: ly,
                        fill: snap.activeLevel === lv ? PALETTE.brassBright : PALETTE.textSubtle,
                        "font-family": FONT_MONO,
                        "font-size": 9.5,
                        "font-weight": snap.activeLevel === lv ? 700 : 400,
                        "dominant-baseline": "central",
                    },
                    `L${lv}`
                )
            );
        }

        // Structural edges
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

        // Next pointers (top layer)
        const arrowLayer = svgEl("g");
        for (const [fromId, toId] of snap.nextLinks.entries()) {
            const fromPos = coords.get(fromId);
            const isFresh = snap.justLinkedFrom === fromId;
            const bridge = isGapBridge(tree, fromId, toId);
            const color = isFresh ? PALETTE.emerald : bridge ? PALETTE.brassBright : PALETTE.tealBright;
            const glow = isFresh ? PALETTE.emeraldGlow : PALETTE.brassGlow;
            const width = isFresh ? 2.7 : 1.9;

            if (toId === null) {
                const startX = fromPos.x + radius + 3;
                const endX = Math.min(826, startX + 34);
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
                drawPill(arrowLayer, endX + 20, fromPos.y, 34, 18, "NULL", {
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
                const p2 = [toPos.x - radius - 3, toPos.y];
                if (bridge) {
                    const p1 = [(p0[0] + p2[0]) / 2, fromPos.y - Math.min(26, Math.max(14, (p2[0] - p0[0]) * 0.08))];
                    const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
                    if (isFresh) {
                        arrowLayer.appendChild(
                            svgEl("path", {
                                d,
                                fill: "none",
                                stroke: glow,
                                "stroke-width": 6.5,
                                "stroke-linecap": "round",
                            })
                        );
                    }
                    arrowLayer.appendChild(
                        svgEl("path", {
                            d,
                            fill: "none",
                            stroke: color,
                            "stroke-width": width,
                            "stroke-dasharray": "6 4",
                            "stroke-linecap": "round",
                        })
                    );
                    drawArrowhead(
                        arrowLayer,
                        quadBezierPoint(p0, p1, p2, 0.85),
                        p2,
                        color,
                        7.5,
                        4.1
                    );
                    if (p2[0] - p0[0] >= 72) {
                        const apex = quadBezierPoint(p0, p1, p2, 0.5);
                        drawPill(arrowLayer, apex[0], apex[1] - 2, 34, 14, "gap", {
                            fill: isFresh ? PALETTE.emeraldBg : PALETTE.brassBg,
                            border: color,
                            fg: color,
                            fontFamily: FONT_MONO,
                            fontSize: 8.2,
                            fontWeight: 700,
                            strokeWidth: 1,
                        });
                    }
                } else {
                    if (isFresh) {
                        arrowLayer.appendChild(
                            svgEl("line", {
                                x1: p0[0],
                                y1: p0[1],
                                x2: p2[0],
                                y2: p2[1],
                                stroke: glow,
                                "stroke-width": 6.5,
                                "stroke-linecap": "round",
                            })
                        );
                    }
                    drawArrowSegment(arrowLayer, p0, p2, color, {
                        width,
                        headLen: 7.5,
                        headHalfW: 4.1,
                    });
                }
            }
        }

        // Nodes
        const queueSet = new Set(snap.queueIds);
        for (const node of tree.nodes) {
            const p = coords.get(node.id);
            const isCurrent = node.id === snap.currentId;
            const isPrevRight = node.id === snap.prevRightId && !isCurrent;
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
                        "font-size": fitFontSize(valStr, radius * 1.6, h <= 3 ? 13.5 : 11, 8.2, true),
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
                    fontSize: 8.6,
                    fontWeight: 700,
                    strokeWidth: 1.1,
                });
            } else if (isPrevRight) {
                drawPill(svg, p.x, p.y - radius - 14, 62, 16, "prevRight", {
                    fill: PALETTE.emeraldBg,
                    border: PALETTE.emerald,
                    fg: PALETTE.emerald,
                    fontFamily: FONT_MONO,
                    fontSize: 8.3,
                    fontWeight: 700,
                    strokeWidth: 1.1,
                });
            }
        }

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
    const preLabel = snap.prevRightId !== null ? `${tree.nodes[snap.prevRightId].val}` : "NULL";
    const chipY = bottomY + 54;
    const chipSpecs = [
        { k: "levelSize", v: String(snap.levelSize), tone: "brass" },
        { k: "current", v: curLabel, tone: snap.currentId !== null ? "teal" : "neutral" },
        { k: "prevRight", v: preLabel, tone: snap.prevRightId !== null ? "emerald" : "neutral" },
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
                "font-size": fitFontSize(snap.actionText, 366, 11, 8.6, true),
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
        renderQueueWindow(snap.queueIds, tree.nodes, 456, bottomY, 432, snap.enqueuedIds)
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
            "Only non-null children are pushed (right before left)"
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
                    host.appendChild(renderConnectIISvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 117,
    title: "117. Populating Next Right Pointers in Each Node II",
    subtitle:
        "Right-to-left BFS on any binary tree: skips missing children and bridges gaps with `current->next = prevRight`.",
    stageOnly: true,
    presets: [
        { name: "Example 1 (gap bridge)", input: { nodes: "1, 2, 3, 4, 5, null, 7" } },
        {
            name: "Wide sparse bridge",
            input: { nodes: "1, 2, 3, 4, null, null, 5, 6, null, null, 7" },
        },
        { name: "Zigzag chain", input: { nodes: "1, 2, null, null, 3, 4, null, null, 5" } },
        { name: "Empty tree (NULL)", input: { nodes: "" } },
    ],
    fields: [
        {
            key: "nodes",
            label: "nodes (level-order binary tree, use null for gaps)",
            type: "text",
            placeholder: "1, 2, 3, 4, 5, null, 7",
        },
    ],
    code: [
        "if (!root)",
        "    return root;",
        "",
        "queue<Node*> levelQueue;",
        "int levelSize = 0;",
        "levelQueue.push(root);",
        "",
        "while (levelSize = levelQueue.size()) {",
        "    Node* prevRight = NULL;",
        "    while (--levelSize >= 0) {",
        "        Node* current = levelQueue.front();",
        "        levelQueue.pop();",
        "        current->next = prevRight;",
        "        prevRight = current;",
        "        if (current->right) levelQueue.push(current->right);",
        "        if (current->left)  levelQueue.push(current->left);",
        "    }",
        "}",
        "return root;",
    ],
    randomInput() {
        const targetCount = 6 + Math.floor(Math.random() * 6);
        const vals = [];
        let created = 1;
        let nextVal = 1;
        vals.push(String(nextVal++));
        const q = [0]; // track depth of active nodes
        while (q.length > 0 && created < targetCount) {
            const depth = q.shift();
            if (depth >= 3) {
                vals.push("null", "null");
                continue;
            }
            for (let side = 0; side < 2; side += 1) {
                const force = q.length === 0 && side === 1 && created < targetCount;
                if (created < targetCount && (force || Math.random() < 0.62)) {
                    vals.push(String(nextVal++));
                    q.push(depth + 1);
                    created += 1;
                } else {
                    vals.push("null");
                }
            }
        }
        while (vals.length > 1 && vals[vals.length - 1] === "null") {
            vals.pop();
        }
        return { nodes: vals.join(", ") };
    },
    trace(input) {
        const tree = parseGeneralTree(input?.nodes);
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
            prevRightId: null,
            justLinkedFrom: null,
            queueIds: [...levelQueue],
            enqueuedIds: new Set(),
            nextLinks: new Map(nextLinks),
            actionText: "Check if (!root) guard",
            actionColor: PALETTE.textMuted,
            done: false,
            ...overrides,
        });

        if (!tree.root) {
            steps.push(
                makeStep(
                    "Empty tree: early return NULL",
                    "Guard `if (!root) return root;` triggers immediately and returns `NULL`.",
                    snapBase({
                        badgeText: "COMPLETE",
                        badgeTone: "emerald",
                        badgeIcon: "check",
                        actionText: "if (!root) -> return NULL",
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
                `\`root\` is non-null, so push \`${tree.root.val}\` into \`levelQueue\`.`,
                snapBase({
                    badgeText: "INIT",
                    badgeTone: "indigo",
                    enqueuedIds: new Set([tree.root.id]),
                    actionText: `levelQueue.push(${tree.root.val})`,
                    actionColor: PALETTE.indigo,
                })
            )
        );

        let levelSize = 0;
        let currentLevel = 0;
        while ((levelSize = levelQueue.length) > 0) {
            let prevRightId = null;
            steps.push(
                makeStep(
                    `Start level ${currentLevel} (levelSize = ${levelSize})`,
                    `Captured \`levelSize = ${levelSize}\` and reset \`prevRight = NULL\`.`,
                    snapBase({
                        badgeText: `LEVEL ${currentLevel}`,
                        badgeTone: "brass",
                        activeLevel: currentLevel,
                        levelSize,
                        prevRightId: null,
                        actionText: `levelSize = ${levelSize}; prevRight = NULL`,
                        actionColor: PALETTE.brassBright,
                    })
                )
            );

            while (--levelSize >= 0) {
                const currentId = levelQueue.shift();
                const currentNode = tree.nodes[currentId];
                const bridge = isGapBridge(tree, currentId, prevRightId);
                nextLinks.set(currentId, prevRightId);
                const prevLabel = prevRightId !== null ? tree.nodes[prevRightId].val : "NULL";
                prevRightId = currentId;

                steps.push(
                    makeStep(
                        bridge
                            ? `Bridge gap: ${currentNode.val}->next = ${prevLabel}`
                            : `Link ${currentNode.val}->next = ${prevLabel}`,
                        bridge
                            ? `Missing subtree gap bridged automatically: \`${currentNode.val}->next\` jumps straight to \`${prevLabel}\`.`
                            : `Popped \`${currentNode.val}\`, set \`current->next = ${prevLabel}\`, and updated \`prevRight = ${currentNode.val}\`.`,
                        snapBase({
                            badgeText: bridge ? "GAP BRIDGE" : "LINKING",
                            badgeTone: bridge ? "brass" : "emerald",
                            badgeIcon: "right",
                            phase: "link",
                            activeLevel: currentLevel,
                            levelSize,
                            currentId,
                            prevRightId,
                            justLinkedFrom: currentId,
                            actionText: `${currentNode.val}->next = ${prevLabel}${bridge ? " (bridged gap)" : ""}`,
                            actionColor: bridge ? PALETTE.brassBright : PALETTE.emerald,
                        })
                    )
                );

                const newlyEnqueued = new Set();
                const pushedParts = [];
                if (currentNode.right !== null) {
                    levelQueue.push(currentNode.right);
                    newlyEnqueued.add(currentNode.right);
                    pushedParts.push(`R:${tree.nodes[currentNode.right].val}`);
                } else {
                    pushedParts.push("R:null");
                }
                if (currentNode.left !== null) {
                    levelQueue.push(currentNode.left);
                    newlyEnqueued.add(currentNode.left);
                    pushedParts.push(`L:${tree.nodes[currentNode.left].val}`);
                } else {
                    pushedParts.push("L:null");
                }

                if (newlyEnqueued.size > 0) {
                    steps.push(
                        makeStep(
                            `Enqueue children of ${currentNode.val}`,
                            `Checked children right-to-left (${pushedParts.join(", ")}), enqueueing only non-null nodes.`,
                            snapBase({
                                badgeText: "ENQUEUE",
                                badgeTone: "teal",
                                phase: "enqueue",
                                activeLevel: currentLevel,
                                levelSize,
                                currentId,
                                prevRightId,
                                enqueuedIds: newlyEnqueued,
                                actionText: `checked ${pushedParts.join(", ")}`,
                                actionColor: PALETTE.tealBright,
                            })
                        )
                    );
                }
            }
            // Right-to-left BFS leaves the leftmost node at the head of the chain.
            for (let id = prevRightId; id !== null; id = nextLinks.get(id)) {
                result.push(tree.nodes[id].val);
            }
            result.push("#");
            currentLevel += 1;
        }

        steps.push(
            makeStep(
                "All next pointers connected",
                `Finished all ${tree.nodes.length} nodes across ${tree.height} level(s) including any missing-subtree gaps.`,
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
