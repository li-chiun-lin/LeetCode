/**
 * Bespoke obsidian atelier SVG visualization for LeetCode #104:
 * Maximum Depth of Binary Tree.
 * Grounded strictly in `0/104. Maximum Depth of Binary Tree.md`:
 *   - if (!root) return 0;
 *   - int leftDepth = maxDepth(root->left);
 *   - int rightDepth = maxDepth(root->right);
 *   - return max(leftDepth, rightDepth) + 1;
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
    const levelGap = maxDepth === 0 ? 0 : Math.min(68, Math.floor((areaH - 52) / maxDepth));
    const topY = areaY + (maxDepth === 0 ? areaH / 2 : 34);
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

    const nCount = Math.max(1, nodes.length);
    const usableW = areaW - 104;
    for (const node of nodes) {
        const rank = order.get(node.id);
        const cx = nCount === 1 ? areaX + areaW / 2 : areaX + 70 + (rank / (nCount - 1)) * usableW;
        const cy = topY + node.depth * levelGap;
        pos.set(node.id, { cx, cy, r: baseR });
    }
    return { pos, maxDepth, levelGap, topY, baseR };
}

function renderMaxDepthSvg(snap) {
    const { root, nodes } = snap;
    const maxD = nodes.reduce((m, n) => Math.max(m, n.depth), 0);
    const treeCardY = 58;
    const treeCardH = root ? Math.max(226, Math.min(332, 98 + (maxD + 1) * 62)) : 180;
    const midY = treeCardY + treeCardH + 12;
    const midH = 190;
    const returnY = midY + midH + 12;
    const totalH = returnY + 62 + 22;

    const svg = createAtelierCanvas(920, totalH, `Maximum Depth state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "104. Maximum Depth",
        subtitle: "|  Post-order DFS: max(leftDepth, rightDepth) + 1",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Main Tree Card
    drawCard(svg, 32, treeCardY, 856, treeCardH);
    svg.appendChild(svgEl("text", { x: 52, y: treeCardY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "DEPTH RULER & SUBTREE HEIGHTS"));

    if (!root) {
        svg.appendChild(svgEl("text", { x: 460, y: treeCardY + treeCardH / 2 + 8, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 15, "text-anchor": "middle", "dominant-baseline": "central" }, "root == nullptr  ->  return 0"));
    } else {
        const layout = layoutInorderTree(root, nodes, 44, treeCardY + 34, 832, treeCardH - 46);

        // Subtle horizontal depth ruler ticks
        for (let d = 0; d <= layout.maxDepth; d += 1) {
            const ry = layout.topY + d * layout.levelGap;
            svg.appendChild(svgEl("line", {
                x1: 78, y1: ry, x2: 868, y2: ry,
                stroke: PALETTE.border, "stroke-width": 1, "stroke-dasharray": "4 6", opacity: "0.55",
            }));
            svg.appendChild(svgEl("text", {
                x: 52, y: ry, fill: d === snap.activeDepth ? PALETTE.brassBright : PALETTE.textSubtle,
                "font-family": FONT_MONO, "font-size": 10, "font-weight": 700, "dominant-baseline": "central",
            }, `d=${d + 1}`));
        }

        // Edges
        for (const node of nodes) {
            const p = layout.pos.get(node.id);
            for (const child of [node.left, node.right]) {
                if (!child) continue;
                const c = layout.pos.get(child.id);
                const key = `${node.id}->${child.id}`;
                const onLongest = snap.longestEdges.has(key);
                const onWin = snap.winningEdges.has(key);
                const onActive = snap.activePathIds.has(node.id) && snap.activePathIds.has(child.id);

                let stroke = PALETTE.borderStrong;
                let sw = 1.6;
                if (onLongest) {
                    stroke = PALETTE.emerald;
                    sw = 3.2;
                } else if (onActive) {
                    stroke = PALETTE.brass;
                    sw = 2.6;
                } else if (onWin) {
                    stroke = PALETTE.teal;
                    sw = 2.3;
                }
                svg.appendChild(svgEl("line", { x1: p.cx, y1: p.cy, x2: c.cx, y2: c.cy, stroke, "stroke-width": sw, "stroke-linecap": "round" }));
            }
        }

        // Nodes + computed height badges
        for (const node of nodes) {
            const p = layout.pos.get(node.id);
            const isCur = snap.currentId === node.id;
            const onLongest = snap.longestIds.has(node.id);
            const hVal = snap.computedHeights.get(node.id);
            const onActive = snap.activePathIds.has(node.id);

            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.textMuted;
            let bw = 1.6;
            let glow = null;

            if (isCur) {
                const tone = TONES[snap.currentTone] || TONES.brass;
                fill = tone.fill; border = tone.border; fg = tone.fg; bw = 2.5; glow = tone.glow;
            } else if (onLongest) {
                fill = PALETTE.emeraldBg; border = PALETTE.emerald; fg = PALETTE.emerald; bw = 2.3; glow = PALETTE.emeraldGlow;
            } else if (hVal !== undefined) {
                fill = PALETTE.tealBg; border = PALETTE.teal; fg = PALETTE.tealBright; bw = 1.9;
            } else if (onActive) {
                fill = PALETTE.brassBg; border = PALETTE.brass; fg = PALETTE.text; bw = 1.9;
            }

            if (glow) {
                svg.appendChild(svgEl("circle", { cx: p.cx, cy: p.cy, r: p.r + 4.5, fill: "none", stroke: glow, "stroke-width": 4.2 }));
            }
            svg.appendChild(svgEl("circle", { cx: p.cx, cy: p.cy, r: p.r, fill, stroke: border, "stroke-width": bw }));

            const valStr = String(node.val);
            svg.appendChild(svgEl("text", {
                x: p.cx, y: p.cy, fill: fg, "font-family": FONT_MONO,
                "font-size": fitFontSize(valStr, p.r * 1.45, p.r >= 18 ? 13.5 : 10.5, 8.2, true),
                "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central",
            }, valStr));

            if (hVal !== undefined) {
                const bFill = onLongest ? PALETTE.emeraldBg : PALETTE.tealBg;
                const bBorder = onLongest ? PALETTE.emerald : PALETTE.teal;
                const bFg = onLongest ? PALETTE.emerald : PALETTE.tealBright;
                drawPill(svg, p.cx + p.r + 12, p.cy - p.r + 4, 38, 17, `h=${hVal}`, {
                    fill: bFill, border: bBorder, fg: bFg, fontFamily: FONT_MONO, fontSize: 9.2, strokeWidth: 1.1,
                });
            }
        }
    }

    // Middle Left Card: SUBTREE RETURN FORMULA
    drawCard(svg, 32, midY, 418, midH, snap.done ? PALETTE.emerald : PALETTE.border, snap.done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "POST-ORDER RETURN"));
    drawPill(svg, 384, midY + 18, 92, 20, snap.phaseLabel, {
        fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 9.5,
    });

    const bY = midY + 42;
    drawCard(svg, 50, bY, 178, 48, PALETTE.indigo, 1.3, PALETTE.cardInner, 8);
    drawCard(svg, 250, bY, 178, 48, PALETTE.teal, 1.3, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: 139, y: bY + 14, fill: PALETTE.indigo, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" }, "leftDepth"));
    svg.appendChild(svgEl("text", { x: 139, y: bY + 33, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 16, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.leftDepthLabel));
    svg.appendChild(svgEl("text", { x: 339, y: bY + 14, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" }, "rightDepth"));
    svg.appendChild(svgEl("text", { x: 339, y: bY + 33, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 16, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.rightDepthLabel));

    const fY = midY + 106;
    const fTone = TONES[snap.currentTone] || TONES.neutral;
    drawCard(svg, 50, fY, 378, 44, fTone.border, 1.4, fTone.fill, 8);
    svg.appendChild(svgEl("text", {
        x: 239, y: fY + 22, fill: fTone.fg, "font-family": FONT_MONO,
        "font-size": fitFontSize(snap.formulaText, 354, 13, 9.5, true), "font-weight": 700,
        "text-anchor": "middle", "dominant-baseline": "central",
    }, snap.formulaText));

    svg.appendChild(svgEl("text", {
        x: 52, y: midY + 170, fill: PALETTE.textSubtle, "font-family": FONT_MONO,
        "font-size": fitFontSize(snap.subnoteText, 374, 10.5, 8.8, true), "dominant-baseline": "central",
    }, snap.subnoteText));

    // Middle Right Card: CALL STACK
    drawCard(svg, 468, midY, 420, midH);
    svg.appendChild(svgEl("text", { x: 488, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "CALL STACK"));
    drawPill(svg, 830, midY + 18, 84, 20, `depth = ${snap.stack.length}`, {
        fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 10,
    });

    const maxRows = 5;
    const shown = snap.stack.slice(-maxRows).reverse();
    if (shown.length === 0) {
        drawCard(svg, 488, midY + 42, 380, 32, PALETTE.border, 1, PALETTE.cardInner, 7);
        svg.appendChild(svgEl("text", { x: 678, y: midY + 58, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "middle", "dominant-baseline": "central" }, "(empty call stack)"));
    } else {
        shown.forEach((frame, i) => {
            const ry = midY + 40 + i * 28;
            const isTop = i === 0;
            const tone = isTop ? TONES[snap.currentTone] || TONES.brass : TONES.neutral;
            drawCard(svg, 488, ry, 380, 24, tone.border, isTop ? 1.5 : 1.1, isTop ? tone.fill : PALETTE.cardInner, 6);
            svg.appendChild(svgEl("text", {
                x: 500, y: ry + 12, fill: isTop ? tone.fg : PALETTE.textMuted,
                "font-family": FONT_MONO, "font-size": fitFontSize(frame.label, 275, 10.6, 8.8, true),
                "font-weight": isTop ? 700 : 500, "dominant-baseline": "central",
            }, frame.label));
            svg.appendChild(svgEl("text", {
                x: 856, y: ry + 12, fill: isTop ? tone.fg : PALETTE.textSubtle,
                "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "end", "dominant-baseline": "central",
            }, frame.state));
        });
    }

    // Bottom Return Card
    const retCy = returnY + 31;
    drawCard(svg, 32, returnY, 856, 62, snap.done ? PALETTE.emerald : PALETTE.border, snap.done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 118, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "dominant-baseline": "central" }, "maxDepth(root)"));

    if (snap.done) {
        drawPill(svg, 340, retCy, 114, 34, String(snap.finalDepth), {
            fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 18, icon: "check", strokeWidth: 1.6,
        });
        drawVectorIcon(svg, 860, retCy, "check", PALETTE.emerald, 1.0);
    } else {
        drawPill(svg, 340, retCy, 114, 32, "?", {
            fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textSubtle, fontFamily: FONT_MONO, fontSize: 16,
        });
    }

    svg.appendChild(svgEl("text", {
        x: snap.done ? 842 : 868, y: retCy, fill: snap.done ? PALETTE.emerald : PALETTE.textSubtle,
        "font-family": FONT_MONO, "font-size": 11, "text-anchor": "end", "dominant-baseline": "central",
    }, snap.footerRight));

    return svg;
}

function makeStep(title, note, activeLine, snap) {
    return {
        title,
        note,
        activeLine,
        views: [
            {
                type: "custom",
                frameless: true,
                render(host) {
                    host.appendChild(renderMaxDepthSvg(snap));
                },
            },
        ],
    };
}

function buildRandomInput() {
    const count = 4 + Math.floor(Math.random() * 8);
    const out = [1 + Math.floor(Math.random() * 29)];
    let activeParents = 1;
    while (out.length < count && activeParents > 0) {
        const added = [];
        for (let c = 0; c < 2 && out.length < count; c += 1) {
            if (Math.random() < 0.72 || (c === 0 && added.length === 0)) {
                out.push(1 + Math.floor(Math.random() * 29));
                added.push(1);
            } else {
                out.push(null);
            }
        }
        activeParents = activeParents - 1 + added.length;
    }
    while (out.length > 1 && out[out.length - 1] === null) out.pop();
    return { root: out.map((v) => (v === null ? "null" : String(v))).join(",") };
}

export default {
    id: 104,
    title: "104. Maximum Depth of Binary Tree — Post-Order DFS",
    subtitle: "Computes `leftDepth` and `rightDepth` recursively and returns `max(leftDepth, rightDepth) + 1` upward from leaves.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { root: "3,9,20,null,null,15,7" } },
        { name: "Skewed right", input: { root: "1,null,2,null,3,null,4" } },
        { name: "Balanced 3-level", input: { root: "1,2,3,4,5,6,7" } },
        { name: "Empty tree", input: { root: "" } },
    ],
    fields: [
        { key: "root", label: "root (level-order)", type: "text", placeholder: "3,9,20,null,null,15,7" },
    ],
    code: [
        "int maxDepth(TreeNode* root) {",
        "    if (!root)",
        "        return 0;",
        "    int leftDepth = maxDepth(root->left);",
        "    int rightDepth = maxDepth(root->right);",
        "    return max(leftDepth, rightDepth) + 1;",
        "}",
    ],
    randomInput() {
        return buildRandomInput();
    },
    trace(input) {
        const { root, nodes } = parseLevelOrderTree(input?.root);
        const steps = [];
        let playbackTruncated = false;
        const MAX_STEPS = 160;
        const computedHeights = new Map();
        const winningEdges = new Set();
        const activePathIds = new Set();
        const stack = [];
        const bestChild = new Map();

        const pushStep = (title, note, activeLine, overrides) => {
            if (steps.length >= MAX_STEPS) {
                playbackTruncated = true;
                return;
            }
            steps.push(
                makeStep(title, note, activeLine, {
                    root, nodes,
                    computedHeights: new Map(computedHeights),
                    winningEdges: new Set(winningEdges),
                    activePathIds: new Set(activePathIds),
                    longestIds: new Set(),
                    longestEdges: new Set(),
                    stack: stack.map((f) => ({ ...f })),
                    currentId: null, currentTone: "neutral",
                    activeDepth: null,
                    phaseLabel: "READY",
                    leftDepthLabel: "-", rightDepthLabel: "-",
                    formulaText: "max(leftDepth, rightDepth) + 1",
                    subnoteText: "Waiting to recurse",
                    badgeText: "READY", badgeTone: "neutral", badgeIcon: null,
                    done: false, finalDepth: 0,
                    footerRight: "O(n) time  |  O(h) space",
                    ...overrides,
                })
            );
        };

        if (!root) {
            pushStep("Empty tree -> return 0", "Base case: !root returns depth 0 immediately.", 2, {
                badgeText: "DEPTH = 0", badgeTone: "emerald", badgeIcon: "check",
                phaseLabel: "BASE CASE", currentTone: "emerald",
                formulaText: "if (!root) return 0;",
                subnoteText: "Empty tree has zero nodes",
                done: true, finalDepth: 0, footerRight: "0 nodes visited",
            });
            Object.assign(steps.at(-1), { result: 0, computationComplete: true, playbackTruncated: false });
            return steps;
        }

        function dfs(node) {
            if (!node) return 0;
            activePathIds.add(node.id);
            stack.push({ label: `maxDepth(${node.val})`, state: "entering" });

            pushStep(
                `Visit node ${node.val} (d = ${node.depth + 1})`,
                `Recurse left first on node ${node.val}.`,
                3,
                {
                    badgeText: `VISIT ${node.val}`, badgeTone: "brass", badgeIcon: null,
                    currentId: node.id, currentTone: "brass",
                    activeDepth: node.depth, phaseLabel: "DESCEND",
                    formulaText: `maxDepth(${node.val}): recurse left`,
                    subnoteText: node.left ? `Calling maxDepth(${node.left.val})` : "left is null (returns 0)",
                }
            );

            let leftDepth = 0;
            if (node.left) {
                leftDepth = dfs(node.left);
            }
            stack[stack.length - 1].state = `L=${leftDepth}`;

            pushStep(
                `Node ${node.val}: leftDepth = ${leftDepth}`,
                node.right ? `Now recurse right on ${node.right.val}.` : "right child is null, so rightDepth = 0.",
                4,
                {
                    badgeText: `LEFT = ${leftDepth}`, badgeTone: "indigo", badgeIcon: null,
                    currentId: node.id, currentTone: "indigo",
                    activeDepth: node.depth, phaseLabel: "RIGHT CALL",
                    leftDepthLabel: String(leftDepth), rightDepthLabel: "?",
                    formulaText: `leftDepth = ${leftDepth}  |  compute rightDepth`,
                    subnoteText: node.right ? `Calling maxDepth(${node.right.val})` : "right is null (returns 0)",
                }
            );

            let rightDepth = 0;
            if (node.right) {
                rightDepth = dfs(node.right);
            }

            const h = Math.max(leftDepth, rightDepth) + 1;
            computedHeights.set(node.id, h);
            if (leftDepth >= rightDepth && node.left) {
                winningEdges.add(`${node.id}->${node.left.id}`);
                bestChild.set(node.id, node.left);
            } else if (rightDepth > leftDepth && node.right) {
                winningEdges.add(`${node.id}->${node.right.id}`);
                bestChild.set(node.id, node.right);
            }
            stack[stack.length - 1].state = `ret ${h}`;

            pushStep(
                `Return h = ${h} from node ${node.val}`,
                `max(${leftDepth}, ${rightDepth}) + 1 = ${h}.`,
                5,
                {
                    badgeText: `RET ${h}`, badgeTone: "teal", badgeIcon: "up_right",
                    currentId: node.id, currentTone: "teal",
                    activeDepth: node.depth, phaseLabel: "RETURN",
                    leftDepthLabel: String(leftDepth), rightDepthLabel: String(rightDepth),
                    formulaText: `max(${leftDepth}, ${rightDepth}) + 1 = ${h}`,
                    subnoteText: `Subtree rooted at ${node.val} has height ${h}`,
                }
            );

            activePathIds.delete(node.id);
            stack.pop();
            return h;
        }

        const totalDepth = dfs(root);

        // Reconstruct one longest root-to-leaf path for emerald highlight
        const longestIds = new Set();
        const longestEdges = new Set();
        let walk = root;
        while (walk) {
            longestIds.add(walk.id);
            const next = bestChild.get(walk.id);
            if (next) longestEdges.add(`${walk.id}->${next.id}`);
            walk = next;
        }

        pushStep(
            `Done — maxDepth = ${totalDepth}`,
            `Longest root-to-leaf path contains ${totalDepth} node(s).`,
            5,
            {
                badgeText: `DEPTH = ${totalDepth}`, badgeTone: "emerald", badgeIcon: "check",
                longestIds, longestEdges,
                phaseLabel: "COMPLETE", currentTone: "emerald",
                formulaText: `return ${totalDepth};`,
                subnoteText: `Highlighted emerald path has length ${totalDepth}`,
                done: true, finalDepth: totalDepth,
                footerRight: `${nodes.length} nodes visited`,
            }
        );

        Object.assign(steps.at(-1), { result: totalDepth, computationComplete: true, playbackTruncated });
        return steps;
    },
};
