/**
 * Interactive atelier SVG visualization for LeetCode #331:
 * Verify Preorder Serialization of a Binary Tree.
 * Grounded strictly in `0/331. Verify Preorder Serialization of a Binary Tree.md`:
 *   - Recursive parseSubtree(preorder, idx) consuming node digits, ',' + left + right, or '#'.
 *   - Returns true iff parseSubtree returns true AND idx == preorder.size().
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

function tokenizeWithRanges(preorder) {
    if (preorder.length === 0) return [];
    const tokens = [];
    let start = 0;
    for (let i = 0; i <= preorder.length; i += 1) {
        if (i === preorder.length || preorder[i] === ",") {
            tokens.push({
                index: tokens.length,
                text: preorder.slice(start, i),
                start,
                end: i,
            });
            start = i + 1;
        }
    }
    return tokens;
}

function layoutTree(nodes, areaX, areaY, areaW, areaH) {
    if (!nodes.length) return { coords: new Map(), radius: 16 };
    const byId = new Map(nodes.map((n) => [n.id, n]));
    const root = nodes[0];

    let leafCounter = 0;
    let maxDepth = 0;
    const rawPos = new Map();

    function dfs(id, depth) {
        const node = byId.get(id);
        if (!node) return 0;
        if (depth > maxDepth) maxDepth = depth;
        const kids = [node.leftId, node.rightId].filter((k) => k !== null && byId.has(k));
        if (kids.length === 0) {
            const x = leafCounter;
            leafCounter += 1;
            rawPos.set(id, { rx: x, depth });
            return x;
        }
        const xs = kids.map((k) => dfs(k, depth + 1));
        const midX = (xs[0] + xs[xs.length - 1]) / 2;
        rawPos.set(id, { rx: midX, depth });
        return midX;
    }

    dfs(root.id, 0);

    const leaves = Math.max(1, leafCounter);
    const padX = 36;
    const padY = 28;
    const usableW = areaW - padX * 2;
    const usableH = areaH - padY * 2;
    const radius = Math.max(11, Math.min(20, Math.floor(Math.min(usableW / (leaves * 2.7), usableH / Math.max(1, (maxDepth + 1) * 2.6)))));

    const coords = new Map();
    for (const node of nodes) {
        const rp = rawPos.get(node.id);
        const cx = leaves === 1 ? areaX + areaW / 2 : areaX + padX + (rp.rx / (leaves - 1)) * usableW;
        const cy = maxDepth === 0 ? areaY + areaH / 2 : areaY + padY + (rp.depth / maxDepth) * usableH;
        coords.set(node.id, { cx, cy });
    }
    return { coords, radius };
}

function renderPreorderSvg(snap) {
    const { preorder, tokens, idx, activeTokenIdx, nodes, activeNodeId, stack, action } = snap;
    const tapeCardY = 58;
    const perRow = Math.min(13, Math.max(1, tokens.length));
    const numRows = tokens.length === 0 ? 1 : Math.ceil(tokens.length / perRow);
    const tapeCardH = numRows === 1 ? 104 : 148;

    const midY = tapeCardY + tapeCardH + 12;
    const midH = 278;

    const returnY = midY + midH + 12;
    const totalH = returnY + 66 + 22;

    const svg = createAtelierCanvas(920, totalH, `Verify Preorder Serialization state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "331. Verify Preorder",
        subtitle: `|  Recursive parseSubtree(preorder, idx)  |  idx = ${idx} / ${preorder.length}`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 1. Token Tape Card
    drawCard(svg, 32, tapeCardY, 856, tapeCardH);
    svg.appendChild(svgEl("text", { x: 52, y: tapeCardY + 18, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "preorder"));
    svg.appendChild(svgEl("text", { x: 124, y: tapeCardY + 18, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" }, `(chars = ${preorder.length}, tokens = ${tokens.length})`));

    drawPill(svg, 868 - 76, tapeCardY + 18, 152, 22, `idx = ${idx} / ${preorder.length}`, {
        fill: action === "valid" ? PALETTE.emeraldBg : action === "invalid" ? PALETTE.crimsonBg : PALETTE.brassBg,
        border: action === "valid" ? PALETTE.emerald : action === "invalid" ? PALETTE.crimson : PALETTE.brass,
        fg: action === "valid" ? PALETTE.emerald : action === "invalid" ? PALETTE.crimsonBright : PALETTE.brassBright,
        fontFamily: FONT_MONO,
        fontSize: 10.8,
        fontWeight: 700,
    });

    if (tokens.length === 0) {
        drawCard(svg, 52, tapeCardY + 42, 816, 44, PALETTE.crimson, 1.4, PALETTE.crimsonBg, 8);
        svg.appendChild(svgEl("text", { x: 460, y: tapeCardY + 64, fill: PALETTE.crimsonBright, "font-family": FONT_MONO, "font-size": 12.5, "text-anchor": "middle", "dominant-baseline": "central" }, 'empty string ""  ->  idx (0) >= size (0) -> false'));
    } else {
        const gap = 8;
        const maxTileW = 54;
        const tileW = Math.max(30, Math.min(maxTileW, Math.floor((812 - (perRow - 1) * gap) / perRow)));
        const tileH = numRows === 1 ? 36 : 32;
        const rowGap = 24;

        for (let r = 0; r < numRows; r += 1) {
            const start = r * perRow;
            const end = Math.min(tokens.length, start + perRow);
            const count = end - start;
            const totalW = count * tileW + (count - 1) * gap;
            const startX = (920 - totalW) / 2;
            const y = tapeCardY + (numRows === 1 ? 42 : 38) + r * (tileH + rowGap);

            for (let tIdx = start; tIdx < end; tIdx += 1) {
                const tok = tokens[tIdx];
                const x = startX + (tIdx - start) * (tileW + gap);
                const cx = x + tileW / 2;
                const cy = y + tileH / 2;

                const isActive = activeTokenIdx === tIdx;
                const isTrailing = action === "invalid" && snap.trailingFromIdx !== null && tIdx >= snap.trailingFromIdx;
                const isDone = tok.end <= idx && !isActive && !isTrailing;
                const isNull = tok.text === "#";

                let fill = PALETTE.cardInner;
                let border = PALETTE.borderStrong;
                let fg = isNull ? PALETTE.textSubtle : PALETTE.text;
                let bw = 1.2;

                if (isTrailing) {
                    fill = PALETTE.crimsonBg;
                    border = PALETTE.crimson;
                    fg = PALETTE.crimsonBright;
                    bw = 1.8;
                } else if (isActive && action === "invalid") {
                    fill = PALETTE.crimsonBg;
                    border = PALETTE.crimson;
                    fg = PALETTE.crimsonBright;
                    bw = 2.0;
                } else if (isActive && isNull) {
                    fill = PALETTE.indigoBg;
                    border = PALETTE.indigo;
                    fg = PALETTE.indigo;
                    bw = 1.9;
                } else if (isActive) {
                    fill = PALETTE.brassBg;
                    border = PALETTE.brass;
                    fg = PALETTE.brassBright;
                    bw = 2.0;
                } else if (isDone) {
                    fill = isNull ? PALETTE.cardInner : PALETTE.emeraldBg;
                    border = isNull ? PALETTE.border : PALETTE.emerald;
                    fg = isNull ? PALETTE.textSubtle : PALETTE.emerald;
                    bw = 1.2;
                }

                drawCard(svg, x, y, tileW, tileH, border, bw, fill, 7);
                const disp = tok.text === "" ? "''" : tok.text;
                svg.appendChild(
                    svgEl(
                        "text",
                        { x: cx, y: cy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(disp, tileW - 6, 13, 8.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" },
                        disp
                    )
                );
                svg.appendChild(
                    svgEl(
                        "text",
                        { x: cx, y: y + tileH + 10, fill: isActive ? fg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 8.6, "text-anchor": "middle", "dominant-baseline": "central" },
                        `${tok.start}`
                    )
                );
            }
        }
    }

    // 2. Left Card: Implicit Parse Tree | Right Card: Call Stack
    const treeCardW = 556;
    const stackCardX = 32 + treeCardW + 16;
    const stackCardW = 284;

    drawCard(svg, 32, midY, treeCardW, midH, action === "valid" ? PALETTE.emerald : action === "invalid" ? PALETTE.crimson : PALETTE.border, action === "valid" || action === "invalid" ? 1.6 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "IMPLICIT RECURSION TREE  (CONCEPTUAL VIEW)"));

    const { coords, radius } = layoutTree(nodes, 48, midY + 34, treeCardW - 32, midH - 46);
    const byId = new Map(nodes.map((n) => [n.id, n]));

    // Edges first
    for (const node of nodes) {
        const p = coords.get(node.id);
        if (!p) continue;
        for (const [childId, sideLbl] of [[node.leftId, "L"], [node.rightId, "R"]]) {
            if (childId === null || !coords.has(childId)) continue;
            const c = coords.get(childId);
            const childNode = byId.get(childId);
            const stroke =
                childNode.status === "ok"
                    ? PALETTE.emerald
                    : childNode.status === "fail"
                      ? PALETTE.crimson
                      : childNode.id === activeNodeId
                        ? PALETTE.brass
                        : PALETTE.borderStrong;
            svg.appendChild(svgEl("line", { x1: p.cx, y1: p.cy, x2: c.cx, y2: c.cy, stroke, "stroke-width": 1.8, "stroke-dasharray": childNode.isNull ? "4 3" : null }));
            const mx = (p.cx + c.cx) / 2 + (sideLbl === "L" ? -8 : 8);
            const my = (p.cy + c.cy) / 2;
            svg.appendChild(svgEl("text", { x: mx, y: my, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 8.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, sideLbl));
        }
    }

    // Nodes on top
    for (const node of nodes) {
        const p = coords.get(node.id);
        if (!p) continue;
        const isCurrent = node.id === activeNodeId;
        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let sw = 1.6;

        if (node.status === "fail") {
            fill = PALETTE.crimsonBg;
            border = PALETTE.crimson;
            fg = PALETTE.crimsonBright;
            sw = 2.2;
        } else if (isCurrent && node.isNull) {
            fill = PALETTE.indigoBg;
            border = PALETTE.indigo;
            fg = PALETTE.indigo;
            sw = 2.2;
        } else if (isCurrent) {
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            sw = 2.2;
        } else if (node.status === "ok") {
            fill = node.isNull ? PALETTE.cardInner : PALETTE.emeraldBg;
            border = node.isNull ? PALETTE.borderStrong : PALETTE.emerald;
            fg = node.isNull ? PALETTE.textSubtle : PALETTE.emerald;
            sw = node.isNull ? 1.3 : 1.7;
        }

        if (isCurrent) {
            svg.appendChild(svgEl("circle", { cx: p.cx, cy: p.cy, r: radius + 4, fill: "none", stroke: node.status === "fail" ? PALETTE.crimsonGlow : PALETTE.brassGlow, "stroke-width": 4 }));
        }

        if (node.isNull) {
            const rw = radius * 1.45;
            const rh = radius * 1.15;
            drawCard(svg, p.cx - rw / 2, p.cy - rh / 2, rw, rh, border, sw, fill, 6);
        } else {
            svg.appendChild(svgEl("circle", { cx: p.cx, cy: p.cy, r: radius, fill, stroke: border, "stroke-width": sw }));
        }
        svg.appendChild(
            svgEl(
                "text",
                { x: p.cx, y: p.cy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(node.label, radius * 1.6, 11.5, 8.2, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" },
                node.label
            )
        );
    }

    if (nodes.length === 0) {
        svg.appendChild(svgEl("text", { x: 32 + treeCardW / 2, y: midY + midH / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "text-anchor": "middle", "dominant-baseline": "central" }, "no valid node parsed"));
    }

    // Call Stack Panel
    drawCard(svg, stackCardX, midY, stackCardW, midH);
    svg.appendChild(svgEl("text", { x: stackCardX + 18, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "CALL STACK"));
    drawPill(svg, stackCardX + stackCardW - 50, midY + 18, 68, 20, `depth ${stack.length}`, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 9.8,
    });

    const maxStackRows = 7;
    const shown = stack.slice(-maxStackRows).reverse();
    if (shown.length === 0) {
        svg.appendChild(svgEl("text", { x: stackCardX + stackCardW / 2, y: midY + 140, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" }, "stack empty"));
    } else {
        shown.forEach((frame, k) => {
            const fy = midY + 42 + k * 32;
            const isTop = k === 0;
            drawCard(svg, stackCardX + 16, fy, stackCardW - 32, 26, isTop ? PALETTE.brass : PALETTE.borderStrong, isTop ? 1.5 : 1.0, isTop ? PALETTE.brassBg : PALETTE.cardInner, 6);
            const label = `parseSubtree(idx=${frame.startIdx}) ${frame.side}`;
            svg.appendChild(svgEl("text", { x: stackCardX + 26, y: fy + 13, fill: isTop ? PALETTE.brassBright : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(label, stackCardW - 96, 10.2, 8.2, true), "font-weight": isTop ? 700 : 500, "dominant-baseline": "central" }, label));
            svg.appendChild(svgEl("text", { x: stackCardX + stackCardW - 24, y: fy + 13, fill: isTop ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "font-weight": 700, "text-anchor": "end", "dominant-baseline": "central" }, frame.valLabel));
        });
    }

    // 3. Bottom Card: RETURN
    const retCy = returnY + 33;
    const retTone = action === "valid" ? PALETTE.emerald : action === "invalid" ? PALETTE.crimson : PALETTE.border;
    drawCard(svg, 32, returnY, 856, 66, retTone, action === "valid" || action === "invalid" ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 118, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "dominant-baseline": "central" }, "isValidSerialization()"));

    if (action === "valid") {
        drawPill(svg, 412, retCy, 134, 36, "true", { fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 17, fontWeight: 700, icon: "check", strokeWidth: 1.6 });
    } else if (action === "invalid") {
        drawPill(svg, 412, retCy, 134, 36, "false", { fill: PALETTE.crimsonBg, border: PALETTE.crimson, fg: PALETTE.crimsonBright, fontFamily: FONT_MONO, fontSize: 17, fontWeight: 700, icon: "cross", strokeWidth: 1.6 });
    } else {
        drawPill(svg, 412, retCy, 134, 34, "parsing...", { fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textSubtle, fontFamily: FONT_MONO, fontSize: 12.5, fontWeight: 600 });
    }

    svg.appendChild(
        svgEl("text", { x: 868, y: retCy, fill: action === "valid" ? PALETTE.emerald : action === "invalid" ? PALETTE.crimsonBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(snap.footerRight, 360, 11.2, 8.8, true), "text-anchor": "end", "dominant-baseline": "central" }, snap.footerRight)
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
                    host.appendChild(renderPreorderSvg(snap));
                },
            },
        ],
    };
}

function cloneNodes(nodes) {
    return nodes.map((n) => ({ ...n }));
}

export default {
    id: 331,
    title: "331. Verify Preorder Serialization — Recursive Cursor",
    subtitle:
        "Validates preorder strings with a single shared cursor `idx`, ensuring every non-null node has two valid subtrees and zero trailing tokens remain.",
    stageOnly: true,
    presets: [
        { name: "Valid Tree", input: { preorder: "9,3,4,#,#,1,#,#,2,#,6,#,#" } },
        { name: "Missing Right", input: { preorder: "1,#" } },
        { name: "Trailing Token", input: { preorder: "9,#,#,1" } },
        { name: "Single Null", input: { preorder: "#" } },
    ],
    fields: [
        { key: "preorder", label: "preorder (comma-separated values and #)", type: "text", placeholder: "9,3,4,#,#,1,#,#,2,#,6,#,#" },
    ],
    code: [
        "bool parseSubtree(const string& preorder, int& idx) {",
        "    while (idx < preorder.size() && preorder[idx] != ',' && preorder[idx] != '#') {",
        "        ++idx;",
        "    }",
        "    if (idx >= preorder.size()) return false;",
        "    if (preorder[idx] == ',') {",
        "        if (!parseSubtree(preorder, ++idx)) return false;",
        "        return parseSubtree(preorder, ++idx);",
        "    }",
        "    if (preorder[idx] == '#') { ++idx; return true; }",
        "    return false;",
        "}",
        "",
        "bool isValidSerialization(string preorder) {",
        "    int idx = 0;",
        "    if (parseSubtree(preorder, idx))",
        "        return idx == preorder.size();",
        "    return false;",
        "}",
    ],
    randomInput() {
        let nextVal = 1;
        const out = [];
        function build(depth) {
            const makeNull = depth >= 3 || (depth > 0 && Math.random() < 0.45);
            if (makeNull) {
                out.push("#");
                return;
            }
            out.push(String(nextVal++));
            build(depth + 1);
            build(depth + 1);
        }
        build(0);
        // Occasionally corrupt the serialization so both true/false appear
        const r = Math.random();
        if (r < 0.25 && out.length > 2) {
            out.pop();
        } else if (r < 0.45) {
            out.push(String(nextVal));
        }
        return { preorder: out.join(",") };
    },
    trace(input) {
        const raw = typeof input?.preorder === "string" ? input.preorder.trim() : "";
        if (raw.length > 120) {
            throw new Error("Please keep preorder length <= 120 characters for readability.");
        }
        const preorder = raw;
        const tokens = tokenizeWithRanges(preorder);
        if (tokens.length > 35) {
            throw new Error("Please enter at most 35 comma-separated tokens.");
        }

        const steps = [];
        let playbackTruncated = false;
        const nodes = [];
        const stack = [];
        let idx = 0;
        let nextNodeId = 0;

        const tokenIndexAt = (charPos) => {
            if (tokens.length === 0) return null;
            for (const t of tokens) {
                if (charPos >= t.start && charPos <= t.end) return t.index;
            }
            return tokens.length - 1;
        };

        const pushStep = (title, note, extra) => {
            if (steps.length >= 175) {
                playbackTruncated = true;
                return;
            }
            steps.push(
                makeStep(title, note, {
                    preorder,
                    tokens,
                    idx,
                    nodes: cloneNodes(nodes),
                    stack: stack.map((f) => ({ ...f })),
                    trailingFromIdx: null,
                    ...extra,
                })
            );
        };

        pushStep("Start `parseSubtree(preorder, idx = 0)`", "Validate the preorder grammar recursively without rebuilding tree nodes.", {
            activeTokenIdx: tokens.length ? 0 : null,
            activeNodeId: null,
            action: "running",
            badgeText: "START",
            badgeTone: "neutral",
            badgeIcon: null,
            footerRight: `Expect idx == ${preorder.length} at finish`,
        });

        function parseSubtree(parentId, side) {
            const startIdx = idx;
            const tokIdx = tokenIndexAt(startIdx);

            // Scan digits of current token until ',' or '#' or end
            while (idx < preorder.length && preorder[idx] !== "," && preorder[idx] !== "#") {
                idx += 1;
            }

            if (idx >= preorder.length) {
                const errNode = { id: nextNodeId++, label: "EOF!", isNull: true, status: "fail", leftId: null, rightId: null };
                nodes.push(errNode);
                if (parentId !== null) {
                    const parent = nodes.find((n) => n.id === parentId);
                    if (parent) {
                        if (side === "LEFT") parent.leftId = errNode.id;
                        else parent.rightId = errNode.id;
                    }
                }
                pushStep(
                    `Case 1: EOF at idx = ${idx}`,
                    `idx (${idx}) >= preorder.size() (${preorder.length}) — subtree is truncated.`,
                    {
                        activeTokenIdx: tokIdx,
                        activeNodeId: errNode.id,
                        action: "invalid",
                        badgeText: "TRUNCATED",
                        badgeTone: "crimson",
                        badgeIcon: "cross",
                        footerRight: "Case 1: out of range -> return false",
                    }
                );
                return false;
            }

            if (preorder[idx] === ",") {
                const valStr = preorder.slice(startIdx, idx) || "?";
                const node = { id: nextNodeId++, label: valStr, isNull: false, status: "active", leftId: null, rightId: null };
                nodes.push(node);
                if (parentId !== null) {
                    const parent = nodes.find((n) => n.id === parentId);
                    if (parent) {
                        if (side === "LEFT") parent.leftId = node.id;
                        else parent.rightId = node.id;
                    }
                }
                stack.push({ startIdx, side, valLabel: valStr });
                pushStep(
                    `Node "${valStr}" (${side}) -> check left & right`,
                    `Saw ',' at idx = ${idx}. Recurse left starting at idx = ${idx + 1}.`,
                    {
                        activeTokenIdx: tokenIndexAt(startIdx),
                        activeNodeId: node.id,
                        action: "running",
                        badgeText: `NODE ${valStr}`,
                        badgeTone: "brass",
                        badgeIcon: "down",
                        footerRight: `Case 2: parse left of "${valStr}"`,
                    }
                );

                idx += 1; // ++idx for left subtree
                if (!parseSubtree(node.id, "LEFT")) {
                    node.status = "fail";
                    stack.pop();
                    return false;
                }

                idx += 1; // ++idx for right subtree
                if (!parseSubtree(node.id, "RIGHT")) {
                    node.status = "fail";
                    stack.pop();
                    return false;
                }

                node.status = "ok";
                stack.pop();
                pushStep(
                    `Subtree "${valStr}" complete`,
                    `Both left and right subtrees of "${valStr}" returned true.`,
                    {
                        activeTokenIdx: tokenIndexAt(startIdx),
                        activeNodeId: node.id,
                        action: "running",
                        badgeText: "SUBTREE OK",
                        badgeTone: "emerald",
                        badgeIcon: "check",
                        footerRight: `idx now at ${idx} / ${preorder.length}`,
                    }
                );
                return true;
            }

            if (preorder[idx] === "#") {
                const nullNode = { id: nextNodeId++, label: "#", isNull: true, status: "ok", leftId: null, rightId: null };
                nodes.push(nullNode);
                if (parentId !== null) {
                    const parent = nodes.find((n) => n.id === parentId);
                    if (parent) {
                        if (side === "LEFT") parent.leftId = nullNode.id;
                        else parent.rightId = nullNode.id;
                    }
                }
                const hashPos = idx;
                idx += 1;
                pushStep(
                    `Null '#' (${side}) at idx = ${hashPos}`,
                    `Case 3: '#' terminates this empty subtree; advance idx to ${idx}.`,
                    {
                        activeTokenIdx: tokenIndexAt(hashPos),
                        activeNodeId: nullNode.id,
                        action: "running",
                        badgeText: "NULL '#'",
                        badgeTone: "indigo",
                        badgeIcon: "check",
                        footerRight: `Case 3: ++idx -> ${idx}`,
                    }
                );
                return true;
            }

            return false;
        }

        const rootOk = parseSubtree(null, "ROOT");
        if (rootOk && idx === preorder.length) {
            pushStep(
                "Valid serialization: return true",
                `parseSubtree succeeded and consumed the entire string (idx == ${idx} == size).`,
                {
                    activeTokenIdx: null,
                    activeNodeId: null,
                    action: "valid",
                    badgeText: "VALID",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    footerRight: `idx == size (${idx} == ${preorder.length})`,
                }
            );
        } else if (rootOk && idx !== preorder.length) {
            const firstExtra = tokens.findIndex((t) => t.start >= idx);
            pushStep(
                `Trailing tokens remain: return false`,
                `Root subtree finished at idx = ${idx}, leaving ${preorder.length - idx} unconsumed character(s).`,
                {
                    activeTokenIdx: null,
                    activeNodeId: null,
                    action: "invalid",
                    trailingFromIdx: firstExtra >= 0 ? firstExtra : null,
                    badgeText: "TRAILING",
                    badgeTone: "crimson",
                    badgeIcon: "cross",
                    footerRight: `idx (${idx}) != size (${preorder.length})`,
                }
            );
        } else {
            pushStep(
                "Invalid serialization: return false",
                `parseSubtree failed at idx = ${idx}.`,
                {
                    activeTokenIdx: tokenIndexAt(idx),
                    activeNodeId: null,
                    action: "invalid",
                    badgeText: "INVALID",
                    badgeTone: "crimson",
                    badgeIcon: "cross",
                    footerRight: "parseSubtree returned false",
                }
            );
        }

        Object.assign(steps[steps.length - 1], { result: rootOk && idx === preorder.length, computationComplete: true, playbackTruncated });
        return steps;
    },
};
