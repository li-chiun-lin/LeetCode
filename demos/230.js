/**
 * Bespoke obsidian atelier SVG visualization for LeetCode #230: Kth Smallest Element in a BST.
 * Grounded strictly in `0/230. Kth Smallest Element in a BST.md`:
 *   - inorder(root->left, remainingK, answer);
 *   - if (remainingK == 0) return;
 *   - answer = root->val; --remainingK;
 *   - if (remainingK == 0) return;
 *   - inorder(root->right, remainingK, answer);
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

    // Validate strict BST property
    function checkBst(node, lo, hi) {
        if (!node) return;
        if (node.val <= lo || node.val >= hi) {
            throw new Error(`Invalid BST: node ${node.val} violates range (${lo}, ${hi}).`);
        }
        checkBst(node.left, lo, node.val);
        checkBst(node.right, node.val, hi);
    }
    checkBst(root, -Infinity, Infinity);

    return { root, count: nextId };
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
    let orderIdx = 0;
    const xOrder = new Map();
    const depths = new Map();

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
    const padX = Math.min(48, Math.max(28, boxW * 0.08));
    const padY = 44;
    const usableW = Math.max(60, boxW - padX * 2);
    const usableH = Math.max(60, boxH - padY * 2 - 14);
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
    return { positions, edges, radius };
}

function renderKthBstSvg(snap) {
    const W = 920;
    const H = 540;
    const svg = createAtelierCanvas(W, H, `Kth Smallest Element in a BST: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "230. Kth Smallest in a BST",
        subtitle: `|  k = ${snap.initialK}  |  Early-exit inorder traversal`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width: W,
    });

    // Left Card: BST Stage
    const treeX = 32;
    const treeY = 60;
    const treeW = 588;
    const treeH = 368;
    drawCard(svg, treeX, treeY, treeW, treeH, snap.foundId !== null ? PALETTE.emerald : PALETTE.border, snap.foundId !== null ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: treeX + 20, y: treeY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "BST (left -> root -> right)"));
    drawPill(svg, treeX + treeW - 66, treeY + 20, 100, 22, `target #${snap.initialK}`, {
        fill: PALETTE.brassBg,
        border: PALETTE.brass,
        fg: PALETTE.brassBright,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
    });

    const { positions, edges, radius } = layoutTree(snap.root, treeX + 10, treeY + 34, treeW - 20, treeH - 46);
    const visitOrderMap = new Map(snap.visited.map((v, i) => [v.id, i + 1]));
    const stackSet = new Set(snap.stack.map((f) => f.id));

    for (const e of edges) {
        const p0 = positions.get(e.from);
        const p1 = positions.get(e.to);
        if (!p0 || !p1) continue;
        const isPruned = snap.foundId !== null && !visitOrderMap.has(e.to) && !stackSet.has(e.to);
        const stroke = isPruned ? PALETTE.border : visitOrderMap.has(e.to) ? PALETTE.teal : PALETTE.borderStrong;
        svg.appendChild(svgEl("line", { x1: p0.x, y1: p0.y, x2: p1.x, y2: p1.y, stroke, "stroke-width": visitOrderMap.has(e.to) ? 2.1 : 1.6, "stroke-dasharray": isPruned ? "4 3" : null }));
    }

    for (const [id, pos] of positions.entries()) {
        const isFound = snap.foundId === id;
        const isActive = snap.activeId === id;
        const visitRank = visitOrderMap.get(id) || null;
        const isStacked = stackSet.has(id);
        const isPruned = snap.foundId !== null && !visitRank && !isFound;

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.6;
        let glow = null;

        if (isFound) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.5;
            glow = PALETTE.emeraldGlow;
        } else if (isActive) {
            const t = TONES[snap.activeTone] || TONES.brass;
            fill = t.fill;
            border = t.border;
            fg = t.fg;
            bw = 2.3;
            glow = t.glow;
        } else if (visitRank !== null) {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
        } else if (isStacked) {
            fill = PALETTE.indigoBg;
            border = PALETTE.indigo;
            fg = PALETTE.text;
        } else if (isPruned) {
            border = PALETTE.border;
            fg = PALETTE.textSubtle;
        }

        if (glow) svg.appendChild(svgEl("circle", { cx: pos.x, cy: pos.y, r: radius + 4.5, fill: "none", stroke: glow, "stroke-width": 4 }));
        svg.appendChild(svgEl("circle", { cx: pos.x, cy: pos.y, r: radius, fill, stroke: border, "stroke-width": bw, "stroke-dasharray": isPruned ? "3 2" : null }));

        const vs = String(pos.val);
        svg.appendChild(svgEl("text", { x: pos.x, y: pos.y, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(vs, radius * 1.5, radius >= 20 ? 15 : 12, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, vs));

        if (visitRank !== null) {
            const bx = pos.x + radius * 0.78;
            const by = pos.y - radius * 0.78;
            svg.appendChild(svgEl("circle", { cx: bx, cy: by, r: 9.5, fill: isFound ? PALETTE.emerald : PALETTE.teal, stroke: PALETTE.bg, "stroke-width": 1.6 }));
            svg.appendChild(svgEl("text", { x: bx, y: by, fill: PALETTE.bg, "font-family": FONT_MONO, "font-size": 9, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(visitRank)));
        }
    }

    // Legend
    const legY = treeY + treeH - 18;
    const legend = [
        { color: PALETTE.brass, label: "active" },
        { color: PALETTE.indigo, label: "on stack" },
        { color: PALETTE.teal, label: "visited" },
        { color: PALETTE.emerald, label: "k-th answer" },
    ];
    let lx = treeX + 24;
    for (const item of legend) {
        svg.appendChild(svgEl("circle", { cx: lx, cy: legY, r: 4.2, fill: item.color }));
        svg.appendChild(svgEl("text", { x: lx + 10, y: legY, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10.5, "dominant-baseline": "central" }, item.label));
        lx += item.label.length > 8 ? 104 : 80;
    }

    // Right Card: Registers & Call Stack
    const rx = 636;
    const rw = 252;
    drawCard(svg, rx, treeY, rw, treeH);

    // Registers block
    svg.appendChild(svgEl("text", { x: rx + 18, y: treeY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "STATE"));
    drawCard(svg, rx + 16, treeY + 38, 106, 62, snap.remainingK === 0 ? PALETTE.emerald : PALETTE.brass, 1.4, snap.remainingK === 0 ? PALETTE.emeraldBg : PALETTE.cardInner, 9);
    svg.appendChild(svgEl("text", { x: rx + 69, y: treeY + 54, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" }, "remainingK"));
    svg.appendChild(svgEl("text", { x: rx + 69, y: treeY + 78, fill: snap.remainingK === 0 ? PALETTE.emerald : PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 22, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(snap.remainingK)));

    drawCard(svg, rx + 130, treeY + 38, 106, 62, snap.foundId !== null ? PALETTE.emerald : PALETTE.borderStrong, 1.4, snap.foundId !== null ? PALETTE.emeraldBg : PALETTE.cardInner, 9);
    svg.appendChild(svgEl("text", { x: rx + 183, y: treeY + 54, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" }, "answer"));
    const ansStr = String(snap.answer);
    svg.appendChild(svgEl("text", { x: rx + 183, y: treeY + 78, fill: snap.foundId !== null ? PALETTE.emerald : PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(ansStr, 90, 22, 13, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, ansStr));

    svg.appendChild(svgEl("text", { x: rx + 18, y: treeY + 124, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "CALL STACK"));
    const baseY = treeY + 324;
    const vis = snap.stack.length <= 6 ? snap.stack : snap.stack.slice(snap.stack.length - 6);
    if (vis.length === 0) {
        drawCard(svg, rx + 16, treeY + 210, rw - 32, 42, PALETTE.border, 1.1, PALETTE.cardInner, 8);
        svg.appendChild(svgEl("text", { x: rx + rw / 2, y: treeY + 231, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "middle", "dominant-baseline": "central" }, "stack empty"));
    } else {
        for (let i = 0; i < vis.length; i += 1) {
            const f = vis[i];
            const isTop = i === vis.length - 1;
            const fy = baseY - i * 31;
            const fTone = isTop ? TONES[snap.activeTone] || TONES.brass : TONES.indigo;
            drawCard(svg, rx + 16, fy, rw - 32, 26, isTop ? fTone.border : PALETTE.borderStrong, isTop ? 1.5 : 1.1, isTop ? fTone.fill : PALETTE.cardInner, 7);
            svg.appendChild(svgEl("text", { x: rx + 26, y: fy + 13, fill: isTop ? fTone.fg : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 10.5, "font-weight": 700, "dominant-baseline": "central" }, `inorder(${f.val})`));
            svg.appendChild(svgEl("text", { x: rx + rw - 26, y: fy + 13, fill: isTop ? fTone.fg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "end", "dominant-baseline": "central" }, f.phase));
        }
    }

    // Bottom Card: Sorted Inorder Visit Tape up to slot k
    const botY = 442;
    const isDone = snap.foundId !== null;
    drawCard(svg, 32, botY, W - 64, 78, isDone ? PALETTE.emerald : PALETTE.border, isDone ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: botY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "INORDER VISIT TAPE (STOP AT SLOT #k)"));
    svg.appendChild(svgEl("text", { x: W - 52, y: botY + 20, fill: isDone ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "end", "dominant-baseline": "central" }, snap.actionText));

    const maxSlots = Math.min(snap.initialK, 14);
    const slotGap = 8;
    const slotW = Math.min(54, Math.floor((808 - (maxSlots - 1) * slotGap) / Math.max(1, maxSlots)));
    const startX = 52;
    const sy = botY + 36;
    const sh = 30;
    for (let i = 0; i < maxSlots; i += 1) {
        const isTargetSlot = i === snap.initialK - 1;
        const filled = i < snap.visited.length;
        const sx = startX + i * (slotW + slotGap);
        const fill = filled && isTargetSlot ? PALETTE.emeraldBg : filled ? PALETTE.tealBg : isTargetSlot ? PALETTE.brassBg : PALETTE.cardInner;
        const border = filled && isTargetSlot ? PALETTE.emerald : filled ? PALETTE.teal : isTargetSlot ? PALETTE.brass : PALETTE.borderStrong;
        const fg = filled && isTargetSlot ? PALETTE.emerald : filled ? PALETTE.tealBright : isTargetSlot ? PALETTE.brassBright : PALETTE.textSubtle;
        svg.appendChild(svgEl("rect", { x: sx, y: sy, width: slotW, height: sh, rx: 7, fill, stroke: border, "stroke-width": isTargetSlot ? 1.8 : 1.2 }));
        const lbl = filled ? String(snap.visited[i].val) : `#${i + 1}`;
        svg.appendChild(svgEl("text", { x: sx + slotW / 2, y: sy + sh / 2, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(lbl, slotW - 8, 12.5, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, lbl));
    }
    if (snap.initialK > maxSlots) {
        const msg = isDone ? `... #${snap.initialK} = ${snap.answer}` : `... slot #${snap.initialK}`;
        svg.appendChild(svgEl("text", { x: startX + maxSlots * (slotW + slotGap) + 8, y: sy + sh / 2, fill: isDone ? PALETTE.emerald : PALETTE.brassBright, "font-family": FONT_MONO, "font-size": fitFontSize(msg, Math.max(80, estTextWidth(msg, 12, true) + 4), 11.5, 9, true), "font-weight": 700, "dominant-baseline": "central" }, msg));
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
                    host.appendChild(renderKthBstSvg(snap));
                },
            },
        ],
    };
}

function randomInput() {
    const count = 5 + Math.floor(Math.random() * 5);
    const pool = [];
    while (pool.length < count) {
        const v = 1 + Math.floor(Math.random() * 25);
        if (!pool.includes(v)) pool.push(v);
    }
    pool.sort((a, b) => a - b);

    // Build a balanced BST from the sorted values so level-order stays compact (<= 31 tokens).
    function buildBalanced(lo, hi) {
        if (lo > hi) return null;
        const mid = Math.floor((lo + hi) / 2);
        return {
            val: pool[mid],
            left: buildBalanced(lo, mid - 1),
            right: buildBalanced(mid + 1, hi),
        };
    }
    const root = buildBalanced(0, pool.length - 1);

    const out = [];
    const q = [root];
    while (q.length > 0) {
        const cur = q.shift();
        if (!cur) {
            out.push("null");
            continue;
        }
        out.push(String(cur.val));
        q.push(cur.left, cur.right);
    }
    while (out.length > 1 && out[out.length - 1] === "null") out.pop();
    return { tree: out.join(","), k: 1 + Math.floor(Math.random() * count) };
}

export default {
    id: 230,
    title: "230. Kth Smallest Element in a BST",
    subtitle: "Inorder traversal visits BST nodes in ascending order; stop immediately once `remainingK` reaches `0`.",
    stageOnly: true,
    presets: [
        { name: "Example 1 (k=1)", input: { tree: "3,1,4,null,2", k: 1 } },
        { name: "Example 2 (k=3)", input: { tree: "5,3,6,2,4,null,null,1", k: 3 } },
        { name: "Rightmost (k=7)", input: { tree: "4,2,6,1,3,5,7", k: 7 } },
        { name: "Mid-Left (k=4)", input: { tree: "6,4,8,2,5,7,9,1,3", k: 4 } },
    ],
    fields: [
        {
            key: "tree",
            label: "root (valid BST level-order)",
            type: "text",
            placeholder: "5,3,6,2,4,null,null,1",
        },
        {
            key: "k",
            label: "k (1-indexed)",
            type: "number",
            placeholder: "3",
        },
    ],
    code: [
        "void inorder(TreeNode* root, int& remainingK, int& answer) {",
        "    if (!root) return;",
        "    inorder(root->left, remainingK, answer);",
        "    if (remainingK == 0) return;",
        "    answer = root->val;",
        "    --remainingK;",
        "    if (remainingK == 0) return;",
        "    inorder(root->right, remainingK, answer);",
        "}",
        "int kthSmallest(TreeNode* root, int k) {",
        "    int answer = 0;",
        "    inorder(root, k, answer);",
        "    return answer;",
        "}",
    ],
    randomInput,
    trace(input) {
        const { root, count } = parseBst(input?.tree ?? "");
        const k = input?.k;
        if (!Number.isInteger(k) || k < 1 || k > count) {
            throw new Error(`k must be an integer between 1 and ${count}.`);
        }

        const steps = [];
        const stack = [];
        const visited = [];
        let remainingK = k;
        let answer = 0;
        let foundId = null;

        steps.push(
            makeStep(`Start kthSmallest(root, k = ${k})`, `Perform inorder traversal (left -> root -> right) until remainingK reaches 0.`, {
                root, initialK: k, remainingK, answer, foundId: null,
                stack: [], visited: [], activeId: root.id, activeTone: "brass",
                badgeText: "READY", badgeTone: "neutral", badgeIcon: null,
                actionText: `Need ${k} sorted visit${k === 1 ? "" : "s"}`,
            })
        );

        let truncated = false;
        const MAX_STEPS = 175;
        function push(title, note, obj) {
            if (steps.length < MAX_STEPS) steps.push(makeStep(title, note, obj));
            else truncated = true;
        }

        function inorder(node) {
            if (!node) return;
            stack.push({ id: node.id, val: node.val, phase: "-> L" });
            push(`Enter inorder(${node.val})`, node.left ? `Recurse left to ${node.left.val}.` : `No left child; ready to visit ${node.val}.`, {
                root, initialK: k, remainingK, answer, foundId,
                stack: stack.map((f) => ({ ...f })), visited: [...visited],
                activeId: node.id, activeTone: "indigo",
                badgeText: "DESCEND L", badgeTone: "indigo", badgeIcon: "left",
                actionText: node.left ? `inorder(${node.left.val})` : `left is null`,
            });

            inorder(node.left);

            if (remainingK === 0) {
                stack[stack.length - 1].phase = "prune";
                push(`Prune node ${node.val} (remainingK == 0)`, `Answer ${answer} already found; unwind immediately without visiting ${node.val} or its right subtree.`, {
                    root, initialK: k, remainingK, answer, foundId,
                    stack: stack.map((f) => ({ ...f })), visited: [...visited],
                    activeId: node.id, activeTone: "neutral",
                    badgeText: "EARLY EXIT", badgeTone: "emerald", badgeIcon: "check",
                    actionText: `remainingK == 0 -> skip ${node.val}`,
                });
                stack.pop();
                return;
            }

            answer = node.val;
            remainingK -= 1;
            visited.push({ id: node.id, val: node.val });
            stack[stack.length - 1].phase = "visit";

            if (remainingK === 0) {
                foundId = node.id;
                push(`Found #${k}: answer = ${answer}`, `Visited ${node.val}, decremented remainingK to 0! Return early.`, {
                    root, initialK: k, remainingK, answer, foundId,
                    stack: stack.map((f) => ({ ...f })), visited: [...visited],
                    activeId: node.id, activeTone: "emerald",
                    badgeText: "FOUND", badgeTone: "emerald", badgeIcon: "check",
                    actionText: `answer = ${answer}, remainingK = 0!`,
                });
                stack.pop();
                return;
            }

            push(`Visit #${visited.length}: ${node.val} (remainingK = ${remainingK})`, `Update answer = ${answer}, decrement remainingK to ${remainingK}, then explore right subtree.`, {
                root, initialK: k, remainingK, answer, foundId,
                stack: stack.map((f) => ({ ...f })), visited: [...visited],
                activeId: node.id, activeTone: "teal",
                badgeText: `VISIT #${visited.length}`, badgeTone: "teal", badgeIcon: "check",
                actionText: `answer = ${answer}, remainingK = ${remainingK}`,
            });

            if (node.right) {
                stack[stack.length - 1].phase = "-> R";
                inorder(node.right);
            }
            stack.pop();
        }

        inorder(root);

        steps.push(
            makeStep(`Return ${answer}`, `The ${k}-th smallest element in the BST is ${answer}.`, {
                root, initialK: k, remainingK: 0, answer, foundId,
                stack: [], visited: [...visited], activeId: foundId, activeTone: "emerald",
                badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                actionText: `return ${answer}`,
            })
        );

        Object.assign(steps.at(-1), { result: answer, computationComplete: true, playbackTruncated: truncated });
        return steps;
    },
};
