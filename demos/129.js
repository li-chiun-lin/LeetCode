/**
 * Interactive atelier SVG visualization for LeetCode #129: Sum Root to Leaf Numbers.
 * Grounded strictly in `0/129. Sum Root to Leaf Numbers.md`:
 *   - int dfs(TreeNode* root, int acc)
 *   - if (!root) return 0;
 *   - acc *= 10; acc += root->val;
 *   - if (!root->left && !root->right) return acc;
 *   - return dfs(root->left, acc) + dfs(root->right, acc);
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

function parseLevelOrderTree(raw) {
    const tokens = String(raw ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter((s) => s.length > 0);
    if (tokens.length === 0) return null;
    if (tokens.length > 31) throw new Error("Please enter at most 31 level-order tokens for clear layout.");

    const vals = tokens.map((tok) => {
        if (tok.toLowerCase() === "null" || tok === "none" || tok === "-") return null;
        const n = Number(tok);
        if (!Number.isInteger(n) || n < 0 || n > 9) {
            throw new Error(`Invalid node digit "${tok}". Use integers 0-9 or null.`);
        }
        return n;
    });

    if (vals[0] === null) return null;
    let nextId = 1;
    const root = { id: nextId++, val: vals[0], left: null, right: null };
    const queue = [root];
    let i = 1;
    while (queue.length > 0 && i < vals.length) {
        const node = queue.shift();
        if (i < vals.length) {
            if (vals[i] !== null) {
                node.left = { id: nextId++, val: vals[i], left: null, right: null };
                queue.push(node.left);
            }
            i += 1;
        }
        if (i < vals.length) {
            if (vals[i] !== null) {
                node.right = { id: nextId++, val: vals[i], left: null, right: null };
                queue.push(node.right);
            }
            i += 1;
        }
    }
    return root;
}

function layoutTree(root, width, topY, boxH) {
    const pos = new Map();
    if (!root) return { pos, nodeR: 22, maxDepth: 0 };

    let order = 0;
    let maxDepth = 0;
    const depthOf = new Map();

    function inorder(node, d) {
        if (!node) return;
        maxDepth = Math.max(maxDepth, d);
        depthOf.set(node.id, d);
        inorder(node.left, d + 1);
        pos.set(node.id, { ord: order, depth: d });
        order += 1;
        inorder(node.right, d + 1);
    }
    inorder(root, 0);

    const totalCols = Math.max(1, order);
    const padX = 72;
    const usableW = width - padX * 2;
    const nodeR = totalCols <= 5 ? 23 : totalCols <= 9 ? 20 : 17;
    const innerTop = topY + 42;
    const innerBot = topY + boxH - 44;
    const levelStep = maxDepth === 0 ? 0 : Math.min(72, (innerBot - innerTop) / maxDepth);

    for (const [, info] of pos) {
        info.x = totalCols === 1 ? width / 2 : padX + (usableW * (info.ord + 0.5)) / totalCols;
        info.y = maxDepth === 0 ? (innerTop + innerBot) / 2 : innerTop + info.depth * levelStep;
    }

    return { pos, nodeR, maxDepth };
}

function renderSumRootSvg(snap) {
    const W = 920;
    const treeCardY = 58;
    const treeCardH = 296;
    const bottomY = treeCardY + treeCardH + 12;
    const bottomH = 148;
    const totalH = bottomY + bottomH + 22;

    const svg = createAtelierCanvas(W, totalH, `Sum Root to Leaf Numbers state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "129. Sum Root to Leaf Numbers",
        subtitle: "|  DFS prefix accumulator (acc * 10 + val)",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Upper Tree Card
    drawCard(svg, 32, treeCardY, 856, treeCardH);
    svg.appendChild(
        svgEl("text", { x: 52, y: treeCardY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "BINARY TREE & ACTIVE DFS PATH")
    );
    const runTxt = `running sum = ${snap.runningSum}`;
    const runW = Math.max(122, estTextWidth(runTxt, 10.5, true) + 24);
    drawPill(svg, 868 - runW / 2, treeCardY + 18, runW, 22, runTxt, {
        fill: snap.done ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: snap.done ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.done ? PALETTE.emerald : PALETTE.brassBright,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
    });

    if (!snap.root) {
        svg.appendChild(svgEl("text", { x: 460, y: treeCardY + 150, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 14, "text-anchor": "middle", "dominant-baseline": "central" }, "root == nullptr  ->  return 0"));
    } else {
        const { pos, nodeR } = layoutTree(snap.root, W, treeCardY + 16, treeCardH - 16);
        const pathSet = new Set(snap.pathIds);
        const leafDoneSet = new Set(snap.completedLeafIds);

        // Draw edges first
        const drawEdges = (node) => {
            if (!node) return;
            const pn = pos.get(node.id);
            for (const child of [node.left, node.right]) {
                if (!child) continue;
                const pc = pos.get(child.id);
                const onActive = pathSet.has(node.id) && pathSet.has(child.id);
                const isLeafFlash = snap.isLeafHit && onActive;
                if (isLeafFlash || onActive) {
                    svg.appendChild(
                        svgEl("line", {
                            x1: pn.x,
                            y1: pn.y,
                            x2: pc.x,
                            y2: pc.y,
                            stroke: isLeafFlash ? PALETTE.emeraldGlow : PALETTE.brassGlow,
                            "stroke-width": 7,
                            "stroke-linecap": "round",
                        })
                    );
                }
                svg.appendChild(
                    svgEl("line", {
                        x1: pn.x,
                        y1: pn.y,
                        x2: pc.x,
                        y2: pc.y,
                        stroke: isLeafFlash ? PALETTE.emerald : onActive ? PALETTE.brassBright : PALETTE.borderStrong,
                        "stroke-width": isLeafFlash || onActive ? 2.6 : 1.6,
                    })
                );
                drawEdges(child);
            }
        };
        drawEdges(snap.root);

        // Optional null child indicator when hitting !root base case
        if (snap.nullProbe && pos.has(snap.nullProbe.parentId)) {
            const pp = pos.get(snap.nullProbe.parentId);
            const nx = pp.x + (snap.nullProbe.side === "left" ? -42 : 42);
            const ny = Math.min(treeCardY + treeCardH - 22, pp.y + 48);
            svg.appendChild(svgEl("line", { x1: pp.x, y1: pp.y + nodeR - 2, x2: nx, y2: ny - 10, stroke: PALETTE.crimson, "stroke-width": 1.6, "stroke-dasharray": "4 3" }));
            drawPill(svg, nx, ny, 60, 20, "null:0", { fill: PALETTE.crimsonBg, border: PALETTE.crimson, fg: PALETTE.crimsonBright, fontFamily: FONT_MONO, fontSize: 9.5, dashed: "3 2" });
        }

        // Draw nodes
        const drawNodes = (node) => {
            if (!node) return;
            const p = pos.get(node.id);
            const isCurr = snap.currId === node.id;
            const onPath = pathSet.has(node.id);
            const isLeafDone = leafDoneSet.has(node.id);
            const retVal = snap.returnedById[node.id];

            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.text;
            let bw = 1.6;

            if (snap.isLeafHit && onPath) {
                svg.appendChild(svgEl("circle", { cx: p.x, cy: p.y, r: nodeR + 5, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4.5 }));
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 2.4;
            } else if (isCurr) {
                svg.appendChild(svgEl("circle", { cx: p.x, cy: p.y, r: nodeR + 5, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 4.5 }));
                fill = PALETTE.brassBg;
                border = PALETTE.brassBright;
                fg = PALETTE.brassBright;
                bw = 2.4;
            } else if (onPath) {
                fill = PALETTE.tealBg;
                border = PALETTE.teal;
                fg = PALETTE.tealBright;
                bw = 2.0;
            } else if (isLeafDone || retVal !== undefined) {
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 1.8;
            }

            svg.appendChild(svgEl("circle", { cx: p.x, cy: p.y, r: nodeR, fill, stroke: border, "stroke-width": bw }));
            svg.appendChild(svgEl("text", { x: p.x, y: p.y, fill: fg, "font-family": FONT_MONO, "font-size": 16, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(node.val)));

            // Show acc pill on active/path node
            const nodeAcc = snap.accById[node.id];
            if (nodeAcc !== undefined && (onPath || isCurr)) {
                const aTxt = `acc=${nodeAcc}`;
                const aw = Math.max(46, estTextWidth(aTxt, 9, true) + 12);
                const ax = Math.min(880 - aw / 2, Math.max(40 + aw / 2, p.x + nodeR + aw / 2 - 4));
                drawPill(svg, ax, p.y - nodeR + 2, aw, 16, aTxt, {
                    fill: snap.isLeafHit && isCurr ? PALETTE.emeraldBg : PALETTE.brassBg,
                    border: snap.isLeafHit && isCurr ? PALETTE.emerald : PALETTE.brass,
                    fg: snap.isLeafHit && isCurr ? PALETTE.emerald : PALETTE.brassBright,
                    fontFamily: FONT_MONO,
                    fontSize: 8.8,
                });
            }

            // Show returned subtree sum badge underneath completed nodes
            if (retVal !== undefined && !isCurr) {
                const rTxt = `ret ${retVal}`;
                const rw = Math.max(44, estTextWidth(rTxt, 8.8, true) + 12);
                drawPill(svg, p.x, p.y + nodeR + 13, rw, 16, rTxt, {
                    fill: PALETTE.emeraldBg,
                    border: PALETTE.emerald,
                    fg: PALETTE.emerald,
                    fontFamily: FONT_MONO,
                    fontSize: 8.6,
                });
            }

            drawNodes(node.left);
            drawNodes(node.right);
        };
        drawNodes(snap.root);
    }

    // Bottom Left: Accumulator Formula
    drawCard(svg, 32, bottomY, 404, bottomH);
    svg.appendChild(svgEl("text", { x: 52, y: bottomY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "DIGIT ACCUMULATOR (acc)"));

    drawCard(svg, 50, bottomY + 36, 368, 46, snap.isLeafHit ? PALETTE.emerald : PALETTE.brass, 1.3, PALETTE.cardInner, 8);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: 234,
                y: bottomY + 59,
                fill: snap.isLeafHit ? PALETTE.emerald : PALETTE.brassBright,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(snap.formulaText, 344, 15, 10, true),
                "font-weight": 700,
                "text-anchor": "middle",
                "dominant-baseline": "central",
            },
            snap.formulaText
        )
    );

    const pathStr = snap.pathDigits.length > 0 ? `path: ${snap.pathDigits.join(" -> ")}` : "path: (empty)";
    drawCard(svg, 50, bottomY + 92, 368, 38, PALETTE.border, 1.1, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: 234, y: bottomY + 111, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": fitFontSize(pathStr, 344, 12.2, 9.2, true), "font-weight": 600, "text-anchor": "middle", "dominant-baseline": "central" }, pathStr));

    // Bottom Right: Leaf Sum Ledger & Return
    const rx = 452;
    const rw = 436;
    drawCard(svg, rx, bottomY, rw, bottomH, snap.done ? PALETTE.emerald : PALETTE.border, snap.done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: rx + 18, y: bottomY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "ROOT-TO-LEAF NUMBERS COLLECTED"));
    drawPill(svg, rx + rw - 54, bottomY + 18, 82, 20, `${snap.leafNumbers.length} leaf${snap.leafNumbers.length === 1 ? "" : "s"}`, {
        fill: snap.leafNumbers.length > 0 ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: snap.leafNumbers.length > 0 ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.leafNumbers.length > 0 ? PALETTE.emerald : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 9.8,
    });

    drawCard(svg, rx + 16, bottomY + 36, rw - 32, 46, PALETTE.border, 1.1, PALETTE.cardInner, 8);
    const ledger = snap.leafNumbers.length > 0 ? `${snap.leafNumbers.join(" + ")} = ${snap.runningSum}` : "no leaves completed yet";
    svg.appendChild(
        svgEl(
            "text",
            {
                x: rx + rw / 2,
                y: bottomY + 59,
                fill: snap.leafNumbers.length > 0 ? PALETTE.emerald : PALETTE.textSubtle,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(ledger, rw - 56, 13.8, 9.5, true),
                "font-weight": 700,
                "text-anchor": "middle",
                "dominant-baseline": "central",
            },
            ledger
        )
    );

    drawPill(svg, rx + rw / 2, bottomY + 112, 224, 34, snap.done ? `return ${snap.runningSum}` : `sum so far = ${snap.runningSum}`, {
        fill: snap.done ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: snap.done ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.done ? PALETTE.emerald : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 14.2,
        icon: snap.done ? "check" : null,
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
                    host.appendChild(renderSumRootSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 129,
    title: "129. Sum Root to Leaf Numbers — Top-Down DFS",
    subtitle:
        "Carries the prefix integer `acc = acc * 10 + root->val` down every branch and sums all leaf values returned upward.",
    stageOnly: true,
    presets: [
        { name: "Example 2", input: { tree: "4, 9, 0, 5, 1" } },
        { name: "Example 1", input: { tree: "1, 2, 3" } },
        { name: "Leading Zero", input: { tree: "0, 1, 2, null, 3" } },
        { name: "Skewed Path", input: { tree: "2, 7, null, 4, null, 9" } },
    ],
    fields: [{ key: "tree", label: "tree (level-order digits 0-9, null for empty)", type: "text", placeholder: "4, 9, 0, 5, 1" }],
    code: [
        "int dfs(TreeNode* root, int acc) {",
        "    if (!root)",
        "        return 0;",
        "    acc *= 10;",
        "    acc += root->val;",
        "    if (!root->left && !root->right)",
        "        return acc;",
        "    return dfs(root->left, acc) + dfs(root->right, acc);",
        "}",
        "int sumNumbers(TreeNode* root) {",
        "    return dfs(root, 0);",
        "}",
    ],
    randomInput() {
        const count = 4 + Math.floor(Math.random() * 5);
        const vals = [1 + Math.floor(Math.random() * 9)];
        let created = 1;
        let idx = 0;
        while (created < count && idx < vals.length) {
            if (vals[idx] !== "null") {
                const wantL = Math.random() < 0.72;
                const wantR = Math.random() < 0.72 || (!wantL && created < count);
                if (wantL && created < count) {
                    vals.push(Math.floor(Math.random() * 10));
                    created += 1;
                } else {
                    vals.push("null");
                }
                if (wantR && created < count) {
                    vals.push(Math.floor(Math.random() * 10));
                    created += 1;
                } else {
                    vals.push("null");
                }
            }
            idx += 1;
        }
        while (vals.length > 0 && vals[vals.length - 1] === "null") vals.pop();
        return { tree: vals.join(", ") };
    },
    trace(input) {
        const root = parseLevelOrderTree(input?.tree);
        const steps = [];
        const leafNumbers = [];
        const completedLeafIds = [];
        const accById = {};
        const returnedById = {};
        let runningSum = 0;

        const base = (extra) => ({
            root,
            pathIds: [],
            pathDigits: [],
            currId: null,
            accById: { ...accById },
            returnedById: { ...returnedById },
            completedLeafIds: [...completedLeafIds],
            leafNumbers: [...leafNumbers],
            runningSum,
            nullProbe: null,
            isLeafHit: false,
            done: false,
            formulaText: "acc = 0",
            ...extra,
        });

        steps.push(
            makeStep(
                "Call dfs(root, 0)",
                "Start top-down DFS from root with initial accumulator acc = 0.",
                base({ badgeText: "START DFS", badgeTone: "neutral", badgeIcon: null, formulaText: "dfs(root, acc = 0)" })
            )
        );

        if (!root) {
            steps.push(
                makeStep(
                    "root is null -> return 0",
                    "Empty tree contributes 0.",
                    base({ done: true, badgeText: "RETURN 0", badgeTone: "emerald", badgeIcon: "check", formulaText: "!root -> return 0" })
                )
            );
            Object.assign(steps.at(-1), { result: 0, computationComplete: true, playbackTruncated: false });
            return steps;
        }

        const pathIds = [];
        const pathDigits = [];

        function dfs(node, acc, parentId, side) {
            if (!node) {
                steps.push(
                    makeStep(
                        `Null ${side} child -> return 0`,
                        `Base case (!root) returns 0 to parent without changing the running sum.`,
                        base({
                            pathIds: [...pathIds],
                            pathDigits: [...pathDigits],
                            currId: parentId,
                            nullProbe: { parentId, side },
                            badgeText: "NULL -> 0",
                            badgeTone: "crimson",
                            badgeIcon: "cross",
                            formulaText: "!root  ->  return 0",
                        })
                    )
                );
                return 0;
            }

            const nextAcc = acc * 10 + node.val;
            accById[node.id] = nextAcc;
            pathIds.push(node.id);
            pathDigits.push(node.val);

            const isLeaf = !node.left && !node.right;
            if (isLeaf) {
                leafNumbers.push(nextAcc);
                completedLeafIds.push(node.id);
                runningSum += nextAcc;
                returnedById[node.id] = nextAcc;
                steps.push(
                    makeStep(
                        `Leaf ${node.val}: return ${nextAcc}`,
                        `acc = ${acc} * 10 + ${node.val} = ${nextAcc}. No children, so return ${nextAcc} as a complete path number.`,
                        base({
                            pathIds: [...pathIds],
                            pathDigits: [...pathDigits],
                            currId: node.id,
                            isLeafHit: true,
                            badgeText: `LEAF +${nextAcc}`,
                            badgeTone: "emerald",
                            badgeIcon: "check",
                            formulaText: `${acc} * 10 + ${node.val} = ${nextAcc}  (leaf)`,
                        })
                    )
                );
                pathIds.pop();
                pathDigits.pop();
                return nextAcc;
            }

            steps.push(
                makeStep(
                    `Visit node ${node.val}: acc = ${nextAcc}`,
                    `Shift previous prefix left and append ${node.val}: ${acc} * 10 + ${node.val} = ${nextAcc}.`,
                    base({
                        pathIds: [...pathIds],
                        pathDigits: [...pathDigits],
                        currId: node.id,
                        badgeText: `ACC = ${nextAcc}`,
                        badgeTone: "brass",
                        badgeIcon: "down",
                        formulaText: `acc = ${acc} * 10 + ${node.val} = ${nextAcc}`,
                    })
                )
            );

            const leftSum = dfs(node.left, nextAcc, node.id, "left");
            const rightSum = dfs(node.right, nextAcc, node.id, "right");
            const total = leftSum + rightSum;
            returnedById[node.id] = total;

            steps.push(
                makeStep(
                    `Subtree at node ${node.val} returns ${leftSum} + ${rightSum} = ${total}`,
                    `Combine dfs(left, ${nextAcc}) + dfs(right, ${nextAcc}).`,
                    base({
                        pathIds: [...pathIds],
                        pathDigits: [...pathDigits],
                        currId: node.id,
                        badgeText: `SUM = ${total}`,
                        badgeTone: "teal",
                        badgeIcon: "check",
                        formulaText: `${leftSum} + ${rightSum} = ${total}`,
                    })
                )
            );

            pathIds.pop();
            pathDigits.pop();
            return total;
        }

        const totalSum = dfs(root, 0, null, "root");
        runningSum = totalSum;

        steps.push(
            makeStep(
                `Complete: return ${totalSum}`,
                `Sum of all root-to-leaf numbers [${leafNumbers.join(", ")}] = ${totalSum}.`,
                base({
                    done: true,
                    badgeText: `RETURN ${totalSum}`,
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    formulaText: `${leafNumbers.join(" + ")} = ${totalSum}`,
                })
            )
        );

        Object.assign(steps.at(-1), { result: totalSum, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
