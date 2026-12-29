/**
 * Bespoke obsidian atelier SVG visualization for LeetCode #100: Same Tree.
 * Grounded strictly in `0/100. Same Tree.md`:
 *   - bool isSameTree(TreeNode* p, TreeNode* q)
 *   - Base cases: (p == NULL && q == NULL) -> true; (p == NULL || q == NULL) -> false
 *   - Recursive order: (p->val == q->val) && isSameTree(p->left, q->left) && isSameTree(p->right, q->right)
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

function parseLevelOrderTree(raw, label) {
    const str = String(raw ?? "").trim();
    if (!str) return { root: null, nodes: [], tokens: [] };
    const tokens = str.split(",").map((t) => t.trim());
    if (tokens.length > 31) {
        throw new Error(`${label}: please enter at most 31 level-order tokens.`);
    }
    const vals = tokens.map((t) => {
        if (t.toLowerCase() === "null" || t === "") return null;
        const num = Number(t);
        if (!Number.isInteger(num)) {
            throw new Error(`${label}: invalid tree value "${t}". Use integers or "null".`);
        }
        return num;
    });
    if (vals[0] === null) return { root: null, nodes: [], tokens: ["null"] };

    let nextId = 0;
    const nodes = [];
    const makeNode = (val, tokenIdx, depth, slot) => {
        const node = { id: nextId++, val, tokenIdx, depth, slot, inorderIdx: 0, left: null, right: null };
        nodes.push(node);
        return node;
    };
    const root = makeNode(vals[0], 0, 0, 0);
    const q = [root];
    let idx = 1;
    while (q.length > 0 && idx < vals.length) {
        const cur = q.shift();
        if (idx < vals.length) {
            if (vals[idx] !== null) {
                cur.left = makeNode(vals[idx], idx, cur.depth + 1, cur.slot * 2);
                q.push(cur.left);
            }
            idx += 1;
        }
        if (idx < vals.length) {
            if (vals[idx] !== null) {
                cur.right = makeNode(vals[idx], idx, cur.depth + 1, cur.slot * 2 + 1);
                q.push(cur.right);
            }
            idx += 1;
        }
    }

    let order = 0;
    const assignInorder = (node) => {
        if (!node) return;
        assignInorder(node.left);
        node.inorderIdx = order;
        order += 1;
        assignInorder(node.right);
    };
    assignInorder(root);

    return { root, nodes, tokens: vals.map((v) => (v === null ? "null" : v)) };
}

function layoutDualTree(root, nodes, areaX, areaY, areaW, areaH, sharedMaxDepth) {
    const pos = new Map();
    const maxD = Math.max(sharedMaxDepth, 0);
    const topPad = 34;
    const botPad = 32;
    const usableH = Math.max(40, areaH - topPad - botPad);
    const levelGap = maxD === 0 ? 0 : Math.min(64, usableH / maxD);
    const topY = maxD === 0 ? areaY + areaH / 2 : areaY + topPad;

    if (!root || nodes.length === 0) {
        return { pos, levelGap, topY, baseR: 20 };
    }

    const n = nodes.length;
    const padX = Math.min(34, Math.max(20, areaW * 0.06));
    const usableW = Math.max(60, areaW - padX * 2);

    const minSpacingX = n <= 1 ? usableW : usableW / (n - 1);
    const maxRByW = n <= 1 ? 22 : Math.max(10, Math.floor((minSpacingX - 6) / 2));
    const maxRByH = maxD === 0 ? 22 : Math.max(10, Math.floor((levelGap - 10) / 2));
    const baseR = Math.max(10, Math.min(20, maxRByW, maxRByH));

    // Prefer exact binary heap slots for shallow trees so left/right lean is unmistakable
    let useSlots = maxD <= 3;
    if (useSlots) {
        const byDepth = new Map();
        for (const node of nodes) {
            const slots = 1 << node.depth;
            const unitW = usableW / slots;
            const cx = areaX + padX + (node.slot + 0.5) * unitW;
            const list = byDepth.get(node.depth) || [];
            list.push(cx);
            byDepth.set(node.depth, list);
        }
        for (const list of byDepth.values()) {
            list.sort((a, b) => a - b);
            for (let i = 1; i < list.length; i += 1) {
                if (list[i] - list[i - 1] < baseR * 2 + 6) {
                    useSlots = false;
                    break;
                }
            }
            if (!useSlots) break;
        }
    }

    for (const node of nodes) {
        let cx;
        if (n === 1) {
            cx = areaX + areaW / 2;
        } else if (useSlots) {
            const slots = 1 << node.depth;
            const unitW = usableW / slots;
            cx = areaX + padX + (node.slot + 0.5) * unitW;
        } else {
            cx = areaX + padX + (node.inorderIdx / (n - 1)) * usableW;
        }
        const cy = maxD === 0 ? areaY + areaH / 2 : topY + node.depth * levelGap;
        pos.set(node.id, { cx, cy, r: baseR });
    }

    return { pos, levelGap, topY, baseR };
}

function getGhostPos(parentNode, side, parentPos, areaX, areaW, areaY, areaH, levelGap) {
    const r = Math.max(10, Math.min(14, parentPos.r - 3));
    const dx = Math.max(22, Math.min(44, (areaW * 0.19) / (1 + parentNode.depth * 0.35)));
    const dy = Math.max(26, Math.min(46, (levelGap || 44) * 0.78));
    const rawX = side === "left" ? parentPos.cx - dx : parentPos.cx + dx;
    const rawY = parentPos.cy + dy;
    const cx = Math.max(areaX + r + 8, Math.min(areaX + areaW - r - 8, rawX));
    const cy = Math.max(areaY + r + 10, Math.min(areaY + areaH - r - 8, rawY));
    return { cx, cy, r };
}

function renderTreeSubCard(svg, opts) {
    const {
        x,
        y,
        w,
        h,
        title,
        ptrName,
        accentColor,
        accentBg,
        root,
        nodes,
        sharedMaxDepth,
        statusMap,
        pathIds,
        activeId,
        pairTone,
        ghost,
        emptyHighlight,
    } = opts;

    const cardOutline = activeId !== -1 && pairTone === "crimson"
        ? PALETTE.crimson
        : activeId !== -1 && pairTone === "emerald"
            ? PALETTE.emerald
            : emptyHighlight === "crimson"
                ? PALETTE.crimson
                : emptyHighlight === "emerald"
                    ? PALETTE.emerald
                    : PALETTE.border;
    drawCard(svg, x, y, w, h, cardOutline, cardOutline === PALETTE.border ? 1.3 : 1.7);

    // Header
    svg.appendChild(
        svgEl(
            "text",
            {
                x: x + 16,
                y: y + 19,
                fill: accentColor,
                "font-family": FONT_UI,
                "font-size": 10.5,
                "font-weight": 700,
                "letter-spacing": "0.06em",
                "dominant-baseline": "central",
            },
            title
        )
    );
    drawPill(svg, x + w - 48, y + 19, 72, 18, `${nodes.length} node${nodes.length === 1 ? "" : "s"}`, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 9.0,
        strokeWidth: 1.0,
    });

    const ix = x + 10;
    const iy = y + 32;
    const iw = w - 20;
    const ih = h - 42;
    drawCard(svg, ix, iy, iw, ih, PALETTE.border, 1.0, PALETTE.cardInner, 9);

    if (!root || nodes.length === 0) {
        const cx = ix + iw / 2;
        const cy = iy + ih / 2 - 4;
        const tone = emptyHighlight === "emerald" ? TONES.emerald : emptyHighlight === "crimson" ? TONES.crimson : TONES.neutral;
        if (emptyHighlight === "emerald" || emptyHighlight === "crimson") {
            svg.appendChild(svgEl("circle", { cx, cy, r: 30, fill: "none", stroke: tone.glow, "stroke-width": 5.5 }));
        }
        svg.appendChild(
            svgEl("circle", {
                cx,
                cy,
                r: 23,
                fill: tone.fill,
                stroke: tone.border,
                "stroke-width": 1.8,
                "stroke-dasharray": "4 3",
            })
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: cx,
                    y: cy,
                    fill: tone.fg,
                    "font-family": FONT_MONO,
                    "font-size": 10.8,
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                "NULL"
            )
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: cx,
                    y: cy + 38,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_UI,
                    "font-size": 10.5,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                "Empty tree"
            )
        );
        return;
    }

    const layout = layoutDualTree(root, nodes, ix, iy, iw, ih, sharedMaxDepth);

    // Draw edges
    for (const node of nodes) {
        const p = layout.pos.get(node.id);
        for (const child of [node.left, node.right]) {
            if (!child) continue;
            const c = layout.pos.get(child.id);
            const childStatus = statusMap.get(child.id);
            const parentStatus = statusMap.get(node.id);
            const onPath = pathIds.has(node.id) && pathIds.has(child.id);
            let stroke = PALETTE.borderStrong;
            let sw = 1.7;
            if (childStatus === "mismatch" && onPath) {
                stroke = PALETTE.crimson;
                sw = 2.6;
            } else if (childStatus === "mismatch") {
                stroke = PALETTE.crimson;
                sw = 2.1;
            } else if (onPath) {
                stroke = pairTone === "emerald" ? PALETTE.emerald : PALETTE.brass;
                sw = 2.3;
            } else if (parentStatus === "match" && childStatus === "match") {
                stroke = PALETTE.emerald;
                sw = 2.1;
            } else if (childStatus === "match") {
                stroke = PALETTE.emerald;
                sw = 1.9;
            }
            svg.appendChild(
                svgEl("line", {
                    x1: p.cx,
                    y1: p.cy,
                    x2: c.cx,
                    y2: c.cy,
                    stroke,
                    "stroke-width": sw,
                    "stroke-linecap": "round",
                })
            );
        }
    }

    // Optional ghost NULL child indicator
    if (ghost) {
        const parentNode = nodes.find((n) => n.id === ghost.parentId);
        if (parentNode) {
            const pPos = layout.pos.get(parentNode.id);
            const gPos = getGhostPos(parentNode, ghost.side, pPos, ix, iw, iy, ih, layout.levelGap);
            const gTone = ghost.ok ? TONES.emerald : TONES.crimson;
            svg.appendChild(
                svgEl("line", {
                    x1: pPos.cx,
                    y1: pPos.cy,
                    x2: gPos.cx,
                    y2: gPos.cy,
                    stroke: gTone.border,
                    "stroke-width": 1.6,
                    "stroke-dasharray": "3 3",
                })
            );
            svg.appendChild(
                svgEl("circle", {
                    cx: gPos.cx,
                    cy: gPos.cy,
                    r: gPos.r + 4.5,
                    fill: "none",
                    stroke: gTone.glow,
                    "stroke-width": 4.2,
                })
            );
            svg.appendChild(
                svgEl("circle", {
                    cx: gPos.cx,
                    cy: gPos.cy,
                    r: gPos.r,
                    fill: gTone.fill,
                    stroke: gTone.border,
                    "stroke-width": 1.6,
                    "stroke-dasharray": "3 2",
                })
            );
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: gPos.cx,
                        y: gPos.cy,
                        fill: gTone.fg,
                        "font-family": FONT_MONO,
                        "font-size": 7.8,
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    "null"
                )
            );
        }
    }

    // Draw nodes
    for (const node of nodes) {
        const p = layout.pos.get(node.id);
        const st = statusMap.get(node.id);
        const isActive = activeId === node.id;

        let fill = PALETTE.card;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.6;
        let glow = null;

        if (st === "mismatch") {
            fill = PALETTE.crimsonBg;
            border = PALETTE.crimson;
            fg = PALETTE.crimsonBright;
            bw = isActive ? 2.5 : 2.1;
            glow = isActive ? PALETTE.crimsonGlow : null;
        } else if (isActive) {
            const aTone = TONES[pairTone] || TONES.brass;
            fill = aTone.fill;
            border = aTone.border;
            fg = aTone.fg;
            bw = 2.4;
            glow = aTone.glow;
        } else if (st === "match") {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.0;
        }

        if (glow) {
            svg.appendChild(svgEl("circle", { cx: p.cx, cy: p.cy, r: p.r + 5, fill: "none", stroke: glow, "stroke-width": 4.8 }));
        }
        svg.appendChild(svgEl("circle", { cx: p.cx, cy: p.cy, r: p.r, fill, stroke: border, "stroke-width": bw }));

        const valStr = String(node.val);
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: p.cx,
                    y: p.cy,
                    fill: fg,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(valStr, p.r * 1.48, p.r >= 18 ? 13 : 10.5, 8, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                valStr
            )
        );

        if (isActive) {
            const pillColor = st === "mismatch" ? PALETTE.crimson : pairTone === "emerald" ? PALETTE.emerald : accentColor;
            const pillBg = st === "mismatch" ? PALETTE.crimsonBg : pairTone === "emerald" ? PALETTE.emeraldBg : accentBg;
            const pillAboveY = p.cy - p.r - 12;
            const py = pillAboveY - 8 >= iy + 4 ? pillAboveY : Math.min(iy + ih - 9, p.cy + p.r + 12);
            drawPill(svg, p.cx, py, 24, 15, ptrName, {
                fill: pillBg,
                border: pillColor,
                fg: pillColor,
                fontFamily: FONT_MONO,
                fontSize: 9.2,
                strokeWidth: 1.1,
            });
        }
    }
}

function renderSameTreeSvg(snap) {
    const W = 920;
    const { treeP, treeQ } = snap;
    const maxDP = treeP.nodes.length > 0 ? treeP.nodes.reduce((m, n) => Math.max(m, n.depth), 0) : 0;
    const maxDQ = treeQ.nodes.length > 0 ? treeQ.nodes.reduce((m, n) => Math.max(m, n.depth), 0) : 0;
    const sharedMaxD = Math.max(maxDP, maxDQ);
    const bothEmpty = treeP.nodes.length === 0 && treeQ.nodes.length === 0;

    const topY = 58;
    const treeCardH = bothEmpty ? 196 : Math.max(226, Math.min(324, 108 + (sharedMaxD + 1) * 52));
    const subW = 404;
    const pCardX = 32;
    const qCardX = W - 32 - subW;

    const cmpY = topY + treeCardH + 12;
    const cmpH = 74;
    const midY = cmpY + cmpH + 12;
    const midH = 158;
    const retY = midY + midH + 12;
    const retH = 56;
    const totalH = retY + retH + 20;

    const svg = createAtelierCanvas(W, totalH, `Same Tree state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "",
        subtitle: "",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width: W,
    });

    // ─── Dual Sub-Cards: Tree p and Tree q ────────────────────────────────────
    renderTreeSubCard(svg, {
        x: pCardX,
        y: topY,
        w: subW,
        h: treeCardH,
        title: "TREE p",
        ptrName: "p",
        accentColor: PALETTE.indigo,
        accentBg: PALETTE.indigoBg,
        root: treeP.root,
        nodes: treeP.nodes,
        sharedMaxDepth: sharedMaxD,
        statusMap: snap.pStatus,
        pathIds: snap.pPathIds,
        activeId: snap.pActiveId,
        pairTone: snap.pairTone,
        ghost: snap.pGhost,
        emptyHighlight: snap.emptyPHighlight,
    });

    renderTreeSubCard(svg, {
        x: qCardX,
        y: topY,
        w: subW,
        h: treeCardH,
        title: "TREE q",
        ptrName: "q",
        accentColor: PALETTE.tealBright,
        accentBg: PALETTE.tealBg,
        root: treeQ.root,
        nodes: treeQ.nodes,
        sharedMaxDepth: sharedMaxD,
        statusMap: snap.qStatus,
        pathIds: snap.qPathIds,
        activeId: snap.qActiveId,
        pairTone: snap.pairTone,
        ghost: snap.qGhost,
        emptyHighlight: snap.emptyQHighlight,
    });

    // Center comparison bridge pill between Tree p and Tree q
    const bridgeCx = W / 2;
    const bridgeCy = topY + treeCardH / 2 + 8;
    const bTone = TONES[snap.pairTone] || TONES.neutral;
    svg.appendChild(
        svgEl("line", {
            x1: pCardX + subW,
            y1: bridgeCy,
            x2: qCardX,
            y2: bridgeCy,
            stroke: bTone.border,
            "stroke-width": 1.6,
            "stroke-dasharray": "3 3",
        })
    );
    drawPill(svg, bridgeCx, bridgeCy, 38, 28, snap.cmpSymbol, {
        fill: bTone.fill,
        border: bTone.border,
        fg: bTone.fg,
        fontFamily: FONT_MONO,
        fontSize: 13.5,
        fontWeight: 700,
        strokeWidth: 1.6,
    });

    // ─── Middle Comparison / Narration Strip ──────────────────────────────────
    drawCard(svg, 32, cmpY, 856, cmpH, bTone.border, snap.pairTone === "neutral" ? 1.4 : 1.7);

    // Compact p [op] q boxes on left
    const bxY = cmpY + 13;
    drawCard(svg, 48, bxY, 92, 48, PALETTE.indigo, 1.3, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: 94, y: bxY + 14, fill: PALETTE.indigo, "font-family": FONT_MONO, "font-size": 9.2, "text-anchor": "middle", "dominant-baseline": "central" }, "p"));
    svg.appendChild(svgEl("text", { x: 94, y: bxY + 32, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(snap.pLabel, 76, 13.5, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.pLabel));

    svg.appendChild(
        svgEl(
            "text",
            {
                x: 158,
                y: bxY + 24,
                fill: bTone.fg,
                "font-family": FONT_MONO,
                "font-size": 15,
                "font-weight": 700,
                "text-anchor": "middle",
                "dominant-baseline": "central",
            },
            snap.cmpSymbol
        )
    );

    drawCard(svg, 176, bxY, 92, 48, PALETTE.teal, 1.3, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: 222, y: bxY + 14, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 9.2, "text-anchor": "middle", "dominant-baseline": "central" }, "q"));
    svg.appendChild(svgEl("text", { x: 222, y: bxY + 32, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(snap.qLabel, 76, 13.5, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.qLabel));

    // Condition & narration on right
    const badgeX = 330;
    drawPill(svg, badgeX, cmpY + 24, 92, 20, snap.checkBadge, {
        fill: bTone.fill,
        border: bTone.border,
        fg: bTone.fg,
        fontFamily: FONT_MONO,
        fontSize: 9.2,
        strokeWidth: 1.1,
    });
    svg.appendChild(
        svgEl(
            "text",
            {
                x: 386,
                y: cmpY + 24,
                fill: bTone.fg,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(snap.conditionText, 484, 12.2, 9.2, true),
                "font-weight": 700,
                "dominant-baseline": "central",
            },
            snap.conditionText
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            {
                x: 286,
                y: cmpY + 52,
                fill: PALETTE.textMuted,
                "font-family": FONT_UI,
                "font-size": fitFontSize(snap.statusLine, 584, 11.2, 9.0, false),
                "dominant-baseline": "central",
            },
            snap.statusLine
        )
    );

    // ─── Bottom Left Panel: Call Stack ────────────────────────────────────────
    drawCard(svg, 32, midY, 420, midH);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: 50,
                y: midY + 18,
                fill: PALETTE.textMuted,
                "font-family": FONT_UI,
                "font-size": 10.5,
                "font-weight": 700,
                "letter-spacing": "0.06em",
                "dominant-baseline": "central",
            },
            "CALL STACK"
        )
    );
    drawPill(svg, 398, midY + 18, 76, 19, `depth = ${snap.stack.length}`, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 9.4,
        strokeWidth: 1.0,
    });

    const maxStackRows = 4;
    const shownFrames = snap.stack.slice(-maxStackRows).reverse();
    if (shownFrames.length === 0) {
        drawCard(svg, 48, midY + 38, 388, 32, PALETTE.border, 1.0, PALETTE.cardInner, 7);
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: 242,
                    y: midY + 54,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 10.5,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                "(empty call stack)"
            )
        );
    } else {
        shownFrames.forEach((frame, i) => {
            const ry = midY + 36 + i * 27;
            const isTop = i === 0;
            const fTone = isTop ? TONES[snap.pairTone] || TONES.brass : TONES.neutral;
            drawCard(svg, 48, ry, 388, 23, fTone.border, isTop ? 1.4 : 1.0, isTop ? fTone.fill : PALETTE.cardInner, 6);
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: 60,
                        y: ry + 11.5,
                        fill: isTop ? fTone.fg : PALETTE.textMuted,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(frame.label, 300, 10.5, 8.6, true),
                        "font-weight": isTop ? 700 : 500,
                        "dominant-baseline": "central",
                    },
                    frame.label
                )
            );
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: 424,
                        y: ry + 11.5,
                        fill: isTop ? fTone.fg : PALETTE.textSubtle,
                        "font-family": FONT_MONO,
                        "font-size": 9.2,
                        "text-anchor": "end",
                        "dominant-baseline": "central",
                    },
                    frame.tag
                )
            );
        });
        if (snap.stack.length > maxStackRows) {
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: 242,
                        y: midY + midH - 9,
                        fill: PALETTE.textSubtle,
                        "font-family": FONT_MONO,
                        "font-size": 9.0,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    `... ${snap.stack.length - maxStackRows} deeper frame(s) ...`
                )
            );
        }
    }

    // ─── Bottom Right Panel: Comparison Log ───────────────────────────────────
    drawCard(svg, 468, midY, 420, midH);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: 486,
                y: midY + 18,
                fill: PALETTE.textMuted,
                "font-family": FONT_UI,
                "font-size": 10.5,
                "font-weight": 700,
                "letter-spacing": "0.06em",
                "dominant-baseline": "central",
            },
            "COMPARISON LOG"
        )
    );
    drawPill(svg, 834, midY + 18, 76, 19, `${snap.logs.length} check${snap.logs.length === 1 ? "" : "s"}`, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 9.4,
        strokeWidth: 1.0,
    });

    const maxLogRows = 4;
    const shownLogs = snap.logs.slice(-maxLogRows);
    if (shownLogs.length === 0) {
        drawCard(svg, 484, midY + 38, 388, 32, PALETTE.border, 1.0, PALETTE.cardInner, 7);
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: 678,
                    y: midY + 54,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 10.5,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                "(no comparisons yet)"
            )
        );
    } else {
        shownLogs.forEach((entry, i) => {
            const ry = midY + 36 + i * 27;
            const isLatest = i === shownLogs.length - 1;
            const lTone = entry.ok ? TONES.emerald : TONES.crimson;
            drawCard(svg, 484, ry, 388, 23, isLatest ? lTone.border : PALETTE.border, isLatest ? 1.4 : 1.0, isLatest ? lTone.fill : PALETTE.cardInner, 6);
            drawVectorIcon(svg, 498, ry + 11.5, entry.ok ? "check" : "cross", lTone.fg, 0.72);
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: 512,
                        y: ry + 11.5,
                        fill: isLatest ? lTone.fg : PALETTE.textMuted,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(entry.text, 290, 10.4, 8.6, true),
                        "font-weight": isLatest ? 700 : 500,
                        "dominant-baseline": "central",
                    },
                    entry.text
                )
            );
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: 860,
                        y: ry + 11.5,
                        fill: lTone.fg,
                        "font-family": FONT_MONO,
                        "font-size": 9.1,
                        "font-weight": 700,
                        "text-anchor": "end",
                        "dominant-baseline": "central",
                    },
                    entry.tag
                )
            );
        });
        if (snap.logs.length > maxLogRows) {
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: 678,
                        y: midY + midH - 9,
                        fill: PALETTE.textSubtle,
                        "font-family": FONT_MONO,
                        "font-size": 9.0,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    `... ${snap.logs.length - maxLogRows} earlier check(s) ...`
                )
            );
        }
    }

    // ─── Footer Return Banner ─────────────────────────────────────────────────
    const retCy = retY + retH / 2;
    const retOutline = snap.finalResult === true ? PALETTE.emerald : snap.finalResult === false ? PALETTE.crimson : PALETTE.border;
    drawCard(svg, 32, retY, 856, retH, retOutline, snap.finalResult !== null ? 1.8 : 1.4);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: 50,
                y: retCy,
                fill: PALETTE.textMuted,
                "font-family": FONT_UI,
                "font-size": 10.5,
                "font-weight": 700,
                "letter-spacing": "0.06em",
                "dominant-baseline": "central",
            },
            "RETURN"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            {
                x: 114,
                y: retCy,
                fill: PALETTE.textSubtle,
                "font-family": FONT_MONO,
                "font-size": 12.2,
                "dominant-baseline": "central",
            },
            "isSameTree(p, q)"
        )
    );
    if (snap.finalResult === true) {
        drawPill(svg, 336, retCy, 120, 32, "true", {
            fill: PALETTE.emeraldBg,
            border: PALETTE.emerald,
            fg: PALETTE.emerald,
            fontFamily: FONT_MONO,
            fontSize: 15,
            icon: "check",
            strokeWidth: 1.5,
        });
    } else if (snap.finalResult === false) {
        drawPill(svg, 336, retCy, 120, 32, "false", {
            fill: PALETTE.crimsonBg,
            border: PALETTE.crimson,
            fg: PALETTE.crimsonBright,
            fontFamily: FONT_MONO,
            fontSize: 15,
            icon: "cross",
            strokeWidth: 1.5,
        });
    } else {
        drawPill(svg, 336, retCy, 120, 30, "checking...", {
            fill: PALETTE.cardInner,
            border: PALETTE.borderStrong,
            fg: PALETTE.textSubtle,
            fontFamily: FONT_MONO,
            fontSize: 11.8,
        });
    }

    const footerRight = snap.finalResult === true
        ? "Identical structure & values  |  O(min(m, n)) time"
        : snap.finalResult === false
            ? "Short-circuited on mismatch  |  O(min(m, n)) time"
            : "O(min(m, n)) time  |  O(min(h_p, h_q)) space";
    svg.appendChild(
        svgEl(
            "text",
            {
                x: 870,
                y: retCy,
                fill: snap.finalResult === true ? PALETTE.emerald : snap.finalResult === false ? PALETTE.crimsonBright : PALETTE.textSubtle,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(footerRight, 430, 10.6, 8.8, true),
                "text-anchor": "end",
                "dominant-baseline": "central",
            },
            footerRight
        )
    );

    return svg;
}

function makeStep(title, note, activeLine, vars, snap) {
    return {
        title,
        note,
        activeLine,
        vars,
        views: [
            {
                type: "custom",
                frameless: true,
                render(host) {
                    host.appendChild(renderSameTreeSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: "100",
    title: "Same Tree",
    subtitle:
        "Synchronized recursive comparison checking null structure, `p->val == q->val`, left subtrees, and right subtrees.",
    stageOnly: true,
    presets: [
        { name: "Identical (1,2,3)", input: { p: "1,2,3", q: "1,2,3" } },
        { name: "Shape mismatch", input: { p: "1,2", q: "1,null,2" } },
        { name: "Value mismatch", input: { p: "1,2,1", q: "1,1,2" } },
        { name: "Both empty", input: { p: "", q: "" } },
    ],
    fields: [
        { key: "p", label: "p (level-order)", type: "text", placeholder: "1,2,3" },
        { key: "q", label: "q (level-order)", type: "text", placeholder: "1,2,3" },
    ],
    code: [
        "bool isSameTree(TreeNode* p, TreeNode* q) {",
        "    if (p == NULL && q == NULL)",
        "        return true;",
        "    else if (p == NULL || q == NULL)",
        "        return false;",
        "    else",
        "        return (p->val == q->val) &&",
        "               isSameTree(p->left, q->left) &&",
        "               isSameTree(p->right, q->right);",
        "}",
    ],
    trace(input) {
        const treeP = parseLevelOrderTree(input?.p, "p");
        const treeQ = parseLevelOrderTree(input?.q, "q");
        const pStatus = new Map();
        const qStatus = new Map();
        const pPathIds = new Set();
        const qPathIds = new Set();
        const stack = [];
        const logs = [];
        const steps = [];
        let playbackTruncated = false;
        const MAX_TRACE_STEPS = 160;

        function record(title, note, activeLine, vars, payload) {
            if (steps.length >= MAX_TRACE_STEPS) {
                playbackTruncated = true;
                return;
            }
            steps.push(
                makeStep(title, note, activeLine, vars, {
                    treeP,
                    treeQ,
                    pStatus: new Map(pStatus),
                    qStatus: new Map(qStatus),
                    pPathIds: new Set(pPathIds),
                    qPathIds: new Set(qPathIds),
                    stack: stack.map((f) => ({ ...f })),
                    logs: logs.map((l) => ({ ...l })),
                    pGhost: null,
                    qGhost: null,
                    emptyPHighlight: null,
                    emptyQHighlight: null,
                    finalResult: null,
                    ...payload,
                })
            );
        }

        function isSameTree(p, q, parentP, parentQ, side, branchTag) {
            const pLabel = p ? String(p.val) : "NULL";
            const qLabel = q ? String(q.val) : "NULL";
            stack.push({ label: `isSameTree(${pLabel}, ${qLabel})`, tag: branchTag });

            if (!p && !q) {
                logs.push({ text: `${branchTag}: (NULL, NULL)  ->  true`, ok: true, tag: "NULL ==" });
                record(
                    "Both `NULL` $\\to$ `true`",
                    "Empty subtrees match identically.",
                    2,
                    { p: "NULL", q: "NULL", same: true },
                    {
                        badgeText: "NULL MATCH",
                        badgeTone: "emerald",
                        badgeIcon: "check",
                        pActiveId: -1,
                        qActiveId: -1,
                        pairTone: "emerald",
                        pLabel: "NULL",
                        qLabel: "NULL",
                        cmpSymbol: "==",
                        checkBadge: "NULL CHECK",
                        conditionText: "p == NULL && q == NULL  =>  true",
                        statusLine: parentP || parentQ
                            ? `Both ${side} children are NULL — empty subtrees match.`
                            : "Both root pointers are NULL — empty trees are identical.",
                        pGhost: parentP ? { parentId: parentP.id, side, ok: true } : null,
                        qGhost: parentQ ? { parentId: parentQ.id, side, ok: true } : null,
                        emptyPHighlight: !parentP && !treeP.root ? "emerald" : null,
                        emptyQHighlight: !parentQ && !treeQ.root ? "emerald" : null,
                    }
                );
                stack.pop();
                return true;
            }

            if (!p || !q) {
                if (p) {
                    pStatus.set(p.id, "mismatch");
                    pPathIds.add(p.id);
                }
                if (q) {
                    qStatus.set(q.id, "mismatch");
                    qPathIds.add(q.id);
                }
                logs.push({ text: `${branchTag}: (${pLabel}, ${qLabel})  ->  false`, ok: false, tag: "SHAPE !=" });
                record(
                    `Structure mismatch: \`p=${pLabel}\`, \`q=${qLabel}\` $\\to$ \`false\``,
                    "One node is `NULL` while the other is non-null.",
                    4,
                    { p: pLabel, q: qLabel, same: false },
                    {
                        badgeText: "SHAPE MISMATCH",
                        badgeTone: "crimson",
                        badgeIcon: "cross",
                        pActiveId: p ? p.id : -1,
                        qActiveId: q ? q.id : -1,
                        pairTone: "crimson",
                        pLabel,
                        qLabel,
                        cmpSymbol: "!=",
                        checkBadge: "NULL CHECK",
                        conditionText: "p == NULL || q == NULL  =>  false",
                        statusLine: "Exactly one pointer is NULL — structural mismatch, return false.",
                        pGhost: !p && parentP ? { parentId: parentP.id, side, ok: false } : null,
                        qGhost: !q && parentQ ? { parentId: parentQ.id, side, ok: false } : null,
                        emptyPHighlight: !p && !parentP && !treeP.root ? "crimson" : null,
                        emptyQHighlight: !q && !parentQ && !treeQ.root ? "crimson" : null,
                    }
                );
                if (p) pPathIds.delete(p.id);
                if (q) qPathIds.delete(q.id);
                stack.pop();
                return false;
            }

            pPathIds.add(p.id);
            qPathIds.add(q.id);

            if (p.val !== q.val) {
                pStatus.set(p.id, "mismatch");
                qStatus.set(q.id, "mismatch");
                logs.push({ text: `${branchTag}: ${p.val} != ${q.val}  ->  false`, ok: false, tag: "VAL !=" });
                record(
                    `Value mismatch: \`${p.val} != ${q.val}\` $\\to$ \`false\``,
                    "Short-circuit return `false` without recursing into children.",
                    6,
                    { p: p.val, q: q.val, same: false },
                    {
                        badgeText: "VAL MISMATCH",
                        badgeTone: "crimson",
                        badgeIcon: "cross",
                        pActiveId: p.id,
                        qActiveId: q.id,
                        pairTone: "crimson",
                        pLabel,
                        qLabel,
                        cmpSymbol: "!=",
                        checkBadge: "VALUE CMP",
                        conditionText: `${p.val} == ${q.val}  =>  false`,
                        statusLine: `Values differ (${p.val} != ${q.val}) — short-circuit return false.`,
                    }
                );
                pPathIds.delete(p.id);
                qPathIds.delete(q.id);
                stack.pop();
                return false;
            }

            pStatus.set(p.id, "match");
            qStatus.set(q.id, "match");
            logs.push({ text: `${branchTag}: ${p.val} == ${q.val}  ->  recurse`, ok: true, tag: "VAL ==" });
            record(
                `Match \`${p.val} == ${q.val}\` — check children`,
                "Recurse on `(p->left, q->left)` and then `(p->right, q->right)`.",
                7,
                { p: p.val, q: q.val, same: true },
                {
                    badgeText: `MATCH (${p.val})`,
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    pActiveId: p.id,
                    qActiveId: q.id,
                    pairTone: "emerald",
                    pLabel,
                    qLabel,
                    cmpSymbol: "==",
                    checkBadge: "VALUE CMP",
                    conditionText: `${p.val} == ${q.val}  =>  check left & right`,
                    statusLine: `Recurse on left (${p.left ? p.left.val : "NULL"}, ${q.left ? q.left.val : "NULL"}), then right (${p.right ? p.right.val : "NULL"}, ${q.right ? q.right.val : "NULL"}).`,
                }
            );

            const leftOk = isSameTree(p.left, q.left, p, q, "left", "LEFT");
            if (!leftOk) {
                pPathIds.delete(p.id);
                qPathIds.delete(q.id);
                stack.pop();
                return false;
            }
            const rightOk = isSameTree(p.right, q.right, p, q, "right", "RIGHT");
            pPathIds.delete(p.id);
            qPathIds.delete(q.id);
            stack.pop();
            return rightOk;
        }

        const same = isSameTree(treeP.root, treeQ.root, null, null, null, "ROOT");

        steps.push(
            makeStep(
                `Done — \`isSameTree\` returns \`${same}\``,
                same
                    ? "Trees `p` and `q` are structurally identical with equal node values."
                    : "Trees `p` and `q` differ in structure or value.",
                same ? 2 : 4,
                { isSameTree: same },
                {
                    treeP,
                    treeQ,
                    pStatus: new Map(pStatus),
                    qStatus: new Map(qStatus),
                    pPathIds: new Set(),
                    qPathIds: new Set(),
                    stack: [],
                    logs: logs.map((l) => ({ ...l })),
                    pGhost: null,
                    qGhost: null,
                    emptyPHighlight: treeP.nodes.length === 0 ? (same ? "emerald" : "crimson") : null,
                    emptyQHighlight: treeQ.nodes.length === 0 ? (same ? "emerald" : "crimson") : null,
                    badgeText: same ? "SAME TREE" : "DIFFERENT",
                    badgeTone: same ? "emerald" : "crimson",
                    badgeIcon: same ? "check" : "cross",
                    pActiveId: -1,
                    qActiveId: -1,
                    pairTone: same ? "emerald" : "crimson",
                    pLabel: treeP.root ? String(treeP.root.val) : "NULL",
                    qLabel: treeQ.root ? String(treeQ.root.val) : "NULL",
                    cmpSymbol: same ? "==" : "!=",
                    checkBadge: "COMPLETE",
                    conditionText: `return ${same};`,
                    statusLine: same
                        ? `All ${logs.length} comparison(s) passed — trees p and q are identical.`
                        : `Stopped after ${logs.length} comparison(s) — trees p and q differ.`,
                    finalResult: same,
                }
            )
        );

        Object.assign(steps.at(-1), { result: same, computationComplete: true, playbackTruncated });
        return steps;
    },
};
