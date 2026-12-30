/**
 * Interactive obsidian atelier SVG stage for LeetCode #297: Serialize and Deserialize Binary Tree.
 * Grounded strictly in `0/297. Serialize and Deserialize Binary Tree.md`:
 *   - serialize(root): level-order BFS pushing left & right children (including null) and emitting space-delimited tokens.
 *   - deserialize(data): stringstream reads first token as root, then pops parents and consumes (leftToken, rightToken) pairs.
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
    estTextWidth,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function parseLevelOrderTree(raw) {
    const cleaned = String(raw ?? "")
        .replace(/[\[\]]/g, "")
        .trim();
    if (!cleaned || cleaned.toLowerCase() === "null") return null;

    const parts = cleaned
        .split(/[\s,]+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 0);
    if (!parts.length || parts[0].toLowerCase() === "null") return null;

    const firstVal = Number(parts[0]);
    if (!Number.isInteger(firstVal)) {
        throw new Error(`Invalid node value "${parts[0]}". Use integers or "null".`);
    }

    let nextId = 1;
    const makeNode = (val) => ({ id: nextId++, val, left: null, right: null });
    const root = makeNode(firstVal);
    const queue = [root];
    let i = 1;
    let nonNullCount = 1;

    while (queue.length && i < parts.length) {
        const parent = queue.shift();
        const lTok = parts[i++];
        if (lTok !== undefined && lTok.toLowerCase() !== "null") {
            const lv = Number(lTok);
            if (!Number.isInteger(lv)) throw new Error(`Invalid node value "${lTok}".`);
            nonNullCount += 1;
            if (nonNullCount > 15) throw new Error("Please use at most 15 non-null nodes for clear visualization.");
            parent.left = makeNode(lv);
            queue.push(parent.left);
        }
        const rTok = parts[i++];
        if (rTok !== undefined && rTok.toLowerCase() !== "null") {
            const rv = Number(rTok);
            if (!Number.isInteger(rv)) throw new Error(`Invalid node value "${rTok}".`);
            nonNullCount += 1;
            if (nonNullCount > 15) throw new Error("Please use at most 15 non-null nodes for clear visualization.");
            parent.right = makeNode(rv);
            queue.push(parent.right);
        }
    }
    return root;
}

function layoutBinaryTree(root, boxX, boxY, boxW, boxH) {
    const positions = new Map();
    const edges = [];
    if (!root) return { positions, edges, nodeR: 18, maxDepth: 0 };

    let order = 0;
    let maxDepth = 0;
    const nodes = [];
    const dfs = (node, depth) => {
        if (!node) return;
        maxDepth = Math.max(maxDepth, depth);
        dfs(node.left, depth + 1);
        nodes.push({ node, depth, order: order++ });
        dfs(node.right, depth + 1);
    };
    dfs(root, 0);

    const totalCols = Math.max(1, order - 1);
    const nodeR = nodes.length <= 7 ? 20 : nodes.length <= 11 ? 17 : 15;
    const padX = 56;
    const padY = 38;
    const usableW = boxW - padX * 2;
    const usableH = boxH - padY * 2;

    for (const item of nodes) {
        const x = order === 1 ? boxX + boxW / 2 : boxX + padX + (item.order / totalCols) * usableW;
        const y = maxDepth === 0 ? boxY + boxH / 2 : boxY + padY + (item.depth / maxDepth) * usableH;
        positions.set(item.node.id, { x, y, val: item.node.val, node: item.node, depth: item.depth });
    }

    const collectEdges = (node) => {
        if (!node) return;
        if (node.left) {
            edges.push({ from: node.id, to: node.left.id, side: "L" });
            collectEdges(node.left);
        }
        if (node.right) {
            edges.push({ from: node.id, to: node.right.id, side: "R" });
            collectEdges(node.right);
        }
    };
    collectEdges(root);
    return { positions, edges, nodeR, maxDepth };
}

function renderCodecSvg(snap) {
    const tokens = snap.tokens;
    const tokensPerRow = 11;
    const tokenRows = Math.max(1, Math.ceil(tokens.length / tokensPerRow));
    const treeCardY = 58;
    const treeCardH = 248;
    const queueCardY = treeCardY + treeCardH + 12;
    const queueCardH = 74;
    const tapeCardY = queueCardY + queueCardH + 12;
    const tapeCardH = 56 + tokenRows * 34;
    const totalH = tapeCardY + tapeCardH + 20;

    const svg = createAtelierCanvas(920, totalH, `Serialize and Deserialize Binary Tree: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "297. Serialize & Deserialize Tree",
        subtitle: snap.phase === "serialize" ? "|  Phase 1: serialize(root) BFS" : "|  Phase 2: deserialize(data) BFS",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 1. Binary Tree Stage
    const isDeser = snap.phase === "deserialize";
    drawCard(svg, 32, treeCardY, 856, treeCardH, isDeser ? PALETTE.indigo : PALETTE.border, 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: treeCardY + 20, fill: isDeser ? PALETTE.indigo : PALETTE.brassBright, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, isDeser ? "RECONSTRUCTED TREE" : "SOURCE BINARY TREE"));

    const layout = layoutBinaryTree(snap.refRoot, 48, treeCardY + 24, 824, treeCardH - 36);

    if (!snap.refRoot) {
        drawPill(svg, 460, treeCardY + treeCardH / 2 + 6, 172, 32, "root == nullptr", {
            fill: PALETTE.cardInner,
            border: PALETTE.borderStrong,
            fg: PALETTE.textMuted,
            fontFamily: FONT_MONO,
            fontSize: 12.5,
            fontWeight: 700,
        });
    } else {
        // Edges first
        for (const edge of layout.edges) {
            const pFrom = layout.positions.get(edge.from);
            const pTo = layout.positions.get(edge.to);
            const visible = snap.visibleIds.has(edge.from) && snap.visibleIds.has(edge.to);
            const newlyAdded = snap.newIds.has(edge.to);
            if (!visible) continue;
            svg.appendChild(
                svgEl("line", {
                    x1: pFrom.x,
                    y1: pFrom.y,
                    x2: pTo.x,
                    y2: pTo.y,
                    stroke: newlyAdded ? PALETTE.emerald : snap.activeId === edge.from ? PALETTE.brass : PALETTE.borderStrong,
                    "stroke-width": newlyAdded ? 2.6 : snap.activeId === edge.from ? 2.2 : 1.7,
                })
            );
        }

        // Ghost null indicators when active node emits or attaches missing child
        if (snap.activeId !== null && layout.positions.has(snap.activeId) && snap.showNullSides?.length) {
            const ap = layout.positions.get(snap.activeId);
            for (const side of snap.showNullSides) {
                const gx = ap.x + (side === "L" ? -34 : 34);
                const gy = Math.min(treeCardY + treeCardH - 22, ap.y + 42);
                svg.appendChild(svgEl("line", { x1: ap.x, y1: ap.y, x2: gx, y2: gy, stroke: PALETTE.textSubtle, "stroke-width": 1.2, "stroke-dasharray": "4 3" }));
                drawPill(svg, gx, gy, 40, 18, "null", {
                    fill: PALETTE.cardInner,
                    border: PALETTE.borderStrong,
                    fg: PALETTE.textSubtle,
                    fontFamily: FONT_MONO,
                    fontSize: 9,
                    fontWeight: 600,
                    dashed: "3 2",
                });
            }
        }

        // Nodes
        for (const [id, pos] of layout.positions.entries()) {
            const isVisible = snap.visibleIds.has(id);
            if (!isVisible) continue;
            const isActive = snap.activeId === id;
            const isNew = snap.newIds.has(id);
            const isVisited = snap.visitedIds.has(id);

            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.text;
            let bw = 1.6;

            if (isNew) {
                svg.appendChild(svgEl("circle", { cx: pos.x, cy: pos.y, r: layout.nodeR + 4, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4 }));
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 2.2;
            } else if (isActive) {
                svg.appendChild(svgEl("circle", { cx: pos.x, cy: pos.y, r: layout.nodeR + 4, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 4 }));
                fill = PALETTE.brassBg;
                border = PALETTE.brass;
                fg = PALETTE.brassBright;
                bw = 2.2;
            } else if (isVisited) {
                fill = PALETTE.tealBg;
                border = PALETTE.teal;
                fg = PALETTE.tealBright;
                bw = 1.8;
            }

            svg.appendChild(svgEl("circle", { cx: pos.x, cy: pos.y, r: layout.nodeR, fill, stroke: border, "stroke-width": bw }));
            const str = String(pos.val);
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: pos.x,
                        y: pos.y,
                        fill: fg,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(str, layout.nodeR * 1.65, 13.5, 9, true),
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    str
                )
            );
        }
    }

    // 2. BFS nodeQueue strip
    drawCard(svg, 32, queueCardY, 856, queueCardH);
    svg.appendChild(svgEl("text", { x: 52, y: queueCardY + 21, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 13.5, "font-weight": 700, "dominant-baseline": "central" }, "nodeQueue"));
    svg.appendChild(svgEl("text", { x: 136, y: queueCardY + 21, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10.5, "dominant-baseline": "central" }, `(front -> back, size = ${snap.queueLabels.length})`));

    const maxVisibleQ = 12;
    const shownQ = snap.queueLabels.slice(0, maxVisibleQ);
    if (!shownQ.length) {
        svg.appendChild(svgEl("text", { x: 460, y: queueCardY + 48, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" }, "(empty queue)"));
    } else {
        let qx = 52;
        shownQ.forEach((lbl, idx) => {
            const isNull = lbl === "null";
            const isFront = idx === 0;
            const pw = isNull ? 48 : Math.max(42, Math.min(60, Math.ceil(estTextWidth(lbl, 11.5, true) + 20)));
            drawPill(svg, qx + pw / 2, queueCardY + 48, pw, 26, lbl, {
                fill: isFront ? PALETTE.brassBg : isNull ? PALETTE.cardInner : PALETTE.indigoBg,
                border: isFront ? PALETTE.brass : isNull ? PALETTE.border : PALETTE.indigo,
                fg: isFront ? PALETTE.brassBright : isNull ? PALETTE.textSubtle : PALETTE.text,
                fontFamily: FONT_MONO,
                fontSize: 11,
                fontWeight: 700,
                dashed: isNull ? "3 2" : null,
            });
            qx += pw + 8;
        });
        if (snap.queueLabels.length > maxVisibleQ) {
            svg.appendChild(svgEl("text", { x: qx + 8, y: queueCardY + 48, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "dominant-baseline": "central" }, `+${snap.queueLabels.length - maxVisibleQ} more`));
        }
    }

    // 3. Serialized token tape
    drawCard(svg, 32, tapeCardY, 856, tapeCardH, snap.phase === "done" ? PALETTE.emerald : PALETTE.border, snap.phase === "done" ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: tapeCardY + 21, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 13.5, "font-weight": 700, "dominant-baseline": "central" }, "serialized"));
    svg.appendChild(svgEl("text", { x: 140, y: tapeCardY + 21, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10.5, "dominant-baseline": "central" }, snap.tapeCaption));

    const chipW = 66;
    const chipH = 26;
    const chipGap = 8;
    const startX = 52;
    const startY = tapeCardY + 42;
    tokens.forEach((tok, idx) => {
        const row = Math.floor(idx / tokensPerRow);
        const col = idx % tokensPerRow;
        const cx = startX + col * (chipW + chipGap) + chipW / 2;
        const cy = startY + row * 34 + chipH / 2;
        const isNull = tok === "null";
        const isActiveTok = snap.activeTokenIndices?.includes(idx);

        let fill = isNull ? PALETTE.cardInner : PALETTE.tealBg;
        let border = isNull ? PALETTE.border : PALETTE.teal;
        let fg = isNull ? PALETTE.textSubtle : PALETTE.tealBright;
        if (isActiveTok) {
            fill = isDeser ? PALETTE.emeraldBg : PALETTE.brassBg;
            border = isDeser ? PALETTE.emerald : PALETTE.brass;
            fg = isDeser ? PALETTE.emerald : PALETTE.brassBright;
        }
        drawPill(svg, cx, cy, chipW, chipH, tok, {
            fill,
            border,
            fg,
            fontFamily: FONT_MONO,
            fontSize: 10.8,
            fontWeight: 700,
            dashed: isNull && !isActiveTok ? "3 2" : null,
        });
    });

    if (!tokens.length) {
        svg.appendChild(svgEl("text", { x: 460, y: startY + 13, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" }, "(empty string)"));
    }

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
                    host.appendChild(renderCodecSvg(snap));
                },
            },
        ],
    };
}

function collectAllIds(root) {
    const ids = new Set();
    const walk = (n) => {
        if (!n) return;
        ids.add(n.id);
        walk(n.left);
        walk(n.right);
    };
    walk(root);
    return ids;
}

export default {
    id: 297,
    title: "297. Serialize and Deserialize Binary Tree",
    subtitle: "Level-order BFS emits explicit `null` markers during `serialize`, then reconstructs parent-child pairs during `deserialize`.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { tree: "1,2,3,null,null,4,5" } },
        { name: "Balanced", input: { tree: "4,2,6,1,3,5,7" } },
        { name: "Skewed Right", input: { tree: "1,null,2,null,3,null,4" } },
        { name: "Empty Tree", input: { tree: "null" } },
    ],
    fields: [
        {
            key: "tree",
            label: "Level-order binary tree (comma-separated ints or null)",
            type: "text",
            placeholder: "1,2,3,null,null,4,5",
        },
    ],
    code: [
        "string serialize(TreeNode* root) {",
        "    string serialized = \"\";",
        "    queue<TreeNode*> nodeQueue;",
        "    nodeQueue.push(root);",
        "    while (nodeQueue.size()) {",
        "        TreeNode *currNode = nodeQueue.front(); nodeQueue.pop();",
        "        if (currNode) {",
        "            serialized += to_string(currNode->val);",
        "            nodeQueue.push(currNode->left);",
        "            nodeQueue.push(currNode->right);",
        "        } else serialized += \"null\";",
        "        serialized += \" \";",
        "    }",
        "    return serialized;",
        "}",
        "TreeNode* deserialize(string data) {",
        "    stringstream stream(data);",
        "    string leftToken = \"\", rightToken = \"\";",
        "    queue<TreeNode*> nodeQueue;",
        "    stream >> leftToken;",
        "    if (leftToken.empty() || leftToken == \"null\") return NULL;",
        "    TreeNode *root = new TreeNode(stoi(leftToken));",
        "    nodeQueue.push(root);",
        "    while (nodeQueue.size()) {",
        "        stream >> leftToken >> rightToken;",
        "        TreeNode *currNode = nodeQueue.front(); nodeQueue.pop();",
        "        if (leftToken.size() && leftToken != \"null\") { currNode->left = new TreeNode(stoi(leftToken)); nodeQueue.push(currNode->left); }",
        "        if (rightToken.size() && rightToken != \"null\") { currNode->right = new TreeNode(stoi(rightToken)); nodeQueue.push(currNode->right); }",
        "    }",
        "    return root;",
        "}",
    ],
    randomInput() {
        const count = 4 + Math.floor(Math.random() * 6);
        const vals = Array.from({ length: count }, () => Math.floor(Math.random() * 20) + 1);
        const arr = [String(vals[0])];
        let idx = 1;
        let q = 1;
        while (idx < count && q > 0) {
            q -= 1;
            if (Math.random() < 0.72 && idx < count) {
                arr.push(String(vals[idx++]));
                q += 1;
            } else {
                arr.push("null");
            }
            if (Math.random() < 0.72 && idx < count) {
                arr.push(String(vals[idx++]));
                q += 1;
            } else {
                arr.push("null");
            }
        }
        while (arr.length > 1 && arr[arr.length - 1] === "null") arr.pop();
        return { tree: arr.join(",") };
    },
    trace(input) {
        const root = parseLevelOrderTree(input?.tree);
        const allIds = collectAllIds(root);
        const steps = [];

        // === Phase 1: serialize(root) ===
        const serQueue = [root];
        const serTokens = [];
        const visited = new Set();

        steps.push(
            makeStep(
                "serialize: push root into nodeQueue",
                root ? `Start BFS serialization by enqueueing root node \`${root.val}\`.` : "Root is `nullptr`; enqueue `null` marker.",
                {
                    phase: "serialize",
                    refRoot: root,
                    visibleIds: new Set(allIds),
                    visitedIds: new Set(visited),
                    newIds: new Set(),
                    activeId: root ? root.id : null,
                    showNullSides: [],
                    queueLabels: serQueue.map((n) => (n ? String(n.val) : "null")),
                    tokens: [],
                    activeTokenIndices: [],
                    tapeCaption: "(building space-delimited string)",
                    badgeText: "SERIALIZE INIT",
                    badgeTone: "brass",
                    badgeIcon: "right",
                }
            )
        );

        while (serQueue.length > 0) {
            const curr = serQueue.shift();
            if (curr) {
                serTokens.push(String(curr.val));
                serQueue.push(curr.left);
                serQueue.push(curr.right);
                visited.add(curr.id);
                const nullSides = [];
                if (!curr.left) nullSides.push("L");
                if (!curr.right) nullSides.push("R");

                steps.push(
                    makeStep(
                        `serialize: emit "${curr.val}"`,
                        `Popped \`${curr.val}\`: appended to \`serialized\` and enqueued left (${curr.left ? curr.left.val : "null"}) and right (${curr.right ? curr.right.val : "null"}).`,
                        {
                            phase: "serialize",
                            refRoot: root,
                            visibleIds: new Set(allIds),
                            visitedIds: new Set(visited),
                            newIds: new Set(),
                            activeId: curr.id,
                            showNullSides: nullSides,
                            queueLabels: serQueue.map((n) => (n ? String(n.val) : "null")),
                            tokens: serTokens.slice(),
                            activeTokenIndices: [serTokens.length - 1],
                            tapeCaption: `emitted token #${serTokens.length - 1}: "${curr.val}"`,
                            badgeText: `EMIT ${curr.val}`,
                            badgeTone: "teal",
                            badgeIcon: "right",
                        }
                    )
                );
            } else {
                serTokens.push("null");
                steps.push(
                    makeStep(
                        `serialize: emit "null"`,
                        `Popped \`nullptr\`: appended \`"null"\` placeholder to preserve tree structure.`,
                        {
                            phase: "serialize",
                            refRoot: root,
                            visibleIds: new Set(allIds),
                            visitedIds: new Set(visited),
                            newIds: new Set(),
                            activeId: null,
                            showNullSides: [],
                            queueLabels: serQueue.map((n) => (n ? String(n.val) : "null")),
                            tokens: serTokens.slice(),
                            activeTokenIndices: [serTokens.length - 1],
                            tapeCaption: `emitted token #${serTokens.length - 1}: "null"`,
                            badgeText: "EMIT NULL",
                            badgeTone: "neutral",
                            badgeIcon: null,
                        }
                    )
                );
            }
        }

        // === Phase 2: deserialize(serialized) ===
        let cursor = 0;
        const firstTok = serTokens[cursor++] ?? "";
        if (!firstTok || firstTok === "null") {
            steps.push(
                makeStep(
                    "deserialize: return nullptr",
                    `First token is \`"${firstTok || "empty"}"\`, so \`deserialize\` returns \`NULL\` immediately.`,
                    {
                        phase: "done",
                        refRoot: null,
                        visibleIds: new Set(),
                        visitedIds: new Set(),
                        newIds: new Set(),
                        activeId: null,
                        showNullSides: [],
                        queueLabels: [],
                        tokens: serTokens.slice(),
                        activeTokenIndices: [0],
                        tapeCaption: "round-trip complete (empty tree)",
                        badgeText: "COMPLETE",
                        badgeTone: "emerald",
                        badgeIcon: "check",
                    }
                )
            );
            Object.assign(steps[steps.length - 1], { result: [], computationComplete: true });
            return steps;
        }

        const builtIds = new Set([root.id]);
        const desQueue = [root];
        steps.push(
            makeStep(
                `deserialize: create root ${root.val}`,
                `Read first token \`"${firstTok}"\`, allocated root \`TreeNode(${root.val})\`, and pushed into \`nodeQueue\`.`,
                {
                    phase: "deserialize",
                    refRoot: root,
                    visibleIds: new Set(builtIds),
                    visitedIds: new Set(),
                    newIds: new Set([root.id]),
                    activeId: root.id,
                    showNullSides: [],
                    queueLabels: desQueue.map((n) => String(n.val)),
                    tokens: serTokens.slice(),
                    activeTokenIndices: [0],
                    tapeCaption: `read root token "${firstTok}"`,
                    badgeText: "ROOT CREATED",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                }
            )
        );

        const doneParents = new Set();
        while (desQueue.length > 0) {
            const parent = desQueue.shift();
            const lIdx = cursor++;
            const rIdx = cursor++;
            const lTok = serTokens[lIdx] ?? "";
            const rTok = serTokens[rIdx] ?? "";
            const newHere = new Set();
            const nullSides = [];
            const activeToks = [];
            if (lIdx < serTokens.length) activeToks.push(lIdx);
            if (rIdx < serTokens.length) activeToks.push(rIdx);

            if (lTok && lTok !== "null" && parent.left) {
                builtIds.add(parent.left.id);
                newHere.add(parent.left.id);
                desQueue.push(parent.left);
            } else {
                nullSides.push("L");
            }
            if (rTok && rTok !== "null" && parent.right) {
                builtIds.add(parent.right.id);
                newHere.add(parent.right.id);
                desQueue.push(parent.right);
            } else {
                nullSides.push("R");
            }
            doneParents.add(parent.id);

            steps.push(
                makeStep(
                    `deserialize: attach children of ${parent.val}`,
                    `Consumed \`(${lTok || "eof"}, ${rTok || "eof"})\` for parent \`${parent.val}\`.`,
                    {
                        phase: "deserialize",
                        refRoot: root,
                        visibleIds: new Set(builtIds),
                        visitedIds: new Set(doneParents),
                        newIds: newHere,
                        activeId: parent.id,
                        showNullSides: nullSides,
                        queueLabels: desQueue.map((n) => String(n.val)),
                        tokens: serTokens.slice(),
                        activeTokenIndices: activeToks,
                        tapeCaption: `consumed (${lTok || "eof"}, ${rTok || "eof"})`,
                        badgeText: `NODE ${parent.val}`,
                        badgeTone: newHere.size ? "emerald" : "indigo",
                        badgeIcon: newHere.size ? "check" : "right",
                    }
                )
            );
        }

        steps.push(
            makeStep(
                "Round-trip complete",
                `Queue emptied — reconstructed tree matches original (${allIds.size} nodes, ${serTokens.length} tokens).`,
                {
                    phase: "done",
                    refRoot: root,
                    visibleIds: new Set(builtIds),
                    visitedIds: new Set(allIds),
                    newIds: new Set(),
                    activeId: null,
                    showNullSides: [],
                    queueLabels: [],
                    tokens: serTokens.slice(),
                    activeTokenIndices: [],
                    tapeCaption: `${serTokens.length} tokens verified`,
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                }
            )
        );

        const result = serTokens.map((token) => token === "null" ? null : Number(token));
        while (result.at(-1) === null) result.pop();
        Object.assign(steps[steps.length - 1], { result, computationComplete: true });
        return steps;
    },
};
