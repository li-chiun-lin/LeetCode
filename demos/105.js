/**
 * Bespoke obsidian atelier SVG visualization for LeetCode #105:
 * Construct Binary Tree from Preorder and Inorder Traversal.
 * Grounded strictly in `0/105. Construct Binary Tree from Preorder and Inorder Traversal.md`:
 *   - map<int, int> inorderIndex;
 *   - int preorderIdx = 0;
 *   - buildSubtree(..., inorderStart, inorderEnd) half-open [inorderStart, inorderEnd)
 *   - if (inorderStart == inorderEnd) return nullptr;
 *   - int rootVal = preorder[preorderIdx++];
 *   - int splitIdx = inorderIndex[rootVal];
 *   - Build leftChild [inorderStart, splitIdx) before rightChild [splitIdx + 1, inorderEnd)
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
    estTextWidth,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function layoutPartialTree(root, areaX, areaY, areaW, areaH) {
    const nodes = [];
    const pos = new Map();
    if (!root) return { nodes, pos };

    let maxDepth = 0;
    function collect(n, depth) {
        if (!n) return;
        maxDepth = Math.max(maxDepth, depth);
        nodes.push({ node: n, depth });
        collect(n.left, depth + 1);
        collect(n.right, depth + 1);
    }
    collect(root, 0);

    let cursor = 0;
    const order = new Map();
    function inorderWalk(n) {
        if (!n) return;
        inorderWalk(n.left);
        order.set(n.id, cursor++);
        inorderWalk(n.right);
    }
    inorderWalk(root);

    const nCount = Math.max(1, nodes.length);
    const levelGap = maxDepth === 0 ? 0 : Math.min(54, Math.floor((areaH - 42) / maxDepth));
    const topY = areaY + (maxDepth === 0 ? areaH / 2 : 28);
    const baseR = nCount <= 7 ? 18 : nCount <= 12 ? 15 : 12;
    const usableW = areaW - 56;

    for (const entry of nodes) {
        const rank = order.get(entry.node.id);
        const cx = nCount === 1 ? areaX + areaW / 2 : areaX + 28 + (rank / (nCount - 1)) * usableW;
        const cy = topY + entry.depth * levelGap;
        pos.set(entry.node.id, { cx, cy, r: baseR });
    }
    return { nodes, pos };
}

function drawArrayStrip(svg, label, arr, x0, y0, width, opts) {
    const n = arr.length;
    const gap = n <= 8 ? 8 : 5;
    const tileW = Math.min(56, Math.floor((width - 110 - (n - 1) * gap) / Math.max(1, n)));
    const tileH = 38;
    const startX = x0 + 96;

    svg.appendChild(svgEl("text", {
        x: x0, y: y0 + tileH / 2, fill: PALETTE.text,
        "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "dominant-baseline": "central",
    }, label));

    for (let i = 0; i < n; i += 1) {
        const tx = startX + i * (tileW + gap);
        const style = opts.styleFor(i, arr[i]);
        if (style.glow) {
            svg.appendChild(svgEl("rect", {
                x: tx - 3, y: y0 - 3, width: tileW + 6, height: tileH + 6,
                rx: 9, fill: "none", stroke: style.glow, "stroke-width": 3,
            }));
        }
        drawCard(svg, tx, y0, tileW, tileH, style.border, style.bw || 1.4, style.fill, 7);
        const valStr = String(arr[i]);
        svg.appendChild(svgEl("text", {
            x: tx + tileW / 2, y: y0 + tileH / 2, fill: style.fg,
            "font-family": FONT_MONO, "font-size": fitFontSize(valStr, tileW - 8, 13.5, 8.8, true),
            "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central",
        }, valStr));
        svg.appendChild(svgEl("text", {
            x: tx + tileW / 2, y: y0 + tileH + 11, fill: style.idxColor || PALETTE.textSubtle,
            "font-family": FONT_MONO, "font-size": 9.2, "text-anchor": "middle", "dominant-baseline": "central",
        }, String(i)));

        if (opts.pointerIdx === i && opts.pointerText) {
            drawPill(svg, tx + tileW / 2, y0 - 15, Math.max(46, Math.ceil(estTextWidth(opts.pointerText, 8.8, true) + 12)), 16, opts.pointerText, {
                fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 8.6, strokeWidth: 1,
            });
        }
    }

    // Active range bracket for inorder half-open [is, ie)
    if (opts.range && opts.range[0] < opts.range[1]) {
        const [is, ie] = opts.range;
        const bx0 = startX + is * (tileW + gap) - 3;
        const bx1 = startX + (ie - 1) * (tileW + gap) + tileW + 3;
        svg.appendChild(svgEl("line", {
            x1: bx0, y1: y0 - 8, x2: bx1, y2: y0 - 8,
            stroke: PALETTE.brass, "stroke-width": 2, "stroke-linecap": "round",
        }));
        svg.appendChild(svgEl("line", { x1: bx0, y1: y0 - 8, x2: bx0, y2: y0 - 2, stroke: PALETTE.brass, "stroke-width": 2 }));
        svg.appendChild(svgEl("line", { x1: bx1, y1: y0 - 8, x2: bx1, y2: y0 - 2, stroke: PALETTE.brass, "stroke-width": 2 }));
        const rText = `[${is}, ${ie})`;
        drawPill(svg, (bx0 + bx1) / 2, y0 - 16, Math.max(48, Math.ceil(estTextWidth(rText, 8.8, true) + 14)), 15, rText, {
            fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 8.8, strokeWidth: 1,
        });
    }

    // Vertical split divider at splitIdx
    if (opts.splitIdx !== null && opts.splitIdx !== undefined) {
        const sx = startX + opts.splitIdx * (tileW + gap);
        svg.appendChild(svgEl("rect", {
            x: sx - 2, y: y0 - 2, width: tileW + 4, height: tileH + 4,
            rx: 8, fill: "none", stroke: PALETTE.emerald, "stroke-width": 2,
        }));
    }
}

function renderBuildTreeSvg(snap) {
    const { preorder, inorder } = snap;
    const arrCardY = 58;
    const arrCardH = 192;
    const midY = arrCardY + arrCardH + 12;
    const midH = 266;
    const returnY = midY + midH + 12;
    const totalH = returnY + 62 + 22;

    const svg = createAtelierCanvas(920, totalH, `Construct Binary Tree state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "105. Construct Binary Tree",
        subtitle: "|  Preorder root cursor + inorder [is, ie) split",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Top Card: preorder & inorder arrays
    drawCard(svg, 32, arrCardY, 856, arrCardH);
    drawArrayStrip(svg, "preorder", preorder, 52, arrCardY + 34, 816, {
        pointerIdx: snap.activePreIdx,
        pointerText: snap.activePreIdx !== null ? `ps=${snap.activePreIdx}` : null,
        styleFor(i) {
            if (i === snap.activePreIdx) {
                return { fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, glow: PALETTE.brassGlow, bw: 2.2, idxColor: PALETTE.brassBright };
            }
            if (i < snap.consumedPreCount) {
                return { fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, bw: 1.3, idxColor: PALETTE.emerald };
            }
            return { fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, bw: 1.2 };
        },
    });

    drawArrayStrip(svg, "inorder", inorder, 52, arrCardY + 128, 816, {
        range: snap.activeRange,
        splitIdx: snap.splitIdx,
        styleFor(i) {
            if (snap.splitIdx === i) {
                return { fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, glow: PALETTE.emeraldGlow, bw: 2.2, idxColor: PALETTE.emerald };
            }
            if (snap.activeRange && i >= snap.activeRange[0] && i < snap.activeRange[1]) {
                if (snap.splitIdx !== null && i < snap.splitIdx) {
                    return { fill: PALETTE.indigoBg, border: PALETTE.indigo, fg: PALETTE.indigo, bw: 1.5, idxColor: PALETTE.indigo };
                }
                if (snap.splitIdx !== null && i > snap.splitIdx) {
                    return { fill: PALETTE.tealBg, border: PALETTE.teal, fg: PALETTE.tealBright, bw: 1.5, idxColor: PALETTE.tealBright };
                }
                return { fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.text, bw: 1.4 };
            }
            return { fill: PALETTE.cardInner, border: PALETTE.border, fg: PALETTE.textSubtle, bw: 1.0 };
        },
    });

    // Middle Left Card: Constructed Binary Tree
    drawCard(svg, 32, midY, 472, midH, snap.done ? PALETTE.emerald : PALETTE.border, snap.done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "CONSTRUCTED TREE"));
    drawPill(svg, 434, midY + 18, 98, 20, `${snap.builtCount} / ${preorder.length} nodes`, {
        fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: snap.done ? PALETTE.emerald : PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 10,
    });

    if (!snap.treeRoot) {
        svg.appendChild(svgEl("text", { x: 268, y: midY + midH / 2 + 8, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 13, "text-anchor": "middle", "dominant-baseline": "central" }, "(tree not built yet)"));
    } else {
        const { nodes, pos } = layoutPartialTree(snap.treeRoot, 44, midY + 34, 448, midH - 48);
        for (const { node } of nodes) {
            const p = pos.get(node.id);
            for (const child of [node.left, node.right]) {
                if (!child) continue;
                const c = pos.get(child.id);
                const isNewEdge = snap.newNodeId === child.id;
                svg.appendChild(svgEl("line", {
                    x1: p.cx, y1: p.cy, x2: c.cx, y2: c.cy,
                    stroke: isNewEdge ? PALETTE.emerald : snap.done ? PALETTE.emerald : PALETTE.borderStrong,
                    "stroke-width": isNewEdge ? 2.6 : 1.8, "stroke-linecap": "round",
                }));
            }
        }
        for (const { node } of nodes) {
            const p = pos.get(node.id);
            const isNew = snap.newNodeId === node.id;
            const fill = isNew ? PALETTE.brassBg : snap.done ? PALETTE.emeraldBg : PALETTE.tealBg;
            const border = isNew ? PALETTE.brass : snap.done ? PALETTE.emerald : PALETTE.teal;
            const fg = isNew ? PALETTE.brassBright : snap.done ? PALETTE.emerald : PALETTE.tealBright;
            if (isNew) {
                svg.appendChild(svgEl("circle", { cx: p.cx, cy: p.cy, r: p.r + 4.5, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 4 }));
            }
            svg.appendChild(svgEl("circle", { cx: p.cx, cy: p.cy, r: p.r, fill, stroke: border, "stroke-width": isNew ? 2.4 : 1.8 }));
            const valStr = String(node.val);
            svg.appendChild(svgEl("text", {
                x: p.cx, y: p.cy, fill: fg, "font-family": FONT_MONO,
                "font-size": fitFontSize(valStr, p.r * 1.45, p.r >= 17 ? 12.5 : 9.8, 8, true),
                "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central",
            }, valStr));
        }
    }

    // Middle Right Card: inorderIndex Map + Call Stack
    drawCard(svg, 520, midY, 368, midH);
    svg.appendChild(svgEl("text", { x: 540, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "inorderIndex & STACK"));
    drawPill(svg, 830, midY + 18, 80, 20, `ps = ${snap.consumedPreCount}`, {
        fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 10,
    });

    // Map chips grid
    const chipStartX = 540;
    const chipY0 = midY + 40;
    const chipCols = 3;
    const chipW = 104;
    const chipH = 22;
    const maxMapShown = 9;
    const mapEntries = inorder.map((val, idx) => ({ val, idx }));
    const activeIdxInMap = snap.activeRootVal !== null ? mapEntries.findIndex((e) => e.val === snap.activeRootVal) : -1;
    let sliceStart = 0;
    if (mapEntries.length > maxMapShown && activeIdxInMap >= maxMapShown) {
        sliceStart = Math.min(mapEntries.length - maxMapShown, activeIdxInMap - 4);
    }
    mapEntries.slice(sliceStart, sliceStart + maxMapShown).forEach((entry, k) => {
        const col = k % chipCols;
        const row = Math.floor(k / chipCols);
        const cx = chipStartX + col * (chipW + 8);
        const cy = chipY0 + row * (chipH + 6);
        const isHit = snap.activeRootVal !== null && entry.val === snap.activeRootVal;
        drawCard(svg, cx, cy, chipW, chipH, isHit ? PALETTE.emerald : PALETTE.border, isHit ? 1.6 : 1.0, isHit ? PALETTE.emeraldBg : PALETTE.cardInner, 5);
        svg.appendChild(svgEl("text", {
            x: cx + chipW / 2, y: cy + chipH / 2, fill: isHit ? PALETTE.emerald : PALETTE.textMuted,
            "font-family": FONT_MONO, "font-size": 10, "font-weight": isHit ? 700 : 500,
            "text-anchor": "middle", "dominant-baseline": "central",
        }, `${entry.val} -> ${entry.idx}`));
    });
    if (mapEntries.length > maxMapShown) {
        svg.appendChild(svgEl("text", { x: 704, y: chipY0 + 88, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.2, "text-anchor": "middle", "dominant-baseline": "central" }, `showing ${maxMapShown} of ${mapEntries.length} map entries`));
    }

    // Active Call Stack
    const stHdrY = midY + 140;
    svg.appendChild(svgEl("line", { x1: 540, y1: stHdrY - 10, x2: 868, y2: stHdrY - 10, stroke: PALETTE.border, "stroke-width": 1 }));
    svg.appendChild(svgEl("text", { x: 540, y: stHdrY, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "ACTIVE CALLS"));

    const shownStack = snap.stack.slice(-4).reverse();
    if (shownStack.length === 0) {
        svg.appendChild(svgEl("text", { x: 704, y: stHdrY + 34, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, "(empty stack)"));
    } else {
        shownStack.forEach((f, i) => {
            const ry = stHdrY + 16 + i * 25;
            const isTop = i === 0;
            const t = isTop ? TONES[snap.badgeTone] || TONES.brass : TONES.neutral;
            drawCard(svg, 540, ry, 328, 21, t.border, isTop ? 1.4 : 1, isTop ? t.fill : PALETTE.cardInner, 5);
            svg.appendChild(svgEl("text", {
                x: 550, y: ry + 10.5, fill: isTop ? t.fg : PALETTE.textMuted,
                "font-family": FONT_MONO, "font-size": fitFontSize(f, 308, 9.8, 8.2, true),
                "font-weight": isTop ? 700 : 500, "dominant-baseline": "central",
            }, f));
        });
    }

    // Bottom Return Card
    const retCy = returnY + 31;
    drawCard(svg, 32, returnY, 856, 62, snap.done ? PALETTE.emerald : PALETTE.border, snap.done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    drawPill(svg, 300, retCy, Math.max(150, Math.min(310, Math.ceil(estTextWidth(snap.statusPill, 11.5, true) + 28))), 32, snap.statusPill, {
        fill: snap.done ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: snap.done ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.done ? PALETTE.emerald : PALETTE.textMuted,
        fontFamily: FONT_MONO, fontSize: 11.5,
    });
    if (snap.done) {
        drawVectorIcon(svg, 860, retCy, "check", PALETTE.emerald, 1.0);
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
                    host.appendChild(renderBuildTreeSvg(snap));
                },
            },
        ],
    };
}

function cloneTree(node) {
    if (!node) return null;
    return { id: node.id, val: node.val, left: cloneTree(node.left), right: cloneTree(node.right) };
}

function buildRandomInput() {
    const n = 4 + Math.floor(Math.random() * 6);
    const pool = [];
    while (pool.length < n) {
        const candidate = 1 + Math.floor(Math.random() * 25);
        if (!pool.includes(candidate)) pool.push(candidate);
    }
    const nodes = pool.map((v) => ({ val: v, left: null, right: null }));
    for (let i = 1; i < n; i += 1) {
        const candidates = nodes.slice(0, i).filter((p) => !p.left || !p.right);
        const parent = candidates[Math.floor(Math.random() * candidates.length)];
        if (!parent.left && (!parent.right || Math.random() < 0.5)) {
            parent.left = nodes[i];
        } else {
            parent.right = nodes[i];
        }
    }
    const preorder = [];
    const inorder = [];
    function pre(node) {
        if (!node) return;
        preorder.push(node.val);
        pre(node.left);
        pre(node.right);
    }
    function ino(node) {
        if (!node) return;
        ino(node.left);
        inorder.push(node.val);
        ino(node.right);
    }
    pre(nodes[0]);
    ino(nodes[0]);
    return { preorder, inorder };
}

export default {
    id: 105,
    title: "105. Construct Binary Tree — Preorder & Inorder",
    subtitle: "Advances `preorderIdx` to pick each subtree root and splits half-open `inorder[inorderStart, inorderEnd)` using `inorderIndex`.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { preorder: [3, 9, 20, 15, 7], inorder: [9, 3, 15, 20, 7] } },
        { name: "Balanced 7 nodes", input: { preorder: [4, 2, 1, 3, 6, 5, 7], inorder: [1, 2, 3, 4, 5, 6, 7] } },
        { name: "Left-skewed", input: { preorder: [4, 3, 2, 1], inorder: [1, 2, 3, 4] } },
        { name: "Single node", input: { preorder: [-1], inorder: [-1] } },
    ],
    fields: [
        { key: "preorder", label: "preorder (comma-separated unique ints)", type: "array", placeholder: "3, 9, 20, 15, 7" },
        { key: "inorder", label: "inorder (comma-separated unique ints)", type: "array", placeholder: "9, 3, 15, 20, 7" },
    ],
    code: [
        "TreeNode* buildSubtree(preorder, inorderIndex, preorderIdx, inorderStart, inorderEnd) {",
        "    if (inorderStart == inorderEnd) return nullptr;",
        "    int rootVal = preorder[preorderIdx++];",
        "    int splitIdx = inorderIndex[rootVal];",
        "    TreeNode* leftChild  = buildSubtree(..., inorderStart, splitIdx);",
        "    TreeNode* rightChild = buildSubtree(..., splitIdx + 1, inorderEnd);",
        "    return new TreeNode(rootVal, leftChild, rightChild);",
        "}",
        "TreeNode* buildTree(vector<int>& preorder, vector<int>& inorder) {",
        "    map<int, int> inorderIndex;",
        "    for (int i = 0; i < inorder.size(); ++i) inorderIndex[inorder[i]] = i;",
        "    int preorderIdx = 0;",
        "    return buildSubtree(preorder, inorderIndex, preorderIdx, 0, preorder.size());",
        "}",
    ],
    randomInput() {
        return buildRandomInput();
    },
    trace(input) {
        const preorder = input?.preorder;
        const inorder = input?.inorder;

        if (!Array.isArray(preorder) || !Array.isArray(inorder) || preorder.length === 0) {
            throw new Error("preorder and inorder must be non-empty integer arrays.");
        }
        if (preorder.length !== inorder.length) {
            throw new Error("preorder and inorder must have the same length.");
        }
        if (preorder.length > 15) {
            throw new Error("Please use at most 15 nodes for clear tree visualization.");
        }
        if (!preorder.every(Number.isInteger) || !inorder.every(Number.isInteger)) {
            throw new Error("All values in preorder and inorder must be integers.");
        }
        const inSet = new Set(inorder);
        const preSet = new Set(preorder);
        if (inSet.size !== inorder.length || preSet.size !== preorder.length) {
            throw new Error("preorder and inorder must contain unique values.");
        }
        if (!preorder.every((v) => inSet.has(v))) {
            throw new Error("preorder and inorder must contain the exact same values.");
        }

        const inorderIndex = new Map();
        inorder.forEach((v, idx) => inorderIndex.set(v, idx));

        const steps = [];
        let playbackTruncated = false;
        const MAX_STEPS = 170;
        const stack = [];
        let preorderIdx = 0;
        let nextId = 1;
        let builtCount = 0;
        let treeRoot = null;

        const attachRef = (parentNode, side, childNode) => {
            if (!parentNode) treeRoot = childNode;
            else parentNode[side] = childNode;
        };

        const pushStep = (title, note, activeLine, overrides) => {
            if (steps.length >= MAX_STEPS) {
                playbackTruncated = true;
                return;
            }
            steps.push(
                makeStep(title, note, activeLine, {
                    preorder, inorder,
                    treeRoot: cloneTree(treeRoot),
                    builtCount,
                    consumedPreCount: preorderIdx,
                    activePreIdx: null,
                    activeRange: null,
                    splitIdx: null,
                    activeRootVal: null,
                    newNodeId: null,
                    stack: [...stack],
                    badgeText: "READY", badgeTone: "neutral", badgeIcon: null,
                    statusPill: "building...",
                    done: false,
                    footerRight: "O(n log n) time  |  O(n) space",
                    ...overrides,
                })
            );
        };

        pushStep(
            "Build inorderIndex map",
            `Indexed ${inorder.length} unique values in inorderIndex; start with preorderIdx = 0.`,
            10,
            {
                badgeText: "MAP READY", badgeTone: "teal", badgeIcon: "check",
                statusPill: `inorderIndex size = ${inorder.length}`,
            }
        );

        function buildSubtree(inorderStart, inorderEnd, parentNode, side) {
            stack.push(`build([${inorderStart}, ${inorderEnd}))`);

            if (inorderStart === inorderEnd) {
                pushStep(
                    `Empty range [${inorderStart}, ${inorderEnd}) -> nullptr`,
                    "inorderStart == inorderEnd, so return nullptr for this branch.",
                    1,
                    {
                        badgeText: "EMPTY SLICE", badgeTone: "neutral", badgeIcon: null,
                        activeRange: [inorderStart, inorderEnd],
                        statusPill: `${side || "root"} = nullptr`,
                    }
                );
                stack.pop();
                return null;
            }

            const curPre = preorderIdx;
            const rootVal = preorder[preorderIdx++];
            const splitIdx = inorderIndex.get(rootVal);
            if (splitIdx < inorderStart || splitIdx >= inorderEnd) {
                throw new Error(`Invalid preorder/inorder pair: value ${rootVal} is outside range [${inorderStart}, ${inorderEnd}).`);
            }

            const node = { id: nextId++, val: rootVal, left: null, right: null };
            attachRef(parentNode, side, node);
            builtCount += 1;

            pushStep(
                `Pick rootVal = ${rootVal} (splitIdx = ${splitIdx})`,
                `preorder[${curPre}] = ${rootVal} splits [${inorderStart}, ${inorderEnd}) into left [${inorderStart}, ${splitIdx}) and right [${splitIdx + 1}, ${inorderEnd}).`,
                3,
                {
                    badgeText: `ROOT ${rootVal}`, badgeTone: "brass", badgeIcon: "down",
                    activePreIdx: curPre,
                    activeRange: [inorderStart, inorderEnd],
                    splitIdx,
                    activeRootVal: rootVal,
                    newNodeId: node.id,
                    statusPill: `new TreeNode(${rootVal})`,
                }
            );

            buildSubtree(inorderStart, splitIdx, node, "left");
            buildSubtree(splitIdx + 1, inorderEnd, node, "right");

            stack.pop();
            return node;
        }

        buildSubtree(0, preorder.length, null, null);

        pushStep(
            `Done — built all ${builtCount} node(s)`,
            "preorderIdx exhausted and all inorder slices completed; return tree root.",
            12,
            {
                badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                statusPill: `root = ${treeRoot ? treeRoot.val : "nullptr"}`,
                done: true,
                footerRight: `${builtCount} nodes constructed`,
            }
        );

        const result = [];
        const queue = [treeRoot];
        for (const node of queue) {
            result.push(node?.val ?? null);
            if (node) queue.push(node.left, node.right);
        }
        while (result.at(-1) === null) result.pop();
        Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated });
        return steps;
    },
};
