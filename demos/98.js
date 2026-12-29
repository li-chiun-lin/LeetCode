/**
 * Interactive GIF-parity atelier SVG visualization for LeetCode #98:
 * Validate Binary Search Tree.
 * Grounded strictly in `0/98. Validate Binary Search Tree.md`:
 *   - bool validate(TreeNode *root, long lower, long upper)
 *   - Base case: if (!root) return true;
 *   - Strict check: lower < root->val && root->val < upper
 *   - Recurse: validate(root->left, lower, root->val) && validate(root->right, root->val, upper)
 *   - Start at root with ((long)INT_MIN - 1, (long)INT_MAX + 1)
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
    drawVectorIcon,
    estTextWidth,
    fitFontSize,
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

const INT_MIN_MINUS_1 = -2147483649;
const INT_MAX_PLUS_1 = 2147483648;
const INT_MIN = -2147483648;
const INT_MAX = 2147483647;

function parseLevelOrderTree(raw) {
    const str = String(raw ?? "").trim();
    if (!str) return { root: null, tokens: [] };
    const tokens = str.split(",").map((t) => t.trim());
    if (tokens.length > 31) {
        throw new Error("Please enter at most 31 level-order tokens.");
    }
    const vals = tokens.map((t) => {
        if (t.toLowerCase() === "null" || t === "") return null;
        const num = Number(t);
        if (!Number.isInteger(num)) {
            throw new Error(`Invalid tree value "${t}". Use integers or "null".`);
        }
        return num;
    });
    if (vals[0] === null) return { root: null, tokens: ["null"] };

    let nextId = 0;
    const makeNode = (val, tokenIdx) => ({ id: nextId++, val, tokenIdx, left: null, right: null });
    const root = makeNode(vals[0], 0);
    const q = [root];
    let idx = 1;
    while (q.length > 0 && idx < vals.length) {
        const cur = q.shift();
        if (idx < vals.length) {
            if (vals[idx] !== null) {
                cur.left = makeNode(vals[idx], idx);
                q.push(cur.left);
            }
            idx += 1;
        }
        if (idx < vals.length) {
            if (vals[idx] !== null) {
                cur.right = makeNode(vals[idx], idx);
                q.push(cur.right);
            }
            idx += 1;
        }
    }
    return { root, tokens: vals.map((v) => (v === null ? "null" : v)) };
}

function fmtCompactVal(v) {
    if (v === INT_MIN) return "-2.1e9";
    if (v === INT_MAX) return "2.1e9";
    const s = String(v);
    if (s.length <= 6) return s;
    const abs = Math.abs(v);
    if (abs >= 1e9) return `${(v / 1e9).toFixed(1)}B`;
    if (abs >= 1e6) return `${(v / 1e6).toFixed(1)}M`;
    if (abs >= 1e4) return `${(v / 1e3).toFixed(0)}k`;
    return s;
}

function fmtBound(v, compact = false) {
    if (v <= INT_MIN_MINUS_1) return "-inf";
    if (v >= INT_MAX_PLUS_1) return "+inf";
    return compact ? fmtCompactVal(v) : String(v);
}

function fmtRange(lo, hi, compact = false) {
    const sep = compact ? "," : ", ";
    return `(${fmtBound(lo, compact)}${sep}${fmtBound(hi, compact)})`;
}

function collectTreeMeta(root) {
    const nodes = [];
    const edges = [];
    const parentById = new Map();
    const allVals = [];
    const inorderIdx = new Map();
    let maxDepth = 0;
    let cursor = 0;

    function dfs(node, depth, parent) {
        if (!node) return;
        maxDepth = Math.max(maxDepth, depth);
        if (parent) {
            parentById.set(node.id, parent.id);
            edges.push({
                u: parent.id,
                v: node.id,
                side: parent.left === node ? "left" : "right",
                parentVal: parent.val,
            });
        }
        dfs(node.left, depth + 1, node);
        inorderIdx.set(node.id, cursor);
        cursor += 1;
        nodes.push({ id: node.id, val: node.val, depth, xOrd: inorderIdx.get(node.id), hasChildren: Boolean(node.left || node.right) });
        allVals.push(node.val);
        dfs(node.right, depth + 1, node);
    }

    dfs(root, 0, null);
    return { nodes, edges, parentById, allVals, count: nodes.length, maxDepth };
}

function computeTreeLayout(meta, treeX0, treeY0, treeW) {
    const { nodes, count, maxDepth } = meta;
    if (count === 0) {
        return {
            positions: new Map(),
            nodeR: 22,
            midH: 312,
            pillH: 18,
            pillOffsetY: 36,
            isDense: false,
            isCompactDepth: false,
        };
    }

    // Dynamic vertical scaling — exact 312px height for typical trees, grows smoothly for deep skewed trees.
    const isDense = count > 9;
    const isVeryDense = count > 18;
    const nodeR = count <= 5 && maxDepth <= 2
        ? 22
        : count <= 7 && maxDepth <= 3
            ? 20
            : count <= 11 && maxDepth <= 4
                ? 17
                : count <= 18
                    ? 14
                    : 11.5;

    const pillH = isDense ? 15 : 18;
    const pillOffsetY = nodeR + (isDense ? 11 : 14);
    const minLevelGap = maxDepth <= 2
        ? 90
        : maxDepth <= 3
            ? 74
            : maxDepth <= 4
                ? 58
                : maxDepth <= 6
                    ? 52
                    : 44;

    const topPad = 70;
    const bottomPad = isDense ? 38 : 48;
    const neededH = topPad + maxDepth * minLevelGap + bottomPad;
    const midH = Math.max(312, Math.min(760, neededH));

    const usableTop = treeY0 + topPad;
    const usableBottom = treeY0 + midH - bottomPad;
    const levelGap = maxDepth === 0 ? 0 : Math.min(96, (usableBottom - usableTop) / maxDepth);
    const startY = maxDepth === 0 ? treeY0 + midH * 0.44 : usableTop + ((usableBottom - usableTop) - levelGap * maxDepth) * 0.42;

    // Dynamic horizontal inorder placement with generous margins so node circles & bound pills stay inside the card.
    const sidePad = isVeryDense ? 24 : isDense ? 30 : count <= 3 ? 118 : count <= 5 ? 92 : 44;
    const usableW = Math.max(120, treeW - sidePad * 2);
    const positions = new Map();

    if (count === 1) {
        positions.set(nodes[0].id, {
            x: treeX0 + treeW / 2,
            y: startY,
            val: nodes[0].val,
            depth: 0,
            xOrd: 0,
        });
    } else {
        const xStep = usableW / (count - 1);
        for (const nd of nodes) {
            positions.set(nd.id, {
                x: treeX0 + sidePad + nd.xOrd * xStep,
                y: startY + nd.depth * levelGap,
                val: nd.val,
                depth: nd.depth,
                xOrd: nd.xOrd,
            });
        }
    }

    return {
        positions,
        nodeR,
        midH,
        pillH,
        pillOffsetY,
        isDense,
        isCompactDepth: maxDepth > 5,
    };
}

function computeNumberLineScale(allVals, interval, checkVal) {
    const finite = [...allVals];
    if (interval) {
        if (interval[0] > INT_MIN_MINUS_1) finite.push(interval[0]);
        if (interval[1] < INT_MAX_PLUS_1) finite.push(interval[1]);
    }
    if (checkVal !== null && checkVal !== undefined) finite.push(checkVal);

    if (finite.length === 0) {
        return { nlMin: -2, nlMax: 2, ticks: [-1, 0, 1], compactTicks: false };
    }

    const dMin = Math.min(...finite);
    const dMax = Math.max(...finite);
    const span = dMax - dMin;

    // Exact match to make_gif_98.py for [3..7] -> nlMin=1, nlMax=9, ticks=[2,3,4,5,6,7,8].
    if (span === 0) {
        const c = dMin;
        return { nlMin: c - 3, nlMax: c + 3, ticks: [c - 2, c - 1, c, c + 1, c + 2], compactTicks: Math.abs(c) >= 1e5 };
    }
    if (span <= 6) {
        const nlMin = dMin - 2;
        const nlMax = dMax + 2;
        const ticks = [];
        for (let t = nlMin + 1; t < nlMax; t += 1) ticks.push(t);
        return { nlMin, nlMax, ticks, compactTicks: Math.max(Math.abs(dMin), Math.abs(dMax)) >= 1e5 };
    }
    if (span <= 14) {
        const nlMin = dMin - 1;
        const nlMax = dMax + 1;
        const step = span <= 10 ? 1 : 2;
        const ticks = [];
        const first = Math.ceil((nlMin + 0.5) / step) * step;
        for (let t = first; t < nlMax; t += step) ticks.push(t);
        return { nlMin, nlMax, ticks, compactTicks: Math.max(Math.abs(dMin), Math.abs(dMax)) >= 1e5 };
    }

    // Large or 32-bit extreme spans: clean nice-step ticks + explicit endpoints.
    const pad = Math.max(1, span * 0.12);
    const nlMin = dMin - pad;
    const nlMax = dMax + pad;
    const rawStep = span / 6;
    const pow10 = Math.pow(10, Math.floor(Math.log10(rawStep)));
    const frac = rawStep / pow10;
    const niceMult = frac <= 1.5 ? 1 : frac <= 3.5 ? 2 : frac <= 7.5 ? 5 : 10;
    const step = niceMult * pow10;
    const ticks = [];
    const startTick = Math.ceil((dMin - pad * 0.15) / step) * step;
    for (let t = startTick; t <= dMax + pad * 0.15 && ticks.length < 9; t += step) {
        ticks.push(Math.round(t));
    }
    return { nlMin, nlMax, ticks, compactTicks: Math.max(Math.abs(dMin), Math.abs(dMax)) >= 1e5 };
}

function drawViolationArc(svg, pAnc, pBad, nodeR, labelText, treeBounds, isDirectParent, badSide) {
    const g = svgEl("g", { class: "pv-atelier-beam" });

    const dx = pBad.x - pAnc.x;
    const dy = pBad.y - pAnc.y;
    const dist = Math.hypot(dx, dy) || 1;
    const ux = dx / dist;
    const uy = dy / dist;

    // Curve outward away from direct edges so the dashed crimson arc is unmistakable.
    let nx = -uy;
    let ny = ux;
    if (isDirectParent) {
        // For immediate parent (e.g. duplicate key 2,2,2), bow outward to the outer side.
        if (badSide === "left") {
            if (nx > 0) {
                nx = -nx;
                ny = -ny;
            }
        } else if (nx < 0) {
            nx = -nx;
            ny = -ny;
        }
    } else if (dx >= 0) {
        // Subtree trap in right branch (like 5 -> 3): bow cleanly to the left-under side.
        if (nx > 0) {
            nx = -nx;
            ny = -ny;
        }
    } else if (nx < 0) {
        // Subtree trap in left branch: bow cleanly to the right-under side.
        nx = -nx;
        ny = -ny;
    }

    const bow = isDirectParent ? Math.max(36, nodeR * 1.9) : Math.max(46, Math.min(82, dist * 0.34));
    let ctrlX = (pAnc.x + pBad.x) / 2 + nx * bow;
    let ctrlY = (pAnc.y + pBad.y) / 2 + ny * bow;
    ctrlX = Math.max(treeBounds.x0 + 20, Math.min(treeBounds.x1 - 20, ctrlX));
    ctrlY = Math.max(treeBounds.y0 + 36, Math.min(treeBounds.y1 - 24, ctrlY));

    // Anchor start/end just outside the node circles along the curve tangents.
    const aDirX = ctrlX - pAnc.x;
    const aDirY = ctrlY - pAnc.y;
    const aLen = Math.hypot(aDirX, aDirY) || 1;
    const p0 = [pAnc.x + (aDirX / aLen) * (nodeR + 2), pAnc.y + (aDirY / aLen) * (nodeR + 2)];

    const bDirX = ctrlX - pBad.x;
    const bDirY = ctrlY - pBad.y;
    const bLen = Math.hypot(bDirX, bDirY) || 1;
    const p2 = [pBad.x + (bDirX / bLen) * (nodeR + 3), pBad.y + (bDirY / bLen) * (nodeR + 3)];
    const p1 = [ctrlX, ctrlY];

    const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
    g.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.crimsonGlow, "stroke-width": 6, "stroke-linecap": "round", opacity: 0.72 }));
    g.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.crimson, "stroke-width": 2.3, "stroke-dasharray": "6 5", "stroke-linecap": "round" }));

    const tanFrom = quadBezierPoint(p0, p1, p2, 0.84);
    drawArrowhead(g, tanFrom, p2, PALETTE.crimson, 8.5, 4.6);

    // Label pill positioned along the curve apex, clamped safely inside the tree card.
    const apex = quadBezierPoint(p0, p1, p2, 0.52);
    const pillW = Math.max(82, Math.min(148, Math.ceil(estTextWidth(labelText, 10, true) + 18)));
    const pillX = Math.max(treeBounds.x0 + 12 + pillW / 2, Math.min(treeBounds.x1 - 12 - pillW / 2, apex[0]));
    const pillY = Math.max(treeBounds.y0 + 44, Math.min(treeBounds.y1 - 20, apex[1]));
    drawPill(g, pillX, pillY, pillW, 19, labelText, {
        fill: PALETTE.crimsonBg,
        border: PALETTE.crimson,
        fg: PALETTE.crimsonBright,
        fontFamily: FONT_MONO,
        fontSize: 10,
        fontWeight: 700,
        strokeWidth: 1.3,
    });

    svg.appendChild(g);
}

function drawBoundPill(parent, cx, cy, text, tone, pillH, treeBounds, maxW) {
    const fSize = pillH <= 15 ? 8.4 : 9.8;
    const rawW = Math.ceil(estTextWidth(text, fSize, true) + 12);
    const w = Math.max(pillH <= 15 ? 42 : 56, Math.min(maxW, rawW));
    const safeCx = Math.max(treeBounds.x0 + 6 + w / 2, Math.min(treeBounds.x1 - 6 - w / 2, cx));
    const safeCy = Math.max(treeBounds.y0 + 34, Math.min(treeBounds.y1 - pillH / 2 - 4, cy));

    parent.appendChild(
        svgEl("rect", {
            x: safeCx - w / 2,
            y: safeCy - pillH / 2,
            width: w,
            height: pillH,
            rx: 5,
            fill: tone.fill,
            stroke: tone.border,
            "stroke-width": 1.15,
        })
    );
    parent.appendChild(
        svgEl(
            "text",
            {
                x: safeCx,
                y: safeCy,
                fill: tone.fg,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(text, w - 8, fSize, 7.2, true),
                "font-weight": 600,
                "text-anchor": "middle",
                "dominant-baseline": "central",
            },
            text
        )
    );
}

function renderValidateBstSvg(snap) {
    const {
        meta,
        badgeMode,
        badgeText,
        badgeIcon,
        statusText,
        nodeStates,
        nodeBounds,
        edgeStates,
        stackFrames,
        interval,
        checkVal,
        checkOk,
        lineCaption,
        violation,
        showSkippedTags,
        travelEdge,
        treeSubtitle,
    } = snap;

    const padX = 32;
    const midY0 = 68;
    const treeX0 = padX;
    const treeW = 540;
    const treeX1 = treeX0 + treeW;
    const stackX0 = treeX1 + 18;
    const stackX1 = 920 - padX;
    const stackW = stackX1 - stackX0;

    const layout = computeTreeLayout(meta, treeX0, midY0, treeW);
    const { positions, nodeR, pillH, pillOffsetY, isDense } = layout;

    // Ensure stack card also fits comfortably (windows cleanly when depth > maxVisibleFrames).
    const midH = layout.midH;
    const midY1 = midY0 + midH;
    const lineY0 = midY1 + 18;
    const lineH = 98;
    const lineY1 = lineY0 + lineH;
    const totalH = lineY1 + 22;

    const badgeTone =
        badgeMode === "done-false" || badgeMode === "violation"
            ? "crimson"
            : badgeMode === "done-true" || badgeMode === "valid"
                ? "emerald"
                : badgeMode === "active"
                    ? "brass"
                    : "neutral";

    const svg = createAtelierCanvas(920, totalH, `Validate Binary Search Tree state: ${badgeText}`);

    // 1. Atelier Header
    drawAtelierHeader(svg, {
        title: "98. Validate Binary Search Tree",
        subtitle: `|  ${treeSubtitle}`,
        badgeText,
        badgeTone,
        badgeIcon,
        width: 920,
    });

    const treeBounds = { x0: treeX0, y0: midY0, x1: treeX1, y1: midY1 };

    // 2. Left Card: BINARY TREE
    drawCard(svg, treeX0, midY0, treeW, midH, PALETTE.border, 1.4, PALETTE.card, 10);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: treeX0 + 14,
                y: midY0 + 16,
                fill: PALETTE.brass,
                "font-family": FONT_UI,
                "font-size": 11,
                "font-weight": 700,
                "letter-spacing": "0.06em",
                "dominant-baseline": "central",
            },
            "BINARY TREE"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            {
                x: treeX1 - 14,
                y: midY0 + 16,
                fill: badgeMode === "violation" || badgeMode === "done-false" ? PALETTE.crimsonBright : PALETTE.textMuted,
                "font-family": FONT_UI,
                "font-size": fitFontSize(statusText, treeW - 142, 11.5, 9, false),
                "text-anchor": "end",
                "dominant-baseline": "central",
            },
            statusText
        )
    );

    if (meta.count === 0) {
        const cx = treeX0 + treeW / 2;
        const cy = midY0 + midH / 2 + 4;
        drawPill(svg, cx, cy, 132, 38, "root == NULL", {
            fill: PALETTE.emeraldBg,
            border: PALETTE.emerald,
            fg: PALETTE.emerald,
            fontFamily: FONT_MONO,
            fontSize: 13.5,
            fontWeight: 700,
            icon: "check",
            iconScale: 0.9,
        });
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: cx,
                    y: cy + 36,
                    fill: PALETTE.textMuted,
                    "font-family": FONT_UI,
                    "font-size": 12,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                "Empty tree satisfies any (lower, upper) bounds -> return true"
            )
        );
    } else {
        // Draw edges + branch-tightening edge labels
        const edgeLabelsToDraw = [];
        for (const edge of meta.edges) {
            const p0 = positions.get(edge.u);
            const p1 = positions.get(edge.v);
            const est = edgeStates.get(`${edge.u}->${edge.v}`) || "default";
            let ecol = PALETTE.borderStrong;
            let elw = isDense ? 1.6 : 2.0;
            if (est === "active") {
                ecol = PALETTE.brassBright;
                elw = isDense ? 2.4 : 3.0;
            } else if (est === "valid") {
                ecol = PALETTE.emerald;
                elw = isDense ? 2.1 : 2.6;
            } else if (est === "fail") {
                ecol = PALETTE.crimson;
                elw = isDense ? 2.4 : 3.0;
            } else if (est === "muted") {
                ecol = PALETTE.border;
                elw = 1.4;
            }
            svg.appendChild(
                svgEl("line", {
                    x1: p0.x,
                    y1: p0.y,
                    x2: p1.x,
                    y2: p1.y,
                    stroke: ecol,
                    "stroke-width": elw,
                    "stroke-linecap": "round",
                })
            );

            const edgeLen = Math.hypot(p1.x - p0.x, p1.y - p0.y);
            const showEdgeLbl = !isDense || est === "active" || est === "fail" || edgeLen >= 58;
            if (showEdgeLbl) {
                const sym = edge.side === "left" ? "<" : ">";
                const lbl = isDense ? `${sym}${fmtCompactVal(edge.parentVal)}` : `${sym} ${fmtCompactVal(edge.parentVal)}`;
                const mx = (p0.x + p1.x) / 2;
                const my = (p0.y + p1.y) / 2;
                const ox = edge.side === "left" ? (isDense ? -10 : -16) : isDense ? 10 : 18;
                const oy = isDense ? -5 : -7;
                edgeLabelsToDraw.push({ mx: mx + ox, my: my + oy, lbl, ecol, est });
            }
        }

        for (const el of edgeLabelsToDraw) {
            const pw = Math.max(isDense ? 28 : 34, Math.ceil(estTextWidth(el.lbl, isDense ? 8.8 : 10.2, true) + 10));
            const ph = isDense ? 14 : 17;
            svg.appendChild(
                svgEl("rect", {
                    x: el.mx - pw / 2,
                    y: el.my - ph / 2,
                    width: pw,
                    height: ph,
                    rx: 4.5,
                    fill: PALETTE.cardInner,
                    stroke: el.est === "default" ? PALETTE.border : el.ecol,
                    "stroke-width": 1,
                })
            );
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: el.mx,
                        y: el.my,
                        fill: el.est === "active" || el.est === "valid" || el.est === "fail" ? el.ecol : el.est === "muted" ? PALETTE.textSubtle : PALETTE.textMuted,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(el.lbl, pw - 6, isDense ? 8.8 : 10.2, 7.4, true),
                        "font-weight": 600,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    el.lbl
                )
            );
        }

        // Draw nodes first, then bound pills (active/failing pills on top so dense trees never hide them).
        const deferredPills = [];
        for (const nd of meta.nodes) {
            const pos = positions.get(nd.id);
            const st = nodeStates.get(nd.id) || "default";
            let fill = PALETTE.cardInner;
            let stroke = PALETTE.borderStrong;
            let fg = PALETTE.text;
            let lw = isDense ? 1.6 : 2.0;

            if (st === "active") {
                svg.appendChild(svgEl("circle", { cx: pos.x, cy: pos.y, r: nodeR + 6.5, fill: PALETTE.brassGlow, opacity: 0.55 }));
                fill = PALETTE.brassBg;
                stroke = PALETTE.brassBright;
                fg = "#fffaf2";
                lw = isDense ? 2.3 : 2.8;
            } else if (st === "valid") {
                fill = PALETTE.emeraldBg;
                stroke = PALETTE.emerald;
                fg = PALETTE.emerald;
                lw = isDense ? 2.0 : 2.4;
            } else if (st === "fail") {
                svg.appendChild(svgEl("circle", { cx: pos.x, cy: pos.y, r: nodeR + 7.5, fill: PALETTE.crimsonGlow, opacity: 0.72 }));
                fill = PALETTE.crimsonBg;
                stroke = PALETTE.crimson;
                fg = "#fff4f2";
                lw = isDense ? 2.5 : 3.0;
            } else if (st === "muted") {
                fill = PALETTE.cardInner;
                stroke = PALETTE.border;
                fg = PALETTE.textSubtle;
                lw = 1.4;
            }

            const valStr = fmtCompactVal(nd.val);
            const textW = estTextWidth(valStr, isDense ? 11 : 17, true);
            if (textW > nodeR * 1.45) {
                const capW = Math.min(isDense ? 52 : 70, Math.max(nodeR * 2, textW + 14));
                svg.appendChild(
                    svgEl("rect", {
                        x: pos.x - capW / 2,
                        y: pos.y - nodeR,
                        width: capW,
                        height: nodeR * 2,
                        rx: nodeR,
                        fill,
                        stroke,
                        "stroke-width": lw,
                    })
                );
            } else {
                svg.appendChild(svgEl("circle", { cx: pos.x, cy: pos.y, r: nodeR, fill, stroke, "stroke-width": lw }));
            }

            const baseFont = nodeR >= 21 ? 18 : nodeR >= 17 ? 15 : nodeR >= 14 ? 12.5 : 10.5;
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: pos.x,
                        y: pos.y,
                        fill: fg,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(valStr, Math.max(nodeR * 1.65, 42), baseFont, 8, true),
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    valStr
                )
            );

            // Corner check/cross badge
            if (st === "valid" || st === "fail") {
                const br = nodeR >= 18 ? 7.6 : 6.0;
                const bx = pos.x + nodeR * 0.72;
                const by = pos.y - nodeR * 0.72;
                svg.appendChild(
                    svgEl("circle", {
                        cx: bx,
                        cy: by,
                        r: br,
                        fill: st === "valid" ? PALETTE.emeraldBg : PALETTE.crimsonBg,
                        stroke: st === "valid" ? PALETTE.emerald : PALETTE.crimson,
                        "stroke-width": 1.5,
                    })
                );
                drawVectorIcon(svg, bx, by, st === "valid" ? "check" : "cross", st === "valid" ? PALETTE.emerald : PALETTE.crimsonBright, nodeR >= 18 ? 0.68 : 0.54);
            }

            const btxt = nodeBounds.get(nd.id);
            if (btxt && (!isDense || st === "active" || st === "fail" || nd.depth === 0)) {
                const pillTone =
                    st === "fail"
                        ? { fill: PALETTE.crimsonBg, border: PALETTE.crimson, fg: PALETTE.crimsonBright }
                        : st === "valid"
                            ? { fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald }
                            : st === "active"
                                ? { fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright }
                                : { fill: PALETTE.cardInner, border: PALETTE.border, fg: PALETTE.textMuted };
                deferredPills.push({
                    priority: st === "fail" ? 3 : st === "active" ? 2 : 1,
                    cx: pos.x,
                    cy: pos.y + pillOffsetY,
                    text: btxt,
                    tone: pillTone,
                });
            } else if (showSkippedTags && st === "muted" && meta.count <= 9) {
                deferredPills.push({
                    priority: 0,
                    cx: pos.x,
                    cy: pos.y + pillOffsetY,
                    text: "skipped",
                    tone: { fill: PALETTE.cardInner, border: PALETTE.border, fg: PALETTE.textSubtle },
                });
            }
        }

        deferredPills.sort((a, b) => a.priority - b.priority);
        for (const p of deferredPills) {
            drawBoundPill(svg, p.cx, p.cy, p.text, p.tone, pillH, treeBounds, isDense ? 86 : 112);
        }
    }

    // 3. Top-Right Card: DFS CALL STACK
    drawCard(svg, stackX0, midY0, stackW, midH, PALETTE.border, 1.4, PALETTE.card, 10);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: stackX0 + 14,
                y: midY0 + 16,
                fill: PALETTE.brass,
                "font-family": FONT_UI,
                "font-size": 11,
                "font-weight": 700,
                "letter-spacing": "0.06em",
                "dominant-baseline": "central",
            },
            "DFS CALL STACK"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            {
                x: stackX1 - 14,
                y: midY0 + 16,
                fill: PALETTE.textMuted,
                "font-family": FONT_MONO,
                "font-size": 11,
                "text-anchor": "end",
                "dominant-baseline": "central",
            },
            `depth = ${stackFrames.length}`
        )
    );

    const frameX0 = stackX0 + 14;
    const frameW = stackW - 28;
    const baseBottom = midY1 - 24;
    svg.appendChild(
        svgEl("line", {
            x1: frameX0,
            y1: baseBottom + 6,
            x2: frameX0 + frameW,
            y2: baseBottom + 6,
            stroke: PALETTE.borderStrong,
            "stroke-width": 1.5,
        })
    );
    svg.appendChild(
        svgEl(
            "text",
            {
                x: stackX0 + stackW / 2,
                y: midY1 - 10,
                fill: PALETTE.textSubtle,
                "font-family": FONT_MONO,
                "font-size": 9.5,
                "text-anchor": "middle",
                "dominant-baseline": "central",
            },
            "stack bottom"
        )
    );

    if (stackFrames.length === 0) {
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: stackX0 + stackW / 2,
                    y: midY0 + midH / 2,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 12,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                "(empty)"
            )
        );
    } else {
        const frameH = 46;
        const frameGap = 9;
        const pitch = frameH + frameGap;
        const availH = baseBottom - (midY0 + 34);
        const maxSlots = Math.max(1, Math.floor((availH + frameGap) / pitch));

        let hiddenCount = 0;
        let visibleFrames = stackFrames;
        if (stackFrames.length > maxSlots) {
            const showCount = Math.max(1, maxSlots - 1);
            hiddenCount = stackFrames.length - showCount;
            visibleFrames = stackFrames.slice(hiddenCount);
        }

        const startIdxOffset = hiddenCount > 0 ? 1 : 0;
        if (hiddenCount > 0) {
            const ey1 = baseBottom;
            const ey0 = ey1 - 28;
            svg.appendChild(
                svgEl("rect", {
                    x: frameX0,
                    y: ey0,
                    width: frameW,
                    height: 28,
                    rx: 7,
                    fill: PALETTE.cardInner,
                    stroke: PALETTE.border,
                    "stroke-width": 1,
                    "stroke-dasharray": "4 3",
                })
            );
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: frameX0 + frameW / 2,
                        y: (ey0 + ey1) / 2,
                        fill: PALETTE.textSubtle,
                        "font-family": FONT_MONO,
                        "font-size": 10,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    `... ${hiddenCount} lower frame${hiddenCount > 1 ? "s" : ""} ...`
                )
            );
        }

        for (let i = 0; i < visibleFrames.length; i += 1) {
            const fr = visibleFrames[i];
            const isTop = i === visibleFrames.length - 1;
            const fy1 = baseBottom - (startIdxOffset === 1 ? 36 + i * pitch : i * pitch);
            const fy0 = fy1 - frameH;

            let fFill = PALETTE.cardInner;
            let fBorder = PALETTE.borderStrong;
            let fFg = PALETTE.textMuted;
            let fLw = 1.4;
            if (fr.state === "active") {
                fFill = PALETTE.brassBg;
                fBorder = PALETTE.brassBright;
                fFg = PALETTE.text;
                fLw = 2.0;
            } else if (fr.state === "teal") {
                fFill = PALETTE.tealBg;
                fBorder = PALETTE.teal;
                fFg = PALETTE.tealBright;
                fLw = 1.8;
            } else if (fr.state === "valid") {
                fFill = PALETTE.emeraldBg;
                fBorder = PALETTE.emerald;
                fFg = PALETTE.emerald;
                fLw = 1.8;
            } else if (fr.state === "fail") {
                fFill = PALETTE.crimsonBg;
                fBorder = PALETTE.crimson;
                fFg = PALETTE.crimsonBright;
                fLw = 2.0;
            }

            drawCard(svg, frameX0, fy0, frameW, frameH, fBorder, fLw, fFill, 8);

            const callMaxW = isTop ? frameW - 56 : frameW - 22;
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: frameX0 + 11,
                        y: fy0 + 15,
                        fill: fFg,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(fr.call, callMaxW, 12, 8.6, true),
                        "font-weight": 700,
                        "dominant-baseline": "central",
                    },
                    fr.call
                )
            );

            if (isTop) {
                svg.appendChild(
                    svgEl(
                        "text",
                        {
                            x: frameX0 + frameW - 10,
                            y: fy0 + 15,
                            fill: fBorder,
                            "font-family": FONT_UI,
                            "font-size": 9.2,
                            "font-weight": 700,
                            "letter-spacing": "0.05em",
                            "text-anchor": "end",
                            "dominant-baseline": "central",
                        },
                        "TOP"
                    )
                );
            }

            if (fr.returnPill) {
                const pillTone = fr.returnPill === "true" ? TONES.emerald : TONES.crimson;
                const pw = 56;
                drawPill(svg, frameX0 + frameW - 10 - pw / 2, fy1 - 13, pw, 17, fr.returnPill, {
                    fill: pillTone.fill,
                    border: pillTone.border,
                    fg: pillTone.fg,
                    fontFamily: FONT_MONO,
                    fontSize: 9.2,
                    fontWeight: 700,
                    icon: fr.returnPill === "true" ? "check" : "cross",
                    iconScale: 0.68,
                    strokeWidth: 1.1,
                });
                svg.appendChild(
                    svgEl(
                        "text",
                        {
                            x: frameX0 + 11,
                            y: fy1 - 13,
                            fill: fr.state === "active" ? PALETTE.textMuted : fFg,
                            "font-family": FONT_MONO,
                            "font-size": fitFontSize(fr.sub, frameW - pw - 28, 9.6, 8, true),
                            "dominant-baseline": "central",
                        },
                        fr.sub
                    )
                );
            } else {
                svg.appendChild(
                    svgEl(
                        "text",
                        {
                            x: frameX0 + 11,
                            y: fy1 - 13,
                            fill: fr.state === "active" ? PALETTE.textMuted : fFg,
                            "font-family": FONT_MONO,
                            "font-size": fitFontSize(fr.sub, frameW - 22, 9.8, 8, true),
                            "dominant-baseline": "central",
                        },
                        fr.sub
                    )
                );
            }
        }
    }

    // 4. Bottom Card: VALID INTERVAL NUMBER LINE
    const nlOutline =
        badgeMode === "violation" || badgeMode === "done-false"
            ? PALETTE.crimson
            : badgeMode === "valid" || badgeMode === "done-true"
                ? PALETTE.emerald
                : PALETTE.border;
    drawCard(svg, padX, lineY0, 920 - padX * 2, lineH, nlOutline, nlOutline === PALETTE.border ? 1.4 : 1.8, PALETTE.card, 10);

    svg.appendChild(
        svgEl(
            "text",
            {
                x: padX + 14,
                y: lineY0 + 16,
                fill: nlOutline === PALETTE.border ? PALETTE.brass : nlOutline,
                "font-family": FONT_UI,
                "font-size": 11,
                "font-weight": 700,
                "letter-spacing": "0.06em",
                "dominant-baseline": "central",
            },
            "VALID INTERVAL NUMBER LINE"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            {
                x: 920 - padX - 14,
                y: lineY0 + 16,
                fill:
                    badgeMode === "violation" || badgeMode === "done-false"
                        ? PALETTE.crimsonBright
                        : badgeMode === "valid" || badgeMode === "done-true"
                            ? PALETTE.emerald
                            : PALETTE.textMuted,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(lineCaption, 420, 12.2, 9, true),
                "font-weight": 700,
                "text-anchor": "end",
                "dominant-baseline": "central",
            },
            lineCaption
        )
    );

    const nlX0 = padX + 48;
    const nlX1 = 920 - padX - 48;
    const nlY = lineY0 + 60;
    const { nlMin, nlMax, ticks, compactTicks } = computeNumberLineScale(meta.allVals, interval, checkVal);

    const mapX = (v) => {
        if (v <= INT_MIN_MINUS_1) return nlX0;
        if (v >= INT_MAX_PLUS_1) return nlX1;
        const frac = (v - nlMin) / (nlMax - nlMin);
        const raw = nlX0 + frac * (nlX1 - nlX0);
        return Math.max(nlX0 + 24, Math.min(nlX1 - 24, raw));
    };

    // Base axis line
    svg.appendChild(
        svgEl("line", {
            x1: nlX0,
            y1: nlY,
            x2: nlX1,
            y2: nlY,
            stroke: PALETTE.borderStrong,
            "stroke-width": 2,
            "stroke-linecap": "round",
        })
    );

    // Subtle ticks
    for (const tv of ticks) {
        const tx = mapX(tv);
        if (tx <= nlX0 + 16 || tx >= nlX1 - 16) continue;
        svg.appendChild(svgEl("line", { x1: tx, y1: nlY - 6, x2: tx, y2: nlY + 6, stroke: PALETTE.borderStrong, "stroke-width": 1.4 }));
        const tLabel = compactTicks ? fmtCompactVal(tv) : String(tv);
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: tx,
                    y: nlY + 23,
                    fill: PALETTE.textMuted,
                    "font-family": FONT_MONO,
                    "font-size": 11.5,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                tLabel
            )
        );
    }

    // Endpoint labels (-inf / +inf)
    svg.appendChild(
        svgEl("text", { x: nlX0, y: nlY + 23, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "text-anchor": "middle", "dominant-baseline": "central" }, "-inf")
    );
    svg.appendChild(
        svgEl("text", { x: nlX1, y: nlY + 23, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "text-anchor": "middle", "dominant-baseline": "central" }, "+inf")
    );

    // Active open interval shading (lower, upper)
    if (interval) {
        const [lo, hi] = interval;
        const ix0 = mapX(lo);
        const ix1 = mapX(hi);
        const barColor = checkOk === false ? PALETTE.crimson : checkOk === true ? PALETTE.emerald : PALETTE.teal;
        const barOpacity = checkOk === false ? 0.16 : 0.2;

        svg.appendChild(
            svgEl("rect", {
                x: Math.min(ix0, ix1),
                y: nlY - 12,
                width: Math.max(4, Math.abs(ix1 - ix0)),
                height: 24,
                rx: 6,
                fill: barColor,
                opacity: barOpacity,
            })
        );
        svg.appendChild(
            svgEl("line", {
                x1: ix0,
                y1: nlY,
                x2: ix1,
                y2: nlY,
                stroke: barColor,
                "stroke-width": 4,
                "stroke-linecap": "round",
            })
        );

        // Open endpoint glyphs: arrow tips for -inf/+inf, hollow circles for finite exclusive bounds.
        if (lo <= INT_MIN_MINUS_1) {
            drawArrowhead(svg, [nlX0 + 18, nlY], [nlX0 - 4, nlY], barColor, 9, 5.2);
        } else {
            svg.appendChild(svgEl("circle", { cx: ix0, cy: nlY, r: 6.5, fill: PALETTE.card, stroke: barColor, "stroke-width": 2.4 }));
        }
        if (hi >= INT_MAX_PLUS_1) {
            drawArrowhead(svg, [nlX1 - 18, nlY], [nlX1 + 4, nlY], barColor, 9, 5.2);
        } else {
            svg.appendChild(svgEl("circle", { cx: ix1, cy: nlY, r: 6.5, fill: PALETTE.card, stroke: barColor, "stroke-width": 2.4 }));
        }
    }

    // Current node value marker dot on the number line
    if (checkVal !== null && checkVal !== undefined) {
        const vx = mapX(checkVal);
        const mCol = checkOk === false ? PALETTE.crimson : checkOk === true ? PALETTE.emerald : PALETTE.brassBright;
        svg.appendChild(svgEl("circle", { cx: vx, cy: nlY, r: 12.5, fill: mCol, opacity: 0.25 }));
        svg.appendChild(svgEl("circle", { cx: vx, cy: nlY, r: 7.5, fill: mCol, stroke: "#fffcf4", "stroke-width": 2 }));

        const valTag = `val = ${fmtCompactVal(checkVal)}`;
        const tagW = estTextWidth(valTag, 10, true) + 8;
        const safeVx = Math.max(nlX0 + tagW / 2, Math.min(nlX1 - tagW / 2, vx));
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: safeVx,
                    y: nlY - 21,
                    fill: mCol,
                    "font-family": FONT_MONO,
                    "font-size": 10.2,
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                valTag
            )
        );
    }

    // 5. Top Layer: Luminous traversal bead (if descending an edge) + Dashed crimson violation arc
    if (travelEdge && meta.count > 0) {
        const p0 = positions.get(travelEdge.u);
        const p1 = positions.get(travelEdge.v);
        if (p0 && p1) {
            const t = travelEdge.t ?? 0.62;
            const bx = p0.x + (p1.x - p0.x) * t;
            const by = p0.y + (p1.y - p0.y) * t;
            svg.appendChild(svgEl("circle", { cx: bx, cy: by, r: 11, fill: PALETTE.brass, opacity: 0.36 }));
            svg.appendChild(svgEl("circle", { cx: bx, cy: by, r: 5.8, fill: PALETTE.brassBright, stroke: "#fffcf4", "stroke-width": 1.6 }));
        }
    }

    if (violation && positions.has(violation.badId)) {
        const pBad = positions.get(violation.badId);
        const ancId = violation.ancestorId;
        if (ancId !== null && positions.has(ancId)) {
            const pAnc = positions.get(ancId);
            const isDirectParent = meta.parentById.get(violation.badId) === ancId;
            const badSide = meta.edges.find((e) => e.v === violation.badId)?.side || "left";
            drawViolationArc(svg, pAnc, pBad, nodeR, violation.label, treeBounds, isDirectParent, badSide);
        }
    }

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
                    host.appendChild(renderValidateBstSvg(snap));
                },
            },
        ],
    };
}

function formatHeaderTreePreview(tokens) {
    if (tokens.length === 0) return "[]";
    const full = `[${tokens.join(", ")}]`;
    if (full.length <= 30) return full;
    return `${full.slice(0, 27)}...`;
}

export default {
    id: "98",
    title: "Validate Binary Search Tree",
    subtitle:
        "Top-down recursion narrowing the exclusive valid range `(lower, upper)` at every node starting from `(INT_MIN - 1, INT_MAX + 1)`.",
    stageOnly: true,
    presets: [
        { name: "Subtree trap (5,4,6,null,null,3,7)", input: { tree: "5,4,6,null,null,3,7" } },
        { name: "Valid (2,1,3)", input: { tree: "2,1,3" } },
        { name: "Invalid (5,1,4,null,null,3,6)", input: { tree: "5,1,4,null,null,3,6" } },
        { name: "Duplicate key (2,2,2)", input: { tree: "2,2,2" } },
    ],
    fields: [{ key: "tree", label: "tree (level-order)", type: "text", placeholder: "2,1,3" }],
    code: [
        "bool validate(TreeNode *root, long lower, long upper) {",
        "    if (!root)",
        "        return true;",
        "    return lower < root->val &&",
        "           root->val < upper &&",
        "           validate(root->left, lower, root->val) &&",
        "           validate(root->right, root->val, upper);",
        "}",
        "bool isValidBST(TreeNode* root) {",
        "    return validate(root, (long)INT_MIN - 1, (long)INT_MAX + 1);",
        "}",
    ],
    trace(input) {
        const { root, tokens } = parseLevelOrderTree(input?.tree);
        const meta = collectTreeMeta(root);
        const treeSubtitle = formatHeaderTreePreview(tokens);
        const isDense = meta.count > 9;
        const steps = [];
        let playbackTruncated = false;
        const MAX_TRACE_STEPS = 160;

        const nodeStates = new Map();
        const nodeBounds = new Map();
        const edgeStates = new Map();
        const stackFrames = [];
        const visitedSet = new Set();

        let violationInfo = null;
        let violationInterval = null;
        let showSkippedTags = false;

        const snapshot = (overrides) => ({
            meta,
            treeSubtitle,
            nodeStates: new Map(nodeStates),
            nodeBounds: new Map(nodeBounds),
            edgeStates: new Map(edgeStates),
            stackFrames: stackFrames.map((f) => ({ ...f })),
            violation: violationInfo ? { ...violationInfo } : null,
            showSkippedTags,
            travelEdge: null,
            ...overrides,
        });

        const pushStep = (title, note, activeLine, vars, overrides) => {
            if (steps.length >= MAX_TRACE_STEPS - 1) {
                playbackTruncated = true;
                return;
            }
            steps.push(makeStep(title, note, activeLine, vars, snapshot(overrides)));
        };

        const markUnvisitedMuted = () => {
            for (const nd of meta.nodes) {
                if (!visitedSet.has(nd.id) && !nodeStates.has(nd.id)) {
                    nodeStates.set(nd.id, "muted");
                }
            }
            for (const e of meta.edges) {
                const key = `${e.u}->${e.v}`;
                if (!edgeStates.has(key)) {
                    edgeStates.set(key, "muted");
                }
            }
        };

        // Intro frame
        pushStep(
            "Initialize `isValidBST(root)`",
            "Pass wide exclusive bounds `(INT_MIN - 1, INT_MAX + 1)` — rendered as `(-inf, +inf)`.",
            9,
            { lower: "-inf", upper: "+inf" },
            {
                badgeMode: "ready",
                badgeText: "DFS BOUNDS",
                badgeIcon: null,
                statusText: root ? "Start at root with (-inf, +inf)" : "Empty root -> return true",
                interval: [INT_MIN_MINUS_1, INT_MAX_PLUS_1],
                checkVal: null,
                checkOk: null,
                lineCaption: "-inf < val < +inf",
            }
        );

        // Handle empty tree cleanly
        if (!root) {
            stackFrames.push({
                call: "validate(NULL, -inf, +inf)",
                sub: "if (!root) return",
                state: "valid",
                returnPill: "true",
            });
            pushStep(
                "Base case: `root == NULL` -> `true`",
                "An empty binary tree satisfies any `(lower, upper)` bounds.",
                2,
                { node: "NULL", isValidBST: true },
                {
                    badgeMode: "done-true",
                    badgeText: "RETURN TRUE",
                    badgeIcon: "check",
                    statusText: "Empty tree is a valid BST",
                    interval: [INT_MIN_MINUS_1, INT_MAX_PLUS_1],
                    checkVal: null,
                    checkOk: true,
                    lineCaption: "isValidBST = true",
                }
            );
            Object.assign(steps.at(-1), { result: true, computationComplete: true, playbackTruncated });
            return steps;
        }

        function validate(node, lower, upper, lowerSrc, upperSrc, parentId) {
            if (!node) return true;

            const loFull = fmtBound(lower);
            const hiFull = fmtBound(upper);
            const loShort = fmtBound(lower, isDense);
            const hiShort = fmtBound(upper, isDense);
            const rangeText = fmtRange(lower, upper, isDense);
            const fullRange = fmtRange(lower, upper, false);
            const callLabel = `validate(${fmtCompactVal(node.val)}, ${loShort}, ${hiShort})`;

            visitedSet.add(node.id);
            nodeBounds.set(node.id, rangeText);
            nodeStates.set(node.id, "active");

            const edgeKey = parentId !== null ? `${parentId}->${node.id}` : null;
            if (edgeKey) edgeStates.set(edgeKey, "active");

            const frame = {
                call: callLabel,
                sub: `check ${loShort} < ${fmtCompactVal(node.val)} < ${hiShort}`,
                state: "active",
                returnPill: null,
            };
            stackFrames.push(frame);

            const lowerOk = lower < node.val;
            const upperOk = node.val < upper;
            const ok = lowerOk && upperOk;

            // Step A: Inspect current node (omit extra pre-check step only for huge trees if nearing step cap)
            if (meta.count <= 15 || !ok) {
                if (ok) {
                    pushStep(
                        `Check \`${node.val}\` in \`${fullRange}\``,
                        `Verify strict inequality: \`${loFull} < ${node.val} < ${hiFull}\`.`,
                        3,
                        { node: node.val, lower: loFull, upper: hiFull },
                        {
                            badgeMode: "active",
                            badgeText: "CHECK BOUNDS",
                            badgeIcon: "down",
                            statusText: `Check ${fmtCompactVal(node.val)} in ${rangeText}`,
                            interval: [lower, upper],
                            checkVal: node.val,
                            checkOk: null,
                            lineCaption: `${loFull} < ${node.val} < ${hiFull} ?`,
                            travelEdge: parentId !== null ? { u: parentId, v: node.id, t: 0.72 } : null,
                        }
                    );
                }
            }

            if (!ok) {
                nodeStates.set(node.id, "fail");
                if (edgeKey) edgeStates.set(edgeKey, "fail");
                showSkippedTags = true;
                markUnvisitedMuted();

                const failSide = !lowerOk ? "lower" : "upper";
                const boundVal = !lowerOk ? lower : upper;
                const ancId = !lowerOk ? lowerSrc : upperSrc;
                const opStr = !lowerOk ? "<=" : ">=";
                const mustOp = !lowerOk ? ">" : "<";
                violationInfo = {
                    badId: node.id,
                    ancestorId: ancId,
                    label: `must be ${mustOp} ${fmtBound(boundVal, isDense)}`,
                };
                violationInterval = [lower, upper];

                const lineCaption = `${node.val} ${opStr} ${failSide} ${fmtBound(boundVal)} -> INVALID`;
                frame.state = "fail";
                frame.sub = `${loShort} < ${fmtCompactVal(node.val)} < ${hiShort} fails`;
                frame.returnPill = "false";

                pushStep(
                    `Violation at \`${node.val}\`: not in \`${fullRange}\``,
                    `Strict inequality failed (\`${node.val} ${opStr} ${failSide} ${fmtBound(boundVal)}\`) — return \`false\` immediately.`,
                    !lowerOk ? 3 : 4,
                    { node: node.val, lower: loFull, upper: hiFull, valid: false },
                    {
                        badgeMode: "violation",
                        badgeText: "BST VIOLATION",
                        badgeIcon: "cross",
                        statusText: `${fmtCompactVal(node.val)} violates ${failSide} bound ${fmtBound(boundVal, isDense)}!`,
                        interval: [lower, upper],
                        checkVal: node.val,
                        checkOk: false,
                        lineCaption,
                    }
                );

                stackFrames.pop();
                return false;
            }

            // Valid node!
            nodeStates.set(node.id, "valid");
            if (edgeKey) edgeStates.set(edgeKey, "valid");

            const isLeaf = !node.left && !node.right;
            frame.state = "valid";
            frame.sub = isLeaf ? "leaf -> null children" : "OK -> recurse children";
            frame.returnPill = isLeaf ? "true" : null;

            pushStep(
                `Node \`${node.val}\` in \`${fullRange}\` — OK`,
                isLeaf
                    ? "Leaf node passes bounds; both null children return `true`."
                    : `Tighten left to \`(${loFull}, ${node.val})\` and right to \`(${node.val}, ${hiFull})\`.`,
                4,
                { node: node.val, lower: loFull, upper: hiFull, valid: true },
                {
                    badgeMode: "valid",
                    badgeText: "NODE VALID",
                    badgeIcon: "check",
                    statusText: isLeaf
                        ? `${fmtCompactVal(node.val)} is valid (leaf -> true)`
                        : node.left
                            ? `${fmtCompactVal(node.val)} OK -> go left (< ${fmtCompactVal(node.val)})`
                            : `${fmtCompactVal(node.val)} OK -> go right (> ${fmtCompactVal(node.val)})`,
                    interval: [lower, upper],
                    checkVal: node.val,
                    checkOk: true,
                    lineCaption: `${loFull} < ${node.val} < ${hiFull}  OK`,
                }
            );

            if (isLeaf) {
                stackFrames.pop();
                return true;
            }

            // Left child
            frame.state = "teal";
            frame.returnPill = null;
            frame.sub = node.left ? "waiting on left child" : "left is NULL -> true";
            const leftOk = validate(node.left, lower, node.val, lowerSrc, node.id, node.id);
            if (!leftOk) {
                nodeStates.set(node.id, "fail");
                if (edgeKey) edgeStates.set(edgeKey, "fail");
                frame.state = "fail";
                frame.sub = "short-circuit &&";
                frame.returnPill = "false";

                if (stackFrames.length > 1) {
                    pushStep(
                        `Unwind \`false\` at node \`${node.val}\``,
                        "Left subtree failed — short-circuit `&&` skips right subtree and returns `false`.",
                        5,
                        { node: node.val, leftOk: false },
                        {
                            badgeMode: "violation",
                            badgeText: "BST VIOLATION",
                            badgeIcon: "cross",
                            statusText: node.right ? `Short-circuit skips subtree of ${fmtCompactVal(node.right.val)}` : "Unwind false to caller",
                            interval: violationInterval || [lower, node.val],
                            checkVal: null,
                            checkOk: false,
                            lineCaption: "left failed -> return false",
                        }
                    );
                }

                stackFrames.pop();
                return false;
            }

            // Transition to right child if present
            if (node.right) {
                frame.state = "active";
                frame.returnPill = null;
                frame.sub = "left = true -> check right";
                if (meta.count <= 12) {
                    pushStep(
                        `Node \`${node.val}\`: left OK, check right`,
                        `Tighten lower bound to \`${node.val}\` and recurse on right child with \`(${node.val}, ${hiFull})\`.`,
                        6,
                        { node: node.val, lower: node.val, upper: hiFull },
                        {
                            badgeMode: "active",
                            badgeText: "CHECK BOUNDS",
                            badgeIcon: "down",
                            statusText: `Left OK -> go right (> ${fmtCompactVal(node.val)})`,
                            interval: [node.val, upper],
                            checkVal: null,
                            checkOk: null,
                            lineCaption: `tighten lower -> (${node.val}, ${hiFull})`,
                        }
                    );
                }
                frame.state = "teal";
                frame.sub = "waiting on right child";
            }

            const rightOk = validate(node.right, node.val, upper, node.id, upperSrc, node.id);
            if (!rightOk) {
                nodeStates.set(node.id, "fail");
                if (edgeKey) edgeStates.set(edgeKey, "fail");
                frame.state = "fail";
                frame.sub = "right failed -> return";
                frame.returnPill = "false";

                if (stackFrames.length > 1) {
                    pushStep(
                        `Unwind \`false\` at node \`${node.val}\``,
                        "Right subtree returned `false` — propagate `false` up the call stack.",
                        6,
                        { node: node.val, rightOk: false },
                        {
                            badgeMode: "violation",
                            badgeText: "BST VIOLATION",
                            badgeIcon: "cross",
                            statusText: "Propagate false to parent",
                            interval: violationInterval || [node.val, upper],
                            checkVal: null,
                            checkOk: false,
                            lineCaption: "right failed -> return false",
                        }
                    );
                }

                stackFrames.pop();
                return false;
            }

            frame.state = "valid";
            frame.sub = "both subtrees valid";
            frame.returnPill = "true";
            stackFrames.pop();
            return true;
        }

        const isValid = validate(root, INT_MIN_MINUS_1, INT_MAX_PLUS_1, null, null, null);

        // Final summary frame matching make_gif_98.py's clean unwind ending.
        const finalStack = [
            {
                call: `validate(${fmtCompactVal(root.val)}, -inf, +inf)`,
                sub: "isValidBST returns",
                state: isValid ? "valid" : "fail",
                returnPill: isValid ? "true" : "false",
            },
        ];

        const badNode = violationInfo ? meta.nodes.find((n) => n.id === violationInfo.badId) : null;

        steps.push(
            makeStep(
                `Done — \`isValidBST\` returns \`${isValid}\``,
                isValid
                    ? "Every node strictly satisfies its inherited `(lower, upper)` bounds."
                    : "At least one node violated an inherited ancestor bound; short-circuit unwound `false`.",
                9,
                { isValidBST: isValid },
                {
                    meta,
                    treeSubtitle,
                    nodeStates: new Map(nodeStates),
                    nodeBounds: new Map(nodeBounds),
                    edgeStates: new Map(edgeStates),
                    stackFrames: finalStack,
                    violation: violationInfo ? { ...violationInfo } : null,
                    showSkippedTags,
                    travelEdge: null,
                    badgeMode: isValid ? "done-true" : "done-false",
                    badgeText: isValid ? "RETURN TRUE" : "RETURN FALSE",
                    badgeIcon: isValid ? "check" : "cross",
                    statusText: isValid
                        ? `All ${meta.count} nodes valid`
                        : badNode
                            ? `Invalid BST (${fmtCompactVal(badNode.val)} violates bound)`
                            : "Invalid BST",
                    interval: isValid ? [INT_MIN_MINUS_1, INT_MAX_PLUS_1] : violationInterval || [INT_MIN_MINUS_1, INT_MAX_PLUS_1],
                    checkVal: isValid ? null : badNode ? badNode.val : null,
                    checkOk: isValid ? true : false,
                    lineCaption: `isValidBST = ${isValid}`,
                }
            )
        );

        Object.assign(steps.at(-1), { result: isValid, computationComplete: true, playbackTruncated });
        return steps;
    },
};
