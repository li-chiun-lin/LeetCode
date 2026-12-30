/**
 * Interactive atelier SVG visualization for LeetCode #124: Binary Tree Maximum Path Sum.
 * Grounded strictly in `0/124. Binary Tree Maximum Path Sum.md`:
 *   - int maxGain(TreeNode* node, int& globalMax) {
 *       if (!node) return 0;
 *       int leftGain = max(maxGain(node->left, globalMax), 0);
 *       int rightGain = max(maxGain(node->right, globalMax), 0);
 *       globalMax = max(globalMax, node->val + leftGain + rightGain);
 *       return max(leftGain, rightGain) + node->val;
 *     }
 *   - int maxPathSum(TreeNode* root) {
 *       int globalMax = INT_MIN;
 *       maxGain(root, globalMax);
 *       return globalMax;
 *     }
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    createAtelierCanvas,
    drawAtelierHeader,
    drawCard,
    drawPill,
    estTextWidth,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function parseLevelOrderTree(text) {
    const cleaned = String(text ?? "").trim().replace(/^\[|\]$/g, "").trim();
    if (!cleaned) {
        throw new Error("Tree cannot be empty. Provide at least one node (e.g., -10, 9, 20, null, null, 15, 7).");
    }
    const tokens = cleaned.split(",").map((t) => t.trim()).filter((t) => t.length > 0);
    if (tokens.length === 0 || /^(null|none|n)$/i.test(tokens[0])) {
        throw new Error("Root node must be an integer.");
    }

    let nextId = 0;
    const makeNode = (val, depth) => {
        const node = { id: nextId, val, left: null, right: null, depth };
        nextId += 1;
        return node;
    };

    const parseVal = (tok) => {
        if (/^(null|none|n)$/i.test(tok)) return null;
        if (!/^-?\d+$/.test(tok)) {
            throw new Error(`Invalid node token "${tok}". Use integers or null.`);
        }
        const num = Number(tok);
        if (!Number.isSafeInteger(num) || num < -1000 || num > 1000) {
            throw new Error(`Node value ${tok} must be an integer between -1000 and 1000.`);
        }
        return num;
    };

    const rootVal = parseVal(tokens[0]);
    const root = makeNode(rootVal, 0);
    const nodes = [root];
    const queue = [root];
    let idx = 1;

    while (queue.length > 0 && idx < tokens.length) {
        const cur = queue.shift();
        const lv = parseVal(tokens[idx]);
        idx += 1;
        if (lv !== null) {
            if (nodes.length >= 15) {
                throw new Error("Please use at most 15 nodes for crisp tree visualization.");
            }
            cur.left = makeNode(lv, cur.depth + 1);
            nodes.push(cur.left);
            queue.push(cur.left);
        }
        if (idx < tokens.length) {
            const rv = parseVal(tokens[idx]);
            idx += 1;
            if (rv !== null) {
                if (nodes.length >= 15) {
                    throw new Error("Please use at most 15 nodes for crisp tree visualization.");
                }
                cur.right = makeNode(rv, cur.depth + 1);
                nodes.push(cur.right);
                queue.push(cur.right);
            }
        }
    }

    return { root, nodes };
}

function layoutTree(root, nodes, boxX, boxY, boxW, boxH) {
    let order = 0;
    const maxDepth = nodes.reduce((m, nd) => Math.max(m, nd.depth), 0);
    const pos = new Map();

    const assignX = (nd) => {
        if (!nd) return;
        assignX(nd.left);
        pos.set(nd.id, { col: order, depth: nd.depth });
        order += 1;
        assignX(nd.right);
    };
    assignX(root);

    const n = Math.max(1, nodes.length);
    const xPad = 56;
    const yPadTop = 44;
    const yPadBot = 40;
    const availW = boxW - 2 * xPad;
    const availH = boxH - yPadTop - yPadBot;

    const coords = new Map();
    for (const nd of nodes) {
        const { col, depth } = pos.get(nd.id);
        const cx = n === 1 ? boxX + boxW / 2 : boxX + xPad + (col * availW) / (n - 1);
        const cy = maxDepth === 0 ? boxY + yPadTop + availH / 2 : boxY + yPadTop + (depth * availH) / maxDepth;
        coords.set(nd.id, { cx, cy });
    }
    const radius = n <= 7 ? 23 : n <= 11 ? 20 : 17;
    return { coords, radius, maxDepth };
}

function renderTreeSvg(snap) {
    const { root, nodes } = snap.tree;
    const width = 920;

    const treeCardY = 58;
    const maxDepth = nodes.reduce((m, nd) => Math.max(m, nd.depth), 0);
    const treeCardH = Math.max(250, Math.min(326, 178 + maxDepth * 52));
    const midY = treeCardY + treeCardH + 12;
    const midH = 166;
    const returnY = midY + midH + 12;
    const totalH = returnY + 66 + 22;

    const svg = createAtelierCanvas(width, totalH, `Binary Tree Maximum Path Sum state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "124. Max Path Sum",
        subtitle: "|  Post-order DFS  |  Clamp negative branches",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width,
    });

    // 1. Top Card: Binary Tree
    drawCard(svg, 32, treeCardY, 856, treeCardH);
    svg.appendChild(svgEl("text", { x: 52, y: treeCardY + 18, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14.5, "font-weight": 700, "dominant-baseline": "central" }, "binary tree"));
    svg.appendChild(svgEl("text", { x: 158, y: treeCardY + 18, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 12, "dominant-baseline": "central" }, `(${nodes.length} nodes)`));

    drawPill(svg, 868 - 54, treeCardY + 18, 108, 22, "best arch", {
        fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 10, fontWeight: 600,
    });
    drawPill(svg, 868 - 170, treeCardY + 18, 108, 22, "clamped (0)", {
        fill: PALETTE.crimsonBg, border: PALETTE.crimson, fg: PALETTE.crimsonBright, fontFamily: FONT_MONO, fontSize: 10, fontWeight: 600,
    });

    const { coords, radius } = layoutTree(root, nodes, 32, treeCardY + 26, 856, treeCardH - 26);

    const bestEdgeSet = snap.bestEdgeSet;
    const bestNodeSet = snap.bestNodeSet;

    // Edges
    for (const nd of nodes) {
        const p = coords.get(nd.id);
        const children = [
            { child: nd.left, side: "left", gain: snap.activeEval?.nodeId === nd.id ? snap.activeEval.leftGain : null, raw: snap.activeEval?.nodeId === nd.id ? snap.activeEval.rawLeft : null },
            { child: nd.right, side: "right", gain: snap.activeEval?.nodeId === nd.id ? snap.activeEval.rightGain : null, raw: snap.activeEval?.nodeId === nd.id ? snap.activeEval.rawRight : null },
        ];
        for (const { child, gain, raw } of children) {
            if (!child) continue;
            const c = coords.get(child.id);
            const eKey = `${nd.id}-${child.id}`;
            const isBestEdge = bestEdgeSet.has(eKey);
            const isActiveEvalEdge = snap.activeEval?.nodeId === nd.id;
            const isClamped = isActiveEvalEdge && raw !== null && raw <= 0;

            let stroke = PALETTE.borderStrong;
            let sw = 2;
            let dash = null;
            if (isBestEdge) {
                svg.appendChild(svgEl("line", { x1: p.cx, y1: p.cy, x2: c.cx, y2: c.cy, stroke: PALETTE.emeraldGlow, "stroke-width": 9, "stroke-linecap": "round" }));
                stroke = PALETTE.emerald;
                sw = 3.2;
            } else if (isClamped) {
                stroke = PALETTE.crimson;
                sw = 2.2;
                dash = "5 4";
            } else if (isActiveEvalEdge && gain > 0) {
                stroke = PALETTE.teal;
                sw = 3;
            }

            svg.appendChild(svgEl("line", { x1: p.cx, y1: p.cy, x2: c.cx, y2: c.cy, stroke, "stroke-width": sw, "stroke-dasharray": dash, "stroke-linecap": "round" }));

            if (isActiveEvalEdge && raw !== null) {
                const mx = (p.cx + c.cx) / 2;
                const my = (p.cy + c.cy) / 2;
                const txt = raw <= 0 ? "0 (drop)" : `+${gain}`;
                const pw = Math.max(38, estTextWidth(txt, 9.5, true) + 12);
                drawPill(svg, mx, my, pw, 17, txt, {
                    fill: raw <= 0 ? PALETTE.crimsonBg : PALETTE.tealBg,
                    border: raw <= 0 ? PALETTE.crimson : PALETTE.teal,
                    fg: raw <= 0 ? PALETTE.crimsonBright : PALETTE.tealBright,
                    fontFamily: FONT_MONO,
                    fontSize: 9.2,
                    fontWeight: 700,
                });
            }
        }
    }

    // Nodes
    for (const nd of nodes) {
        const { cx, cy } = coords.get(nd.id);
        const isActive = snap.activeId === nd.id;
        const isBestNode = bestNodeSet.has(nd.id);
        const isDone = snap.returnedGains.has(nd.id);
        const onStack = snap.stackIds.has(nd.id);

        let fill = PALETTE.cardInner;
        let stroke = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let sw = 1.6;

        if (isActive && snap.updatedMax) {
            svg.appendChild(svgEl("circle", { cx, cy, r: radius + 7, fill: PALETTE.emeraldGlow, "fill-opacity": 0.68 }));
            fill = PALETTE.emeraldBg;
            stroke = PALETTE.emerald;
            fg = PALETTE.emerald;
            sw = 2.4;
        } else if (isActive) {
            svg.appendChild(svgEl("circle", { cx, cy, r: radius + 6, fill: PALETTE.brassGlow, "fill-opacity": 0.65 }));
            fill = PALETTE.brassBg;
            stroke = PALETTE.brass;
            fg = PALETTE.brassBright;
            sw = 2.2;
        } else if (isBestNode && snap.showBestOverlay) {
            svg.appendChild(svgEl("circle", { cx, cy, r: radius + 5, fill: PALETTE.emeraldGlow, "fill-opacity": 0.45 }));
            fill = PALETTE.emeraldBg;
            stroke = PALETTE.emerald;
            fg = PALETTE.emerald;
            sw = 2;
        } else if (onStack) {
            fill = PALETTE.indigoBg;
            stroke = PALETTE.indigo;
            fg = PALETTE.indigo;
            sw = 1.8;
        } else if (isDone) {
            fill = PALETTE.tealBg;
            stroke = PALETTE.teal;
            fg = PALETTE.text;
            sw = 1.5;
        }

        svg.appendChild(svgEl("circle", { cx, cy, r: radius, fill, stroke, "stroke-width": sw }));
        const valStr = String(nd.val);
        svg.appendChild(
            svgEl("text", { x: cx, y: cy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(valStr, radius * 1.65, 14, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, valStr)
        );

        if (isDone) {
            const gVal = snap.returnedGains.get(nd.id);
            const gStr = `↑${gVal}`;
            const pillW = Math.max(32, estTextWidth(gStr, 8.8, true) + 10);
            drawPill(svg, cx + radius * 0.72, cy - radius * 0.76, pillW, 15, gStr, {
                fill: PALETTE.card,
                border: gVal > 0 ? PALETTE.teal : PALETTE.crimson,
                fg: gVal > 0 ? PALETTE.tealBright : PALETTE.crimsonBright,
                fontFamily: FONT_MONO,
                fontSize: 8.6,
                fontWeight: 700,
                strokeWidth: 1,
            });
        }
    }

    // 2. Middle Left Card: ACTIVE maxGain(node)
    const ev = snap.activeEval;
    drawCard(svg, 32, midY, 446, midH, snap.updatedMax ? PALETTE.emerald : ev ? PALETTE.brass : PALETTE.border, snap.updatedMax || ev ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "ACTIVE maxGain(node)"));

    if (ev) {
        drawPill(svg, 412, midY + 20, 102, 22, `node = ${ev.val}`, {
            fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 10.5, fontWeight: 700,
        });
        const bx = 50;
        const by = midY + 40;
        drawCard(svg, bx, by, 198, 34, ev.rawLeft > 0 ? PALETTE.teal : PALETTE.crimson, 1.2, PALETTE.cardInner, 8);
        drawCard(svg, bx + 210, by, 198, 34, ev.rawRight > 0 ? PALETTE.teal : PALETTE.crimson, 1.2, PALETTE.cardInner, 8);
        const lTxt = `leftGain = max(${ev.rawLeft},0) = ${ev.leftGain}`;
        const rTxt = `rightGain = max(${ev.rawRight},0) = ${ev.rightGain}`;
        svg.appendChild(svgEl("text", { x: bx + 99, y: by + 17, fill: ev.rawLeft > 0 ? PALETTE.tealBright : PALETTE.crimsonBright, "font-family": FONT_MONO, "font-size": fitFontSize(lTxt, 184, 11, 8.5, true), "font-weight": 600, "text-anchor": "middle", "dominant-baseline": "central" }, lTxt));
        svg.appendChild(svgEl("text", { x: bx + 309, y: by + 17, fill: ev.rawRight > 0 ? PALETTE.tealBright : PALETTE.crimsonBright, "font-family": FONT_MONO, "font-size": fitFontSize(rTxt, 184, 11, 8.5, true), "font-weight": 600, "text-anchor": "middle", "dominant-baseline": "central" }, rTxt));

        const archY = midY + 84;
        drawCard(svg, bx, archY, 408, 34, snap.updatedMax ? PALETTE.emerald : PALETTE.borderStrong, 1.3, snap.updatedMax ? PALETTE.emeraldBg : PALETTE.cardInner, 8);
        const archTxt = `arch = ${ev.val} + ${ev.leftGain} + ${ev.rightGain} = ${ev.archSum}`;
        svg.appendChild(svgEl("text", { x: bx + 204, y: archY + 17, fill: snap.updatedMax ? PALETTE.emerald : PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(archTxt, 386, 12.5, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, archTxt));

        const upY = midY + 126;
        const upTxt = `return max(${ev.leftGain}, ${ev.rightGain}) + ${ev.val} = ${ev.returnVal}  (single branch ↑)`;
        svg.appendChild(svgEl("text", { x: bx, y: upY + 12, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": fitFontSize(upTxt, 408, 11.2, 8.8, true), "font-weight": 600, "dominant-baseline": "central" }, upTxt));
    } else {
        svg.appendChild(svgEl("text", { x: 255, y: midY + 90, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "text-anchor": "middle", "dominant-baseline": "central" }, snap.phaseHint || "Descending post-order DFS..."));
    }

    // 3. Middle Right Card: GLOBAL BEST & CALL STACK
    drawCard(svg, 494, midY, 394, midH, snap.updatedMax ? PALETTE.emerald : PALETTE.border, snap.updatedMax ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 514, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "GLOBAL BEST & STACK"));

    const gMaxStr = snap.globalMax === -Infinity ? "INT_MIN" : String(snap.globalMax);
    drawCard(svg, 512, midY + 40, 358, 44, snap.globalMax > -Infinity ? PALETTE.emerald : PALETTE.border, 1.4, snap.globalMax > -Infinity ? PALETTE.emeraldBg : PALETTE.cardInner, 9);
    svg.appendChild(svgEl("text", { x: 528, y: midY + 62, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 12, "font-weight": 600, "dominant-baseline": "central" }, "globalMax ="));
    svg.appendChild(svgEl("text", { x: 696, y: midY + 62, fill: snap.globalMax > -Infinity ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 20, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, gMaxStr));
    drawPill(svg, 816, midY + 62, 86, 22, snap.updatedMax ? "NEW MAX" : snap.globalMax === -Infinity ? "INIT" : "kept", {
        fill: snap.updatedMax ? PALETTE.emeraldGlow : PALETTE.card,
        border: snap.updatedMax ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.updatedMax ? PALETTE.emerald : PALETTE.textSubtle,
        fontSize: 9.5,
    });

    svg.appendChild(svgEl("text", { x: 514, y: midY + 104, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.05em", "dominant-baseline": "central" }, "CALL STACK (root -> current)"));
    const stackBoxY = midY + 120;
    drawCard(svg, 512, stackBoxY, 358, 32, PALETTE.border, 1.1, PALETTE.cardInner, 8);
    const stackStr = snap.stackVals.length ? snap.stackVals.join("  →  ") : "(empty — finished)";
    svg.appendChild(svgEl("text", { x: 691, y: stackBoxY + 16, fill: snap.stackVals.length ? PALETTE.indigo : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(stackStr, 336, 12, 9, true), "font-weight": 600, "text-anchor": "middle", "dominant-baseline": "central" }, stackStr));

    // 4. Bottom Card: RETURN
    const retCy = returnY + 33;
    const isDone = snap.resultState === "done";
    drawCard(svg, 32, returnY, 856, 66, isDone ? PALETTE.emerald : PALETTE.border, isDone ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 114, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "dominant-baseline": "central" }, "maxPathSum(root)"));

    drawPill(svg, 390, retCy, 134, 38, gMaxStr, {
        fill: isDone ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: isDone ? PALETTE.emerald : PALETTE.borderStrong,
        fg: isDone ? PALETTE.emerald : PALETTE.text,
        fontFamily: FONT_MONO,
        fontSize: 18,
        fontWeight: 700,
        icon: isDone ? "check" : null,
        strokeWidth: 1.6,
    });

    svg.appendChild(
        svgEl("text", { x: 868, y: retCy, fill: isDone ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(snap.returnRight, 380, 11.8, 9, true), "text-anchor": "end", "dominant-baseline": "central" }, snap.returnRight)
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
                    host.appendChild(renderTreeSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 124,
    title: "124. Binary Tree Maximum Path Sum — Post-Order Gain",
    subtitle: "Clamps negative child gains to `0`, tests each turning arch against `globalMax`, and returns only one branch upward.",
    stageOnly: true,
    presets: [
        { name: "Example 2", input: { tree: "-10, 9, 20, null, null, 15, 7" } },
        { name: "Example 1", input: { tree: "1, 2, 3" } },
        { name: "All Negative", input: { tree: "-3, -2, -5" } },
        { name: "Bridge Through Negative", input: { tree: "5, -4, 8, 11, null, -3, 4, 7, -2" } },
    ],
    fields: [
        {
            key: "tree",
            label: "tree (level-order integers, use null for empty)",
            type: "text",
            placeholder: "-10, 9, 20, null, null, 15, 7",
        },
    ],
    code: [
        "int maxGain(TreeNode* node, int& globalMax) {",
        "    if (!node)",
        "        return 0;",
        "",
        "    int leftGain = max(maxGain(node->left, globalMax), 0);",
        "    int rightGain = max(maxGain(node->right, globalMax), 0);",
        "",
        "    globalMax = max(globalMax, node->val + leftGain + rightGain);",
        "",
        "    return max(leftGain, rightGain) + node->val;",
        "}",
        "",
        "int maxPathSum(TreeNode* root) {",
        "    int globalMax = INT_MIN;",
        "    maxGain(root, globalMax);",
        "    return globalMax;",
        "}",
    ],
    randomInput() {
        const targetNodes = 5 + Math.floor(Math.random() * 5);
        const vals = [Math.floor(Math.random() * 25) - 8];
        let count = 1;
        let q = 1;
        while (count < targetNodes && q > 0) {
            q -= 1;
            const addL = count < targetNodes && (q === 0 || Math.random() < 0.72);
            if (addL) {
                vals.push(Math.floor(Math.random() * 28) - 10);
                count += 1;
                q += 1;
            } else {
                vals.push("null");
            }
            if (count < targetNodes) {
                const addR = q === 0 || Math.random() < 0.72;
                if (addR) {
                    vals.push(Math.floor(Math.random() * 28) - 10);
                    count += 1;
                    q += 1;
                } else {
                    vals.push("null");
                }
            }
        }
        while (vals.length > 1 && vals[vals.length - 1] === "null") vals.pop();
        return { tree: vals.join(", ") };
    },
    trace(input) {
        const tree = parseLevelOrderTree(input?.tree);
        const steps = [];
        let globalMax = -Infinity;
        let bestNodeSet = new Set();
        let bestEdgeSet = new Set();
        let bestPathVals = [];
        const returnedGains = new Map();
        const stack = [];

        steps.push(
            makeStep(
                "Initialize `globalMax = INT_MIN`",
                "Post-order DFS computes the best single-branch downward gain at every node.",
                {
                    tree,
                    activeId: null,
                    activeEval: null,
                    globalMax,
                    updatedMax: false,
                    returnedGains: new Map(returnedGains),
                    stackIds: new Set(),
                    stackVals: [],
                    bestNodeSet: new Set(bestNodeSet),
                    bestEdgeSet: new Set(bestEdgeSet),
                    showBestOverlay: false,
                    phaseHint: "Call maxGain(root, globalMax)",
                    badgeText: "POST-ORDER DFS",
                    badgeTone: "neutral",
                    badgeIcon: null,
                    resultState: "pending",
                    returnRight: "O(n) time  |  O(h) stack space",
                }
            )
        );

        const buildDownPath = (node, branchMap) => {
            const pNodes = [];
            const pEdges = [];
            let cur = node;
            while (cur) {
                pNodes.push(cur);
                const next = branchMap.get(cur.id);
                if (next) {
                    pEdges.push(`${cur.id}-${next.id}`);
                }
                cur = next || null;
            }
            return { pNodes, pEdges };
        };

        const bestChildMap = new Map();

        const maxGain = (node) => {
            if (!node) return 0;

            stack.push(node);
            steps.push(
                makeStep(
                    `Visit node ${node.val}`,
                    `Push ${node.val} onto the call stack and evaluate its children first.`,
                    {
                        tree,
                        activeId: node.id,
                        activeEval: null,
                        globalMax,
                        updatedMax: false,
                        returnedGains: new Map(returnedGains),
                        stackIds: new Set(stack.map((x) => x.id)),
                        stackVals: stack.map((x) => x.val),
                        bestNodeSet: new Set(bestNodeSet),
                        bestEdgeSet: new Set(bestEdgeSet),
                        showBestOverlay: bestNodeSet.size > 0,
                        phaseHint: `Recursing into children of ${node.val}...`,
                        badgeText: "DESCEND",
                        badgeTone: "indigo",
                        badgeIcon: "down",
                        resultState: "pending",
                        returnRight: `globalMax = ${globalMax === -Infinity ? "INT_MIN" : globalMax}`,
                    }
                )
            );

            const rawLeft = maxGain(node.left);
            const rawRight = maxGain(node.right);
            const leftGain = Math.max(rawLeft, 0);
            const rightGain = Math.max(rawRight, 0);
            const archSum = node.val + leftGain + rightGain;
            const returnVal = Math.max(leftGain, rightGain) + node.val;

            let updatedMax = false;
            if (archSum > globalMax) {
                globalMax = archSum;
                updatedMax = true;
                const nSet = new Set([node.id]);
                const eSet = new Set();
                let leftVals = [];
                let rightVals = [];
                if (leftGain > 0 && node.left) {
                    const lp = buildDownPath(node.left, bestChildMap);
                    lp.pNodes.forEach((x) => nSet.add(x.id));
                    lp.pEdges.forEach((e) => eSet.add(e));
                    eSet.add(`${node.id}-${node.left.id}`);
                    leftVals = lp.pNodes.map((x) => x.val).reverse();
                }
                if (rightGain > 0 && node.right) {
                    const rp = buildDownPath(node.right, bestChildMap);
                    rp.pNodes.forEach((x) => nSet.add(x.id));
                    rp.pEdges.forEach((e) => eSet.add(e));
                    eSet.add(`${node.id}-${node.right.id}`);
                    rightVals = rp.pNodes.map((x) => x.val);
                }
                bestNodeSet = nSet;
                bestEdgeSet = eSet;
                bestPathVals = [...leftVals, node.val, ...rightVals];
            }

            if (leftGain > 0 && leftGain >= rightGain && node.left) {
                bestChildMap.set(node.id, node.left);
            } else if (rightGain > 0 && rightGain > leftGain && node.right) {
                bestChildMap.set(node.id, node.right);
            } else {
                bestChildMap.set(node.id, null);
            }

            returnedGains.set(node.id, returnVal);

            steps.push(
                makeStep(
                    `Evaluate node ${node.val}: arch = ${archSum}, return ↑${returnVal}`,
                    updatedMax
                        ? `New globalMax = ${globalMax}! Return single-branch gain ${returnVal} upward.`
                        : `Kept globalMax = ${globalMax}. Return single-branch gain ${returnVal} upward.`,
                    {
                        tree,
                        activeId: node.id,
                        activeEval: {
                            nodeId: node.id,
                            val: node.val,
                            rawLeft,
                            rawRight,
                            leftGain,
                            rightGain,
                            archSum,
                            returnVal,
                        },
                        globalMax,
                        updatedMax,
                        returnedGains: new Map(returnedGains),
                        stackIds: new Set(stack.map((x) => x.id)),
                        stackVals: stack.map((x) => x.val),
                        bestNodeSet: new Set(bestNodeSet),
                        bestEdgeSet: new Set(bestEdgeSet),
                        showBestOverlay: true,
                        badgeText: updatedMax ? "NEW MAX" : "RETURN UP",
                        badgeTone: updatedMax ? "emerald" : "teal",
                        badgeIcon: updatedMax ? "check" : "up_right",
                        resultState: "pending",
                        returnRight: bestPathVals.length ? `best: ${bestPathVals.join(" -> ")}` : `globalMax = ${globalMax}`,
                    }
                )
            );

            stack.pop();
            return returnVal;
        };

        maxGain(tree.root);

        const finalPathText = `best path: ${bestPathVals.join(" -> ")}  (sum = ${globalMax})`;
        steps.push(
            makeStep(
                `Return globalMax = ${globalMax}`,
                finalPathText,
                {
                    tree,
                    activeId: null,
                    activeEval: null,
                    globalMax,
                    updatedMax: false,
                    returnedGains: new Map(returnedGains),
                    stackIds: new Set(),
                    stackVals: [],
                    bestNodeSet: new Set(bestNodeSet),
                    bestEdgeSet: new Set(bestEdgeSet),
                    showBestOverlay: true,
                    phaseHint: "All nodes evaluated",
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    resultState: "done",
                    returnRight: finalPathText,
                }
            )
        );

        Object.assign(steps.at(-1), { result: globalMax, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
