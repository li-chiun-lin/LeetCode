/**
 * Bespoke obsidian atelier SVG visualization for LeetCode #199:
 * Binary Tree Right Side View.
 * Grounded strictly in `0/199. Binary Tree Right Side View.md`:
 *   - vector<int> rightView;
 *   - int levelSize = 0;
 *   - queue<TreeNode*> pending;
 *   - if (root) pending.push(root);
 *   - while ((levelSize = pending.size())) {
 *       rightView.push_back(0);
 *       while (--levelSize >= 0) {
 *         TreeNode* node = pending.front(); pending.pop();
 *         rightView.back() = node->val;
 *         if (node->left) pending.push(node->left);
 *         if (node->right) pending.push(node->right);
 *       }
 *     }
 *   - return rightView;
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    createAtelierCanvas,
    drawArrowhead,
    drawAtelierHeader,
    drawCard,
    drawPill,
    drawVectorIcon,
    estTextWidth,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function parseLevelOrderTree(raw) {
    const str = String(raw ?? "").trim();
    if (!str) return { root: null, nodes: [] };
    const tokens = str.split(",").map((t) => t.trim());
    if (tokens.length > 31) {
        throw new Error("Please enter at most 31 level-order tokens for clear rendering.");
    }
    const vals = tokens.map((t) => {
        if (t.toLowerCase() === "null" || t === "") return null;
        const num = Number(t);
        if (!Number.isInteger(num)) {
            throw new Error(`Invalid tree value "${t}". Use integers or "null".`);
        }
        return num;
    });
    if (vals[0] === null) return { root: null, nodes: [] };

    let nextId = 0;
    const nodes = [];
    const makeNode = (val, depth) => {
        const node = { id: nextId++, val, depth, left: null, right: null };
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
                cur.left = makeNode(vals[idx], cur.depth + 1);
                q.push(cur.left);
            }
            idx += 1;
        }
        if (idx < vals.length) {
            if (vals[idx] !== null) {
                cur.right = makeNode(vals[idx], cur.depth + 1);
                q.push(cur.right);
            }
            idx += 1;
        }
    }
    return { root, nodes };
}

function layoutInorderTree(root, nodes, areaX, areaY, areaW, areaH) {
    const pos = new Map();
    if (!root) return { pos, maxDepth: 0, levelGap: 0, topY: areaY + areaH / 2, baseR: 20 };
    const maxDepth = nodes.reduce((m, n) => Math.max(m, n.depth), 0);
    const levelGap = maxDepth === 0 ? 0 : Math.min(68, Math.floor((areaH - 56) / maxDepth));
    const topY = areaY + (maxDepth === 0 ? areaH / 2 : 36);
    const baseR = nodes.length <= 7 ? 21 : nodes.length <= 15 ? 17 : 13;

    let cursor = 0;
    const order = new Map();
    function inorder(n) {
        if (!n) return;
        inorder(n.left);
        order.set(n.id, cursor++);
        inorder(n.right);
    }
    inorder(root);

    const count = Math.max(1, nodes.length);
    const usableW = areaW - 96;
    for (const node of nodes) {
        const rank = order.get(node.id);
        const cx = count === 1 ? areaX + areaW / 2 : areaX + 54 + (rank / (count - 1)) * usableW;
        const cy = topY + node.depth * levelGap;
        pos.set(node.id, { cx, cy, r: baseR });
    }
    return { pos, maxDepth, levelGap, topY, baseR };
}

function drawObserverIcon(parent, cx, cy, active) {
    const stroke = active ? PALETTE.emerald : PALETTE.textMuted;
    const fill = active ? PALETTE.emeraldBg : PALETTE.cardInner;
    const d = `M ${cx - 14} ${cy} Q ${cx} ${cy - 11} ${cx + 14} ${cy} Q ${cx} ${cy + 11} ${cx - 14} ${cy} Z`;
    parent.appendChild(svgEl("path", { d, fill, stroke, "stroke-width": 1.6 }));
    parent.appendChild(svgEl("circle", { cx: cx - 2, cy, r: 3.8, fill: stroke }));
}

function renderRightViewSvg(snap) {
    const { root, nodes, queueItems, rightView, activeId, lockedIds, visitedIds, activeLevel, levelSize, badgeText, badgeTone, badgeIcon, complete } = snap;
    const maxD = nodes.reduce((m, n) => Math.max(m, n.depth), 0);

    const treeY = 58;
    const treeH = root ? Math.max(220, Math.min(330, 96 + (maxD + 1) * 62)) : 176;
    const midY = treeY + treeH + 12;
    const midH = 128;
    const retY = midY + midH + 12;
    const totalH = retY + 62 + 22;

    const svg = createAtelierCanvas(920, totalH, `Binary Tree Right Side View: ${badgeText}`);

    drawAtelierHeader(svg, {
        title: "199. Right Side View",
        subtitle: "|  Level-order BFS  |  Last node per level",
        badgeText,
        badgeTone,
        badgeIcon,
    });

    // 1. Tree Card + Right Observer Sightlines
    drawCard(svg, 32, treeY, 856, treeH);
    svg.appendChild(
        svgEl("text", { x: 52, y: treeY + 18, fill: PALETTE.text, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "BINARY TREE & RIGHT-SIDE SIGHTLINES")
    );

    if (!root) {
        svg.appendChild(
            svgEl("text", { x: 460, y: treeY + treeH / 2 + 8, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 14, "text-anchor": "middle", "dominant-baseline": "central" }, "root == nullptr  (empty tree -> return {})")
        );
    } else {
        const treeAreaX = 52;
        const treeAreaY = treeY + 34;
        const treeAreaW = 708;
        const treeAreaH = treeH - 48;
        const observerX = 832;
        const { pos, maxDepth, levelGap, topY } = layoutInorderTree(root, nodes, treeAreaX, treeAreaY, treeAreaW, treeAreaH);

        // Horizontal level guides + sightline beams from observer
        for (let d = 0; d <= maxDepth; d += 1) {
            const ly = topY + d * levelGap;
            const isCurrLevel = activeLevel === d;
            svg.appendChild(
                svgEl("line", {
                    x1: 58,
                    y1: ly,
                    x2: observerX - 24,
                    y2: ly,
                    stroke: isCurrLevel ? PALETTE.brassGlow : PALETTE.border,
                    "stroke-width": isCurrLevel ? 1.5 : 1,
                    "stroke-dasharray": "4 5",
                })
            );
            svg.appendChild(
                svgEl("text", { x: 52, y: ly, fill: isCurrLevel ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "dominant-baseline": "central" }, `L${d}`)
            );

            // Check if this level has a locked visible node
            const lockedNode = nodes.find((nd) => nd.depth === d && lockedIds.has(nd.id));
            if (lockedNode) {
                const p = pos.get(lockedNode.id);
                const beamStart = [observerX - 20, ly];
                const beamEnd = [p.cx + p.r + 5, ly];
                svg.appendChild(svgEl("line", { x1: beamStart[0], y1: ly, x2: beamEnd[0], y2: ly, stroke: PALETTE.emeraldGlow, "stroke-width": 5.5, "stroke-linecap": "round" }));
                svg.appendChild(svgEl("line", { x1: beamStart[0], y1: ly, x2: beamEnd[0], y2: ly, stroke: PALETTE.emerald, "stroke-width": 2.0, "stroke-linecap": "round" }));
                drawArrowhead(svg, beamStart, beamEnd, PALETTE.emerald, 7.5, 4);
                drawObserverIcon(svg, observerX, ly, true);
            } else {
                drawObserverIcon(svg, observerX, ly, false);
            }
        }

        // Observer column caption
        svg.appendChild(
            svgEl("text", { x: observerX, y: treeY + 18, fill: PALETTE.emerald, "font-family": FONT_UI, "font-size": 9.5, "font-weight": 700, "text-anchor": "middle", "letter-spacing": "0.06em", "dominant-baseline": "central" }, "OBSERVER")
        );

        // Tree edges
        for (const nd of nodes) {
            const p = pos.get(nd.id);
            for (const child of [nd.left, nd.right]) {
                if (!child) continue;
                const cp = pos.get(child.id);
                svg.appendChild(
                    svgEl("line", {
                        x1: p.cx,
                        y1: p.cy,
                        x2: cp.cx,
                        y2: cp.cy,
                        stroke: PALETTE.borderStrong,
                        "stroke-width": 1.6,
                    })
                );
            }
        }

        // Tree nodes
        const queuedIdSet = new Set(queueItems.map((q) => q.id));
        for (const nd of nodes) {
            const p = pos.get(nd.id);
            const isLocked = lockedIds.has(nd.id);
            const isActive = activeId === nd.id;
            const isQueued = queuedIdSet.has(nd.id);
            const isVisited = visitedIds.has(nd.id);

            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.text;
            let bw = 1.4;

            if (isLocked) {
                svg.appendChild(svgEl("circle", { cx: p.cx, cy: p.cy, r: p.r + 4.5, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4 }));
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 2.2;
            } else if (isActive) {
                svg.appendChild(svgEl("circle", { cx: p.cx, cy: p.cy, r: p.r + 4, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 3.5 }));
                fill = PALETTE.brassBg;
                border = PALETTE.brass;
                fg = PALETTE.brassBright;
                bw = 2.2;
            } else if (isQueued) {
                fill = PALETTE.indigoBg;
                border = PALETTE.indigo;
                fg = PALETTE.text;
                bw = 1.7;
            } else if (isVisited) {
                fill = PALETTE.cardInner;
                border = PALETTE.border;
                fg = PALETTE.textSubtle;
                bw = 1.2;
            }

            svg.appendChild(svgEl("circle", { cx: p.cx, cy: p.cy, r: p.r, fill, stroke: border, "stroke-width": bw }));
            const valStr = String(nd.val);
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: p.cx,
                        y: p.cy,
                        fill: fg,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(valStr, p.r * 1.55, p.r >= 19 ? 14 : 11, 8.5, true),
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    valStr
                )
            );
        }
    }

    // 2. Middle Left: pending FIFO Queue
    drawCard(svg, 32, midY, 444, midH);
    svg.appendChild(
        svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 13.5, "font-weight": 700, "dominant-baseline": "central" }, "pending")
    );
    svg.appendChild(
        svgEl("text", { x: 120, y: midY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" }, "(FIFO queue)")
    );
    const lsText = `levelSize = ${levelSize}`;
    drawPill(svg, 412, midY + 20, 102, 22, lsText, {
        fill: levelSize > 0 ? PALETTE.brassBg : PALETTE.cardInner,
        border: levelSize > 0 ? PALETTE.brass : PALETTE.borderStrong,
        fg: levelSize > 0 ? PALETTE.brassBright : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10.2,
        fontWeight: 700,
    });

    if (queueItems.length === 0) {
        svg.appendChild(
            svgEl("text", { x: 254, y: midY + 76, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "text-anchor": "middle", "dominant-baseline": "central" }, "queue is empty")
        );
    } else {
        const maxShow = 7;
        const shown = queueItems.slice(0, maxShow);
        const qW = 48;
        const qGap = 7;
        const startX = 52;
        const qY = midY + 52;
        shown.forEach((item, idx) => {
            const x = startX + idx * (qW + qGap);
            const isFront = idx === 0;
            drawCard(svg, x, qY, qW, 44, isFront ? PALETTE.brass : PALETTE.indigo, isFront ? 1.8 : 1.3, isFront ? PALETTE.brassBg : PALETTE.indigoBg, 8);
            const vStr = String(item.val);
            svg.appendChild(
                svgEl("text", { x: x + qW / 2, y: qY + 17, fill: isFront ? PALETTE.brassBright : PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(vStr, qW - 8, 13, 8.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, vStr)
            );
            svg.appendChild(
                svgEl("text", { x: x + qW / 2, y: qY + 34, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9, "text-anchor": "middle", "dominant-baseline": "central" }, `L${item.depth}`)
            );
        });
        if (queueItems.length > maxShow) {
            svg.appendChild(
                svgEl("text", { x: startX + maxShow * (qW + qGap) + 4, y: qY + 22, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" }, `+${queueItems.length - maxShow}`)
            );
        }
        svg.appendChild(
            svgEl("text", { x: 52, y: midY + 110, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.8, "dominant-baseline": "central" }, "front (pop left)")
        );
    }

    // 3. Middle Right: rightView Vector
    drawCard(svg, 492, midY, 396, midH, complete ? PALETTE.emerald : PALETTE.border, complete ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 512, y: midY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 13.5, "font-weight": 700, "dominant-baseline": "central" }, "rightView")
    );
    svg.appendChild(
        svgEl("text", { x: 598, y: midY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" }, "(overwritten left-to-right)")
    );

    if (rightView.length === 0) {
        svg.appendChild(
            svgEl("text", { x: 690, y: midY + 76, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "text-anchor": "middle", "dominant-baseline": "central" }, "[ ]  (no levels yet)")
        );
    } else {
        const rvMax = 6;
        const count = Math.min(rvMax, rightView.length);
        const startIdx = Math.max(0, rightView.length - count);
        const cellW = Math.min(54, Math.floor((356 - (count - 1) * 7) / count));
        const rStartX = 512;
        const rY = midY + 52;
        for (let k = 0; k < count; k += 1) {
            const levelIdx = startIdx + k;
            const entry = rightView[levelIdx];
            const x = rStartX + k * (cellW + 7);
            const isLocked = entry.locked;
            const isPlaceholder = entry.placeholder;
            const border = isLocked ? PALETTE.emerald : isPlaceholder ? PALETTE.borderStrong : PALETTE.brass;
            const fill = isLocked ? PALETTE.emeraldBg : isPlaceholder ? PALETTE.cardInner : PALETTE.brassBg;
            const fg = isLocked ? PALETTE.emerald : isPlaceholder ? PALETTE.textSubtle : PALETTE.brassBright;
            drawCard(svg, x, rY, cellW, 44, border, isLocked ? 1.8 : 1.4, fill, 8);
            const txt = String(entry.val);
            svg.appendChild(
                svgEl("text", { x: x + cellW / 2, y: rY + 22, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(txt, cellW - 8, 15, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, txt)
            );
            svg.appendChild(
                svgEl("text", { x: x + cellW / 2, y: rY + 58, fill: isLocked ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, `L${levelIdx}`)
            );
        }
    }

    // 4. Bottom Return Card
    const retCy = retY + 31;
    drawCard(svg, 32, retY, 856, 62, complete ? PALETTE.emerald : PALETTE.border, complete ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN")
    );
    const rvStr = `[${rightView.map((e) => e.val).join(", ")}]`;
    drawPill(svg, 210 + Math.min(130, Math.ceil(estTextWidth(rvStr, 14, true) / 2)), retCy, Math.max(88, Math.min(340, Math.ceil(estTextWidth(rvStr, 14, true) + 32))), 34, rvStr, {
        fill: complete ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: complete ? PALETTE.emerald : PALETTE.borderStrong,
        fg: complete ? PALETTE.emerald : PALETTE.text,
        fontFamily: FONT_MONO,
        fontSize: 14,
        fontWeight: 700,
        icon: complete ? "check" : null,
    });
    svg.appendChild(
        svgEl("text", { x: 868, y: retCy, fill: complete ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "end", "dominant-baseline": "central" }, snap.footerRight)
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
                    host.appendChild(renderRightViewSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 199,
    title: "199. Binary Tree Right Side View — Level-Order BFS",
    subtitle: "Snapshots `levelSize = pending.size()` each level and overwrites `rightView.back()` so the rightmost node remains.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { tree: "1, 2, 3, null, 5, null, 4" } },
        { name: "Left-Protruding", input: { tree: "1, 2, 3, 4, null, null, null, 5" } },
        { name: "Single Node", input: { tree: "7" } },
        { name: "Empty Tree", input: { tree: "" } },
    ],
    fields: [
        { key: "tree", label: "tree (level-order integers or null)", type: "text", placeholder: "1, 2, 3, null, 5, null, 4" },
    ],
    code: [
        "vector<int> rightView;",
        "int levelSize = 0;",
        "queue<TreeNode*> pending;",
        "",
        "if (root)",
        "    pending.push(root);",
        "",
        "while ((levelSize = pending.size())) {",
        "    rightView.push_back(0);",
        "    while (--levelSize >= 0) {",
        "        TreeNode* node = pending.front();",
        "        pending.pop();",
        "        rightView.back() = node->val;",
        "        if (node->left)  pending.push(node->left);",
        "        if (node->right) pending.push(node->right);",
        "    }",
        "}",
        "",
        "return rightView;",
    ],
    randomInput() {
        const count = 4 + Math.floor(Math.random() * 6);
        const tokens = [String(1 + Math.floor(Math.random() * 20))];
        const q = [0];
        let created = 1;
        while (q.length > 0 && created < count && tokens.length < 15) {
            q.shift();
            for (let side = 0; side < 2; side += 1) {
                if (created < count && Math.random() < 0.72) {
                    tokens.push(String(1 + Math.floor(Math.random() * 20)));
                    q.push(tokens.length - 1);
                    created += 1;
                } else {
                    tokens.push("null");
                }
            }
        }
        while (tokens.length > 1 && tokens[tokens.length - 1] === "null") tokens.pop();
        return { tree: tokens.join(", ") };
    },
    trace(input) {
        const { root, nodes } = parseLevelOrderTree(input?.tree ?? "");
        const steps = [];
        const pending = [];
        const rightView = [];
        const lockedIds = new Set();
        const visitedIds = new Set();

        const snapQueue = () => pending.map((nd) => ({ id: nd.id, val: nd.val, depth: nd.depth }));
        const snapView = () => rightView.map((e) => ({ ...e }));

        if (root) {
            pending.push(root);
        }

        steps.push(
            makeStep(
                root ? `Push root (${root.val}) to pending` : "Empty tree: pending stays empty",
                root ? "BFS starts at depth 0 with the root node in `pending`." : "Since `root` is null, the loop does not execute.",
                {
                    root,
                    nodes,
                    queueItems: snapQueue(),
                    rightView: snapView(),
                    activeId: null,
                    lockedIds: new Set(lockedIds),
                    visitedIds: new Set(visitedIds),
                    activeLevel: null,
                    levelSize: 0,
                    badgeText: "INIT BFS",
                    badgeTone: "indigo",
                    badgeIcon: null,
                    complete: false,
                    footerRight: "O(n) time  |  O(w) space",
                }
            )
        );

        let level = 0;
        while (pending.length > 0) {
            let levelSize = pending.length;
            rightView.push({ val: 0, placeholder: true, locked: false });

            steps.push(
                makeStep(
                    `Level ${level}: levelSize = ${levelSize}, push_back(0)`,
                    `Snapshot \`levelSize = ${levelSize}\` and reserve slot \`rightView[${level}] = 0\`.`,
                    {
                        root,
                        nodes,
                        queueItems: snapQueue(),
                        rightView: snapView(),
                        activeId: null,
                        lockedIds: new Set(lockedIds),
                        visitedIds: new Set(visitedIds),
                        activeLevel: level,
                        levelSize,
                        badgeText: `LEVEL ${level}`,
                        badgeTone: "brass",
                        badgeIcon: null,
                        complete: false,
                        footerRight: `processing ${levelSize} node${levelSize === 1 ? "" : "s"} at L${level}`,
                    }
                )
            );

            while (--levelSize >= 0) {
                const node = pending.shift();
                visitedIds.add(node.id);
                rightView[rightView.length - 1] = { val: node.val, placeholder: false, locked: false };
                if (node.left) pending.push(node.left);
                if (node.right) pending.push(node.right);

                const isRightmost = levelSize === 0;
                if (isRightmost) {
                    lockedIds.add(node.id);
                    rightView[rightView.length - 1].locked = true;
                }

                steps.push(
                    makeStep(
                        isRightmost
                            ? `L${level}: pop ${node.val} -> LOCK rightmost`
                            : `L${level}: pop ${node.val} -> overwrite slot`,
                        isRightmost
                            ? `Last node on level ${level}. \`rightView[${level}]\` stays \`${node.val}\` (visible from the right).`
                            : `Set \`rightView[${level}] = ${node.val}\` (${levelSize} node${levelSize === 1 ? "" : "s"} left on L${level}).`,
                        {
                            root,
                            nodes,
                            queueItems: snapQueue(),
                            rightView: snapView(),
                            activeId: node.id,
                            lockedIds: new Set(lockedIds),
                            visitedIds: new Set(visitedIds),
                            activeLevel: level,
                            levelSize,
                            badgeText: isRightmost ? "VISIBLE" : "OVERWRITE",
                            badgeTone: isRightmost ? "emerald" : "brass",
                            badgeIcon: isRightmost ? "check" : "right",
                            complete: false,
                            footerRight: `rightView[${level}] = ${node.val}`,
                        }
                    )
                );
            }

            level += 1;
        }

        steps.push(
            makeStep(
                `Return [${rightView.map((e) => e.val).join(", ")}]`,
                `Finished all ${level} level${level === 1 ? "" : "s"}. Observer sees ${rightView.length} node${rightView.length === 1 ? "" : "s"} from top to bottom.`,
                {
                    root,
                    nodes,
                    queueItems: [],
                    rightView: snapView(),
                    activeId: null,
                    lockedIds: new Set(lockedIds),
                    visitedIds: new Set(visitedIds),
                    activeLevel: null,
                    levelSize: 0,
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    complete: true,
                    footerRight: "O(n) time  |  O(w) space",
                }
            )
        );

        Object.assign(steps.at(-1), { result: rightView.map((entry) => entry.val), computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
