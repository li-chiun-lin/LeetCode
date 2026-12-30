/**
 * Bespoke obsidian atelier SVG stage for LeetCode #173: Binary Search Tree Iterator.
 * Grounded strictly in `0/173. Binary Search Tree Iterator.md`:
 *   - stack<TreeNode*> leftStack;
 *   - pushLeftBranch(node): while (node) { leftStack.push(node); node = node->left; }
 *   - BSTIterator(root): pushLeftBranch(root);
 *   - next(): pop current, pushLeftBranch(current->right), return current->val;
 *   - hasNext(): return leftStack.size();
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

function parseTreeString(raw) {
    if (typeof raw !== "string") {
        throw new Error("tree must be a level-order string like 7, 3, 15, null, null, 9, 20.");
    }
    const cleaned = raw.trim().replace(/^\[/, "").replace(/\]$/, "").trim();
    if (!cleaned) {
        return null;
    }
    const tokens = cleaned.split(",").map((t) => t.trim()).filter((t) => t.length > 0);
    if (tokens.length > 31) {
        throw new Error("Please keep tree size at most 31 level-order entries for clear layout.");
    }
    const vals = tokens.map((tok) => {
        if (tok.toLowerCase() === "null" || tok === "n" || tok === "-") return null;
        if (!/^-?\d+$/.test(tok)) {
            throw new Error(`Invalid tree token "${tok}". Use integers or "null".`);
        }
        return Number(tok);
    });
    if (vals[0] === null) return null;

    let nextId = 0;
    const root = { id: nextId++, val: vals[0], left: null, right: null };
    const queue = [root];
    let i = 1;
    while (queue.length > 0 && i < vals.length) {
        const node = queue.shift();
        if (i < vals.length && vals[i] !== null) {
            node.left = { id: nextId++, val: vals[i], left: null, right: null };
            queue.push(node.left);
        }
        i += 1;
        if (i < vals.length && vals[i] !== null) {
            node.right = { id: nextId++, val: vals[i], left: null, right: null };
            queue.push(node.right);
        }
        i += 1;
    }
    if (nextId > 15) {
        throw new Error("Please provide at most 15 nodes for clear visualization.");
    }
    return root;
}

function validateBST(node, low = -Infinity, high = Infinity) {
    if (!node) return true;
    if (node.val <= low || node.val >= high) return false;
    return validateBST(node.left, low, node.val) && validateBST(node.right, node.val, high);
}

function parseOps(raw) {
    if (raw === undefined || raw === null || String(raw).trim() === "") return null;
    const cleaned = String(raw).trim().replace(/^\[/, "").replace(/\]$/, "").trim();
    if (!cleaned) return null;
    const parts = cleaned.split(",").map((s) => s.trim().replace(/\(\)$/, "")).filter(Boolean);
    if (parts.length > 40) {
        throw new Error("Please specify at most 40 iterator operations.");
    }
    return parts.map((p) => {
        const low = p.toLowerCase();
        if (low === "next") return "next";
        if (low === "hasnext") return "hasNext";
        throw new Error(`Invalid op "${p}". Use "next" or "hasNext".`);
    });
}

function layoutTree(root, box) {
    const nodes = [];
    const edges = [];
    if (!root) return { nodes, edges, radius: 22 };

    let orderIdx = 0;
    let maxDepth = 0;
    function assign(node, depth) {
        if (!node) return;
        maxDepth = Math.max(maxDepth, depth);
        assign(node.left, depth + 1);
        node._ox = orderIdx++;
        node._depth = depth;
        nodes.push(node);
        assign(node.right, depth + 1);
    }
    assign(root, 0);

    const count = nodes.length;
    const padX = 42;
    const padTop = 58;
    const padBot = 36;
    const availW = box.w - padX * 2;
    const availH = box.h - padTop - padBot;
    const radius = count <= 7 ? 22 : count <= 11 ? 19 : 16;

    const coords = new Map();
    for (const node of nodes) {
        const x = count === 1
            ? box.x + box.w / 2
            : box.x + padX + (node._ox / (count - 1)) * availW;
        const y = maxDepth === 0
            ? box.y + padTop + availH / 2
            : box.y + padTop + (node._depth / maxDepth) * availH;
        coords.set(node.id, { x, y, node });
    }

    for (const node of nodes) {
        const p = coords.get(node.id);
        if (node.left) {
            const c = coords.get(node.left.id);
            edges.push({ from: p, to: c, side: "left", fromId: node.id, toId: node.left.id });
        }
        if (node.right) {
            const c = coords.get(node.right.id);
            edges.push({ from: p, to: c, side: "right", fromId: node.id, toId: node.right.id });
        }
    }

    return { nodes: nodes.map((n) => coords.get(n.id)), edges, radius };
}

function renderBstIteratorSvg(snap) {
    const opsCount = snap.ops.length;
    const opsPerRow = 10;
    const opsRows = Math.max(1, Math.ceil(opsCount / opsPerRow));
    const opsCardH = 74 + (opsRows - 1) * 32;

    const mainY = 58;
    const mainH = 342;
    const outY = mainY + mainH + 12;
    const outH = 62;
    const opsY = outY + outH + 12;
    const totalH = opsY + opsCardH + 22;

    const svg = createAtelierCanvas(920, totalH, `BST Iterator state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "173. BST Iterator",
        subtitle: `|  Controlled in-order stack  |  ${snap.totalNodes} nodes`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Left Card: BST Structure
    const treeBox = { x: 32, y: mainY, w: 584, h: mainH };
    drawCard(svg, treeBox.x, treeBox.y, treeBox.w, treeBox.h);
    svg.appendChild(
        svgEl(
            "text",
            { x: treeBox.x + 20, y: treeBox.y + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" },
            "root (BST)"
        )
    );

    // Legend pills inside top-right of tree card
    const legendItems = [
        { label: "on stack", fill: PALETTE.tealBg, border: PALETTE.teal, fg: PALETTE.tealBright },
        { label: "current", fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright },
        { label: "visited", fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald },
    ];
    let lx = treeBox.x + treeBox.w - 20;
    for (let i = legendItems.length - 1; i >= 0; i -= 1) {
        const it = legendItems[i];
        const w = Math.ceil(estTextWidth(it.label, 9.5, false) + 18);
        drawPill(svg, lx - w / 2, treeBox.y + 20, w, 19, it.label, {
            fill: it.fill, border: it.border, fg: it.fg, fontSize: 9.5, fontWeight: 600, strokeWidth: 1.1,
        });
        lx -= w + 8;
    }

    const { nodes, edges, radius } = layoutTree(snap.root, treeBox);
    const stackSet = new Set(snap.stackIds);
    const visitedSet = new Set(snap.visitedIds);
    const spineSet = new Set(snap.spineIds || []);

    if (nodes.length === 0) {
        svg.appendChild(
            svgEl(
                "text",
                { x: treeBox.x + treeBox.w / 2, y: treeBox.y + treeBox.h / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 13, "text-anchor": "middle", "dominant-baseline": "central" },
                "empty tree (root == nullptr)"
            )
        );
    }

    // Edges first
    for (const e of edges) {
        const isSpineEdge = snap.spineEdgePairs && snap.spineEdgePairs.some(([a, b]) => a === e.fromId && b === e.toId);
        const isRightJump = snap.rightJump && snap.rightJump[0] === e.fromId && snap.rightJump[1] === e.toId;
        svg.appendChild(
            svgEl("line", {
                x1: e.from.x,
                y1: e.from.y,
                x2: e.to.x,
                y2: e.to.y,
                stroke: isRightJump ? PALETTE.brassBright : isSpineEdge ? PALETTE.teal : PALETTE.borderStrong,
                "stroke-width": isRightJump || isSpineEdge ? 2.6 : 1.5,
                "stroke-dasharray": isRightJump ? "5 4" : null,
                "stroke-linecap": "round",
            })
        );
    }

    // Nodes
    for (const { x, y, node } of nodes) {
        const isCurrent = snap.currentId === node.id;
        const isTop = snap.stackIds.length > 0 && snap.stackIds[snap.stackIds.length - 1] === node.id;
        const isOnStack = stackSet.has(node.id);
        const isVisited = visitedSet.has(node.id);
        const isSpine = spineSet.has(node.id);

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.5;

        if (isCurrent) {
            svg.appendChild(svgEl("circle", { cx: x, cy: y, r: radius + 5, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 4.5 }));
            fill = PALETTE.brassBg;
            border = PALETTE.brassBright;
            fg = PALETTE.brassBright;
            bw = 2.4;
        } else if (isTop) {
            svg.appendChild(svgEl("circle", { cx: x, cy: y, r: radius + 4, fill: "none", stroke: PALETTE.tealGlow, "stroke-width": 4 }));
            fill = PALETTE.tealBg;
            border = PALETTE.tealBright;
            fg = PALETTE.tealBright;
            bw = 2.2;
        } else if (isOnStack || isSpine) {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
            bw = 1.9;
        } else if (isVisited) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 1.6;
        }

        svg.appendChild(svgEl("circle", { cx: x, cy: y, r: radius, fill, stroke: border, "stroke-width": bw }));
        const valStr = String(node.val);
        svg.appendChild(
            svgEl(
                "text",
                {
                    x,
                    y,
                    fill: fg,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(valStr, radius * 1.6, 13.5, 9, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                valStr
            )
        );
    }

    // Active pointer callout on top layer
    if (snap.pointerNodeId !== null) {
        const pn = nodes.find((item) => item.node.id === snap.pointerNodeId);
        if (pn) {
            const label = snap.pointerLabel || "node";
            const pw = Math.max(54, Math.ceil(estTextWidth(label, 9.5, true) + 16));
            drawPill(svg, pn.x, pn.y - radius - 17, pw, 17, label, {
                fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 9.5, fontWeight: 700,
            });
        }
    }

    // Right Card: leftStack
    const stackBox = { x: 632, y: mainY, w: 256, h: mainH };
    drawCard(svg, stackBox.x, stackBox.y, stackBox.w, stackBox.h);
    svg.appendChild(
        svgEl(
            "text",
            { x: stackBox.x + 20, y: stackBox.y + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" },
            "leftStack"
        )
    );
    drawPill(svg, stackBox.x + stackBox.w - 54, stackBox.y + 20, 74, 21, `size = ${snap.stackVals.length}`, {
        fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 10, fontWeight: 600,
    });

    const maxSlots = 7;
    const slotW = 166;
    const slotH = 32;
    const slotGap = 6;
    const stackCenterX = stackBox.x + 144;
    const stackBottomY = stackBox.y + stackBox.h - 28;
    const showTrunc = snap.stackVals.length > maxSlots;
    const visibleItems = showTrunc ? snap.stackVals.slice(snap.stackVals.length - (maxSlots - 1)) : snap.stackVals;

    // Subtle tower walls
    const towerLeft = stackCenterX - slotW / 2 - 8;
    const towerTop = stackBox.y + 48;
    const towerBot = stackBottomY + 6;
    svg.appendChild(
        svgEl("path", {
            d: `M ${towerLeft} ${towerTop} L ${towerLeft} ${towerBot} L ${stackCenterX + slotW / 2 + 8} ${towerBot} L ${stackCenterX + slotW / 2 + 8} ${towerTop}`,
            fill: "none",
            stroke: PALETTE.border,
            "stroke-width": 1.6,
            "stroke-linecap": "round",
        })
    );

    if (snap.stackVals.length === 0) {
        svg.appendChild(
            svgEl(
                "text",
                { x: stackCenterX, y: (towerTop + towerBot) / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" },
                "empty stack"
            )
        );
    } else {
        let baseIdx = 0;
        if (showTrunc) {
            const sy = stackBottomY - slotH;
            svg.appendChild(svgEl("rect", { x: stackCenterX - slotW / 2, y: sy, width: slotW, height: slotH, rx: 8, fill: PALETTE.cardInner, stroke: PALETTE.border, "stroke-dasharray": "4 3" }));
            svg.appendChild(
                svgEl(
                    "text",
                    { x: stackCenterX, y: sy + slotH / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" },
                    `... ${snap.stackVals.length - visibleItems.length} deeper ...`
                )
            );
            baseIdx = 1;
        }
        visibleItems.forEach((val, idx) => {
            const slotIdx = baseIdx + idx;
            const sy = stackBottomY - slotH - slotIdx * (slotH + slotGap);
            const isTopItem = idx === visibleItems.length - 1;
            const isJustPushed = snap.pushedVal !== null && isTopItem && snap.actionKind === "push";

            const fill = isJustPushed ? PALETTE.brassBg : isTopItem ? PALETTE.tealBg : PALETTE.cardInner;
            const border = isJustPushed ? PALETTE.brassBright : isTopItem ? PALETTE.tealBright : PALETTE.borderStrong;
            const fg = isJustPushed ? PALETTE.brassBright : isTopItem ? PALETTE.tealBright : PALETTE.text;

            if (isTopItem) {
                svg.appendChild(svgEl("rect", { x: stackCenterX - slotW / 2 - 3, y: sy - 3, width: slotW + 6, height: slotH + 6, rx: 10, fill: "none", stroke: isJustPushed ? PALETTE.brassGlow : PALETTE.tealGlow, "stroke-width": 3.2 }));
            }
            drawCard(svg, stackCenterX - slotW / 2, sy, slotW, slotH, border, isTopItem ? 2 : 1.3, fill, 8);
            svg.appendChild(
                svgEl(
                    "text",
                    { x: stackCenterX, y: sy + slotH / 2, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(`node(${val})`, slotW - 20, 12.5, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" },
                    `node(${val})`
                )
            );

            if (isTopItem) {
                svg.appendChild(
                    svgEl("text", { x: stackBox.x + 14, y: sy + slotH / 2, fill: border, "font-family": FONT_UI, "font-size": 9.5, "font-weight": 700, "dominant-baseline": "central" }, "TOP")
                );
                drawArrowSegment(svg, [stackBox.x + 38, sy + slotH / 2], [stackCenterX - slotW / 2 - 4, sy + slotH / 2], border, { width: 1.8, headLen: 6.5, headHalfW: 3.6 });
            }
        });
    }

    // Output Strip: Emitted In-Order Values
    drawCard(svg, 32, outY, 856, outH, snap.emitted.length > 0 ? PALETTE.emerald : PALETTE.border, 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: outY + outH / 2, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "IN-ORDER OUTPUT")
    );
    const outStartX = 188;
    const outMaxW = 682;
    if (snap.emitted.length === 0) {
        svg.appendChild(
            svgEl("text", { x: outStartX, y: outY + outH / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "dominant-baseline": "central" }, "(no next() calls returned yet)")
        );
    } else {
        const pillGap = 8;
        const maxPerW = Math.min(48, Math.floor((outMaxW - (snap.emitted.length - 1) * pillGap) / snap.emitted.length));
        const pw = Math.max(28, maxPerW);
        snap.emitted.forEach((v, idx) => {
            const px = outStartX + idx * (pw + pillGap) + pw / 2;
            const isLatest = idx === snap.emitted.length - 1 && snap.actionKind === "return_next";
            drawPill(svg, px, outY + outH / 2, pw, 28, String(v), {
                fill: isLatest ? PALETTE.brassBg : PALETTE.emeraldBg,
                border: isLatest ? PALETTE.brassBright : PALETTE.emerald,
                fg: isLatest ? PALETTE.brassBright : PALETTE.emerald,
                fontFamily: FONT_MONO,
                fontSize: 12,
                fontWeight: 700,
            });
        });
    }

    // Bottom Card: Operation Sequence & Return
    drawCard(svg, 32, opsY, 856, opsCardH);
    svg.appendChild(
        svgEl("text", { x: 52, y: opsY + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "OPERATIONS")
    );
    svg.appendChild(
        svgEl("text", { x: 868, y: opsY + 19, fill: snap.actionColor || PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(snap.statusLine, 540, 11.5, 9, true), "text-anchor": "end", "dominant-baseline": "central" }, snap.statusLine)
    );

    const chipGap = 6;
    const chipW = 78;
    const chipH = 24;
    snap.ops.forEach((op, idx) => {
        const r = Math.floor(idx / opsPerRow);
        const c = idx % opsPerRow;
        const cx = 52 + c * (chipW + chipGap) + chipW / 2;
        const cy = opsY + 48 + r * 32;
        const isDone = idx < snap.activeOpIdx;
        const isActive = idx === snap.activeOpIdx;
        const res = snap.opResults[idx];
        const text = res !== undefined ? `${op === "hasNext" ? "has" : "nxt"}=${res}` : op === "hasNext" ? "hasNext()" : "next()";

        const tone = isActive ? TONES.brass : isDone ? (res === false ? TONES.crimson : TONES.emerald) : TONES.neutral;
        drawPill(svg, cx, cy, chipW, chipH, text, {
            fill: tone.fill, border: tone.border, fg: tone.fg, fontFamily: FONT_MONO, fontSize: 9.8, fontWeight: isActive ? 700 : 600,
        });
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
                    host.appendChild(renderBstIteratorSvg(snap));
                },
            },
        ],
    };
}

function countNodes(node) {
    if (!node) return 0;
    return 1 + countNodes(node.left) + countNodes(node.right);
}

export default {
    id: 173,
    title: "173. Binary Search Tree Iterator",
    subtitle:
        "Maintains the active left spine in `leftStack` so `next()` runs in amortized $O(1)$ time and $O(h)$ space.",
    stageOnly: true,
    presets: [
        {
            name: "Example 1",
            input: {
                tree: "7, 3, 15, null, null, 9, 20",
                ops: "next, next, hasNext, next, hasNext, next, hasNext, next, hasNext",
            },
        },
        {
            name: "Left Skewed",
            input: {
                tree: "10, 6, null, 3, 8, 1, null",
                ops: "next, next, next, next, next, hasNext",
            },
        },
        {
            name: "Zig-Zag Spine",
            input: {
                tree: "12, 4, 18, null, 8, 15, 22, 6, 10",
                ops: "next, next, next, hasNext, next, next, next, next, hasNext",
            },
        },
        {
            name: "Single Root",
            input: {
                tree: "42",
                ops: "hasNext, next, hasNext",
            },
        },
    ],
    fields: [
        {
            key: "tree",
            label: "BST level-order (comma-separated, use null for missing)",
            type: "text",
            placeholder: "7, 3, 15, null, null, 9, 20",
        },
        {
            key: "ops",
            label: "Operations (next / hasNext, blank = drain all)",
            type: "text",
            placeholder: "next, next, hasNext, next, hasNext",
        },
    ],
    code: [
        "class BSTIterator {",
        "    stack<TreeNode*> leftStack;",
        "public:",
        "    void pushLeftBranch(TreeNode* node) {",
        "        while (node) {",
        "            leftStack.push(node);",
        "            node = node->left;",
        "        }",
        "    }",
        "    BSTIterator(TreeNode* root) {",
        "        pushLeftBranch(root);",
        "    }",
        "    int next() {",
        "        TreeNode* current = leftStack.top();",
        "        leftStack.pop();",
        "        pushLeftBranch(current->right);",
        "        return current->val;",
        "    }",
        "    bool hasNext() {",
        "        return leftStack.size();",
        "    }",
        "};",
    ],
    randomInput() {
        const size = 5 + Math.floor(Math.random() * 5);
        const vals = [];
        while (vals.length < size) {
            const v = 1 + Math.floor(Math.random() * 40);
            if (!vals.includes(v)) vals.push(v);
        }
        let root = null;
        function insert(node, val) {
            if (!node) return { val, left: null, right: null };
            if (val < node.val) node.left = insert(node.left, val);
            else node.right = insert(node.right, val);
            return node;
        }
        for (const v of vals) root = insert(root, v);

        const level = [];
        const q = [root];
        while (q.length) {
            const cur = q.shift();
            if (!cur) {
                level.push("null");
            } else {
                level.push(String(cur.val));
                q.push(cur.left, cur.right);
            }
        }
        while (level.length && level[level.length - 1] === "null") level.pop();

        const ops = [];
        for (let i = 0; i < size; i += 1) {
            ops.push("next");
            if (i % 2 === 1) ops.push("hasNext");
        }
        ops.push("hasNext");
        return { tree: level.join(", "), ops: ops.join(", ") };
    },
    trace(input) {
        const root = parseTreeString(input?.tree);
        if (!validateBST(root)) {
            throw new Error("Input tree violates the strict BST ordering property (left < node < right).");
        }
        const totalNodes = countNodes(root);
        let ops = parseOps(input?.ops);
        if (!ops) {
            ops = [];
            for (let i = 0; i < totalNodes; i += 1) ops.push("next");
            ops.push("hasNext");
        }

        const steps = [];
        let playbackTruncated = false;
        const leftStack = [];
        const visitedIds = [];
        const emitted = [];
        const opResults = [];

        const baseSnap = (overrides) => ({
            root,
            totalNodes,
            ops,
            opResults: opResults.slice(),
            stackIds: leftStack.map((n) => n.id),
            stackVals: leftStack.map((n) => n.val),
            visitedIds: visitedIds.slice(),
            emitted: emitted.slice(),
            currentId: null,
            pointerNodeId: null,
            pointerLabel: "",
            spineIds: [],
            spineEdgePairs: [],
            rightJump: null,
            pushedVal: null,
            actionKind: "idle",
            activeOpIdx: -1,
            badgeText: "INIT",
            badgeTone: "neutral",
            badgeIcon: null,
            statusLine: "BSTIterator(root)",
            actionColor: PALETTE.textMuted,
            ...overrides,
        });

        function pushLeftBranch(startNode, contextLabel, activeOpIdx, fromRightOfId = null) {
            let cur = startNode;
            let prev = fromRightOfId;
            const spineIds = [];
            const spineEdgePairs = [];
            if (!cur) {
                steps.push(
                    makeStep(
                        `${contextLabel}: pushLeftBranch(nullptr)`,
                        "No node to push along the left spine.",
                        baseSnap({
                            activeOpIdx,
                            currentId: fromRightOfId,
                            statusLine: "pushLeftBranch(nullptr) -> return",
                            badgeText: "NO-OP",
                            badgeTone: "neutral",
                        })
                    )
                );
                return;
            }
            while (cur) {
                const isJump = prev !== null && prev === fromRightOfId && cur === startNode;
                if (prev !== null && !isJump) spineEdgePairs.push([prev, cur.id]);
                spineIds.push(cur.id);
                leftStack.push(cur);
                steps.push(
                    makeStep(
                        `${contextLabel}: push ${cur.val}`,
                        `pushLeftBranch pushes node(${cur.val}) onto leftStack, then moves to left child.`,
                        baseSnap({
                            activeOpIdx,
                            spineIds: spineIds.slice(),
                            spineEdgePairs: spineEdgePairs.slice(),
                            rightJump: isJump ? [fromRightOfId, cur.id] : null,
                            pointerNodeId: cur.id,
                            pointerLabel: "node",
                            pushedVal: cur.val,
                            actionKind: "push",
                            badgeText: "PUSH LEFT",
                            badgeTone: "teal",
                            badgeIcon: "down",
                            statusLine: `leftStack.push(${cur.val})  |  size = ${leftStack.length}`,
                            actionColor: PALETTE.tealBright,
                        })
                    )
                );
                prev = cur.id;
                cur = cur.left;
            }
        }

        steps.push(
            makeStep(
                "Construct BSTIterator(root)",
                "Start with an empty leftStack and push the root's left spine.",
                baseSnap({
                    statusLine: "BSTIterator(root) -> pushLeftBranch(root)",
                })
            )
        );

        pushLeftBranch(root, "Constructor", -1);

        let nextCallsUsed = 0;
        for (let opIdx = 0; opIdx < ops.length; opIdx += 1) {
            if (steps.length >= 175) {
                playbackTruncated = true;
                break;
            }
            const op = ops[opIdx];
            if (op === "hasNext") {
                const ans = leftStack.length > 0;
                opResults[opIdx] = ans;
                steps.push(
                    makeStep(
                        `hasNext() -> ${ans}`,
                        `leftStack.size() is ${leftStack.length}, so hasNext() returns ${ans}.`,
                        baseSnap({
                            activeOpIdx: opIdx,
                            badgeText: ans ? "TRUE" : "FALSE",
                            badgeTone: ans ? "emerald" : "crimson",
                            badgeIcon: ans ? "check" : "cross",
                            statusLine: `hasNext() -> leftStack.size() == ${leftStack.length} (${ans})`,
                            actionColor: ans ? PALETTE.emerald : PALETTE.crimsonBright,
                        })
                    )
                );
            } else {
                if (leftStack.length === 0) {
                    opResults[opIdx] = "ERR";
                    steps.push(
                        makeStep(
                            "next() on empty stack",
                            "No remaining elements in the BST (next() requires hasNext() == true).",
                            baseSnap({
                                activeOpIdx: opIdx,
                                badgeText: "EMPTY",
                                badgeTone: "crimson",
                                badgeIcon: "cross",
                                statusLine: "No more nodes in leftStack",
                                actionColor: PALETTE.crimsonBright,
                            })
                        )
                    );
                    opResults.pop(); // Keep the error marker only in the display snapshot.
                    break;
                }
                const current = leftStack.pop();
                nextCallsUsed += 1;
                steps.push(
                    makeStep(
                        `next() #${nextCallsUsed}: pop ${current.val}`,
                        `Pop top node(${current.val}) from leftStack; next inspect current->right.`,
                        baseSnap({
                            activeOpIdx: opIdx,
                            currentId: current.id,
                            pointerNodeId: current.id,
                            pointerLabel: "current",
                            actionKind: "pop",
                            badgeText: `POP ${current.val}`,
                            badgeTone: "brass",
                            badgeIcon: "up_right",
                            statusLine: `current = ${current.val}; pushLeftBranch(current->right)`,
                            actionColor: PALETTE.brassBright,
                        })
                    )
                );

                if (current.right) {
                    pushLeftBranch(current.right, `next(${current.val})`, opIdx, current.id);
                }

                visitedIds.push(current.id);
                emitted.push(current.val);
                opResults[opIdx] = current.val;
                steps.push(
                    makeStep(
                        `next() returns ${current.val}`,
                        `Emitted ${current.val} in sorted in-order sequence.`,
                        baseSnap({
                            activeOpIdx: opIdx,
                            currentId: current.id,
                            pointerNodeId: current.id,
                            pointerLabel: `return ${current.val}`,
                            actionKind: "return_next",
                            badgeText: `RETURN ${current.val}`,
                            badgeTone: "emerald",
                            badgeIcon: "check",
                            statusLine: `next() -> ${current.val}  |  stack size = ${leftStack.length}`,
                            actionColor: PALETTE.emerald,
                        })
                    )
                );
            }
        }

        Object.assign(steps.at(-1), { result: opResults, computationComplete: !playbackTruncated, playbackTruncated });
        return steps;
    },
};
