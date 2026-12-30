/**
 * Interactive obsidian atelier SVG visualization for LeetCode #106:
 * Construct Binary Tree from Inorder and Postorder Traversal.
 * Grounded strictly in `0/106. Construct Binary Tree from Inorder and Postorder Traversal.md`:
 *   - map<int, int> inorderIndex;
 *   - buildSubtree(inorder, postorder, inStart, postStart, subLen, inorderIndex)
 *   - rootVal = postorder[postStart + subLen - 1]
 *   - rootInIdx = inorderIndex[rootVal], leftLen = rootInIdx - inStart, rightLen = subLen - leftLen - 1
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    TONES,
    createAtelierCanvas,
    drawArrowhead,
    drawAtelierHeader,
    drawCard,
    drawPill,
    estTextWidth,
    fitFontSize,
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

function computeArrayStripLayout(n, x0, totalW, y, tileH) {
    const gap = n <= 6 ? 10 : n <= 10 ? 7 : 5;
    const tileW = Math.max(30, Math.min(72, Math.floor((totalW - (n - 1) * gap) / Math.max(1, n))));
    const actualW = n * tileW + Math.max(0, n - 1) * gap;
    const startX = x0 + (totalW - actualW) / 2;
    const tiles = Array.from({ length: n }, (_, i) => {
        const x = startX + i * (tileW + gap);
        return { x, y, w: tileW, h: tileH, cx: x + tileW / 2, cy: y + tileH / 2 };
    });
    return { tiles, tileW, gap, startX, actualW };
}

function renderSvg(snap) {
    const { inorder, postorder } = snap;
    const n = inorder.length;
    const W = 920;

    const topCardY = 58;
    const topCardH = 196;
    const midY = topCardY + topCardH + 12;
    const maxDepth = Math.max(0, ...snap.nodes.map((nd) => nd.depth), snap.maxPossibleDepth);
    const treeCardH = Math.max(250, Math.min(350, 96 + (maxDepth + 1) * 56));
    const midH = Math.max(296, treeCardH);
    const bottomY = midY + midH + 12;
    const bottomH = 62;
    const H = bottomY + bottomH + 20;

    const svg = createAtelierCanvas(W, H, `Construct Binary Tree state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "106. Construct Binary Tree",
        subtitle: "|  Inorder & Postorder  |  Divide & Conquer",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width: W,
    });

    // Top Card: aligned inorder & postorder arrays
    drawCard(svg, 32, topCardY, 856, topCardH);
    const stripX = 148;
    const stripW = 716;
    const inY = topCardY + 34;
    const postY = topCardY + 122;
    const tileH = 42;

    const inLay = computeArrayStripLayout(n, stripX, stripW, inY, tileH);
    const postLay = computeArrayStripLayout(n, stripX, stripW, postY, tileH);

    // Row labels
    svg.appendChild(svgEl("text", { x: 52, y: inY + tileH / 2 - 7, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "inorder"));
    svg.appendChild(svgEl("text", { x: 52, y: inY + tileH / 2 + 11, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10.5, "dominant-baseline": "central" }, "L  ·  root  ·  R"));

    svg.appendChild(svgEl("text", { x: 52, y: postY + tileH / 2 - 7, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "postorder"));
    svg.appendChild(svgEl("text", { x: 52, y: postY + tileH / 2 + 11, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10.5, "dominant-baseline": "central" }, "L  ·  R  ·  root"));

    // Legend pills at top-right of top card
    drawPill(svg, 594, topCardY + 16, 86, 18, "LEFT SUB", { fill: PALETTE.tealBg, border: PALETTE.teal, fg: PALETTE.tealBright, fontSize: 9.2 });
    drawPill(svg, 690, topCardY + 16, 84, 18, "ROOT PIVOT", { fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontSize: 9.2 });
    drawPill(svg, 788, topCardY + 16, 92, 18, "RIGHT SUB", { fill: PALETTE.indigoBg, border: PALETTE.indigo, fg: PALETTE.indigo, fontSize: 9.2 });

    const { activeRange } = snap;
    // Active window bracket highlights
    if (activeRange && activeRange.subLen > 0) {
        const i0 = activeRange.inStart;
        const i1 = activeRange.inStart + activeRange.subLen - 1;
        const bx = inLay.tiles[i0].x - 5;
        const bw = inLay.tiles[i1].x + inLay.tiles[i1].w - inLay.tiles[i0].x + 10;
        svg.appendChild(svgEl("rect", { x: bx, y: inY - 5, width: bw, height: tileH + 10, rx: 10, fill: "none", stroke: PALETTE.brass, "stroke-width": 1.3, "stroke-dasharray": "4 3", opacity: 0.75 }));

        const p0 = activeRange.postStart;
        const p1 = activeRange.postStart + activeRange.subLen - 1;
        const pbx = postLay.tiles[p0].x - 5;
        const pbw = postLay.tiles[p1].x + postLay.tiles[p1].w - postLay.tiles[p0].x + 10;
        svg.appendChild(svgEl("rect", { x: pbx, y: postY - 5, width: pbw, height: tileH + 10, rx: 10, fill: "none", stroke: PALETTE.brass, "stroke-width": 1.3, "stroke-dasharray": "4 3", opacity: 0.75 }));
    }

    // Draw inorder tiles
    for (let i = 0; i < n; i += 1) {
        const t = inLay.tiles[i];
        let fill = PALETTE.cardInner;
        let border = PALETTE.border;
        let fg = PALETTE.textSubtle;
        let bw = 1.2;

        const isBuilt = snap.builtInIdx.has(i);
        if (isBuilt) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 1.3;
        }
        if (activeRange && i >= activeRange.inStart && i < activeRange.inStart + activeRange.subLen) {
            if (snap.pivotInIdx === i) {
                fill = snap.phase === "leaf" ? PALETTE.emeraldBg : PALETTE.brassBg;
                border = snap.phase === "leaf" ? PALETTE.emerald : PALETTE.brass;
                fg = snap.phase === "leaf" ? PALETTE.emerald : PALETTE.brassBright;
                bw = 2.1;
            } else if (snap.pivotInIdx !== null && i < snap.pivotInIdx) {
                fill = PALETTE.tealBg;
                border = PALETTE.teal;
                fg = PALETTE.tealBright;
                bw = 1.6;
            } else if (snap.pivotInIdx !== null && i > snap.pivotInIdx) {
                fill = PALETTE.indigoBg;
                border = PALETTE.indigo;
                fg = PALETTE.indigo;
                bw = 1.6;
            } else {
                fill = PALETTE.card;
                border = PALETTE.borderStrong;
                fg = PALETTE.text;
                bw = 1.5;
            }
        }
        if (snap.phase === "map" && snap.mapIdx === i) {
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            bw = 2.0;
        }

        svg.appendChild(svgEl("rect", { x: t.x, y: t.y, width: t.w, height: t.h, rx: 8, fill, stroke: border, "stroke-width": bw }));
        const valStr = String(inorder[i]);
        svg.appendChild(svgEl("text", { x: t.cx, y: t.cy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(valStr, t.w - 8, 15, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, valStr));
        svg.appendChild(svgEl("text", { x: t.cx, y: t.y + t.h + 13, fill: snap.pivotInIdx === i ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, String(i)));
    }

    // Draw postorder tiles
    for (let i = 0; i < n; i += 1) {
        const t = postLay.tiles[i];
        let fill = PALETTE.cardInner;
        let border = PALETTE.border;
        let fg = PALETTE.textSubtle;
        let bw = 1.2;

        if (snap.phase === "done") {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 1.3;
        }
        if (activeRange && i >= activeRange.postStart && i < activeRange.postStart + activeRange.subLen) {
            const pEnd = activeRange.postStart + activeRange.subLen - 1;
            if (snap.pivotPostIdx === i) {
                fill = snap.phase === "leaf" ? PALETTE.emeraldBg : PALETTE.brassBg;
                border = snap.phase === "leaf" ? PALETTE.emerald : PALETTE.brass;
                fg = snap.phase === "leaf" ? PALETTE.emerald : PALETTE.brassBright;
                bw = 2.1;
            } else if (snap.leftLen !== null && i < activeRange.postStart + snap.leftLen) {
                fill = PALETTE.tealBg;
                border = PALETTE.teal;
                fg = PALETTE.tealBright;
                bw = 1.6;
            } else if (snap.leftLen !== null && i < pEnd) {
                fill = PALETTE.indigoBg;
                border = PALETTE.indigo;
                fg = PALETTE.indigo;
                bw = 1.6;
            } else {
                fill = PALETTE.card;
                border = PALETTE.borderStrong;
                fg = PALETTE.text;
                bw = 1.5;
            }
        }

        svg.appendChild(svgEl("rect", { x: t.x, y: t.y, width: t.w, height: t.h, rx: 8, fill, stroke: border, "stroke-width": bw }));
        const valStr = String(postorder[i]);
        svg.appendChild(svgEl("text", { x: t.cx, y: t.cy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(valStr, t.w - 8, 15, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, valStr));
        svg.appendChild(svgEl("text", { x: t.cx, y: t.y + t.h + 13, fill: snap.pivotPostIdx === i ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, String(i)));
    }

    // Pivot connecting arc from postorder root to inorder root
    if (snap.pivotInIdx !== null && snap.pivotPostIdx !== null) {
        const tp = postLay.tiles[snap.pivotPostIdx];
        const ti = inLay.tiles[snap.pivotInIdx];
        const p0 = [tp.cx, tp.y - 2];
        const p2 = [ti.cx, ti.y + ti.h + 2];
        const p1 = [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        const beamColor = snap.phase === "leaf" ? PALETTE.emerald : PALETTE.brass;
        const beamGlow = snap.phase === "leaf" ? PALETTE.emeraldGlow : PALETTE.brassGlow;
        const g = svgEl("g", { class: "pv-atelier-beam" });
        g.appendChild(svgEl("path", { d, fill: "none", stroke: beamGlow, "stroke-width": 6, "stroke-linecap": "round" }));
        g.appendChild(svgEl("path", { d, fill: "none", stroke: beamColor, "stroke-width": 2.2, "stroke-linecap": "round" }));
        drawArrowhead(g, quadBezierPoint(p0, p1, p2, 0.8), p2, beamColor, 8, 4.4);
        svg.appendChild(g);
        const pillText = `rootVal = ${inorder[snap.pivotInIdx]}`;
        const pw = Math.max(96, estTextWidth(pillText, 10, true) + 18);
        const midPt = quadBezierPoint(p0, p1, p2, 0.5);
        const clampedX = Math.max(stripX + pw / 2, Math.min(stripX + stripW - pw / 2, midPt[0]));
        drawPill(g, clampedX, (inY + tileH + postY) / 2, pw, 20, pillText, {
            fill: snap.phase === "leaf" ? PALETTE.emeraldBg : PALETTE.brassBg,
            border: beamColor,
            fg: snap.phase === "leaf" ? PALETTE.emerald : PALETTE.brassBright,
            fontFamily: FONT_MONO,
            fontSize: 10,
        });
    }

    // Middle Left Card: Constructed Binary Tree
    const treeX = 32;
    const treeW = 540;
    drawCard(svg, treeX, midY, treeW, midH);
    svg.appendChild(svgEl("text", { x: treeX + 20, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RECONSTRUCTED BINARY TREE"));
    drawPill(svg, treeX + treeW - 64, midY + 20, 96, 20, `${snap.nodes.length} / ${n} nodes`, {
        fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 10,
    });

    const nodeRadius = n <= 7 ? 21 : n <= 11 ? 18 : 15;
    const innerPadX = 38;
    const usableW = treeW - innerPadX * 2;
    const colX = (inIdx) => (n === 1 ? treeX + treeW / 2 : treeX + innerPadX + (inIdx / (n - 1)) * usableW);
    const levelGap = maxDepth === 0 ? 0 : Math.min(58, (midH - 96) / Math.max(1, maxDepth));
    const rowY = (depth) => (maxDepth === 0 ? midY + midH / 2 + 12 : midY + 66 + depth * levelGap);

    const nodeMap = new Map();
    for (const nd of snap.nodes) {
        nodeMap.set(nd.inIdx, { ...nd, x: colX(nd.inIdx), y: rowY(nd.depth) });
    }

    if (snap.nodes.length === 0) {
        svg.appendChild(svgEl("text", { x: treeX + treeW / 2, y: midY + midH / 2 + 8, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "text-anchor": "middle", "dominant-baseline": "central" }, snap.phase === "map" ? "Building inorderIndex map before recursion..." : "Tree root not created yet"));
    } else {
        // Edges first
        for (const nd of nodeMap.values()) {
            if (nd.parentInIdx !== null && nodeMap.has(nd.parentInIdx)) {
                const par = nodeMap.get(nd.parentInIdx);
                const isActiveEdge = nd.inIdx === snap.activeNodeIdx || par.inIdx === snap.activeNodeIdx;
                const edgeColor = nd.side === "left" ? PALETTE.teal : PALETTE.indigo;
                svg.appendChild(svgEl("line", {
                    x1: par.x, y1: par.y, x2: nd.x, y2: nd.y,
                    stroke: snap.phase === "done" ? PALETTE.emerald : isActiveEdge ? edgeColor : PALETTE.borderStrong,
                    "stroke-width": isActiveEdge ? 2.4 : 1.7,
                    "stroke-linecap": "round",
                }));
            }
        }
        // Subtle dashed drop placeholder for empty child when base case subLen < 1
        if (snap.emptyChildHint && nodeMap.has(snap.emptyChildHint.parentInIdx)) {
            const par = nodeMap.get(snap.emptyChildHint.parentInIdx);
            const sideDir = snap.emptyChildHint.side === "left" ? -1 : 1;
            const gx = Math.max(treeX + 28, Math.min(treeX + treeW - 28, par.x + sideDir * 44));
            const gy = Math.min(midY + midH - 28, par.y + Math.max(42, levelGap));
            svg.appendChild(svgEl("line", { x1: par.x, y1: par.y, x2: gx, y2: gy, stroke: PALETTE.borderStrong, "stroke-width": 1.3, "stroke-dasharray": "4 4" }));
            svg.appendChild(svgEl("circle", { cx: gx, cy: gy, r: 13, fill: PALETTE.cardInner, stroke: PALETTE.borderStrong, "stroke-width": 1.2, "stroke-dasharray": "3 3" }));
            svg.appendChild(svgEl("text", { x: gx, y: gy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 8.5, "text-anchor": "middle", "dominant-baseline": "central" }, "NULL"));
        }

        // Nodes
        for (const nd of nodeMap.values()) {
            const isActive = nd.inIdx === snap.activeNodeIdx;
            const isDone = snap.phase === "done";
            const fill = isDone ? PALETTE.emeraldBg : isActive ? (snap.phase === "leaf" ? PALETTE.emeraldBg : PALETTE.brassBg) : PALETTE.tealBg;
            const border = isDone ? PALETTE.emerald : isActive ? (snap.phase === "leaf" ? PALETTE.emerald : PALETTE.brass) : PALETTE.teal;
            const fg = isDone ? PALETTE.emerald : isActive ? (snap.phase === "leaf" ? PALETTE.emerald : PALETTE.brassBright) : PALETTE.text;
            const glow = isActive ? (snap.phase === "leaf" ? PALETTE.emeraldGlow : PALETTE.brassGlow) : null;

            if (glow) {
                svg.appendChild(svgEl("circle", { cx: nd.x, cy: nd.y, r: nodeRadius + 5, fill: "none", stroke: glow, "stroke-width": 4.5 }));
            }
            svg.appendChild(svgEl("circle", { cx: nd.x, cy: nd.y, r: nodeRadius, fill, stroke: border, "stroke-width": isActive ? 2.2 : 1.5 }));
            const txt = String(nd.val);
            svg.appendChild(svgEl("text", { x: nd.x, y: nd.y, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(txt, nodeRadius * 1.6, 13, 8.8, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, txt));
        }
    }

    // Middle Right Card: Active call frame + inorderIndex map
    const sideX = 584;
    const sideW = 304;
    drawCard(svg, sideX, midY, sideW, midH);
    svg.appendChild(svgEl("text", { x: sideX + 18, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "CALL STATE & INDEX MAP"));

    const vars = [
        ["inStart / postStart", activeRange ? `${activeRange.inStart}  /  ${activeRange.postStart}` : "-  /  -"],
        ["subLen", activeRange ? String(activeRange.subLen) : "-"],
        ["rootVal / rootInIdx", snap.pivotInIdx !== null ? `${inorder[snap.pivotInIdx]}  @  ${snap.pivotInIdx}` : "-"],
        ["leftLen / rightLen", snap.leftLen !== null ? `${snap.leftLen}  /  ${snap.rightLen}` : "-"],
    ];
    vars.forEach(([k, v], idx) => {
        const y = midY + 38 + idx * 28;
        drawCard(svg, sideX + 14, y, sideW - 28, 24, PALETTE.border, 1, PALETTE.cardInner, 6);
        svg.appendChild(svgEl("text", { x: sideX + 24, y: y + 12, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "dominant-baseline": "central" }, k));
        svg.appendChild(svgEl("text", { x: sideX + sideW - 24, y: y + 12, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 11, "font-weight": 700, "text-anchor": "end", "dominant-baseline": "central" }, v));
    });

    // inorderIndex chips grid
    const mapTopY = midY + 158;
    svg.appendChild(svgEl("text", { x: sideX + 18, y: mapTopY, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 10.5, "font-weight": 700, "dominant-baseline": "central" }, `inorderIndex (size = ${snap.mapEntries.length})`));
    const cols = 3;
    const chipW = Math.floor((sideW - 28 - (cols - 1) * 6) / cols);
    const chipH = 22;
    const visibleMap = snap.mapEntries.slice(0, 12);
    visibleMap.forEach((entry, idx) => {
        const r = Math.floor(idx / cols);
        const c = idx % cols;
        const cx = sideX + 14 + c * (chipW + 6);
        const cy = mapTopY + 14 + r * (chipH + 6);
        const isHit = snap.pivotInIdx !== null && entry.key === inorder[snap.pivotInIdx];
        const isNew = snap.phase === "map" && entry.idx === snap.mapIdx;
        drawCard(
            svg, cx, cy, chipW, chipH,
            isHit ? PALETTE.brass : isNew ? PALETTE.teal : PALETTE.border,
            isHit || isNew ? 1.5 : 1,
            isHit ? PALETTE.brassBg : isNew ? PALETTE.tealBg : PALETTE.cardInner,
            6
        );
        const lbl = `${entry.key}->${entry.idx}`;
        svg.appendChild(svgEl("text", {
            x: cx + chipW / 2, y: cy + chipH / 2,
            fill: isHit ? PALETTE.brassBright : isNew ? PALETTE.tealBright : PALETTE.textMuted,
            "font-family": FONT_MONO, "font-size": fitFontSize(lbl, chipW - 8, 10, 8.2, true),
            "font-weight": isHit || isNew ? 700 : 500, "text-anchor": "middle", "dominant-baseline": "central",
        }, lbl));
    });
    if (snap.mapEntries.length > 12) {
        svg.appendChild(svgEl("text", { x: sideX + sideW / 2, y: mapTopY + 14 + 4 * (chipH + 6) + 6, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle" }, `+${snap.mapEntries.length - 12} more entries`));
    }

    // Bottom status bar
    const retTone = snap.phase === "done" ? PALETTE.emerald : PALETTE.border;
    drawCard(svg, 32, bottomY, 856, bottomH, retTone, snap.phase === "done" ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: bottomY + bottomH / 2, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "STACK"));
    const stackTxt = snap.stackLabel || "(idle)";
    svg.appendChild(svgEl("text", { x: 108, y: bottomY + bottomH / 2, fill: snap.phase === "done" ? PALETTE.emerald : PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(stackTxt, 480, 11.5, 9, true), "dominant-baseline": "central" }, stackTxt));
    svg.appendChild(svgEl("text", { x: 868, y: bottomY + bottomH / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "end", "dominant-baseline": "central" }, "O(n log n) time  |  O(n) space"));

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

function validateAndParsePair(inorder, postorder) {
    if (!Array.isArray(inorder) || !Array.isArray(postorder)) {
        throw new Error("Both inorder and postorder must be integer arrays.");
    }
    if (inorder.length === 0 || inorder.length !== postorder.length) {
        throw new Error("inorder and postorder must be non-empty and have the same length.");
    }
    if (inorder.length > 15) {
        throw new Error("Please use at most 15 nodes for clear visualization.");
    }
    if (!inorder.every(Number.isInteger) || !postorder.every(Number.isInteger)) {
        throw new Error("All values in inorder and postorder must be integers.");
    }
    const inSet = new Set(inorder);
    if (inSet.size !== inorder.length) {
        throw new Error("inorder values must be unique.");
    }
    const postSet = new Set(postorder);
    if (postSet.size !== postorder.length) {
        throw new Error("postorder values must be unique.");
    }
    for (const v of postorder) {
        if (!inSet.has(v)) {
            throw new Error(`Value ${v} in postorder does not exist in inorder.`);
        }
    }
}

export default {
    id: 106,
    title: "106. Construct Binary Tree from Inorder and Postorder Traversal",
    subtitle: "Uses the end of `postorder` as the subtree root, then splits `inorder` via `inorderIndex`.",
    stageOnly: true,
    presets: [
        { name: "LeetCode Example", input: { inorder: [9, 3, 15, 20, 7], postorder: [9, 15, 7, 20, 3] } },
        { name: "Balanced (7 nodes)", input: { inorder: [4, 2, 5, 1, 6, 3, 7], postorder: [4, 5, 2, 6, 7, 3, 1] } },
        { name: "Left-Skewed", input: { inorder: [4, 3, 2, 1], postorder: [4, 3, 2, 1] } },
        { name: "Single Node", input: { inorder: [-1], postorder: [-1] } },
    ],
    fields: [
        { key: "inorder", label: "inorder (comma-separated unique ints)", type: "array", placeholder: "9, 3, 15, 20, 7" },
        { key: "postorder", label: "postorder (comma-separated unique ints)", type: "array", placeholder: "9, 15, 7, 20, 3" },
    ],
    code: [
        "TreeNode* buildSubtree(vector<int>& inorder, vector<int>& postorder,",
        "                       int inStart, int postStart, int subLen,",
        "                       map<int, int>& inorderIndex) {",
        "    if (subLen < 1) return NULL;",
        "    if (subLen == 1) return new TreeNode(inorder[inStart]);",
        "",
        "    int rootVal = postorder[postStart + subLen - 1];",
        "    TreeNode* root = new TreeNode(rootVal);",
        "    int rootInIdx = inorderIndex[rootVal];",
        "    int leftLen = rootInIdx - inStart;",
        "    int rightLen = subLen - leftLen - 1;",
        "",
        "    root->left = buildSubtree(inorder, postorder, inStart, postStart, leftLen, inorderIndex);",
        "    root->right = buildSubtree(inorder, postorder, rootInIdx + 1, postStart + leftLen, rightLen, inorderIndex);",
        "    return root;",
        "}",
    ],
    randomInput() {
        const count = 4 + Math.floor(Math.random() * 6);
        const pool = new Set();
        while (pool.size < count) {
            pool.add(Math.floor(Math.random() * 39) - 9);
        }
        const vals = [...pool];
        let next = 0;
        function makeRandTree(k) {
            if (k <= 0) return null;
            const val = vals[next++];
            const leftCount = Math.floor(Math.random() * k);
            return { val, left: makeRandTree(leftCount), right: makeRandTree(k - 1 - leftCount) };
        }
        const root = makeRandTree(count);
        const inorder = [];
        const postorder = [];
        const walkIn = (nd) => {
            if (!nd) return;
            walkIn(nd.left);
            inorder.push(nd.val);
            walkIn(nd.right);
        };
        const walkPost = (nd) => {
            if (!nd) return;
            walkPost(nd.left);
            walkPost(nd.right);
            postorder.push(nd.val);
        };
        walkIn(root);
        walkPost(root);
        return { inorder, postorder };
    },
    trace(input) {
        const inorder = input?.inorder;
        const postorder = input?.postorder;
        validateAndParsePair(inorder, postorder);

        const n = inorder.length;
        const inorderIndex = new Map();
        const mapEntries = [];
        const steps = [];
        const builtNodes = [];
        const builtInIdx = new Set();
        const callStack = [];
        let maxPossibleDepth = 0;

        // Pre-validate compatibility with a silent dry run so invalid permutations fail cleanly
        function dryCheck(inStart, postStart, subLen, depth) {
            if (subLen < 1) return;
            maxPossibleDepth = Math.max(maxPossibleDepth, depth);
            if (subLen === 1) {
                if (inorder[inStart] !== postorder[postStart]) {
                    throw new Error("inorder and postorder do not represent the same binary tree.");
                }
                return;
            }
            const rootVal = postorder[postStart + subLen - 1];
            const idx = inorder.indexOf(rootVal);
            if (idx < inStart || idx >= inStart + subLen) {
                throw new Error("inorder and postorder do not represent the same binary tree.");
            }
            const leftLen = idx - inStart;
            const rightLen = subLen - leftLen - 1;
            dryCheck(inStart, postStart, leftLen, depth + 1);
            dryCheck(idx + 1, postStart + leftLen, rightLen, depth + 1);
        }
        dryCheck(0, 0, n, 0);

        const cloneNodes = () => builtNodes.map((nd) => ({ ...nd }));
        const cloneMap = () => mapEntries.map((e) => ({ ...e }));
        const formatStack = () => callStack.length === 0 ? "(empty)" : callStack.map((f) => `[${f.inStart},${f.inStart + f.subLen - 1}]`).join(" -> ");

        // Build inorderIndex map steps
        for (let i = 0; i < n; i += 1) {
            inorderIndex.set(inorder[i], i);
            mapEntries.push({ key: inorder[i], idx: i });
        }
        steps.push(
            makeStep(
                "Build inorderIndex map",
                `Mapped all ${n} values from inorder to their 0-based indices for O(log n) lookup.`,
                {
                    inorder, postorder,
                    badgeText: "INDEX MAP", badgeTone: "teal", badgeIcon: null,
                    phase: "map", mapIdx: n - 1, activeRange: null,
                    pivotInIdx: null, pivotPostIdx: null, leftLen: null, rightLen: null,
                    nodes: [], builtInIdx: new Set(), activeNodeIdx: null, emptyChildHint: null,
                    mapEntries: cloneMap(), stackLabel: "buildTree -> ready to recurse",
                    maxPossibleDepth,
                }
            )
        );

        function buildSubtree(inStart, postStart, subLen, parentInIdx, side, depth) {
            if (subLen < 1) {
                steps.push(
                    makeStep(
                        "Empty slice: return NULL",
                        `subLen = ${subLen} < 1, so the ${side || "root"} child is NULL.`,
                        {
                            inorder, postorder,
                            badgeText: "BASE NULL", badgeTone: "neutral", badgeIcon: null,
                            phase: "null", activeRange: { inStart, postStart, subLen },
                            pivotInIdx: null, pivotPostIdx: null, leftLen: null, rightLen: null,
                            nodes: cloneNodes(), builtInIdx: new Set(builtInIdx), activeNodeIdx: parentInIdx,
                            emptyChildHint: parentInIdx !== null ? { parentInIdx, side } : null,
                            mapEntries: cloneMap(), stackLabel: formatStack(),
                            maxPossibleDepth,
                        }
                    )
                );
                return;
            }

            callStack.push({ inStart, postStart, subLen });

            if (subLen === 1) {
                const val = inorder[inStart];
                builtNodes.push({ inIdx: inStart, val, parentInIdx, side, depth });
                builtInIdx.add(inStart);
                steps.push(
                    makeStep(
                        `Leaf base case: create ${val}`,
                        `subLen == 1 at inStart = ${inStart}; return new TreeNode(${val}).`,
                        {
                            inorder, postorder,
                            badgeText: "LEAF NODE", badgeTone: "emerald", badgeIcon: "check",
                            phase: "leaf", activeRange: { inStart, postStart, subLen },
                            pivotInIdx: inStart, pivotPostIdx: postStart, leftLen: 0, rightLen: 0,
                            nodes: cloneNodes(), builtInIdx: new Set(builtInIdx), activeNodeIdx: inStart, emptyChildHint: null,
                            mapEntries: cloneMap(), stackLabel: formatStack(),
                            maxPossibleDepth,
                        }
                    )
                );
                callStack.pop();
                return;
            }

            const pivotPostIdx = postStart + subLen - 1;
            const rootVal = postorder[pivotPostIdx];
            const rootInIdx = inorderIndex.get(rootVal);
            const leftLen = rootInIdx - inStart;
            const rightLen = subLen - leftLen - 1;

            builtNodes.push({ inIdx: rootInIdx, val: rootVal, parentInIdx, side, depth });
            builtInIdx.add(rootInIdx);

            steps.push(
                makeStep(
                    `Create root ${rootVal} (left=${leftLen}, right=${rightLen})`,
                    `Read postorder[${pivotPostIdx}] = ${rootVal}, locate at inorder[${rootInIdx}], split into leftLen=${leftLen} and rightLen=${rightLen}.`,
                    {
                        inorder, postorder,
                        badgeText: "SPLIT SUBTREE", badgeTone: "brass", badgeIcon: null,
                        phase: "split", activeRange: { inStart, postStart, subLen },
                        pivotInIdx: rootInIdx, pivotPostIdx, leftLen, rightLen,
                        nodes: cloneNodes(), builtInIdx: new Set(builtInIdx), activeNodeIdx: rootInIdx, emptyChildHint: null,
                        mapEntries: cloneMap(), stackLabel: formatStack(),
                        maxPossibleDepth,
                    }
                )
            );

            buildSubtree(inStart, postStart, leftLen, rootInIdx, "left", depth + 1);
            buildSubtree(rootInIdx + 1, postStart + leftLen, rightLen, rootInIdx, "right", depth + 1);
            callStack.pop();
        }

        buildSubtree(0, 0, n, null, "root", 0);

        steps.push(
            makeStep(
                `Complete: returned root ${postorder[n - 1]}`,
                `All ${n} nodes reconstructed with exact inorder and postorder alignment.`,
                {
                    inorder, postorder,
                    badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                    phase: "done", activeRange: null,
                    pivotInIdx: null, pivotPostIdx: null, leftLen: null, rightLen: null,
                    nodes: cloneNodes(), builtInIdx: new Set(builtInIdx), activeNodeIdx: null, emptyChildHint: null,
                    mapEntries: cloneMap(), stackLabel: `return root (${postorder[n - 1]})`,
                    maxPossibleDepth,
                }
            )
        );

        const playbackTruncated = steps.length > 180;
        if (playbackTruncated) steps.length = 180;
        // Inorder indices distinguish left and right children even for equal values.
        const byIndex = new Map(builtNodes.map(node => [node.inIdx, node]));
        for (const node of builtNodes) {
            if (node.parentInIdx === null) continue;
            const parent = byIndex.get(node.parentInIdx);
            parent[node.inIdx < node.parentInIdx ? "left" : "right"] = node;
        }
        const result = [];
        const queue = [builtNodes[0]];
        for (const node of queue) {
            result.push(node?.val ?? null);
            if (node) queue.push(node.left, node.right);
        }
        while (result.at(-1) === null) result.pop();
        Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated });
        return steps;
    },
};
