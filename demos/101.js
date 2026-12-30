/**
 * Bespoke obsidian atelier SVG visualization for LeetCode #101: Symmetric Tree.
 * Grounded strictly in `0/101. Symmetric Tree.md`:
 *   - isSymmetric(root) calls isMirror(root->left, root->right)
 *   - Base cases: (!leftNode && !rightNode) -> true; (!leftNode || !rightNode) -> false
 *   - Recursive order: leftNode->val == rightNode->val
 *     && isMirror(leftNode->right, rightNode->left)  // inner pair first
 *     && isMirror(leftNode->left, rightNode->right)  // outer pair second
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
    quadBezierPoint,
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
    const makeNode = (val, depth, slot) => {
        const node = { id: nextId++, val, depth, slot, left: null, right: null };
        nodes.push(node);
        return node;
    };
    const root = makeNode(vals[0], 0, 0);
    const q = [root];
    let idx = 1;
    while (q.length > 0 && idx < vals.length) {
        const cur = q.shift();
        if (idx < vals.length) {
            if (vals[idx] !== null) {
                cur.left = makeNode(vals[idx], cur.depth + 1, cur.slot * 2);
                q.push(cur.left);
            }
            idx += 1;
        }
        if (idx < vals.length) {
            if (vals[idx] !== null) {
                cur.right = makeNode(vals[idx], cur.depth + 1, cur.slot * 2 + 1);
                q.push(cur.right);
            }
            idx += 1;
        }
    }
    return { root, nodes };
}

function layoutSymmetricTree(nodes, areaX, areaY, areaW, areaH) {
    const maxDepth = nodes.reduce((m, n) => Math.max(m, n.depth), 0);
    const levels = maxDepth + 1;
    const levelGap = levels <= 1 ? 0 : Math.min(72, Math.floor((areaH - 56) / maxDepth));
    const topY = areaY + (levels <= 1 ? areaH / 2 : 38);
    const baseR = maxDepth <= 2 ? 22 : maxDepth === 3 ? 19 : 14;
    const pos = new Map();

    // Mirror-symmetric slot positions around the center axis so left/right pairs align horizontally
    for (const node of nodes) {
        const slots = 1 << node.depth;
        const unitW = (areaW - 56) / slots;
        const cx = areaX + 28 + (node.slot + 0.5) * unitW;
        const cy = topY + node.depth * levelGap;
        pos.set(node.id, { cx, cy, r: baseR });
    }
    return { pos, maxDepth, levelGap, topY, baseR };
}

function getGhostPos(parentNode, side, areaX, areaW, topY, levelGap, maxDepth) {
    const depth = parentNode.depth + 1;
    const slot = side === "left" ? parentNode.slot * 2 : parentNode.slot * 2 + 1;
    const slots = 1 << depth;
    const unitW = (areaW - 56) / slots;
    const cx = areaX + 28 + (slot + 0.5) * unitW;
    const cy = topY + depth * Math.max(40, levelGap || 54);
    const r = maxDepth <= 2 ? 17 : maxDepth === 3 ? 14 : 11;
    return { cx, cy, r };
}

function renderSymmetricSvg(snap) {
    const { nodes, root } = snap;
    const maxD = nodes.reduce((m, n) => Math.max(m, n.depth), 0);
    const treeCardY = 58;
    const treeCardH = Math.max(250, Math.min(340, 128 + (maxD + 1) * 62));
    const midY = treeCardY + treeCardH + 12;
    const midH = 192;
    const returnY = midY + midH + 12;
    const totalH = returnY + 62 + 22;

    const svg = createAtelierCanvas(920, totalH, `Symmetric Tree state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "101. Symmetric Tree",
        subtitle: "|  Mirror recursion: inner pair then outer pair",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Main Tree Card
    drawCard(svg, 32, treeCardY, 856, treeCardH);
    const axisX = 460;

    // Subtle left / right mirrored zone tints
    svg.appendChild(svgEl("rect", { x: 40, y: treeCardY + 34, width: axisX - 42, height: treeCardH - 44, rx: 8, fill: PALETTE.indigoBg, opacity: "0.26" }));
    svg.appendChild(svgEl("rect", { x: axisX + 2, y: treeCardY + 34, width: axisX - 42, height: treeCardH - 44, rx: 8, fill: PALETTE.tealBg, opacity: "0.26" }));

    // Labels
    svg.appendChild(svgEl("text", { x: 52, y: treeCardY + 19, fill: PALETTE.indigo, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "LEFT SUBTREE"));
    svg.appendChild(svgEl("text", { x: 868, y: treeCardY + 19, fill: PALETTE.tealBright, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "text-anchor": "end", "dominant-baseline": "central" }, "RIGHT SUBTREE"));

    // Mirror axis line
    svg.appendChild(svgEl("line", {
        x1: axisX, y1: treeCardY + 26, x2: axisX, y2: treeCardY + treeCardH - 12,
        stroke: PALETTE.brass, "stroke-width": 1.6, "stroke-dasharray": "5 5", opacity: "0.65",
    }));
    drawPill(svg, axisX, treeCardY + 19, 108, 19, "MIRROR AXIS", {
        fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontSize: 9.2, strokeWidth: 1.1, letterSpacing: "0.06em",
    });

    const layout = layoutSymmetricTree(nodes, 44, treeCardY + 36, 832, treeCardH - 50);

    // Draw edges
    for (const node of nodes) {
        const p = layout.pos.get(node.id);
        for (const child of [node.left, node.right]) {
            if (!child) continue;
            const c = layout.pos.get(child.id);
            const bothMatched = snap.matchedIds.has(node.id) && snap.matchedIds.has(child.id);
            const bothFailed = snap.failedIds.has(node.id) || snap.failedIds.has(child.id);
            const onActivePath = snap.activePathIds.has(node.id) && snap.activePathIds.has(child.id);
            let stroke = PALETTE.borderStrong;
            let sw = 1.8;
            if (bothFailed && onActivePath) {
                stroke = PALETTE.crimson;
                sw = 2.6;
            } else if (onActivePath) {
                stroke = PALETTE.brass;
                sw = 2.4;
            } else if (bothMatched) {
                stroke = PALETTE.emerald;
                sw = 2.1;
            }
            svg.appendChild(svgEl("line", { x1: p.cx, y1: p.cy, x2: c.cx, y2: c.cy, stroke, "stroke-width": sw, "stroke-linecap": "round" }));
        }
    }

    // Draw nodes
    for (const node of nodes) {
        const p = layout.pos.get(node.id);
        const isRoot = root && node.id === root.id;
        const isLeftCur = snap.leftId === node.id;
        const isRightCur = snap.rightId === node.id;
        const isFailed = snap.failedIds.has(node.id);
        const isMatched = snap.matchedIds.has(node.id);

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.6;
        let glowColor = null;

        if (isFailed) {
            fill = PALETTE.crimsonBg;
            border = PALETTE.crimson;
            fg = PALETTE.crimsonBright;
            bw = 2.4;
            glowColor = PALETTE.crimsonGlow;
        } else if (isLeftCur || isRightCur) {
            const tone = TONES[snap.pairTone] || TONES.brass;
            fill = tone.fill;
            border = tone.border;
            fg = tone.fg;
            bw = 2.4;
            glowColor = tone.glow;
        } else if (isMatched) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.0;
        } else if (isRoot) {
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            bw = 1.9;
        }

        if (glowColor) {
            svg.appendChild(svgEl("circle", { cx: p.cx, cy: p.cy, r: p.r + 5, fill: "none", stroke: glowColor, "stroke-width": 4.5 }));
        }
        svg.appendChild(svgEl("circle", { cx: p.cx, cy: p.cy, r: p.r, fill, stroke: border, "stroke-width": bw }));

        const valStr = String(node.val);
        svg.appendChild(svgEl("text", {
            x: p.cx, y: p.cy, fill: fg,
            "font-family": FONT_MONO,
            "font-size": fitFontSize(valStr, p.r * 1.45, p.r >= 19 ? 14 : 11, 8.5, true),
            "font-weight": 700,
            "text-anchor": "middle",
            "dominant-baseline": "central",
        }, valStr));

        if (isLeftCur) {
            drawPill(svg, p.cx, p.cy + p.r + 12, 26, 15, "L", {
                fill: PALETTE.indigoBg, border: PALETTE.indigo, fg: PALETTE.indigo, fontFamily: FONT_MONO, fontSize: 9.5, strokeWidth: 1.1,
            });
        } else if (isRightCur) {
            drawPill(svg, p.cx, p.cy + p.r + 12, 26, 15, "R", {
                fill: PALETTE.tealBg, border: PALETTE.teal, fg: PALETTE.tealBright, fontFamily: FONT_MONO, fontSize: 9.5, strokeWidth: 1.1,
            });
        }
    }

    // Optional null ghost indicator(s) when comparing null pointer(s)
    const ghostPts = [];
    for (const ghost of snap.ghosts || []) {
        const parentNode = nodes.find((n) => n.id === ghost.parentId);
        if (!parentNode) continue;
        const gPos = getGhostPos(parentNode, ghost.side, 44, 832, layout.topY, layout.levelGap, layout.maxDepth);
        const pPos = layout.pos.get(parentNode.id);
        const color = ghost.ok ? PALETTE.emerald : PALETTE.crimson;
        const clampedY = Math.min(treeCardY + treeCardH - 24, gPos.cy);
        svg.appendChild(svgEl("line", { x1: pPos.cx, y1: pPos.cy + pPos.r * 0.7, x2: gPos.cx, y2: clampedY - gPos.r * 0.7, stroke: color, "stroke-width": 1.5, "stroke-dasharray": "3 3" }));
        svg.appendChild(svgEl("circle", { cx: gPos.cx, cy: clampedY, r: gPos.r, fill: ghost.ok ? PALETTE.emeraldBg : PALETTE.crimsonBg, stroke: color, "stroke-width": 1.6, "stroke-dasharray": "3 2" }));
        svg.appendChild(svgEl("text", { x: gPos.cx, y: clampedY, fill: color, "font-family": FONT_MONO, "font-size": 8.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "null"));
        ghostPts.push({ cx: gPos.cx, cy: clampedY, r: gPos.r, tag: ghost.tag });
    }

    // Mirror comparison arc connecting the active pair
    const leftAnchor = snap.leftId !== null ? layout.pos.get(snap.leftId) : ghostPts.find((g) => g.tag === "L") || null;
    const rightAnchor = snap.rightId !== null ? layout.pos.get(snap.rightId) : ghostPts.find((g) => g.tag === "R") || null;
    if (leftAnchor && rightAnchor && snap.arcText) {
        const tone = TONES[snap.pairTone] || TONES.brass;
        const p0 = [leftAnchor.cx, leftAnchor.cy - leftAnchor.r - 3];
        const p2 = [rightAnchor.cx, rightAnchor.cy - rightAnchor.r - 3];
        const lift = Math.min(46, Math.max(22, Math.abs(p2[0] - p0[0]) * 0.14));
        const p1 = [(p0[0] + p2[0]) / 2, Math.max(treeCardY + 42, Math.min(p0[1], p2[1]) - lift)];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: tone.glow, "stroke-width": 7, "stroke-linecap": "round" }));
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: tone.border, "stroke-width": 2.2, "stroke-dasharray": snap.arcDashed ? "5 4" : null, "stroke-linecap": "round" }));
        const apex = quadBezierPoint(p0, p1, p2, 0.5);
        const pillW = Math.max(76, Math.ceil(estTextWidth(snap.arcText, 10.5, true) + 22));
        drawPill(svg, apex[0], apex[1], pillW, 20, snap.arcText, {
            fill: tone.fill, border: tone.border, fg: tone.fg, fontFamily: FONT_MONO, fontSize: 10.2, fontWeight: 700,
        });
    }

    // Middle Left Card: MIRROR CHECK
    drawCard(svg, 32, midY, 412, midH, snap.pairTone === "crimson" ? PALETTE.crimson : snap.pairTone === "emerald" ? PALETTE.emerald : PALETTE.border, snap.pairTone === "neutral" ? 1.4 : 1.7);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "MIRROR CHECK"));
    drawPill(svg, 382, midY + 18, 96, 20, snap.pairKind || "START", {
        fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 9.5,
    });

    const boxY = midY + 38;
    drawCard(svg, 50, boxY, 174, 46, PALETTE.indigo, 1.3, PALETTE.cardInner, 8);
    drawCard(svg, 252, boxY, 174, 46, PALETTE.teal, 1.3, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: 137, y: boxY + 14, fill: PALETTE.indigo, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" }, "leftNode"));
    svg.appendChild(svgEl("text", { x: 137, y: boxY + 32, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.leftLabel));
    svg.appendChild(svgEl("text", { x: 339, y: boxY + 14, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" }, "rightNode"));
    svg.appendChild(svgEl("text", { x: 339, y: boxY + 32, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.rightLabel));
    svg.appendChild(svgEl("text", { x: 238, y: boxY + 23, fill: snap.pairTone === "crimson" ? PALETTE.crimsonBright : PALETTE.emerald, "font-family": FONT_MONO, "font-size": 15, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.cmpSymbol));

    const condY = midY + 98;
    const condTone = TONES[snap.pairTone] || TONES.neutral;
    drawCard(svg, 50, condY, 376, 42, condTone.border, 1.4, condTone.fill, 8);
    svg.appendChild(svgEl("text", { x: 64, y: condY + 21, fill: condTone.fg, "font-family": FONT_MONO, "font-size": fitFontSize(snap.conditionText, 348, 12, 9.2, true), "font-weight": 700, "dominant-baseline": "central" }, snap.conditionText));

    svg.appendChild(svgEl("text", { x: 52, y: midY + 157, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(snap.orderText, 374, 10.6, 8.8, true), "dominant-baseline": "central" }, snap.orderText));
    svg.appendChild(svgEl("text", { x: 52, y: midY + 176, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10.5, "dominant-baseline": "central" }, "Order: inner (l->right, r->left) before outer (l->left, r->right)"));

    // Middle Right Card: CALL STACK
    drawCard(svg, 468, midY, 420, midH);
    svg.appendChild(svgEl("text", { x: 488, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RECURSION STACK"));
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
            const fTone = isTop ? TONES[snap.pairTone] || TONES.brass : TONES.neutral;
            drawCard(svg, 488, ry, 380, 24, fTone.border, isTop ? 1.5 : 1.1, isTop ? fTone.fill : PALETTE.cardInner, 6);
            svg.appendChild(svgEl("text", {
                x: 500, y: ry + 12, fill: isTop ? fTone.fg : PALETTE.textMuted,
                "font-family": FONT_MONO, "font-size": fitFontSize(frame.label, 290, 10.6, 8.8, true),
                "font-weight": isTop ? 700 : 500, "dominant-baseline": "central",
            }, frame.label));
            svg.appendChild(svgEl("text", {
                x: 856, y: ry + 12, fill: isTop ? fTone.fg : PALETTE.textSubtle,
                "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "end", "dominant-baseline": "central",
            }, frame.tag));
        });
        if (snap.stack.length > maxRows) {
            svg.appendChild(svgEl("text", { x: 678, y: midY + 181, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, `... ${snap.stack.length - maxRows} deeper frame(s) below ...`));
        }
    }

    // Bottom Return Card
    const retCy = returnY + 31;
    const retOutline = snap.finalResult === true ? PALETTE.emerald : snap.finalResult === false ? PALETTE.crimson : PALETTE.border;
    drawCard(svg, 32, returnY, 856, 62, retOutline, snap.finalResult !== null ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 118, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "dominant-baseline": "central" }, "isSymmetric(root)"));

    if (snap.finalResult === true) {
        drawPill(svg, 360, retCy, 128, 34, "true", { fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 16, icon: "check", strokeWidth: 1.6 });
    } else if (snap.finalResult === false) {
        drawPill(svg, 360, retCy, 128, 34, "false", { fill: PALETTE.crimsonBg, border: PALETTE.crimson, fg: PALETTE.crimsonBright, fontFamily: FONT_MONO, fontSize: 16, icon: "cross", strokeWidth: 1.6 });
    } else {
        drawPill(svg, 360, retCy, 128, 32, "checking...", { fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textSubtle, fontFamily: FONT_MONO, fontSize: 12.5 });
    }

    svg.appendChild(svgEl("text", {
        x: 868, y: retCy, fill: snap.finalResult === true ? PALETTE.emerald : snap.finalResult === false ? PALETTE.crimsonBright : PALETTE.textSubtle,
        "font-family": FONT_MONO, "font-size": fitFontSize(snap.footerRight, 400, 11.5, 9, true), "text-anchor": "end", "dominant-baseline": "central",
    }, snap.footerRight));

    // Tiny subtle arrow legend icon on footer if neutral
    if (snap.finalResult === null) {
        drawVectorIcon(svg, 444, retCy, "right", PALETTE.textSubtle, 0.72);
    }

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
                    host.appendChild(renderSymmetricSvg(snap));
                },
            },
        ],
    };
}

function buildRandomInput() {
    const makeSym = Math.random() < 0.55;
    const depth = Math.random() < 0.55 ? 2 : 3;
    const rootVal = 1 + Math.floor(Math.random() * 9);
    const out = [rootVal];

    if (depth === 2) {
        const l = 1 + Math.floor(Math.random() * 9);
        const r = makeSym ? l : (Math.random() < 0.5 ? l : 1 + ((l + Math.floor(Math.random() * 8)) % 9));
        out.push(l, r);
        const ll = Math.random() < 0.75 ? 1 + Math.floor(Math.random() * 9) : null;
        const lr = Math.random() < 0.75 ? 1 + Math.floor(Math.random() * 9) : null;
        const rl = makeSym ? lr : (Math.random() < 0.7 ? (lr ?? 1 + Math.floor(Math.random() * 9)) : null);
        const rr = makeSym ? ll : (Math.random() < 0.7 ? 1 + Math.floor(Math.random() * 9) : null);
        out.push(ll, lr, rl, rr);
    } else {
        const a = 1 + Math.floor(Math.random() * 9);
        out.push(a, a);
        const b = 1 + Math.floor(Math.random() * 9);
        const c = 1 + Math.floor(Math.random() * 9);
        out.push(b, c, c, b);
        const leaves = [
            1 + Math.floor(Math.random() * 9),
            Math.random() < 0.65 ? 1 + Math.floor(Math.random() * 9) : null,
            Math.random() < 0.65 ? 1 + Math.floor(Math.random() * 9) : null,
            1 + Math.floor(Math.random() * 9),
        ];
        const mirror = [...leaves].reverse();
        if (!makeSym) {
            const idx = Math.floor(Math.random() * 4);
            mirror[idx] = mirror[idx] === null ? 9 : null;
        }
        out.push(...leaves, ...mirror);
    }
    while (out.length > 1 && out[out.length - 1] === null) out.pop();
    return { root: out.map((v) => (v === null ? "null" : String(v))).join(",") };
}

export default {
    id: 101,
    title: "101. Symmetric Tree — Mirror Recursion",
    subtitle: "Compares mirrored subtree pairs `(leftNode, rightNode)`, checking inner children before outer children.",
    stageOnly: true,
    presets: [
        { name: "Symmetric (1,2,2,3,4,4,3)", input: { root: "1,2,2,3,4,4,3" } },
        { name: "Asymmetric shape", input: { root: "1,2,2,null,3,null,3" } },
        { name: "Value mismatch", input: { root: "1,2,2,3,4,5,3" } },
        { name: "Single node", input: { root: "1" } },
    ],
    fields: [
        { key: "root", label: "root (level-order)", type: "text", placeholder: "1,2,2,3,4,4,3" },
    ],
    code: [
        "bool isMirror(TreeNode* leftNode, TreeNode* rightNode) {",
        "    if (!leftNode && !rightNode)",
        "        return true;",
        "    if (!leftNode || !rightNode)",
        "        return false;",
        "    return leftNode->val == rightNode->val",
        "        && isMirror(leftNode->right, rightNode->left)",
        "        && isMirror(leftNode->left, rightNode->right);",
        "}",
        "bool isSymmetric(TreeNode* root) {",
        "    return isMirror(root->left, root->right);",
        "}",
    ],
    randomInput() {
        return buildRandomInput();
    },
    trace(input) {
        const { root, nodes } = parseLevelOrderTree(input?.root);
        if (!root) {
            throw new Error("Please provide a non-empty binary tree (problem assumes non-null root).");
        }

        const steps = [];
        let playbackTruncated = false;
        const MAX_STEPS = 160;
        const matchedIds = new Set();
        const failedIds = new Set();
        const activePathIds = new Set([root.id]);
        const stack = [];

        const pushStep = (title, note, activeLine, payload) => {
            if (steps.length >= MAX_STEPS) {
                playbackTruncated = true;
                return;
            }
            steps.push(
                makeStep(title, note, activeLine, {
                    nodes,
                    root,
                    matchedIds: new Set(matchedIds),
                    failedIds: new Set(failedIds),
                    activePathIds: new Set(activePathIds),
                    stack: stack.map((f) => ({ ...f })),
                    ...payload,
                })
            );
        };

        pushStep(
            `Start at root (${root.val})`,
            "Call isMirror(root->left, root->right) to verify left and right subtrees mirror each other.",
            10,
            {
                badgeText: "READY", badgeTone: "neutral", badgeIcon: null,
                leftId: null, rightId: null, ghosts: [],
                pairTone: "neutral", pairKind: "ENTRY",
                leftLabel: root.left ? String(root.left.val) : "null",
                rightLabel: root.right ? String(root.right.val) : "null",
                cmpSymbol: "?", arcText: null, arcDashed: false,
                conditionText: "isMirror(root->left, root->right)",
                orderText: "Waiting to enter recursive comparison",
                finalResult: null, footerRight: "O(n) time  |  O(h) space",
            }
        );

        function isMirror(leftNode, rightNode, parentLeft, parentRight, leftSide, rightSide, pairKind) {
            const lText = leftNode ? String(leftNode.val) : "null";
            const rText = rightNode ? String(rightNode.val) : "null";
            stack.push({ label: `isMirror(${lText}, ${rText})`, tag: pairKind });

            if (!leftNode && !rightNode) {
                const ghosts = [];
                if (parentLeft) ghosts.push({ parentId: parentLeft.id, side: leftSide, ok: true, tag: "L" });
                if (parentRight) ghosts.push({ parentId: parentRight.id, side: rightSide, ok: true, tag: "R" });
                pushStep(
                    "Both null -> return true",
                    `Empty ${pairKind.toLowerCase()} pair matches symmetrically.`,
                    2,
                    {
                        badgeText: "NULL MATCH", badgeTone: "emerald", badgeIcon: "check",
                        leftId: null, rightId: null, ghosts,
                        pairTone: "emerald", pairKind,
                        leftLabel: "null", rightLabel: "null",
                        cmpSymbol: "==", arcText: "null == null", arcDashed: true,
                        conditionText: "!leftNode && !rightNode  =>  true",
                        orderText: "Base case satisfied; unwinding frame",
                        finalResult: null, footerRight: `stack depth = ${stack.length}`,
                    }
                );
                stack.pop();
                return true;
            }

            if (!leftNode || !rightNode) {
                const ghosts = [];
                if (!leftNode && parentLeft) ghosts.push({ parentId: parentLeft.id, side: leftSide, ok: false, tag: "L" });
                if (!rightNode && parentRight) ghosts.push({ parentId: parentRight.id, side: rightSide, ok: false, tag: "R" });
                if (leftNode) {
                    failedIds.add(leftNode.id);
                    activePathIds.add(leftNode.id);
                }
                if (rightNode) {
                    failedIds.add(rightNode.id);
                    activePathIds.add(rightNode.id);
                }
                pushStep(
                    `Shape mismatch (${lText}, ${rText}) -> false`,
                    "Exactly one pointer is null, breaking mirror symmetry immediately.",
                    4,
                    {
                        badgeText: "MISMATCH", badgeTone: "crimson", badgeIcon: "cross",
                        leftId: leftNode ? leftNode.id : null,
                        rightId: rightNode ? rightNode.id : null,
                        ghosts,
                        pairTone: "crimson", pairKind,
                        leftLabel: lText, rightLabel: rText,
                        cmpSymbol: "!=", arcText: "shape != ", arcDashed: true,
                        conditionText: "!leftNode || !rightNode  =>  false",
                        orderText: "Short-circuit return false",
                        finalResult: null, footerRight: "Asymmetric structure detected",
                    }
                );
                if (leftNode) activePathIds.delete(leftNode.id);
                if (rightNode) activePathIds.delete(rightNode.id);
                stack.pop();
                return false;
            }

            activePathIds.add(leftNode.id);
            activePathIds.add(rightNode.id);

            if (leftNode.val !== rightNode.val) {
                failedIds.add(leftNode.id);
                failedIds.add(rightNode.id);
                pushStep(
                    `Value mismatch: ${leftNode.val} != ${rightNode.val}`,
                    "Mirrored nodes hold different values; short-circuit return false.",
                    5,
                    {
                        badgeText: "MISMATCH", badgeTone: "crimson", badgeIcon: "cross",
                        leftId: leftNode.id, rightId: rightNode.id, ghosts: [],
                        pairTone: "crimson", pairKind,
                        leftLabel: lText, rightLabel: rText,
                        cmpSymbol: "!=", arcText: `${leftNode.val} != ${rightNode.val}`, arcDashed: false,
                        conditionText: `${leftNode.val} == ${rightNode.val}  =>  false`,
                        orderText: "Short-circuit without checking children",
                        finalResult: null, footerRight: "Value mismatch detected",
                    }
                );
                activePathIds.delete(leftNode.id);
                activePathIds.delete(rightNode.id);
                stack.pop();
                return false;
            }

            matchedIds.add(leftNode.id);
            matchedIds.add(rightNode.id);
            pushStep(
                `Values match (${leftNode.val} == ${rightNode.val})`,
                `Recurse on inner pair (${leftNode.right ? leftNode.right.val : "null"}, ${rightNode.left ? rightNode.left.val : "null"}) first, then outer pair.`,
                6,
                {
                    badgeText: "MATCH", badgeTone: "emerald", badgeIcon: "check",
                    leftId: leftNode.id, rightId: rightNode.id, ghosts: [],
                    pairTone: "emerald", pairKind,
                    leftLabel: lText, rightLabel: rText,
                    cmpSymbol: "==", arcText: `${leftNode.val} == ${rightNode.val}`, arcDashed: false,
                    conditionText: `${leftNode.val} == ${rightNode.val}  =>  check children`,
                    orderText: `Next: inner (${leftNode.right ? leftNode.right.val : "null"}, ${rightNode.left ? rightNode.left.val : "null"})`,
                    finalResult: null, footerRight: `matched nodes: ${matchedIds.size}`,
                }
            );

            const innerOk = isMirror(leftNode.right, rightNode.left, leftNode, rightNode, "right", "left", "INNER");
            if (!innerOk) {
                activePathIds.delete(leftNode.id);
                activePathIds.delete(rightNode.id);
                stack.pop();
                return false;
            }

            const outerOk = isMirror(leftNode.left, rightNode.right, leftNode, rightNode, "left", "right", "OUTER");
            activePathIds.delete(leftNode.id);
            activePathIds.delete(rightNode.id);
            stack.pop();
            return outerOk;
        }

        const result = isMirror(root.left, root.right, root, root, "left", "right", "ROOT PAIR");

        pushStep(
            `Done — isSymmetric returns ${result}`,
            result
                ? "All mirrored pairs matched in both shape and value."
                : "Found a mirrored pair mismatch; tree is not symmetric.",
            result ? 2 : 4,
            {
                badgeText: result ? "SYMMETRIC" : "NOT SYMMETRIC",
                badgeTone: result ? "emerald" : "crimson",
                badgeIcon: result ? "check" : "cross",
                leftId: null, rightId: null, ghosts: [],
                pairTone: result ? "emerald" : "crimson",
                pairKind: "COMPLETE",
                leftLabel: root.left ? String(root.left.val) : "null",
                rightLabel: root.right ? String(root.right.val) : "null",
                cmpSymbol: result ? "==" : "!=",
                arcText: null, arcDashed: false,
                conditionText: `return ${result};`,
                orderText: result ? "Every inner and outer pair mirrored cleanly" : "Returned false on first mismatch",
                finalResult: result,
                footerRight: `total nodes: ${nodes.length}`,
            }
        );

        Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated });
        return steps;
    },
};
