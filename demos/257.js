/**
 * Bespoke obsidian atelier SVG visualization for LeetCode #257: Binary Tree Paths.
 * Grounded strictly in `0/257. Binary Tree Paths.md`:
 *   - void collectPaths(TreeNode *node, vector<string> &paths, string currentPath)
 *   - if (node == NULL) return;
 *   - if (node->left == NULL && node->right == NULL) paths.push_back(currentPath + to_string(node->val));
 *   - else { nextPath = currentPath + to_string(node->val) + "->"; collectPaths(left); collectPaths(right); }
 *   - return paths;
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    createAtelierCanvas,
    drawAtelierHeader,
    drawCard,
    drawPill,
    drawVectorIcon,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

const STAGE_W = 920;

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
        if (!Number.isInteger(num) || num < -100 || num > 100) {
            throw new Error(`Invalid tree value "${t}". Use integers in [-100, 100] or "null".`);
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
    const total = countNodes(root);
    let inorderIdx = 0;
    const xOrder = new Map();
    const depthMap = new Map();

    function dfs(node, depth) {
        if (!node) return;
        dfs(node.left, depth + 1);
        xOrder.set(node.id, inorderIdx++);
        depthMap.set(node.id, depth);
        dfs(node.right, depth + 1);
    }
    dfs(root, 0);

    const padX = 44;
    const padY = 46;
    const usableW = Math.max(80, boxW - padX * 2);
    const usableH = Math.max(80, boxH - padY * 2 - 8);
    const levelGap = height > 1 ? Math.min(72, usableH / (height - 1)) : 0;
    const startY = height > 1 ? boxY + padY + (usableH - levelGap * (height - 1)) / 2 : boxY + boxH / 2;
    const radius = Math.max(15, Math.min(23, Math.floor(Math.min((total > 1 ? usableW / (total - 1) : usableW) * 0.44, height > 4 ? 17 : 23))));

    function place(node) {
        if (!node) return;
        const cx = total === 1 ? boxX + boxW / 2 : boxX + padX + (xOrder.get(node.id) / (total - 1)) * usableW;
        const cy = startY + depthMap.get(node.id) * levelGap;
        positions.set(node.id, { cx, cy, val: node.val });
        if (node.left) {
            edges.push({ from: node.id, to: node.left.id });
            place(node.left);
        }
        if (node.right) {
            edges.push({ from: node.id, to: node.right.id });
            place(node.right);
        }
    }
    place(root);
    return { positions, edges, radius };
}

function renderTreePathsSvg(snap) {
    const {
        root,
        activeId,
        activePathIds,
        leafIds,
        visitedIds,
        currentPathStr,
        paths,
        badgeText,
        badgeTone,
        badgeIcon,
        statusText,
        statusColor,
    } = snap;

    const treeCard = { x: 32, y: 58, w: 518, h: 382 };
    const sideCard = { x: 566, y: 58, w: 322, h: 382 };
    const totalH = 466;

    const svg = createAtelierCanvas(STAGE_W, totalH, `Binary Tree Paths state: ${badgeText}`);

    drawAtelierHeader(svg, {
        title: "257. Binary Tree Paths",
        subtitle: "|  Preorder DFS with path prefix string",
        badgeText,
        badgeTone,
        badgeIcon,
        width: STAGE_W,
    });

    // Left Card: Binary Tree
    drawCard(svg, treeCard.x, treeCard.y, treeCard.w, treeCard.h, badgeTone === "emerald" ? PALETTE.emerald : PALETTE.border, badgeTone === "emerald" ? 1.7 : 1.4);
    svg.appendChild(svgEl("text", { x: treeCard.x + 20, y: treeCard.y + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.8, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "BINARY TREE (DFS)"));

    if (!root) {
        drawCard(svg, treeCard.x + 149, treeCard.y + 162, 220, 56, PALETTE.borderStrong, 1.3, PALETTE.cardInner, 10);
        svg.appendChild(svgEl("text", { x: treeCard.x + treeCard.w / 2, y: treeCard.y + 190, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 13, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "root = NULL  ->  [ ]"));
    } else {
        const { positions, edges, radius } = layoutTree(root, treeCard.x + 10, treeCard.y + 32, treeCard.w - 20, treeCard.h - 70);
        const pathEdgeKeys = new Set();
        for (let i = 1; i < activePathIds.length; i += 1) {
            pathEdgeKeys.add(`${activePathIds[i - 1]}->${activePathIds[i]}`);
        }

        // Edges
        edges.forEach(({ from, to }) => {
            const p0 = positions.get(from);
            const p1 = positions.get(to);
            const onPath = pathEdgeKeys.has(`${from}->${to}`);
            if (onPath) {
                svg.appendChild(svgEl("line", { x1: p0.cx, y1: p0.cy, x2: p1.cx, y2: p1.cy, stroke: PALETTE.brassGlow, "stroke-width": 7, "stroke-linecap": "round" }));
                svg.appendChild(svgEl("line", { x1: p0.cx, y1: p0.cy, x2: p1.cx, y2: p1.cy, stroke: PALETTE.brass, "stroke-width": 2.6, "stroke-linecap": "round" }));
            } else {
                const visitedEdge = visitedIds.has(from) && visitedIds.has(to);
                svg.appendChild(svgEl("line", { x1: p0.cx, y1: p0.cy, x2: p1.cx, y2: p1.cy, stroke: visitedEdge ? PALETTE.borderStrong : PALETTE.border, "stroke-width": 1.6, "stroke-linecap": "round" }));
            }
        });

        // Nodes
        const pathSet = new Set(activePathIds);
        positions.forEach((pos, id) => {
            const isActive = activeId === id;
            const isLeafDone = leafIds.has(id);
            const onPath = pathSet.has(id);
            const isVisited = visitedIds.has(id);

            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.textMuted;
            let bw = 1.6;

            if (isActive && isLeafDone) {
                svg.appendChild(svgEl("circle", { cx: pos.cx, cy: pos.cy, r: radius + 5, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 5 }));
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 2.4;
            } else if (isActive) {
                svg.appendChild(svgEl("circle", { cx: pos.cx, cy: pos.cy, r: radius + 5, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 5 }));
                fill = PALETTE.brassBg;
                border = PALETTE.brass;
                fg = PALETTE.brassBright;
                bw = 2.4;
            } else if (onPath) {
                fill = PALETTE.tealBg;
                border = PALETTE.teal;
                fg = PALETTE.tealBright;
                bw = 2.0;
            } else if (isLeafDone) {
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 1.8;
            } else if (isVisited) {
                fill = PALETTE.card;
                border = PALETTE.borderStrong;
                fg = PALETTE.text;
            }

            svg.appendChild(svgEl("circle", { cx: pos.cx, cy: pos.cy, r: radius, fill, stroke: border, "stroke-width": bw }));
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: pos.cx,
                        y: pos.cy,
                        fill: fg,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(String(pos.val), radius * 1.5, 13.5, 9, true),
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    String(pos.val)
                )
            );
        });
    }

    svg.appendChild(
        svgEl(
            "text",
            {
                x: treeCard.x + 20,
                y: treeCard.y + treeCard.h - 20,
                fill: statusColor || PALETTE.textMuted,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(statusText, treeCard.w - 40, 11, 8.6, true),
                "dominant-baseline": "central",
            },
            statusText
        )
    );

    // Right Card: currentPath buffer + collected paths
    drawCard(svg, sideCard.x, sideCard.y, sideCard.w, sideCard.h);
    svg.appendChild(svgEl("text", { x: sideCard.x + 20, y: sideCard.y + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.8, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "CURRENT PATH PREFIX"));

    const bufY = sideCard.y + 42;
    drawCard(svg, sideCard.x + 18, bufY, sideCard.w - 36, 46, currentPathStr ? PALETTE.brass : PALETTE.border, 1.4, currentPathStr ? PALETTE.brassBg : PALETTE.cardInner, 9);
    const bufDisplay = currentPathStr ? `"${currentPathStr}"` : '"" (empty)';
    svg.appendChild(
        svgEl(
            "text",
            {
                x: sideCard.x + sideCard.w / 2,
                y: bufY + 23,
                fill: currentPathStr ? PALETTE.brassBright : PALETTE.textSubtle,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(bufDisplay, sideCard.w - 54, 12.5, 8.8, true),
                "font-weight": 700,
                "text-anchor": "middle",
                "dominant-baseline": "central",
            },
            bufDisplay
        )
    );

    svg.appendChild(svgEl("text", { x: sideCard.x + 20, y: sideCard.y + 118, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.8, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "COLLECTED PATHS"));
    drawPill(svg, sideCard.x + sideCard.w - 54, sideCard.y + 118, 72, 20, `${paths.length} found`, {
        fill: paths.length ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: paths.length ? PALETTE.emerald : PALETTE.borderStrong,
        fg: paths.length ? PALETTE.emerald : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 9.8,
    });

    const listY0 = sideCard.y + 140;
    const maxShow = 6;
    const visiblePaths = paths.slice(-maxShow);
    if (visiblePaths.length === 0) {
        drawCard(svg, sideCard.x + 18, listY0, sideCard.w - 36, 42, PALETTE.border, 1.1, PALETTE.cardInner, 8);
        svg.appendChild(svgEl("text", { x: sideCard.x + sideCard.w / 2, y: listY0 + 21, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "middle", "dominant-baseline": "central" }, "paths = [ ]"));
    } else {
        visiblePaths.forEach((p, idx) => {
            const ry = listY0 + idx * 36;
            const isNewest = idx === visiblePaths.length - 1 && badgeText === "LEAF";
            drawCard(svg, sideCard.x + 18, ry, sideCard.w - 36, 29, isNewest ? PALETTE.emerald : PALETTE.borderStrong, isNewest ? 1.6 : 1.2, PALETTE.emeraldBg, 7);
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: sideCard.x + 30,
                        y: ry + 14.5,
                        fill: PALETTE.emerald,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(`"${p}"`, sideCard.w - 86, 11.5, 8.5, true),
                        "font-weight": 700,
                        "dominant-baseline": "central",
                    },
                    `"${p}"`
                )
            );
            drawVectorIcon(svg, sideCard.x + sideCard.w - 34, ry + 14.5, "check", PALETTE.emerald, 0.78);
        });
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
                    host.appendChild(renderTreePathsSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 257,
    title: "257. Binary Tree Paths",
    subtitle:
        "Preorder DFS carries `currentPath` by value, recording `currentPath + to_string(node->val)` at every leaf.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { tree: "1,2,3,null,5" } },
        { name: "Balanced Tree", input: { tree: "1,2,3,4,5,6,7" } },
        { name: "Single Node", input: { tree: "1" } },
        { name: "Skewed Path", input: { tree: "5,4,null,3,null,2" } },
    ],
    fields: [
        {
            key: "tree",
            label: "tree (level-order comma-separated ints or null)",
            type: "text",
            placeholder: "1,2,3,null,5",
        },
    ],
    randomInput() {
        const count = 4 + Math.floor(Math.random() * 6);
        const vals = [1 + Math.floor(Math.random() * 9)];
        let openSlots = 2;
        while (vals.filter((v) => v !== "null").length < count && openSlots > 0 && vals.length < 15) {
            if (Math.random() < 0.72) {
                vals.push(1 + Math.floor(Math.random() * 19));
                openSlots += 1;
            } else {
                vals.push("null");
                openSlots -= 1;
            }
        }
        while (vals.length > 1 && vals[vals.length - 1] === "null") vals.pop();
        return { tree: vals.join(",") };
    },
    code: [
        "void collectPaths(TreeNode *node, vector<string> &paths, string currentPath) {",
        "    if (node == NULL)",
        "        return;",
        "",
        "    if (node->left == NULL && node->right == NULL) {",
        "        paths.push_back(currentPath + to_string(node->val));",
        "    } else {",
        "        string nextPath = currentPath + to_string(node->val) + \"->\";",
        "        collectPaths(node->left, paths, nextPath);",
        "        collectPaths(node->right, paths, nextPath);",
        "    }",
        "}",
        "",
        "vector<string> binaryTreePaths(TreeNode* root) {",
        "    vector<string> paths;",
        "    collectPaths(root, paths, \"\");",
        "    return paths;",
        "}",
    ],
    trace(input) {
        const root = parseLevelOrderTree(input?.tree);
        const steps = [];
        const paths = [];
        const leafIds = new Set();
        const visitedIds = new Set();
        const activePathIds = [];

        steps.push(
            makeStep("Call collectPaths(root, paths, \"\")", "Start preorder DFS with an empty path prefix string.", {
                root,
                activeId: null,
                activePathIds: [],
                leafIds: new Set(),
                visitedIds: new Set(),
                currentPathStr: "",
                paths: [],
                badgeText: "READY",
                badgeTone: "neutral",
                badgeIcon: null,
                statusText: root ? `Starting at root (${root.val})` : "root == NULL -> return []",
                statusColor: PALETTE.textMuted,
            })
        );

        function dfs(node, currentPath) {
            if (!node) return;
            activePathIds.push(node.id);
            visitedIds.add(node.id);

            const isLeaf = !node.left && !node.right;
            if (isLeaf) {
                const fullPath = `${currentPath}${node.val}`;
                paths.push(fullPath);
                leafIds.add(node.id);
                steps.push(
                    makeStep(`Leaf ${node.val}: push "${fullPath}"`, `Both children are NULL, so record "${fullPath}" in paths.`, {
                        root,
                        activeId: node.id,
                        activePathIds: [...activePathIds],
                        leafIds: new Set(leafIds),
                        visitedIds: new Set(visitedIds),
                        currentPathStr: fullPath,
                        paths: [...paths],
                        badgeText: "LEAF",
                        badgeTone: "emerald",
                        badgeIcon: "check",
                        statusText: `paths.push_back("${fullPath}")`,
                        statusColor: PALETTE.emerald,
                    })
                );
            } else {
                const nextPath = `${currentPath}${node.val}->`;
                steps.push(
                    makeStep(`Visit ${node.val}: nextPath = "${nextPath}"`, `Internal node; append "${node.val}->" and recurse left then right.`, {
                        root,
                        activeId: node.id,
                        activePathIds: [...activePathIds],
                        leafIds: new Set(leafIds),
                        visitedIds: new Set(visitedIds),
                        currentPathStr: nextPath,
                        paths: [...paths],
                        badgeText: "DESCEND",
                        badgeTone: "brass",
                        badgeIcon: "down",
                        statusText: `nextPath = "${nextPath}"`,
                        statusColor: PALETTE.brassBright,
                    })
                );
                dfs(node.left, nextPath);
                dfs(node.right, nextPath);
            }

            activePathIds.pop();
        }

        dfs(root, "");

        steps.push(
            makeStep(`Complete: return ${paths.length} path${paths.length === 1 ? "" : "s"}`, "All root-to-leaf paths have been collected.", {
                root,
                activeId: null,
                activePathIds: [],
                leafIds: new Set(leafIds),
                visitedIds: new Set(visitedIds),
                currentPathStr: "",
                paths: [...paths],
                badgeText: "COMPLETE",
                badgeTone: "emerald",
                badgeIcon: "check",
                statusText: `Returned ${paths.length} root-to-leaf path${paths.length === 1 ? "" : "s"}`,
                statusColor: PALETTE.emerald,
            })
        );

        Object.assign(steps.at(-1), { result: paths, computationComplete: true });
        return steps;
    },
};
