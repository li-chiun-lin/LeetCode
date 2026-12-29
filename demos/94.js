/**
 * Bespoke obsidian atelier SVG visualization for LeetCode #94: Binary Tree Inorder Traversal.
 * Grounded strictly in `0/94. Binary Tree Inorder Traversal.md`:
 *   - Recursive DFS helper `void inorder(TreeNode *root, vector<int> &result)`
 *   - Base case: if (!root) return;
 *   - Order: inorder(root->left, result) -> result.push_back(root->val) -> inorder(root->right, result)
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    TONES,
    createAtelierCanvas,
    drawAtelierHeader,
    drawArrowSegment,
    drawCard,
    drawPill,
    drawVectorIcon,
    estTextWidth,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function parseLevelOrderTree(raw) {
    const str = String(raw ?? "").trim();
    if (!str) return { root: null, nodes: [], tokens: [] };
    const tokens = str.split(",").map((t) => t.trim());
    if (tokens.length > 31) {
        throw new Error("Please enter at most 31 level-order tokens.");
    }
    const vals = tokens.map((t) => {
        if (t.toLowerCase() === "null" || t === "") return null;
        const num = Number(t);
        if (!Number.isInteger(num)) {
            throw new Error(`Invalid tree value "${t}". Use integers or "null".`);
        }
        return num;
    });
    if (vals[0] === null) return { root: null, nodes: [], tokens: ["null"] };

    let nextId = 0;
    const nodes = [];
    const makeNode = (val, tokenIdx, depth, slot) => {
        const node = { id: nextId++, val, tokenIdx, depth, slot, inorderIdx: 0, left: null, right: null };
        nodes.push(node);
        return node;
    };
    const root = makeNode(vals[0], 0, 0, 0);
    const q = [root];
    let idx = 1;
    while (q.length > 0 && idx < vals.length) {
        const cur = q.shift();
        if (idx < vals.length) {
            if (vals[idx] !== null) {
                cur.left = makeNode(vals[idx], idx, cur.depth + 1, cur.slot * 2);
                q.push(cur.left);
            }
            idx += 1;
        }
        if (idx < vals.length) {
            if (vals[idx] !== null) {
                cur.right = makeNode(vals[idx], idx, cur.depth + 1, cur.slot * 2 + 1);
                q.push(cur.right);
            }
            idx += 1;
        }
    }

    // Assign guaranteed non-overlapping inorder indices
    let order = 0;
    const assignInorder = (node) => {
        if (!node) return;
        assignInorder(node.left);
        node.inorderIdx = order;
        order += 1;
        assignInorder(node.right);
    };
    assignInorder(root);

    return { root, nodes, tokens: vals.map((v) => (v === null ? "null" : v)) };
}

function layoutInorderTree(root, nodes, areaX, areaY, areaW, areaH) {
    const pos = new Map();
    if (!root || nodes.length === 0) {
        return { pos, maxDepth: 0, levelGap: 0, topY: areaY + areaH / 2, baseR: 22 };
    }

    const n = nodes.length;
    const maxDepth = nodes.reduce((m, node) => Math.max(m, node.depth), 0);
    const padX = Math.min(40, Math.max(24, areaW * 0.06));
    const usableW = Math.max(60, areaW - padX * 2);
    const topPad = 36;
    const botPad = 34;
    const usableH = Math.max(40, areaH - topPad - botPad);

    const levelGap = maxDepth === 0 ? 0 : Math.min(68, usableH / maxDepth);
    const topY = maxDepth === 0 ? areaY + areaH / 2 : areaY + topPad;

    const minSpacingX = n <= 1 ? usableW : usableW / (n - 1);
    const maxRByW = n <= 1 ? 24 : Math.max(11, Math.floor((minSpacingX - 6) / 2));
    const maxRByH = maxDepth === 0 ? 24 : Math.max(11, Math.floor((levelGap - 10) / 2));
    const baseR = Math.max(11, Math.min(22, maxRByW, maxRByH));

    // Use balanced heap slots for shallow trees only when guaranteed collision-free
    let useSlots = maxDepth <= 3 && n >= 2;
    if (useSlots) {
        const byDepth = new Map();
        for (const node of nodes) {
            const slots = 1 << node.depth;
            const unitW = usableW / slots;
            const cx = areaX + padX + (node.slot + 0.5) * unitW;
            const list = byDepth.get(node.depth) || [];
            list.push(cx);
            byDepth.set(node.depth, list);
        }
        for (const list of byDepth.values()) {
            list.sort((a, b) => a - b);
            for (let i = 1; i < list.length; i += 1) {
                if (list[i] - list[i - 1] < baseR * 2 + 10) {
                    useSlots = false;
                    break;
                }
            }
            if (!useSlots) break;
        }
    }

    for (const node of nodes) {
        let cx;
        if (n === 1) {
            cx = areaX + areaW / 2;
        } else if (useSlots) {
            const slots = 1 << node.depth;
            const unitW = usableW / slots;
            cx = areaX + padX + (node.slot + 0.5) * unitW;
        } else {
            cx = areaX + padX + (node.inorderIdx / (n - 1)) * usableW;
        }
        const cy = maxDepth === 0 ? areaY + areaH / 2 : topY + node.depth * levelGap;
        pos.set(node.id, { cx, cy, r: baseR });
    }

    return { pos, maxDepth, levelGap, topY, baseR };
}

function getGhostPos(parentNode, side, parentPos, areaX, areaW, areaY, areaH, levelGap) {
    const r = Math.max(10, Math.min(15, parentPos.r - 3));
    const dx = Math.max(24, Math.min(48, (areaW * 0.16) / (1 + parentNode.depth * 0.35)));
    const dy = Math.max(28, Math.min(48, (levelGap || 44) * 0.78));
    const rawX = side === "left" ? parentPos.cx - dx : parentPos.cx + dx;
    const rawY = parentPos.cy + dy;
    const cx = Math.max(areaX + r + 10, Math.min(areaX + areaW - r - 10, rawX));
    const cy = Math.max(areaY + r + 12, Math.min(areaY + areaH - r - 10, rawY));
    return { cx, cy, r };
}

function drawCurvedEdge(svg, p0, p1, side, stroke, strokeWidth, dashed = null) {
    const midX = (p0.cx + p1.cx) / 2;
    const bend = Math.min(12, Math.abs(p1.cx - p0.cx) * 0.12) * (side === "left" ? -1 : 1);
    const midY = (p0.cy + p1.cy) / 2 - Math.abs(bend) * 0.25;
    const d = `M ${p0.cx} ${p0.cy} Q ${midX + bend * 0.35} ${midY} ${p1.cx} ${p1.cy}`;
    svg.appendChild(
        svgEl("path", {
            d,
            fill: "none",
            stroke,
            "stroke-width": strokeWidth,
            "stroke-linecap": "round",
            "stroke-dasharray": dashed,
        })
    );
}

function renderInorderSvg(snap) {
    const W = 920;
    const { root, nodes, result } = snap;
    const maxD = nodes.length > 0 ? nodes.reduce((m, n) => Math.max(m, n.depth), 0) : 0;

    const topY = 58;
    const treeCardX = 32;
    const treeCardW = 580;
    const stackCardX = 626;
    const stackCardW = 262;
    const treeCardH = nodes.length === 0 ? 236 : Math.max(244, Math.min(352, 114 + (maxD + 1) * 56));

    // Result strip wraps cleanly if > 15 items
    const resCount = result.length;
    const perRow = 15;
    const resRows = resCount === 0 ? 1 : Math.ceil(resCount / perRow);
    const resCardH = resRows === 1 ? 88 : 54 + resRows * 48;

    const narrY = topY + treeCardH + 12;
    const narrH = 74;
    const resY = narrY + narrH + 12;
    const totalH = resY + resCardH + 22;

    const svg = createAtelierCanvas(W, totalH, `Binary Tree Inorder Traversal: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "",
        subtitle: "",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width: W,
    });

    // ─── Upper Left Card: Binary Tree Stage ───────────────────────────────────
    drawCard(svg, treeCardX, topY, treeCardW, treeCardH);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: treeCardX + 18,
                y: topY + 20,
                fill: PALETTE.textMuted,
                "font-family": FONT_UI,
                "font-size": 10.5,
                "font-weight": 700,
                "letter-spacing": "0.06em",
                "dominant-baseline": "central",
            },
            "BINARY TREE"
        )
    );
    drawPill(svg, treeCardX + treeCardW - 72, topY + 20, 114, 19, "L → ROOT → R", {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.brassBright,
        fontFamily: FONT_MONO,
        fontSize: 9.2,
        strokeWidth: 1.1,
        letterSpacing: "0.04em",
    });

    // Inner tree area
    const innerX = treeCardX + 12;
    const innerY = topY + 34;
    const innerW = treeCardW - 24;
    const innerH = treeCardH - 46;
    drawCard(svg, innerX, innerY, innerW, innerH, PALETTE.border, 1.0, PALETTE.cardInner, 9);

    if (!root || nodes.length === 0) {
        const cx = innerX + innerW / 2;
        const cy = innerY + innerH / 2 - 6;
        const isBaseActive = snap.phase === "base";
        const tone = isBaseActive ? TONES.teal : TONES.neutral;
        if (isBaseActive) {
            svg.appendChild(
                svgEl("circle", {
                    cx,
                    cy,
                    r: 32,
                    fill: "none",
                    stroke: PALETTE.tealGlow,
                    "stroke-width": 6,
                })
            );
        }
        svg.appendChild(
            svgEl("circle", {
                cx,
                cy,
                r: 25,
                fill: tone.fill,
                stroke: tone.border,
                "stroke-width": 1.8,
                "stroke-dasharray": "5 3",
            })
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: cx,
                    y: cy,
                    fill: tone.fg,
                    "font-family": FONT_MONO,
                    "font-size": 11.5,
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                "NULL"
            )
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: cx,
                    y: cy + 44,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_UI,
                    "font-size": 11.5,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                "Empty tree — root is NULL, returns []"
            )
        );
    } else {
        const layout = layoutInorderTree(root, nodes, innerX, innerY, innerW, innerH);

        // Draw edges first
        for (const node of nodes) {
            const p = layout.pos.get(node.id);
            for (const [child, side] of [
                [node.left, "left"],
                [node.right, "right"],
            ]) {
                if (!child) continue;
                const c = layout.pos.get(child.id);
                const onActivePath = snap.pathIds.has(node.id) && snap.pathIds.has(child.id);
                const bothVisited = snap.visitedIds.has(node.id) && snap.visitedIds.has(child.id);
                const childVisited = snap.visitedIds.has(child.id);
                let stroke = PALETTE.borderStrong;
                let sw = 1.7;
                if (snap.finalMode || bothVisited) {
                    stroke = PALETTE.emerald;
                    sw = 2.2;
                } else if (onActivePath) {
                    stroke = PALETTE.brass;
                    sw = 2.4;
                } else if (childVisited) {
                    stroke = PALETTE.emerald;
                    sw = 1.9;
                }
                drawCurvedEdge(svg, p, c, side, stroke, sw);
            }
        }

        // Ghost NULL child indicator when hitting base case `if (!root) return;`
        if (snap.ghost) {
            const parentNode = nodes.find((n) => n.id === snap.ghost.parentId);
            if (parentNode) {
                const pPos = layout.pos.get(parentNode.id);
                const gPos = getGhostPos(parentNode, snap.ghost.side, pPos, innerX, innerW, innerY, innerH, layout.levelGap);
                svg.appendChild(
                    svgEl("line", {
                        x1: pPos.cx,
                        y1: pPos.cy,
                        x2: gPos.cx,
                        y2: gPos.cy,
                        stroke: PALETTE.teal,
                        "stroke-width": 1.6,
                        "stroke-dasharray": "4 3",
                    })
                );
                svg.appendChild(
                    svgEl("circle", {
                        cx: gPos.cx,
                        cy: gPos.cy,
                        r: gPos.r + 4.5,
                        fill: "none",
                        stroke: PALETTE.tealGlow,
                        "stroke-width": 4.5,
                    })
                );
                svg.appendChild(
                    svgEl("circle", {
                        cx: gPos.cx,
                        cy: gPos.cy,
                        r: gPos.r,
                        fill: PALETTE.tealBg,
                        stroke: PALETTE.teal,
                        "stroke-width": 1.6,
                        "stroke-dasharray": "3 2",
                    })
                );
                svg.appendChild(
                    svgEl(
                        "text",
                        {
                            x: gPos.cx,
                            y: gPos.cy,
                            fill: PALETTE.tealBright,
                            "font-family": FONT_MONO,
                            "font-size": 8,
                            "font-weight": 700,
                            "text-anchor": "middle",
                            "dominant-baseline": "central",
                        },
                        "null"
                    )
                );
            }
        }

        // Draw nodes
        for (const node of nodes) {
            const p = layout.pos.get(node.id);
            const isActive = snap.activeId === node.id && !snap.finalMode;
            const isVisited = snap.finalMode || snap.visitedIds.has(node.id);
            const isOnPath = snap.pathIds.has(node.id);

            let fill = PALETTE.card;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.text;
            let bw = 1.6;
            let glow = null;

            if (isActive) {
                const aTone = TONES[snap.activeTone] || TONES.brass;
                fill = aTone.fill;
                border = aTone.border;
                fg = aTone.fg;
                bw = 2.5;
                glow = aTone.glow;
            } else if (isVisited) {
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 2.0;
            } else if (isOnPath) {
                fill = PALETTE.indigoBg;
                border = PALETTE.indigo;
                fg = PALETTE.indigo;
                bw = 1.9;
            }

            if (glow) {
                svg.appendChild(
                    svgEl("circle", {
                        cx: p.cx,
                        cy: p.cy,
                        r: p.r + 5.5,
                        fill: "none",
                        stroke: glow,
                        "stroke-width": 5,
                    })
                );
            }
            svg.appendChild(
                svgEl("circle", {
                    cx: p.cx,
                    cy: p.cy,
                    r: p.r,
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
                        x: p.cx,
                        y: p.cy,
                        fill: fg,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(valStr, p.r * 1.48, p.r >= 19 ? 13.5 : p.r >= 15 ? 11.5 : 9.5, 8, true),
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    valStr
                )
            );

            // Emitted order badge on visited nodes when space allows
            const emitIdx = snap.visitOrder.get(node.id);
            if (emitIdx !== undefined && p.r >= 14) {
                const bx = p.cx + p.r * 0.78;
                const by = p.cy - p.r * 0.78;
                svg.appendChild(
                    svgEl("circle", {
                        cx: bx,
                        cy: by,
                        r: 7.5,
                        fill: PALETTE.bg,
                        stroke: PALETTE.emerald,
                        "stroke-width": 1.2,
                    })
                );
                svg.appendChild(
                    svgEl(
                        "text",
                        {
                            x: bx,
                            y: by,
                            fill: PALETTE.emerald,
                            "font-family": FONT_MONO,
                            "font-size": emitIdx + 1 >= 10 ? 7.2 : 8,
                            "font-weight": 700,
                            "text-anchor": "middle",
                            "dominant-baseline": "central",
                        },
                        String(emitIdx + 1)
                    )
                );
            }

            // Active `curr`/`root` pointer pill placed safely away from card edges
            if (isActive) {
                const aTone = TONES[snap.activeTone] || TONES.brass;
                const pillAboveY = p.cy - p.r - 12;
                const pillBelowY = p.cy + p.r + 12;
                const useAbove = pillAboveY - 8 >= innerY + 4;
                const py = useAbove ? pillAboveY : Math.min(innerY + innerH - 9, pillBelowY);
                drawPill(svg, p.cx, py, 40, 15, "root", {
                    fill: aTone.fill,
                    border: aTone.border,
                    fg: aTone.fg,
                    fontFamily: FONT_MONO,
                    fontSize: 9.2,
                    strokeWidth: 1.1,
                });
            }
        }
    }

    // ─── Upper Right Card: Call Stack Column ──────────────────────────────────
    drawCard(svg, stackCardX, topY, stackCardW, treeCardH);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: stackCardX + 16,
                y: topY + 20,
                fill: PALETTE.textMuted,
                "font-family": FONT_UI,
                "font-size": 10.5,
                "font-weight": 700,
                "letter-spacing": "0.06em",
                "dominant-baseline": "central",
            },
            "CALL STACK"
        )
    );
    drawPill(svg, stackCardX + stackCardW - 50, topY + 20, 74, 19, `depth = ${snap.stack.length}`, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 9.4,
        strokeWidth: 1.1,
    });

    const stackInnerX = stackCardX + 12;
    const stackInnerY = topY + 34;
    const stackInnerW = stackCardW - 24;
    const stackInnerH = treeCardH - 46;
    drawCard(svg, stackInnerX, stackInnerY, stackInnerW, stackInnerH, PALETTE.border, 1.0, PALETTE.cardInner, 9);

    const rowH = 30;
    const rowGap = 6;
    const maxStackRows = Math.max(4, Math.floor((stackInnerH - 26) / (rowH + rowGap)));
    const shownFrames = snap.stack.slice(-maxStackRows).reverse();

    if (shownFrames.length === 0) {
        drawCard(svg, stackInnerX + 10, stackInnerY + 14, stackInnerW - 20, 34, PALETTE.border, 1.1, PALETTE.card, 7);
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: stackInnerX + stackInnerW / 2,
                    y: stackInnerY + 31,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 10.5,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                "(empty call stack)"
            )
        );
    } else {
        // Small TOP indicator label
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: stackInnerX + 12,
                    y: stackInnerY + 12,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 8.6,
                    "font-weight": 700,
                    "letter-spacing": "0.06em",
                    "dominant-baseline": "central",
                },
                "TOP FRAME"
            )
        );

        shownFrames.forEach((frame, i) => {
            const ry = stackInnerY + 23 + i * (rowH + rowGap);
            const isTop = i === 0;
            const fTone = isTop ? TONES[snap.activeTone] || TONES.brass : TONES.neutral;
            drawCard(
                svg,
                stackInnerX + 10,
                ry,
                stackInnerW - 20,
                rowH,
                fTone.border,
                isTop ? 1.6 : 1.0,
                isTop ? fTone.fill : PALETTE.card,
                7
            );
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: stackInnerX + 20,
                        y: ry + rowH / 2,
                        fill: isTop ? fTone.fg : PALETTE.textMuted,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(frame.label, stackInnerW - 96, 10.8, 8.6, true),
                        "font-weight": isTop ? 700 : 500,
                        "dominant-baseline": "central",
                    },
                    frame.label
                )
            );
            drawPill(svg, stackInnerX + stackInnerW - 38, ry + rowH / 2, 46, 16, frame.tag, {
                fill: isTop ? PALETTE.bg : PALETTE.cardInner,
                border: isTop ? fTone.border : PALETTE.borderStrong,
                fg: isTop ? fTone.fg : PALETTE.textSubtle,
                fontFamily: FONT_MONO,
                fontSize: 8.2,
                strokeWidth: 0.9,
            });
        });

        if (snap.stack.length > maxStackRows) {
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: stackInnerX + stackInnerW / 2,
                        y: stackInnerY + stackInnerH - 11,
                        fill: PALETTE.textSubtle,
                        "font-family": FONT_MONO,
                        "font-size": 9.2,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    `... ${snap.stack.length - maxStackRows} deeper frame(s) ...`
                )
            );
        }
    }

    // ─── Middle Card: Step Action / Narration Bar ─────────────────────────────
    const narrTone = TONES[snap.activeTone] || TONES.neutral;
    drawCard(svg, 32, narrY, 856, narrH, snap.finalMode ? PALETTE.emerald : narrTone.border, 1.5);
    drawPill(svg, 92, narrY + 24, 96, 22, snap.phaseLabel, {
        fill: narrTone.fill,
        border: narrTone.border,
        fg: narrTone.fg,
        fontFamily: FONT_MONO,
        fontSize: 9.8,
        fontWeight: 700,
        strokeWidth: 1.2,
    });
    svg.appendChild(
        svgEl(
            "text",
            {
                x: 154,
                y: narrY + 24,
                fill: PALETTE.text,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(snap.opText, 480, 12.6, 9.5, true),
                "font-weight": 700,
                "dominant-baseline": "central",
            },
            snap.opText
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            {
                x: 48,
                y: narrY + 52,
                fill: PALETTE.textMuted,
                "font-family": FONT_UI,
                "font-size": fitFontSize(snap.statusLine, 610, 11.4, 9.2, false),
                "dominant-baseline": "central",
            },
            snap.statusLine
        )
    );

    // Mini telemetry readout on right of narration bar
    drawCard(svg, 666, narrY + 13, 206, narrH - 26, PALETTE.border, 1.0, PALETTE.cardInner, 8);
    const kvItems = [
        { k: "root", v: snap.rootLabel, c: narrTone.fg },
        { k: "emitted", v: `${result.length}/${nodes.length}`, c: PALETTE.emerald },
    ];
    kvItems.forEach((it, idx) => {
        const kx = 678 + idx * 98;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: kx + 42,
                    y: narrY + 27,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 9,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                it.k
            )
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: kx + 42,
                    y: narrY + 46,
                    fill: it.c,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(it.v, 82, 13, 9.5, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                it.v
            )
        );
    });
    svg.appendChild(
        svgEl("line", {
            x1: 769,
            y1: narrY + 20,
            x2: 769,
            y2: narrY + narrH - 20,
            stroke: PALETTE.border,
            "stroke-width": 1,
        })
    );

    // ─── Bottom Card: result (inorder) Output Sequence Strip ──────────────────
    const resOutline = snap.finalMode ? PALETTE.emerald : PALETTE.border;
    drawCard(svg, 32, resY, 856, resCardH, resOutline, snap.finalMode ? 1.8 : 1.4);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: 50,
                y: resY + 20,
                fill: PALETTE.textMuted,
                "font-family": FONT_UI,
                "font-size": 10.5,
                "font-weight": 700,
                "letter-spacing": "0.06em",
                "dominant-baseline": "central",
            },
            "RESULT (INORDER)"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            {
                x: 870,
                y: resY + 20,
                fill: snap.finalMode ? PALETTE.emerald : PALETTE.textSubtle,
                "font-family": FONT_MONO,
                "font-size": 10.2,
                "font-weight": snap.finalMode ? 700 : 500,
                "text-anchor": "end",
                "dominant-baseline": "central",
            },
            snap.finalMode ? `complete: [${result.join(", ")}]  |  O(n) time, O(h) space` : "O(n) time  |  O(h) stack space"
        )
    );

    if (resCount === 0) {
        drawCard(svg, 50, resY + 34, 210, 38, PALETTE.borderStrong, 1.2, PALETTE.cardInner, 8);
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: 155,
                    y: resY + 53,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 11.2,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                "result = []  (empty)"
            )
        );
        if (snap.finalMode) {
            drawVectorIcon(svg, 282, resY + 53, "check", PALETTE.emerald, 0.95);
        }
    } else {
        const cellGap = 12;
        const maxCellsInRow = Math.min(perRow, resCount);
        const usableRowW = 820;
        const cellW = Math.max(36, Math.min(50, Math.floor((usableRowW - (maxCellsInRow - 1) * cellGap) / maxCellsInRow)));
        const cellH = 34;

        result.forEach((val, idx) => {
            const row = Math.floor(idx / perRow);
            const col = idx % perRow;
            const cx = 50 + col * (cellW + cellGap);
            const cy = resY + 34 + row * 48;
            const isNewest = idx === resCount - 1 && snap.justPushed;

            if (isNewest) {
                svg.appendChild(
                    svgEl("rect", {
                        x: cx - 3,
                        y: cy - 3,
                        width: cellW + 6,
                        height: cellH + 6,
                        rx: 10,
                        fill: "none",
                        stroke: PALETTE.emeraldGlow,
                        "stroke-width": 4.5,
                    })
                );
            }
            drawCard(
                svg,
                cx,
                cy,
                cellW,
                cellH,
                isNewest ? PALETTE.emerald : snap.finalMode ? PALETTE.emerald : PALETTE.borderStrong,
                isNewest ? 2.1 : 1.3,
                isNewest ? PALETTE.emeraldBg : PALETTE.emeraldBg,
                7
            );
            const valStr = String(val);
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: cx + cellW / 2,
                        y: cy + cellH / 2,
                        fill: PALETTE.emerald,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(valStr, cellW - 10, 13, 9, true),
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    valStr
                )
            );
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: cx + cellW / 2,
                        y: cy + cellH + 9,
                        fill: PALETTE.textSubtle,
                        "font-family": FONT_MONO,
                        "font-size": 8.4,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    String(idx)
                )
            );

            // Subtle flow arrow to next item on same row
            if (col < perRow - 1 && idx < resCount - 1) {
                drawArrowSegment(
                    svg,
                    [cx + cellW + 1, cy + cellH / 2],
                    [cx + cellW + cellGap - 1, cy + cellH / 2],
                    PALETTE.emerald,
                    { width: 1.2, headLen: 4.5, headHalfW: 2.6 }
                );
            }
        });
    }

    return svg;
}

function makeStep(title, note, activeLine, vars, snap) {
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
                    host.appendChild(renderInorderSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: "94",
    title: "Binary Tree Inorder Traversal",
    subtitle:
        "Recursive depth-first traversal visiting `left`, recording `root->val` into `result`, then visiting `right`.",
    stageOnly: true,
    presets: [
        { name: "1,null,2,3", input: { tree: "1,null,2,3" } },
        { name: "4,2,6,1,3,5,7", input: { tree: "4,2,6,1,3,5,7" } },
        { name: "Single node (1)", input: { tree: "1" } },
        { name: "Empty tree", input: { tree: "" } },
    ],
    fields: [{ key: "tree", label: "tree (level-order)", type: "text", placeholder: "1,null,2,3" }],
    code: [
        "void inorder(TreeNode *root, vector<int> &result) {",
        "    if (!root)",
        "        return;",
        "    inorder(root->left, result);",
        "    result.push_back(root->val);",
        "    inorder(root->right, result);",
        "}",
        "vector<int> inorderTraversal(TreeNode* root) {",
        "    vector<int> result;",
        "    inorder(root, result);",
        "    return result;",
        "}",
    ],
    trace(input) {
        const { root, nodes } = parseLevelOrderTree(input?.tree);
        const result = [];
        const visitedIds = new Set();
        const visitOrder = new Map();
        const pathIds = new Set();
        const stack = [];
        const steps = [];
        let playbackTruncated = false;
        const MAX_TRACE_STEPS = 160;

        function record(title, note, activeLine, vars, payload) {
            if (steps.length >= MAX_TRACE_STEPS) {
                playbackTruncated = true;
                return;
            }
            steps.push(
                makeStep(title, note, activeLine, vars, {
                    root,
                    nodes,
                    result: [...result],
                    visitedIds: new Set(visitedIds),
                    visitOrder: new Map(visitOrder),
                    pathIds: new Set(pathIds),
                    stack: stack.map((f) => ({ ...f })),
                    finalMode: false,
                    justPushed: false,
                    ghost: null,
                    ...payload,
                })
            );
        }

        function inorder(node, parentNode, side) {
            const label = node ? String(node.val) : "NULL";
            const frame = { label: `inorder(${label})`, tag: node ? "LEFT" : "BASE" };
            stack.push(frame);

            if (!node) {
                record(
                    "Base case: `root == NULL` — return",
                    "Empty child subtree, unwind stack frame.",
                    2,
                    { node: "NULL", depth: stack.length, resultLen: result.length },
                    {
                        badgeText: "BASE CASE",
                        badgeTone: "teal",
                        badgeIcon: "left",
                        phase: "base",
                        phaseLabel: "BASE",
                        activeId: -1,
                        activeTone: "teal",
                        rootLabel: "NULL",
                        opText: "if (!root) return;",
                        statusLine: parentNode
                            ? `Reached null ${side} child of ${parentNode.val}; unwind frame immediately.`
                            : "Input tree is empty (root == NULL); return immediately.",
                        ghost: parentNode ? { parentId: parentNode.id, side } : null,
                    }
                );
                stack.pop();
                return;
            }

            pathIds.add(node.id);
            frame.tag = "LEFT";
            record(
                `Enter \`inorder(${node.val})\` $\\to$ go left`,
                `Recurse on \`root->left\` before recording \`${node.val}\`.`,
                3,
                { node: node.val, phase: "left", depth: stack.length, resultLen: result.length },
                {
                    badgeText: `LEFT (${node.val})`,
                    badgeTone: "indigo",
                    badgeIcon: "down",
                    phase: "left",
                    phaseLabel: "GO LEFT",
                    activeId: node.id,
                    activeTone: "indigo",
                    rootLabel: String(node.val),
                    opText: `inorder(${node.val}->left, result)`,
                    statusLine: `Descend into left subtree of ${node.val} (${node.left ? node.left.val : "NULL"}) before emitting ${node.val}.`,
                }
            );
            inorder(node.left, node, "left");

            visitOrder.set(node.id, result.length);
            result.push(node.val);
            visitedIds.add(node.id);
            frame.tag = "VISIT";
            record(
                `Visit \`${node.val}\` — push to \`result\``,
                `Left subtree finished; append \`${node.val}\` to \`result\`.`,
                4,
                { node: node.val, phase: "visit", depth: stack.length, resultLen: result.length },
                {
                    badgeText: `EMIT ${node.val}`,
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    phase: "visit",
                    phaseLabel: "VISIT",
                    activeId: node.id,
                    activeTone: "emerald",
                    rootLabel: String(node.val),
                    opText: `result.push_back(${node.val});`,
                    statusLine: `Left subtree complete — record ${node.val} at result[${result.length - 1}].`,
                    justPushed: true,
                }
            );

            frame.tag = "RIGHT";
            record(
                `From \`${node.val}\` $\\to$ go right`,
                `Now recurse on \`root->right\`.`,
                5,
                { node: node.val, phase: "right", depth: stack.length, resultLen: result.length },
                {
                    badgeText: `RIGHT (${node.val})`,
                    badgeTone: "brass",
                    badgeIcon: "right",
                    phase: "right",
                    phaseLabel: "GO RIGHT",
                    activeId: node.id,
                    activeTone: "brass",
                    rootLabel: String(node.val),
                    opText: `inorder(${node.val}->right, result)`,
                    statusLine: `Node ${node.val} emitted — now explore right subtree (${node.right ? node.right.val : "NULL"}).`,
                }
            );
            inorder(node.right, node, "right");

            pathIds.delete(node.id);
            stack.pop();
        }

        inorder(root, null, null);

        steps.push(
            makeStep(
                `Done — \`[${result.join(", ")}]\``,
                `Visited all $${result.length}$ node(s) in left $\\to$ root $\\to$ right order.`,
                10,
                { count: result.length, result: `[${result.join(", ")}]` },
                {
                    root,
                    nodes,
                    result: [...result],
                    visitedIds: new Set(visitedIds),
                    visitOrder: new Map(visitOrder),
                    pathIds: new Set(),
                    stack: [],
                    finalMode: true,
                    justPushed: false,
                    ghost: null,
                    badgeText: "DONE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    phase: "done",
                    phaseLabel: "RETURN",
                    activeId: -1,
                    activeTone: "emerald",
                    rootLabel: root ? String(root.val) : "NULL",
                    opText: `return result;  // [${result.join(", ")}]`,
                    statusLine:
                        nodes.length === 0
                            ? "Empty tree traversal complete — returned empty vector."
                            : `All ${result.length} node(s) visited in left → root → right inorder sequence.`,
                }
            )
        );

        Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated });
        return steps;
    },
};
