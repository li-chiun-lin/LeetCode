/**
 * Bespoke obsidian atelier SVG visualization for LeetCode #235: Lowest Common Ancestor of a Binary Search Tree.
 * Grounded strictly in `0/235. Lowest Common Ancestor of a Binary Search Tree.md`:
 *   - if (!root) return root;
 *   - if (p->val < root->val && q->val < root->val) return lowestCommonAncestor(root->left, p, q);
 *   - if (root->val < p->val && root->val < q->val) return lowestCommonAncestor(root->right, p, q);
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
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function parseBst(raw) {
    const str = String(raw ?? "").trim();
    if (!str) throw new Error("BST cannot be empty.");
    const tokens = str.split(",").map((t) => t.trim());
    if (tokens.length > 31) throw new Error("Please enter at most 31 level-order tokens.");
    const vals = tokens.map((t) => {
        if (t.toLowerCase() === "null" || t === "") return null;
        const num = Number(t);
        if (!Number.isInteger(num) || num < -999 || num > 999) {
            throw new Error(`Invalid node value "${t}". Use integers or "null".`);
        }
        return num;
    });
    if (vals[0] === null) throw new Error("Root cannot be null.");

    let nextId = 0;
    const makeNode = (val) => ({ id: nextId++, val, left: null, right: null });
    const root = makeNode(vals[0]);
    const queue = [root];
    const allVals = new Set([vals[0]]);
    let idx = 1;
    while (queue.length > 0 && idx < vals.length) {
        const cur = queue.shift();
        if (idx < vals.length) {
            if (vals[idx] !== null) {
                cur.left = makeNode(vals[idx]);
                queue.push(cur.left);
                allVals.add(vals[idx]);
            }
            idx += 1;
        }
        if (idx < vals.length) {
            if (vals[idx] !== null) {
                cur.right = makeNode(vals[idx]);
                queue.push(cur.right);
                allVals.add(vals[idx]);
            }
            idx += 1;
        }
    }

    function checkBst(node, lo, hi) {
        if (!node) return;
        if (node.val <= lo || node.val >= hi) {
            throw new Error(`Invalid BST: node ${node.val} violates strict range (${lo}, ${hi}).`);
        }
        checkBst(node.left, lo, node.val);
        checkBst(node.right, node.val, hi);
    }
    checkBst(root, -Infinity, Infinity);

    return { root, allVals, count: nextId };
}

function treeHeight(node) {
    if (!node) return 0;
    return 1 + Math.max(treeHeight(node.left), treeHeight(node.right));
}

function layoutTree(root, boxX, boxY, boxW, boxH) {
    const positions = new Map();
    const edges = [];
    const height = treeHeight(root);
    const totalNodes = [];
    const xOrder = new Map();
    const depths = new Map();
    let orderIdx = 0;

    function dfs(node, depth) {
        if (!node) return;
        dfs(node.left, depth + 1);
        xOrder.set(node.id, orderIdx++);
        depths.set(node.id, depth);
        totalNodes.push(node);
        dfs(node.right, depth + 1);
    }
    dfs(root, 0);

    const n = totalNodes.length;
    const padX = Math.min(46, Math.max(26, boxW * 0.08));
    const padY = 44;
    const usableW = Math.max(60, boxW - padX * 2);
    const usableH = Math.max(60, boxH - padY * 2 - 12);
    const levelGap = height > 1 ? Math.min(72, usableH / (height - 1)) : 0;
    const startY = height > 1 ? boxY + padY + (usableH - levelGap * (height - 1)) / 2 : boxY + boxH / 2;
    const minSpacing = n > 1 ? usableW / (n - 1) : usableW;
    const radius = Math.max(14, Math.min(23, Math.floor(Math.min(minSpacing * 0.44, height > 4 ? 17 : 23))));

    function place(node) {
        if (!node) return;
        const x = n > 1 ? boxX + padX + (xOrder.get(node.id) / (n - 1)) * usableW : boxX + boxW / 2;
        const y = startY + depths.get(node.id) * levelGap;
        positions.set(node.id, { x, y, val: node.val });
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
    return { positions, edges, radius, sortedVals: totalNodes.map((nd) => nd.val) };
}

function renderLcaBstSvg(snap) {
    const W = 920;
    const H = 540;
    const svg = createAtelierCanvas(W, H, `Lowest Common Ancestor in a BST: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "235. LCA of a BST",
        subtitle: `|  p = ${snap.pVal}, q = ${snap.qVal}  |  Split-point search`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width: W,
    });

    // Left Card: BST Diagram
    const treeX = 32;
    const treeY = 60;
    const treeW = 588;
    const treeH = 368;
    drawCard(svg, treeX, treeY, treeW, treeH, snap.foundId !== null ? PALETTE.emerald : PALETTE.border, snap.foundId !== null ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: treeX + 20, y: treeY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "Binary Search Tree"));
    drawPill(svg, treeX + treeW - 78, treeY + 20, 126, 22, `p=${snap.pVal}  |  q=${snap.qVal}`, {
        fill: PALETTE.indigoBg, border: PALETTE.indigo, fg: PALETTE.indigo, fontFamily: FONT_MONO, fontSize: 10.2,
    });

    const { positions, edges, radius, sortedVals } = layoutTree(snap.root, treeX + 10, treeY + 34, treeW - 20, treeH - 46);
    const pathSet = new Set(snap.pathIds);
    const prunedSet = new Set(snap.prunedIds);

    for (const e of edges) {
        const p0 = positions.get(e.from);
        const p1 = positions.get(e.to);
        if (!p0 || !p1) continue;
        const onPath = pathSet.has(e.from) && pathSet.has(e.to);
        const isPruned = prunedSet.has(e.to) || prunedSet.has(e.from);
        const stroke = onPath ? PALETTE.brassBright : isPruned ? PALETTE.border : PALETTE.borderStrong;
        svg.appendChild(svgEl("line", { x1: p0.x, y1: p0.y, x2: p1.x, y2: p1.y, stroke, "stroke-width": onPath ? 2.6 : 1.5, "stroke-dasharray": isPruned ? "4 3" : null }));
    }

    for (const [id, pos] of positions.entries()) {
        const isFound = snap.foundId === id;
        const isActive = snap.activeId === id;
        const isP = pos.val === snap.pVal;
        const isQ = pos.val === snap.qVal;
        const isOnPath = pathSet.has(id);
        const isPruned = prunedSet.has(id);

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.6;
        let glow = null;

        if (isFound) {
            fill = PALETTE.emeraldBg; border = PALETTE.emerald; fg = PALETTE.emerald; bw = 2.6; glow = PALETTE.emeraldGlow;
        } else if (isActive) {
            fill = PALETTE.brassBg; border = PALETTE.brass; fg = PALETTE.brassBright; bw = 2.3; glow = PALETTE.brassGlow;
        } else if (isP) {
            fill = PALETTE.tealBg; border = PALETTE.teal; fg = PALETTE.tealBright; bw = 2.0;
        } else if (isQ) {
            fill = PALETTE.indigoBg; border = PALETTE.indigo; fg = PALETTE.indigo; bw = 2.0;
        } else if (isOnPath) {
            fill = PALETTE.brassBg; border = PALETTE.borderStrong; fg = PALETTE.textMuted;
        } else if (isPruned) {
            border = PALETTE.border; fg = PALETTE.textSubtle;
        }

        if (glow) svg.appendChild(svgEl("circle", { cx: pos.x, cy: pos.y, r: radius + 4.5, fill: "none", stroke: glow, "stroke-width": 4 }));
        svg.appendChild(svgEl("circle", { cx: pos.x, cy: pos.y, r: radius, fill, stroke: border, "stroke-width": bw, "stroke-dasharray": isPruned ? "3 2" : null }));
        const vs = String(pos.val);
        svg.appendChild(svgEl("text", { x: pos.x, y: pos.y, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(vs, radius * 1.5, radius >= 20 ? 15 : 12, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, vs));

        if (isP || isQ) {
            const tag = isP && isQ ? "p,q" : isP ? "p" : "q";
            const tagColor = isP ? PALETTE.teal : PALETTE.indigo;
            const bx = pos.x + radius * 0.78;
            const by = pos.y - radius * 0.78;
            svg.appendChild(svgEl("circle", { cx: bx, cy: by, r: 9.5, fill: tagColor, stroke: PALETTE.bg, "stroke-width": 1.5 }));
            svg.appendChild(svgEl("text", { x: bx, y: by, fill: PALETTE.bg, "font-family": FONT_MONO, "font-size": tag.length > 1 ? 7.8 : 9.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, tag));
        }
    }

    const legY = treeY + treeH - 18;
    const legend = [
        { color: PALETTE.brass, label: "current root" },
        { color: PALETTE.teal, label: "target p" },
        { color: PALETTE.indigo, label: "target q" },
        { color: PALETTE.emerald, label: "LCA split" },
    ];
    let lx = treeX + 24;
    for (const item of legend) {
        svg.appendChild(svgEl("circle", { cx: lx, cy: legY, r: 4.2, fill: item.color }));
        svg.appendChild(svgEl("text", { x: lx + 10, y: legY, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10.3, "dominant-baseline": "central" }, item.label));
        lx += item.label.length > 9 ? 112 : 90;
    }

    // Right Card: Branch Condition Checks & Call Stack
    const rx = 636;
    const rw = 252;
    drawCard(svg, rx, treeY, rw, treeH);
    svg.appendChild(svgEl("text", { x: rx + 18, y: treeY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.8, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "BST BRANCH TEST"));

    const bothLeft = snap.curVal !== null && snap.pVal < snap.curVal && snap.qVal < snap.curVal;
    const bothRight = snap.curVal !== null && snap.curVal < snap.pVal && snap.curVal < snap.qVal;
    const isSplit = snap.curVal !== null && !bothLeft && !bothRight;

    const checks = [
        { label: "p < root && q < root", expr: snap.curVal !== null ? `${snap.pVal} < ${snap.curVal} && ${snap.qVal} < ${snap.curVal}` : "-", res: bothLeft, action: "go left", tone: TONES.indigo },
        { label: "root < p && root < q", expr: snap.curVal !== null ? `${snap.curVal} < ${snap.pVal} && ${snap.curVal} < ${snap.qVal}` : "-", res: bothRight, action: "go right", tone: TONES.teal },
        { label: "else (split / equal)", expr: snap.curVal !== null ? `root = ${snap.curVal}` : "-", res: isSplit, action: "return root", tone: TONES.emerald },
    ];
    checks.forEach((c, i) => {
        const cy = treeY + 38 + i * 54;
        drawCard(svg, rx + 16, cy, rw - 32, 46, c.res ? c.tone.border : PALETTE.border, c.res ? 1.7 : 1.0, c.res ? c.tone.fill : PALETTE.cardInner, 8);
        svg.appendChild(svgEl("text", { x: rx + 26, y: cy + 15, fill: c.res ? c.tone.fg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "font-weight": 700, "dominant-baseline": "central" }, c.label));
        svg.appendChild(svgEl("text", { x: rx + 26, y: cy + 32, fill: c.res ? PALETTE.text : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(c.expr, 134, 9.5, 8.2, true), "dominant-baseline": "central" }, c.expr));
        if (c.res) {
            svg.appendChild(svgEl("text", { x: rx + rw - 24, y: cy + 32, fill: c.tone.fg, "font-family": FONT_MONO, "font-size": 8.6, "font-weight": 700, "text-anchor": "end", "dominant-baseline": "central" }, c.action));
        }
    });

    svg.appendChild(svgEl("text", { x: rx + 18, y: treeY + 216, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.2, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "CALL PATH"));
    const vis = snap.pathVals.slice(-4);
    vis.forEach((val, i) => {
        const fy = treeY + 234 + i * 29;
        const isLast = i === vis.length - 1;
        drawCard(svg, rx + 16, fy, rw - 32, 24, isLast ? (snap.foundId !== null ? PALETTE.emerald : PALETTE.brass) : PALETTE.borderStrong, isLast ? 1.5 : 1.0, isLast ? (snap.foundId !== null ? PALETTE.emeraldBg : PALETTE.brassBg) : PALETTE.cardInner, 6);
        svg.appendChild(svgEl("text", { x: rx + 26, y: fy + 12, fill: isLast ? (snap.foundId !== null ? PALETTE.emerald : PALETTE.brassBright) : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 10.4, "font-weight": 700, "dominant-baseline": "central" }, `LCA(node ${val}, ${snap.pVal}, ${snap.qVal})`));
    });

    // Bottom Card: Sorted BST Value Number Line
    const botY = 442;
    const isDone = snap.foundId !== null;
    drawCard(svg, 32, botY, W - 64, 78, isDone ? PALETTE.emerald : PALETTE.border, isDone ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: botY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.4, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "SORTED BST ORDER (WHERE p & q LIE RELATIVE TO root)"));
    svg.appendChild(svgEl("text", { x: W - 52, y: botY + 20, fill: isDone ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.6, "text-anchor": "end", "dominant-baseline": "central" }, snap.actionText));

    const slotGap = 6;
    const count = sortedVals.length;
    const slotW = Math.min(52, Math.floor((812 - (count - 1) * slotGap) / Math.max(1, count)));
    const totalW = count * slotW + (count - 1) * slotGap;
    const sx0 = (W - totalW) / 2;
    const sy = botY + 36;
    const sh = 29;
    for (let i = 0; i < count; i += 1) {
        const v = sortedVals[i];
        const sx = sx0 + i * (slotW + slotGap);
        const isRootCur = snap.curVal === v;
        const isP = v === snap.pVal;
        const isQ = v === snap.qVal;
        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.textMuted;
        if (isDone && isRootCur) { fill = PALETTE.emeraldBg; border = PALETTE.emerald; fg = PALETTE.emerald; }
        else if (isRootCur) { fill = PALETTE.brassBg; border = PALETTE.brass; fg = PALETTE.brassBright; }
        else if (isP) { fill = PALETTE.tealBg; border = PALETTE.teal; fg = PALETTE.tealBright; }
        else if (isQ) { fill = PALETTE.indigoBg; border = PALETTE.indigo; fg = PALETTE.indigo; }
        drawCard(svg, sx, sy, slotW, sh, border, isRootCur || isP || isQ ? 1.8 : 1.0, fill, 6);
        svg.appendChild(svgEl("text", { x: sx + slotW / 2, y: sy + sh / 2, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(String(v), slotW - 8, 11.5, 8.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(v)));
    }

    return svg;
}

function collectSubtreeIds(node, out) {
    if (!node) return;
    out.push(node.id);
    collectSubtreeIds(node.left, out);
    collectSubtreeIds(node.right, out);
}

function makeStep(title, note, snap) {
    return {
        title,
        note,
        views: [{ type: "custom", frameless: true, render(host) { host.appendChild(renderLcaBstSvg(snap)); } }],
    };
}

export default {
    id: 235,
    title: "235. Lowest Common Ancestor of a BST",
    subtitle: "Uses BST ordering to discard half the tree at every step until `root` splits `p` and `q` (or equals one of them).",
    stageOnly: true,
    presets: [
        { name: "Example 1 (p=2, q=8)", input: { tree: "6,2,8,0,4,7,9,null,null,3,5", p: 2, q: 8 } },
        { name: "Example 2 (p=2, q=4)", input: { tree: "6,2,8,0,4,7,9,null,null,3,5", p: 2, q: 4 } },
        { name: "Deep Right (p=3, q=5)", input: { tree: "6,2,8,0,4,7,9,null,null,3,5", p: 3, q: 5 } },
        { name: "Right Subtree (p=7, q=9)", input: { tree: "6,2,8,0,4,7,9,null,null,3,5", p: 7, q: 9 } },
    ],
    fields: [
        { key: "tree", label: "root (valid BST level-order)", type: "text", placeholder: "6,2,8,0,4,7,9,null,null,3,5" },
        { key: "p", label: "p (node value)", type: "number", placeholder: "2" },
        { key: "q", label: "q (node value)", type: "number", placeholder: "8" },
    ],
    code: [
        "TreeNode* lowestCommonAncestor(TreeNode* root, TreeNode* p, TreeNode* q) {",
        "    if (!root)",
        "        return root;",
        "",
        "    if (p->val < root->val && q->val < root->val)",
        "        return lowestCommonAncestor(root->left, p, q);",
        "    if (root->val < p->val && root->val < q->val)",
        "        return lowestCommonAncestor(root->right, p, q);",
        "",
        "    return root;",
        "}",
    ],
    randomInput() {
        const count = 7 + Math.floor(Math.random() * 4);
        const pool = [];
        while (pool.length < count) {
            const v = Math.floor(Math.random() * 30);
            if (!pool.includes(v)) pool.push(v);
        }
        pool.sort((a, b) => a - b);

        function buildBalanced(lo, hi) {
            if (lo > hi) return null;
            const mid = Math.floor((lo + hi) / 2);
            return { val: pool[mid], left: buildBalanced(lo, mid - 1), right: buildBalanced(mid + 1, hi) };
        }
        const root = buildBalanced(0, pool.length - 1);
        const out = [];
        const q = [root];
        while (q.length > 0) {
            const cur = q.shift();
            if (!cur) { out.push("null"); continue; }
            out.push(String(cur.val));
            q.push(cur.left, cur.right);
        }
        while (out.length > 1 && out[out.length - 1] === "null") out.pop();

        const pIdx = Math.floor(Math.random() * pool.length);
        let qIdx = Math.floor(Math.random() * pool.length);
        if (qIdx === pIdx) qIdx = (pIdx + 1) % pool.length;
        return { tree: out.join(","), p: pool[pIdx], q: pool[qIdx] };
    },
    trace(input) {
        const { root, allVals } = parseBst(input?.tree ?? "");
        const pVal = input?.p;
        const qVal = input?.q;
        if (!Number.isInteger(pVal) || !allVals.has(pVal)) {
            throw new Error(`p (${pVal}) must be an integer value present in the BST.`);
        }
        if (!Number.isInteger(qVal) || !allVals.has(qVal)) {
            throw new Error(`q (${qVal}) must be an integer value present in the BST.`);
        }

        const steps = [];
        const pathIds = [];
        const pathVals = [];
        const prunedIds = [];
        let cur = root;

        while (cur) {
            pathIds.push(cur.id);
            pathVals.push(cur.val);

            if (pVal < cur.val && qVal < cur.val) {
                const prunedHere = [];
                collectSubtreeIds(cur.right, prunedHere);
                steps.push(makeStep(
                    `At root = ${cur.val}: both p (${pVal}) and q (${qVal}) < ${cur.val} -> go left`,
                    `Discard the right subtree and recurse into \`root->left (${cur.left ? cur.left.val : "nullptr"})\`.`,
                    {
                        root, pVal, qVal, curVal: cur.val, activeId: cur.id, foundId: null,
                        pathIds: pathIds.slice(), pathVals: pathVals.slice(),
                        prunedIds: prunedIds.concat(prunedHere),
                        badgeText: "GO LEFT", badgeTone: "indigo", badgeIcon: "left",
                        actionText: `recurse left -> ${cur.left ? cur.left.val : "null"}`,
                    }
                ));
                prunedIds.push(...prunedHere);
                cur = cur.left;
            } else if (cur.val < pVal && cur.val < qVal) {
                const prunedHere = [];
                collectSubtreeIds(cur.left, prunedHere);
                steps.push(makeStep(
                    `At root = ${cur.val}: both p (${pVal}) and q (${qVal}) > ${cur.val} -> go right`,
                    `Discard the left subtree and recurse into \`root->right (${cur.right ? cur.right.val : "nullptr"})\`.`,
                    {
                        root, pVal, qVal, curVal: cur.val, activeId: cur.id, foundId: null,
                        pathIds: pathIds.slice(), pathVals: pathVals.slice(),
                        prunedIds: prunedIds.concat(prunedHere),
                        badgeText: "GO RIGHT", badgeTone: "teal", badgeIcon: "right",
                        actionText: `recurse right -> ${cur.right ? cur.right.val : "null"}`,
                    }
                ));
                prunedIds.push(...prunedHere);
                cur = cur.right;
            } else {
                const reason = cur.val === pVal || cur.val === qVal
                    ? `\`root\` equals target \`${cur.val}\`, so it is an ancestor of both nodes.`
                    : `Targets \`${pVal}\` and \`${qVal}\` split to opposite sides of \`${cur.val}\`.`;
                steps.push(makeStep(
                    `Found LCA: return node ${cur.val}`,
                    reason,
                    {
                        root, pVal, qVal, curVal: cur.val, activeId: cur.id, foundId: cur.id,
                        pathIds: pathIds.slice(), pathVals: pathVals.slice(),
                        prunedIds: prunedIds.slice(),
                        badgeText: `LCA = ${cur.val}`, badgeTone: "emerald", badgeIcon: "check",
                        actionText: `return node(${cur.val})`,
                    }
                ));
                break;
            }
        }

        Object.assign(steps.at(-1), { result: cur.val, computationComplete: true });
        return steps;
    },
};
