/**
 * Bespoke obsidian atelier SVG visualization for LeetCode #226: Invert Binary Tree.
 * Grounded strictly in `0/226. Invert Binary Tree.md`:
 *   - if (!root) return root;
 *   - TreeNode* invertedRight = invertTree(root->right);
 *   - root->right = invertTree(root->left);
 *   - root->left = invertedRight;
 *   - return root;
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    TONES,
    createAtelierCanvas,
    drawAtelierHeader,
    drawCard,
    drawPill,
    drawVectorIcon,
    estTextWidth,
    fitFontSize,
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

function parseLevelOrderTree(raw) {
    const str = String(raw ?? "").trim();
    if (!str) return null;
    const tokens = str.split(",").map((t) => t.trim());
    if (tokens.length > 31) {
        throw new Error("Please enter at most 31 level-order tokens.");
    }
    const vals = tokens.map((t) => {
        if (t.toLowerCase() === "null" || t === "") return null;
        const num = Number(t);
        if (!Number.isInteger(num) || num < -999 || num > 999) {
            throw new Error(`Invalid tree value "${t}". Use integers in [-999, 999] or "null".`);
        }
        return num;
    });
    if (vals[0] === null) return null;

    let nextId = 0;
    const makeNode = (val) => ({ id: nextId++, val, left: null, right: null });
    const root = makeNode(vals[0]);
    const queue = [root];
    let idx = 1;
    while (queue.length > 0 && idx < vals.length) {
        const cur = queue.shift();
        if (idx < vals.length) {
            if (vals[idx] !== null) {
                cur.left = makeNode(vals[idx]);
                queue.push(cur.left);
            }
            idx += 1;
        }
        if (idx < vals.length) {
            if (vals[idx] !== null) {
                cur.right = makeNode(vals[idx]);
                queue.push(cur.right);
            }
            idx += 1;
        }
    }
    return root;
}

function cloneTree(node) {
    if (!node) return null;
    return {
        id: node.id,
        val: node.val,
        left: cloneTree(node.left),
        right: cloneTree(node.right),
    };
}

function countNodes(node) {
    if (!node) return 0;
    return 1 + countNodes(node.left) + countNodes(node.right);
}

function treeHeight(node) {
    if (!node) return 0;
    return 1 + Math.max(treeHeight(node.left), treeHeight(node.right));
}

function layoutTree(root, boxX, boxY, boxW, boxH) {
    const positions = new Map();
    const edges = [];
    if (!root) return { positions, edges, radius: 22 };

    const height = treeHeight(root);
    const totalNodes = countNodes(root);
    let inorderIdx = 0;
    const nodeDepth = new Map();
    const nodeXOrder = new Map();

    function dfs(node, depth) {
        if (!node) return;
        dfs(node.left, depth + 1);
        nodeXOrder.set(node.id, inorderIdx++);
        nodeDepth.set(node.id, depth);
        dfs(node.right, depth + 1);
    }
    dfs(root, 0);

    const padX = Math.min(48, Math.max(26, boxW * 0.08));
    const padY = 44;
    const usableW = Math.max(60, boxW - padX * 2);
    const usableH = Math.max(60, boxH - padY * 2 - 12);
    const levelGap = height > 1 ? Math.min(72, usableH / (height - 1)) : 0;
    const startY = height > 1 ? boxY + padY + (usableH - levelGap * (height - 1)) / 2 : boxY + boxH / 2;

    const minSpacing = totalNodes > 1 ? usableW / (totalNodes - 1) : usableW;
    const radius = Math.max(14, Math.min(23, Math.floor(Math.min(minSpacing * 0.44, height > 4 ? 17 : 23))));

    function place(node) {
        if (!node) return;
        const order = nodeXOrder.get(node.id);
        const depth = nodeDepth.get(node.id);
        const x = totalNodes > 1 ? boxX + padX + (order / (totalNodes - 1)) * usableW : boxX + boxW / 2;
        const y = startY + depth * levelGap;
        positions.set(node.id, { x, y, val: node.val, node });
        if (node.left) {
            edges.push({ from: node.id, to: node.left.id, side: "L" });
            place(node.left);
        }
        if (node.right) {
            edges.push({ from: node.id, to: node.right.id, side: "R" });
            place(node.right);
        }
    }
    place(root);
    return { positions, edges, radius };
}

function renderInvertSvg(snap) {
    const W = 920;
    const H = 528;
    const svg = createAtelierCanvas(W, H, `Invert Binary Tree state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "226. Invert Binary Tree",
        subtitle: `|  Recursive swap  |  invertedRight = invertTree(right)`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width: W,
    });

    // Left main card: Binary Tree Stage
    const treeCardX = 32;
    const treeCardY = 60;
    const treeCardW = 588;
    const treeCardH = 368;
    drawCard(svg, treeCardX, treeCardY, treeCardW, treeCardH, snap.badgeTone === "emerald" ? PALETTE.emerald : PALETTE.border, snap.badgeTone === "emerald" ? 1.8 : 1.4);

    svg.appendChild(
        svgEl("text", { x: treeCardX + 20, y: treeCardY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "Binary Tree")
    );
    drawPill(svg, treeCardX + treeCardW - 76, treeCardY + 20, 118, 22, `swapped ${snap.swappedCount} / ${snap.totalNodes}`, {
        fill: PALETTE.cardInner,
        border: snap.swappedCount === snap.totalNodes && snap.totalNodes > 0 ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.swappedCount === snap.totalNodes && snap.totalNodes > 0 ? PALETTE.emerald : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
        fontWeight: 600,
    });

    if (!snap.tree) {
        drawCard(svg, treeCardX + 184, treeCardY + 150, 220, 74, PALETTE.borderStrong, 1.4, PALETTE.cardInner, 12);
        svg.appendChild(
            svgEl("text", { x: treeCardX + 294, y: treeCardY + 180, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 15, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "root = nullptr")
        );
        svg.appendChild(
            svgEl("text", { x: treeCardX + 294, y: treeCardY + 204, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" }, "Empty tree returns immediately")
        );
    } else {
        const { positions, edges, radius } = layoutTree(snap.tree, treeCardX + 10, treeCardY + 34, treeCardW - 20, treeCardH - 44);
        const swappedSet = new Set(snap.swappedIds);
        const onStackSet = new Set(snap.stack.map((f) => f.id));

        // Edges
        for (const e of edges) {
            const p0 = positions.get(e.from);
            const p1 = positions.get(e.to);
            if (!p0 || !p1) continue;
            const isActiveSwapEdge = snap.swapNodeId === e.from;
            const isParentSwapped = swappedSet.has(e.from);
            const isFocusEdge = snap.activeId === e.from && snap.focusSide === e.side;

            let stroke = PALETTE.borderStrong;
            let sw = 1.8;
            if (isActiveSwapEdge) {
                stroke = PALETTE.tealBright;
                sw = 2.6;
            } else if (isFocusEdge) {
                stroke = PALETTE.brass;
                sw = 2.6;
            } else if (isParentSwapped) {
                stroke = PALETTE.emerald;
                sw = 2.0;
            }
            svg.appendChild(
                svgEl("line", { x1: p0.x, y1: p0.y, x2: p1.x, y2: p1.y, stroke, "stroke-width": sw, "stroke-linecap": "round" })
            );

            // L/R micro-label near midpoint
            const mx = (p0.x + p1.x) / 2 + (e.side === "L" ? -9 : 9);
            const my = (p0.y + p1.y) / 2 - 4;
            svg.appendChild(
                svgEl("text", { x: mx, y: my, fill: isActiveSwapEdge ? PALETTE.tealBright : isFocusEdge ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, e.side)
            );
        }

        // Swap arc between children on swap step
        if (snap.swapNodeId !== null) {
            const parentPos = positions.get(snap.swapNodeId);
            if (parentPos) {
                const lp = parentPos.node.left ? positions.get(parentPos.node.left.id) : null;
                const rp = parentPos.node.right ? positions.get(parentPos.node.right.id) : null;
                const arcLeft = lp ? [lp.x, lp.y] : [parentPos.x - 36, parentPos.y + 44];
                const arcRight = rp ? [rp.x, rp.y] : [parentPos.x + 36, parentPos.y + 44];
                const p0 = [arcLeft[0], arcLeft[1] + radius + 5];
                const p2 = [arcRight[0], arcRight[1] + radius + 5];
                const ctrlY = Math.max(p0[1], p2[1]) + 24;
                const p1 = [(p0[0] + p2[0]) / 2, ctrlY];
                const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
                svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.tealGlow, "stroke-width": 6, "stroke-linecap": "round" }));
                svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.tealBright, "stroke-width": 2.2, "stroke-dasharray": "5 3", "stroke-linecap": "round" }));
                const apex = quadBezierPoint(p0, p1, p2, 0.5);
                drawPill(svg, apex[0], apex[1], 66, 18, "SWAP", {
                    fill: PALETTE.tealBg,
                    border: PALETTE.teal,
                    fg: PALETTE.tealBright,
                    fontFamily: FONT_MONO,
                    fontSize: 9.5,
                    fontWeight: 700,
                });
            }
        }

        // Nodes
        for (const [id, pos] of positions.entries()) {
            const isActive = snap.activeId === id;
            const isSwapping = snap.swapNodeId === id;
            const isSwapped = swappedSet.has(id);
            const isStacked = onStackSet.has(id);

            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.text;
            let bw = 1.6;
            let glow = null;

            if (isSwapping) {
                fill = PALETTE.tealBg;
                border = PALETTE.tealBright;
                fg = PALETTE.tealBright;
                bw = 2.4;
                glow = PALETTE.tealGlow;
            } else if (isActive) {
                const t = TONES[snap.activeTone] || TONES.brass;
                fill = t.fill;
                border = t.border;
                fg = t.fg;
                bw = 2.4;
                glow = t.glow;
            } else if (isSwapped) {
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 1.9;
            } else if (isStacked) {
                fill = PALETTE.indigoBg;
                border = PALETTE.indigo;
                fg = PALETTE.text;
                bw = 1.8;
            }

            if (glow) {
                svg.appendChild(svgEl("circle", { cx: pos.x, cy: pos.y, r: radius + 4.5, fill: "none", stroke: glow, "stroke-width": 4 }));
            }
            svg.appendChild(svgEl("circle", { cx: pos.x, cy: pos.y, r: radius, fill, stroke: border, "stroke-width": bw }));

            const valStr = String(pos.val);
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: pos.x,
                        y: pos.y,
                        fill: fg,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(valStr, radius * 1.55, radius >= 20 ? 15 : 12, 9, true),
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    valStr
                )
            );
        }
    }

    // Legend strip inside bottom of tree card
    const legY = treeCardY + treeCardH - 18;
    const legend = [
        { color: PALETTE.brass, label: "active" },
        { color: PALETTE.indigo, label: "on stack" },
        { color: PALETTE.tealBright, label: "swapping" },
        { color: PALETTE.emerald, label: "inverted" },
    ];
    let lx = treeCardX + 24;
    for (const item of legend) {
        svg.appendChild(svgEl("circle", { cx: lx, cy: legY, r: 4.2, fill: item.color }));
        svg.appendChild(svgEl("text", { x: lx + 10, y: legY, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10.5, "dominant-baseline": "central" }, item.label));
        lx += 78;
    }

    // Right card: Recursion Call Stack & Active Frame
    const stackCardX = 636;
    const stackCardY = 60;
    const stackCardW = 252;
    const stackCardH = 368;
    drawCard(svg, stackCardX, stackCardY, stackCardW, stackCardH);

    svg.appendChild(
        svgEl("text", { x: stackCardX + 18, y: stackCardY + 20, fill: PALETTE.text, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "CALL STACK")
    );
    drawPill(svg, stackCardX + stackCardW - 48, stackCardY + 20, 68, 20, `depth ${snap.stack.length}`, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10,
    });

    const slotX = stackCardX + 16;
    const slotW = stackCardW - 32;
    const maxSlots = 6;
    const visibleFrames = snap.stack.length <= maxSlots ? snap.stack : snap.stack.slice(snap.stack.length - maxSlots);
    const hiddenFrames = snap.stack.length - visibleFrames.length;
    const baseY = stackCardY + 226;

    if (visibleFrames.length === 0) {
        drawCard(svg, slotX, stackCardY + 96, slotW, 44, PALETTE.border, 1.1, PALETTE.cardInner, 8);
        svg.appendChild(
            svgEl("text", { x: slotX + slotW / 2, y: stackCardY + 118, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "middle", "dominant-baseline": "central" }, "stack empty")
        );
    } else {
        for (let idx = 0; idx < visibleFrames.length; idx += 1) {
            const frame = visibleFrames[idx];
            const isTop = idx === visibleFrames.length - 1;
            const fy = baseY - idx * 32;
            const frameTone = isTop ? TONES[snap.activeTone] || TONES.brass : TONES.indigo;
            drawCard(svg, slotX, fy, slotW, 27, isTop ? frameTone.border : PALETTE.borderStrong, isTop ? 1.6 : 1.1, isTop ? frameTone.fill : PALETTE.cardInner, 7);
            const label = `invertTree(${frame.val})`;
            svg.appendChild(
                svgEl("text", { x: slotX + 10, y: fy + 13.5, fill: isTop ? frameTone.fg : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 10.5, "font-weight": 700, "dominant-baseline": "central" }, label)
            );
            svg.appendChild(
                svgEl("text", { x: slotX + slotW - 10, y: fy + 13.5, fill: isTop ? frameTone.fg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "end", "dominant-baseline": "central" }, frame.phase)
            );
        }
        if (hiddenFrames > 0) {
            svg.appendChild(
                svgEl("text", { x: slotX + slotW / 2, y: stackCardY + 46, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" }, `... ${hiddenFrames} outer frame${hiddenFrames === 1 ? "" : "s"} ...`)
            );
        }
    }

    // Active frame variables box inside right card bottom
    const varBoxY = stackCardY + 266;
    drawCard(svg, slotX, varBoxY, slotW, 86, PALETTE.border, 1.2, PALETTE.cardInner, 9);
    svg.appendChild(
        svgEl("text", { x: slotX + 12, y: varBoxY + 16, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "ACTIVE POINTERS")
    );
    const kvRows = [
        ["root", snap.ptrRoot],
        ["invertedRight", snap.ptrInvRight],
        ["phase", snap.ptrPhase],
    ];
    kvRows.forEach(([k, v], i) => {
        const ry = varBoxY + 36 + i * 18;
        svg.appendChild(svgEl("text", { x: slotX + 12, y: ry, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" }, k));
        svg.appendChild(
            svgEl("text", { x: slotX + slotW - 12, y: ry, fill: i === 1 && v !== "-" ? PALETTE.tealBright : i === 0 && v !== "-" ? PALETTE.brassBright : PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(v, 118, 10.5, 8.8, true), "font-weight": 700, "text-anchor": "end", "dominant-baseline": "central" }, v)
        );
    });

    // Bottom status bar card
    const botY = 442;
    const botOutline = snap.badgeTone === "emerald" ? PALETTE.emerald : PALETTE.border;
    drawCard(svg, 32, botY, W - 64, 66, botOutline, snap.badgeTone === "emerald" ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: botY + 33, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "STEP")
    );
    svg.appendChild(
        svgEl("text", { x: 102, y: botY + 33, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(snap.actionText, 530, 12.5, 9.5, true), "font-weight": 600, "dominant-baseline": "central" }, snap.actionText)
    );
    const pillLabel = snap.badgeTone === "emerald" ? "RETURN root" : "O(n) | O(h)";
    const pillTone = snap.badgeTone === "emerald" ? TONES.emerald : TONES.neutral;
    const pillW = Math.max(114, Math.ceil(estTextWidth(pillLabel, 11, true) + 34));
    drawPill(svg, W - 50 - pillW / 2, botY + 33, pillW, 30, pillLabel, {
        fill: pillTone.fill,
        border: pillTone.border,
        fg: pillTone.fg,
        fontFamily: FONT_MONO,
        fontSize: 11,
        fontWeight: 700,
        icon: snap.badgeTone === "emerald" ? "check" : null,
    });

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
                    host.appendChild(renderInvertSvg(snap));
                },
            },
        ],
    };
}

function randomInput() {
    const count = 4 + Math.floor(Math.random() * 6);
    const vals = [];
    const used = new Set();
    while (vals.length < count) {
        const v = Math.floor(Math.random() * 19) + 1;
        if (!used.has(v)) {
            used.add(v);
            vals.push(v);
        }
    }
    const tokens = [String(vals[0])];
    let qi = 1;
    let openSlots = 2;
    while (qi < vals.length && openSlots > 0) {
        const slotsThisWave = openSlots;
        openSlots = 0;
        for (let s = 0; s < slotsThisWave && qi < vals.length; s += 1) {
            if (Math.random() < 0.78 || (s === slotsThisWave - 1 && openSlots === 0)) {
                tokens.push(String(vals[qi++]));
                openSlots += 2;
            } else {
                tokens.push("null");
            }
        }
    }
    while (tokens.length > 1 && tokens[tokens.length - 1] === "null") tokens.pop();
    return { tree: tokens.join(",") };
}

export default {
    id: 226,
    title: "226. Invert Binary Tree",
    subtitle: "Recursively invert `root->right` into `invertedRight`, invert `root->left` into `root->right`, then assign `root->left = invertedRight`.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { tree: "4,2,7,1,3,6,9" } },
        { name: "Small Tree", input: { tree: "2,1,3" } },
        { name: "Left-Skewed", input: { tree: "1,2,null,3,null,4" } },
        { name: "Empty Tree", input: { tree: "" } },
    ],
    fields: [
        {
            key: "tree",
            label: "root (level-order, integers or null)",
            type: "text",
            placeholder: "4,2,7,1,3,6,9",
        },
    ],
    code: [
        "TreeNode* invertTree(TreeNode* root) {",
        "    if (!root)",
        "        return root;",
        "",
        "    TreeNode* invertedRight = invertTree(root->right);",
        "    root->right = invertTree(root->left);",
        "    root->left = invertedRight;",
        "",
        "    return root;",
        "}",
    ],
    randomInput,
    trace(input) {
        const root = parseLevelOrderTree(input?.tree ?? "");
        const totalNodes = countNodes(root);
        const steps = [];
        const stack = [];
        const swapped = new Set();

        const snapTree = () => cloneTree(root);
        const snapStack = () => stack.map((f) => ({ ...f }));

        steps.push(
            makeStep(
                "Call invertTree(root)",
                totalNodes === 0 ? "Input tree is empty (root == nullptr)." : `Begin inverting ${totalNodes} node${totalNodes === 1 ? "" : "s"} by recursing on right before left.`,
                {
                    tree: snapTree(),
                    totalNodes,
                    swappedIds: [],
                    swappedCount: 0,
                    stack: [],
                    activeId: root ? root.id : null,
                    activeTone: "brass",
                    swapNodeId: null,
                    focusSide: null,
                    badgeText: "READY",
                    badgeTone: "neutral",
                    badgeIcon: null,
                    ptrRoot: root ? String(root.val) : "nullptr",
                    ptrInvRight: "-",
                    ptrPhase: "start",
                    actionText: root ? `invertTree(${root.val}) ready to run` : "if (!root) return root (nullptr)",
                }
            )
        );

        let truncated = false;
        const MAX_STEPS = 175;
        function pushStep(title, note, obj) {
            if (steps.length < MAX_STEPS) steps.push(makeStep(title, note, obj));
            else truncated = true;
        }

        function invert(node) {
            if (!node) {
                return null;
            }

            stack.push({ id: node.id, val: node.val, phase: "enter" });
            pushStep(
                `Enter invertTree(${node.val})`,
                `Non-null node ${node.val}: recurse on right child (${node.right ? node.right.val : "nullptr"}) first.`,
                {
                    tree: snapTree(),
                    totalNodes,
                    swappedIds: [...swapped],
                    swappedCount: swapped.size,
                    stack: snapStack(),
                    activeId: node.id,
                    activeTone: "brass",
                    swapNodeId: null,
                    focusSide: "R",
                    badgeText: "RECURSE R",
                    badgeTone: "brass",
                    badgeIcon: "right",
                    ptrRoot: String(node.val),
                    ptrInvRight: "pending",
                    ptrPhase: "-> right",
                    actionText: `invertedRight = invertTree(${node.right ? node.right.val : "nullptr"})`,
                }
            );

            stack[stack.length - 1].phase = "-> R";
            const invertedRight = invert(node.right);
            const invRLabel = invertedRight ? String(invertedRight.val) : "nullptr";

            stack[stack.length - 1].phase = "-> L";
            if (node.left) {
                pushStep(
                    `Node ${node.val}: recurse left (${node.left.val})`,
                    `Saved invertedRight = ${invRLabel}. Now compute invertTree(${node.left.val}).`,
                    {
                        tree: snapTree(),
                        totalNodes,
                        swappedIds: [...swapped],
                        swappedCount: swapped.size,
                        stack: snapStack(),
                        activeId: node.id,
                        activeTone: "indigo",
                        swapNodeId: null,
                        focusSide: "L",
                        badgeText: "RECURSE L",
                        badgeTone: "indigo",
                        badgeIcon: "left",
                        ptrRoot: String(node.val),
                        ptrInvRight: invRLabel,
                        ptrPhase: "-> left",
                        actionText: `root->right = invertTree(${node.left.val})`,
                    }
                );
            }
            const invertedLeft = invert(node.left);

            const oldLeftLabel = node.left ? String(node.left.val) : "nullptr";
            const oldRightLabel = node.right ? String(node.right.val) : "nullptr";
            node.right = invertedLeft;
            node.left = invertedRight;
            swapped.add(node.id);
            stack[stack.length - 1].phase = "swap";

            pushStep(
                `Swap children of node ${node.val}`,
                `Assigned root->right = ${invertedLeft ? invertedLeft.val : "nullptr"} and root->left = ${invRLabel} (was L:${oldLeftLabel}, R:${oldRightLabel}).`,
                {
                    tree: snapTree(),
                    totalNodes,
                    swappedIds: [...swapped],
                    swappedCount: swapped.size,
                    stack: snapStack(),
                    activeId: node.id,
                    activeTone: "teal",
                    swapNodeId: node.id,
                    focusSide: null,
                    badgeText: "SWAP",
                    badgeTone: "teal",
                    badgeIcon: null,
                    ptrRoot: String(node.val),
                    ptrInvRight: invRLabel,
                    ptrPhase: "swap L/R",
                    actionText: `node ${node.val}: left=${invRLabel}, right=${invertedLeft ? invertedLeft.val : "nullptr"}`,
                }
            );

            stack.pop();
            return node;
        }

        invert(root);

        const result = [];
        const queue = root ? [root] : [];
        for (const node of queue) {
            result.push(node ? node.val : null);
            if (node) queue.push(node.left, node.right);
        }
        while (result.at(-1) === null) result.pop();

        steps.push(
            makeStep(
                "Inversion complete",
                root ? `Every node's left and right pointers have been swapped; return root (${root.val}).` : "Empty tree returned nullptr.",
                {
                    tree: snapTree(),
                    totalNodes,
                    swappedIds: [...swapped],
                    swappedCount: swapped.size,
                    stack: [],
                    activeId: null,
                    activeTone: "emerald",
                    swapNodeId: null,
                    focusSide: null,
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    ptrRoot: root ? String(root.val) : "nullptr",
                    ptrInvRight: "-",
                    ptrPhase: "done",
                    actionText: root ? `Return inverted root (${root.val})` : "Return nullptr",
                }
            )
        );

        Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: truncated });
        return steps;
    },
};
