/**
 * Interactive atelier SVG visualization for LeetCode #337: House Robber III.
 * Grounded strictly in `0/337. House Robber III.md`:
 *   - maxMoney(node, canRob, memo) with map<pair<TreeNode*, bool>, int> memo
 *   - if (!node) return 0;
 *   - if (memo[{node, canRob}]) return memo[{node, canRob}];
 *   - takeThis = canRob ? node->val + maxMoney(left, false) + maxMoney(right, false) : 0;
 *   - skipThis = maxMoney(left, true) + maxMoney(right, true);
 *   - memo[{node, canRob}] = max(takeThis, skipThis);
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

const MAX_NODES = 15;
const MAX_STEPS = 175;

function parseTree(raw) {
    if (typeof raw !== "string") {
        throw new Error("tree must be a comma-separated level-order list (e.g. 3, 2, 3, null, 3, null, 1).");
    }
    const tokens = raw.split(",").map((s) => s.trim()).filter((s) => s.length > 0);
    if (tokens.length === 0) {
        throw new Error("Enter at least 1 house value (e.g. 3, 2, 3, null, 3, null, 1).");
    }
    if (tokens[0].toLowerCase() === "null") {
        throw new Error("Root cannot be null for non-empty tree visualization.");
    }

    const parseVal = (tok) => {
        if (tok.toLowerCase() === "null") return null;
        const v = Number(tok);
        if (!Number.isInteger(v) || v < 0 || v > 999) {
            throw new Error(`Invalid node value "${tok}" (use non-negative integers 0..999 or null).`);
        }
        return v;
    };

    const nodes = [];
    const rootVal = parseVal(tokens[0]);
    const root = { id: 0, val: rootVal, left: null, right: null };
    nodes.push(root);
    const queue = [root];
    let idx = 1;

    while (queue.length > 0 && idx < tokens.length) {
        const cur = queue.shift();
        const lv = parseVal(tokens[idx++]);
        if (lv !== null) {
            if (nodes.length >= MAX_NODES) throw new Error(`Please enter at most ${MAX_NODES} non-null nodes.`);
            const leftNode = { id: nodes.length, val: lv, left: null, right: null };
            cur.left = leftNode;
            nodes.push(leftNode);
            queue.push(leftNode);
        }
        if (idx < tokens.length) {
            const rv = parseVal(tokens[idx++]);
            if (rv !== null) {
                if (nodes.length >= MAX_NODES) throw new Error(`Please enter at most ${MAX_NODES} non-null nodes.`);
                const rightNode = { id: nodes.length, val: rv, left: null, right: null };
                cur.right = rightNode;
                nodes.push(rightNode);
                queue.push(rightNode);
            }
        }
    }

    return { root, nodes };
}

function layoutBinaryTree(root, boxX, boxY, boxW, boxH) {
    const pos = new Map();
    const edges = [];
    let maxDepth = 0;
    let inOrderIdx = 0;
    const rawX = new Map();
    const depths = new Map();

    function dfs(node, depth) {
        if (!node) return;
        if (depth > maxDepth) maxDepth = depth;
        dfs(node.left, depth + 1);
        rawX.set(node.id, inOrderIdx);
        depths.set(node.id, depth);
        inOrderIdx += 1;
        dfs(node.right, depth + 1);
        if (node.left) edges.push({ from: node.id, to: node.left.id });
        if (node.right) edges.push({ from: node.id, to: node.right.id });
    }

    dfs(root, 0);
    const total = Math.max(1, inOrderIdx);
    const padX = 36;
    const padTop = 36;
    const padBot = 46;
    const usableW = Math.max(100, boxW - padX * 2);
    const usableH = Math.max(100, boxH - padTop - padBot);

    for (const [id, ix] of rawX.entries()) {
        const d = depths.get(id);
        const nx = total === 1 ? 0.5 : ix / (total - 1);
        const ny = maxDepth === 0 ? 0.35 : d / maxDepth;
        pos.set(id, {
            x: boxX + padX + nx * usableW,
            y: boxY + padTop + ny * usableH,
        });
    }

    const r = Math.max(16, Math.min(24, Math.floor(Math.min(usableW / (total * 2.15 + 1), usableH / ((maxDepth + 1) * 2.5)))));
    return { pos, edges, radius: r };
}

function selectMemoWindow(entries, activeKey) {
    const MAX_ROWS = 6;
    if (entries.length <= MAX_ROWS) {
        return { rows: entries, hidden: 0 };
    }
    const idx = activeKey ? entries.findIndex((e) => e.key === activeKey) : -1;
    let start = Math.max(0, entries.length - MAX_ROWS);
    if (idx !== -1 && idx < start) {
        start = Math.max(0, idx - Math.floor(MAX_ROWS / 2));
    }
    const rows = entries.slice(start, start + MAX_ROWS);
    return { rows, hidden: entries.length - rows.length };
}

function renderSvg(snap) {
    const W = 920;
    const H = 528;
    const svg = createAtelierCanvas(W, H, `House Robber III state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "337. House Robber III",
        subtitle: "|  Tree DP with (node, canRob) memo",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    const midY = 58;
    const midH = 368;

    // 1. Left Card: Binary Tree
    const treeX = 32;
    const treeW = 540;
    drawCard(svg, treeX, midY, treeW, midH);
    svg.appendChild(
        svgEl("text", { x: treeX + 20, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "NEIGHBORHOOD TREE")
    );
    svg.appendChild(
        svgEl("text", { x: treeX + treeW - 18, y: midY + 18, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.2, "text-anchor": "end", "dominant-baseline": "central" }, "T = canRob   F = blocked")
    );

    const layout = layoutBinaryTree(snap.root, treeX + 10, midY + 36, treeW - 20, midH - 52);
    const chosenSet = new Set(snap.chosenIds || []);

    // Draw edges
    for (const e of layout.edges) {
        const p0 = layout.pos.get(e.from);
        const p1 = layout.pos.get(e.to);
        const isBlockedEdge = snap.blockChildrenOf === e.from;
        const isActiveEdge = snap.activeNodeId === e.from && snap.highlightMode === "compare";
        svg.appendChild(
            svgEl("line", {
                x1: p0.x,
                y1: p0.y,
                x2: p1.x,
                y2: p1.y,
                stroke: isBlockedEdge ? PALETTE.crimson : isActiveEdge ? PALETTE.teal : PALETTE.borderStrong,
                "stroke-width": isBlockedEdge || isActiveEdge ? 2.2 : 1.5,
                "stroke-dasharray": isBlockedEdge ? "5 4" : null,
            })
        );
    }

    // Draw nodes
    const r = layout.radius;
    for (const node of snap.nodes) {
        const p = layout.pos.get(node.id);
        const isActive = snap.activeNodeId === node.id;
        const isChosen = snap.phase === "done" && chosenSet.has(node.id);
        const memoT = snap.memoMap[`${node.id}:T`];
        const memoF = snap.memoMap[`${node.id}:F`];

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.4;

        if (isChosen) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.3;
        } else if (isActive) {
            const tone = snap.highlightMode === "hit" ? TONES.emerald : snap.activeCanRob ? TONES.brass : TONES.indigo;
            fill = tone.fill;
            border = tone.border;
            fg = tone.fg;
            bw = 2.3;
        } else if (memoT !== undefined && memoF !== undefined) {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
        }

        if (isActive || isChosen) {
            svg.appendChild(
                svgEl("circle", {
                    cx: p.x,
                    cy: p.y,
                    r: r + 4.5,
                    fill: "none",
                    stroke: isChosen ? PALETTE.emeraldGlow : snap.highlightMode === "hit" ? PALETTE.emeraldGlow : snap.activeCanRob ? PALETTE.brassGlow : PALETTE.indigoGlow,
                    "stroke-width": 4,
                })
            );
        }

        svg.appendChild(svgEl("circle", { cx: p.x, cy: p.y, r, fill, stroke: border, "stroke-width": bw }));

        const valStr = String(node.val);
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: p.x,
                    y: p.y,
                    fill: fg,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(valStr, r * 1.5, r <= 18 ? 12 : 14.5, 9, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                valStr
            )
        );

        // Node id micro-label above
        svg.appendChild(
            svgEl("text", { x: p.x, y: p.y - r - 8, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 8.4, "text-anchor": "middle", "dominant-baseline": "central" }, `#${node.id}`)
        );

        // Memo micro-badge below
        if (memoT !== undefined || memoF !== undefined) {
            const parts = [];
            if (memoT !== undefined) parts.push(`T:${memoT}`);
            if (memoF !== undefined) parts.push(`F:${memoF}`);
            const badge = parts.join(" ");
            svg.appendChild(
                svgEl("text", { x: p.x, y: p.y + r + 10, fill: isChosen ? PALETTE.emerald : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(badge, 76, 8.6, 7.2, true), "text-anchor": "middle", "dominant-baseline": "central" }, badge)
            );
        }
    }

    // 2. Right Card: State & Memo
    const rX = 588;
    const rW = 300;
    const rBorder = snap.highlightMode === "hit" ? PALETTE.emerald : snap.phase === "done" ? PALETTE.emerald : snap.activeCanRob === false ? PALETTE.indigo : snap.activeNodeId !== null ? PALETTE.brass : PALETTE.border;
    drawCard(svg, rX, midY, rW, midH, rBorder, snap.phase === "done" || snap.highlightMode === "hit" ? 1.8 : 1.4);

    svg.appendChild(
        svgEl("text", { x: rX + 18, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "DP TRANSITION & MEMO")
    );

    // Call card
    const callY = midY + 38;
    drawCard(svg, rX + 16, callY, rW - 32, 42, PALETTE.border, 1.2, PALETTE.cardInner, 8);
    svg.appendChild(
        svgEl(
            "text",
            { x: rX + rW / 2, y: callY + 21, fill: snap.activeNodeId !== null ? (snap.activeCanRob ? PALETTE.brassBright : PALETTE.indigo) : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(snap.callLabel, rW - 48, 12.2, 9.2, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" },
            snap.callLabel
        )
    );

    // takeThis vs skipThis cards
    const optY = midY + 90;
    const optW = 128;
    const takeWon = snap.decision === "take";
    const skipWon = snap.decision === "skip";
    drawCard(svg, rX + 16, optY, optW, 46, takeWon ? PALETTE.emerald : snap.activeCanRob ? PALETTE.brass : PALETTE.border, takeWon ? 1.8 : 1.2, takeWon ? PALETTE.emeraldBg : PALETTE.cardInner, 8);
    drawCard(svg, rX + rW - 16 - optW, optY, optW, 46, skipWon ? PALETTE.teal : PALETTE.borderStrong, skipWon ? 1.8 : 1.2, skipWon ? PALETTE.tealBg : PALETTE.cardInner, 8);

    svg.appendChild(svgEl("text", { x: rX + 16 + optW / 2, y: optY + 14, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, "takeThis"));
    svg.appendChild(svgEl("text", { x: rX + 16 + optW / 2, y: optY + 32, fill: takeWon ? PALETTE.emerald : snap.activeCanRob ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.takeVal));

    svg.appendChild(svgEl("text", { x: rX + rW - 16 - optW / 2, y: optY + 14, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, "skipThis"));
    svg.appendChild(svgEl("text", { x: rX + rW - 16 - optW / 2, y: optY + 32, fill: skipWon ? PALETTE.tealBright : PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.skipVal));

    // Memo window
    svg.appendChild(
        svgEl("text", { x: rX + 18, y: midY + 156, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, `memo (${snap.memoEntries.length})`)
    );

    const win = selectMemoWindow(snap.memoEntries, snap.memoHighlightKey);
    const slotY0 = midY + 170;
    const slotH = 26;
    const slotGap = 5;

    if (win.rows.length === 0) {
        drawCard(svg, rX + 16, slotY0, rW - 32, slotH, PALETTE.border, 1, PALETTE.cardInner, 6);
        svg.appendChild(svgEl("text", { x: rX + rW / 2, y: slotY0 + slotH / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, "empty memo"));
    } else {
        win.rows.forEach((entry, i) => {
            const sy = slotY0 + i * (slotH + slotGap);
            const isHi = snap.memoHighlightKey === entry.key;
            const hiColor = snap.highlightMode === "hit" ? PALETTE.emerald : PALETTE.teal;
            const hiBg = snap.highlightMode === "hit" ? PALETTE.emeraldBg : PALETTE.tealBg;
            drawCard(svg, rX + 16, sy, rW - 32, slotH, isHi ? hiColor : PALETTE.border, isHi ? 1.5 : 1, isHi ? hiBg : PALETTE.cardInner, 6);
            svg.appendChild(svgEl("text", { x: rX + 26, y: sy + slotH / 2, fill: isHi ? hiColor : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 10.8, "font-weight": 600, "dominant-baseline": "central" }, entry.label));
            svg.appendChild(svgEl("text", { x: rX + rW - 26, y: sy + slotH / 2, fill: isHi ? hiColor : PALETTE.text, "font-family": FONT_MONO, "font-size": 11.5, "font-weight": 700, "text-anchor": "end", "dominant-baseline": "central" }, String(entry.val)));
        });
        if (win.hidden > 0) {
            svg.appendChild(svgEl("text", { x: rX + rW / 2, y: slotY0 + win.rows.length * (slotH + slotGap) + 7, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.2, "text-anchor": "middle", "dominant-baseline": "central" }, `... +${win.hidden} cached states`));
        }
    }

    // 3. Bottom Card: Return summary
    const retY = 438;
    const retH = 66;
    drawCard(svg, 32, retY, 856, retH, snap.phase === "done" ? PALETTE.emerald : PALETTE.border, snap.phase === "done" ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retY + retH / 2, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 118, y: retY + retH / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "dominant-baseline": "central" }, "rob(root)"));

    drawPill(svg, 286, retY + retH / 2, 126, 34, snap.phase === "done" ? String(snap.answer) : "?", {
        fill: snap.phase === "done" ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: snap.phase === "done" ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.phase === "done" ? PALETTE.emerald : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 17,
        icon: snap.phase === "done" ? "check" : null,
    });

    svg.appendChild(
        svgEl("text", { x: 866, y: retY + retH / 2, fill: snap.phase === "done" ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(snap.footerRight, 480, 11.4, 9, true), "text-anchor": "end", "dominant-baseline": "central" }, snap.footerRight)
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
                    host.appendChild(renderSvg(snap));
                },
            },
        ],
    };
}

function recoverChosen(node, canRob, memoObj, out) {
    if (!node) return;
    const takeVal = canRob
        ? node.val + (node.left ? memoObj[`${node.left.id}:F`] || 0 : 0) + (node.right ? memoObj[`${node.right.id}:F`] || 0 : 0)
        : 0;
    const skipVal = (node.left ? memoObj[`${node.left.id}:T`] || 0 : 0) + (node.right ? memoObj[`${node.right.id}:T`] || 0 : 0);
    if (canRob && takeVal >= skipVal && node.val > 0) {
        out.push(node.id);
        recoverChosen(node.left, false, memoObj, out);
        recoverChosen(node.right, false, memoObj, out);
    } else {
        recoverChosen(node.left, true, memoObj, out);
        recoverChosen(node.right, true, memoObj, out);
    }
}

export default {
    id: 337,
    title: "337. House Robber III — Tree DP + Memo",
    subtitle: "Top-down DP on `(node, canRob)` storing the best loot when a house may or may not be robbed.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { tree: "3, 2, 3, null, 3, null, 1" } },
        { name: "Example 2", input: { tree: "3, 4, 5, 1, 3, null, 1" } },
        { name: "Skip Middle", input: { tree: "4, 1, null, 2, null, 3" } },
        { name: "Single House", input: { tree: "9" } },
    ],
    fields: [
        {
            key: "tree",
            label: "tree (level-order integers or null)",
            type: "text",
            placeholder: "3, 2, 3, null, 3, null, 1",
        },
    ],
    code: [
        "int maxMoney(TreeNode* node, bool canRob, map<pair<TreeNode*, bool>, int>& memo) {",
        "    if (!node)",
        "        return 0;",
        "",
        "    if (memo[make_pair(node, canRob)])",
        "        return memo[{node, canRob}];",
        "",
        "    int takeThis = 0;",
        "    if (canRob) {",
        "        takeThis = node->val",
        "                 + maxMoney(node->left, false, memo)",
        "                 + maxMoney(node->right, false, memo);",
        "    }",
        "",
        "    int skipThis = maxMoney(node->left, true, memo)",
        "                 + maxMoney(node->right, true, memo);",
        "",
        "    memo[{node, canRob}] = max(takeThis, skipThis);",
        "    return memo[{node, canRob}];",
        "}",
        "",
        "int rob(TreeNode* root) {",
        "    map<pair<TreeNode*, bool>, int> memo;",
        "    return maxMoney(root, true, memo);",
        "}",
    ],
    randomInput() {
        const targetCount = 4 + Math.floor(Math.random() * 5); // 4..8 nodes
        const arr = [1 + Math.floor(Math.random() * 9)];
        let created = 1;
        let slot = 0;
        while (created < targetCount && slot < arr.length) {
            if (arr[slot] === null) {
                slot += 1;
                continue;
            }
            for (let side = 0; side < 2; side += 1) {
                if (created < targetCount && Math.random() < 0.72) {
                    arr.push(1 + Math.floor(Math.random() * 9));
                    created += 1;
                } else {
                    arr.push(null);
                }
            }
            slot += 1;
        }
        while (arr.length > 1 && arr[arr.length - 1] === null) arr.pop();
        return { tree: arr.map((v) => (v === null ? "null" : String(v))).join(", ") };
    },
    trace(input) {
        const { root, nodes } = parseTree(input?.tree);
        const memo = new Map();
        const memoEntries = [];
        const steps = [];
        let playbackTruncated = false;

        const snapshotMemo = () => {
            const obj = {};
            for (const [k, v] of memo.entries()) obj[k] = v;
            return obj;
        };

        const pushStep = (title, note, extra) => {
            if (steps.length >= MAX_STEPS - 1 && extra.phase !== "done") {
                playbackTruncated = true;
                return;
            }
            steps.push(
                makeStep(title, note, {
                    root,
                    nodes,
                    memoMap: snapshotMemo(),
                    memoEntries: memoEntries.map((e) => ({ ...e })),
                    ...extra,
                })
            );
        };

        pushStep(
            "Start at maxMoney(root, true)",
            "Evaluate every `(node, canRob)` state with memoization so no two adjacent houses are robbed.",
            {
                badgeText: "READY", badgeTone: "neutral", badgeIcon: null,
                phase: "run", activeNodeId: null, activeCanRob: true, highlightMode: "idle",
                blockChildrenOf: null, callLabel: `maxMoney(#0:${root.val}, true)`,
                takeVal: "-", skipVal: "-", decision: null,
                memoHighlightKey: null, chosenIds: [], answer: 0,
                footerRight: `${nodes.length} houses  |  O(n log n) time  |  O(n) space`,
            }
        );

        function maxMoney(node, canRob, depth) {
            if (!node) return 0;
            const key = `${node.id}:${canRob ? "T" : "F"}`;
            const label = `(#${node.id}:${node.val}, ${canRob ? "T" : "F"})`;

            if (memo.get(key)) {
                const cached = memo.get(key);
                pushStep(
                    `Memo hit ${label} -> ${cached}`,
                    `Reuse stored value \`memo[{#${node.id}, ${canRob}}]\` = ${cached}.`,
                    {
                        badgeText: "MEMO HIT", badgeTone: "emerald", badgeIcon: "check",
                        phase: "run", activeNodeId: node.id, activeCanRob: canRob, highlightMode: "hit",
                        blockChildrenOf: null, callLabel: `maxMoney(#${node.id}:${node.val}, ${canRob})`,
                        takeVal: "-", skipVal: "-", decision: null,
                        memoHighlightKey: key, chosenIds: [], answer: 0,
                        footerRight: `depth ${depth}  |  reused cached value`,
                    }
                );
                return cached;
            }

            let takeThis = 0;
            if (canRob) {
                takeThis = node.val + maxMoney(node.left, false, depth + 1) + maxMoney(node.right, false, depth + 1);
            }
            const skipThis = maxMoney(node.left, true, depth + 1) + maxMoney(node.right, true, depth + 1);
            const best = Math.max(takeThis, skipThis);

            const decision = canRob && takeThis >= skipThis ? "take" : "skip";
            memo.set(key, best);
            const existing = memoEntries.find((e) => e.key === key);
            if (existing) existing.val = best;
            else memoEntries.push({ key, label, val: best });

            pushStep(
                `Store ${label} = ${best}`,
                canRob
                    ? `\`takeThis = ${takeThis}\` vs \`skipThis = ${skipThis}\` -> cache \`${best}\`.`
                    : `\`canRob\` is \`false\`; must skip #${node.id} (\`skipThis = ${skipThis}\`).`,
                {
                    badgeText: decision === "take" ? "TAKE" : "SKIP",
                    badgeTone: decision === "take" ? "emerald" : "teal",
                    badgeIcon: decision === "take" ? "check" : "right",
                    phase: "run", activeNodeId: node.id, activeCanRob: canRob, highlightMode: "compare",
                    blockChildrenOf: decision === "take" ? node.id : null,
                    callLabel: `maxMoney(#${node.id}:${node.val}, ${canRob})`,
                    takeVal: canRob ? String(takeThis) : "blocked",
                    skipVal: String(skipThis),
                    decision,
                    memoHighlightKey: key,
                    chosenIds: [],
                    answer: 0,
                    footerRight: `memo size: ${memoEntries.length}  |  depth ${depth}`,
                }
            );

            return best;
        }

        const answer = maxMoney(root, true, 0);
        const chosen = [];
        recoverChosen(root, true, snapshotMemo(), chosen);

        pushStep(
            `Complete: max loot = ${answer}`,
            `Optimal set highlights ${chosen.length} house${chosen.length === 1 ? "" : "s"} (${chosen.map((id) => `#${id}:${nodes[id].val}`).join(", ") || "none"}).`,
            {
                badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                phase: "done", activeNodeId: null, activeCanRob: true, highlightMode: "idle",
                blockChildrenOf: null, callLabel: `return ${answer}`,
                takeVal: "-", skipVal: "-", decision: null,
                memoHighlightKey: `${root.id}:T`,
                chosenIds: chosen,
                answer,
                footerRight: `robbed: ${chosen.map((id) => `#${id}(${nodes[id].val})`).join(" + ") || "none"} = ${answer}`,
            }
        );

        Object.assign(steps[steps.length - 1], { result: answer, computationComplete: true, playbackTruncated });
        return steps;
    },
};
