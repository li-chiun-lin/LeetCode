/**
 * Interactive atelier SVG visualizer for LeetCode #211: Design Add and Search Words Data Structure.
 * Grounded strictly in `0/211. Design Add and Search Words Data Structure.md`:
 *   - struct TrieNode { bool isEndOfWord; TrieNode* children[26]; };
 *   - insert(root, word): create missing child nodes, mark isEndOfWord = true.
 *   - query(node, word): exact char follows children[ch - 'a']; '.' branches across j = 0..25.
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    TONES,
    createAtelierCanvas,
    drawArrowSegment,
    drawAtelierHeader,
    drawCard,
    drawPill,
    drawVectorIcon,
    estTextWidth,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function parseOps(raw) {
    if (typeof raw !== "string" || !raw.trim()) {
        throw new Error("Enter comma-separated operations like add:bad, search:.ad.");
    }
    const tokens = raw
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
    if (tokens.length === 0) throw new Error("Provide at least one operation.");
    if (tokens.length > 10) throw new Error("Please enter at most 10 operations for clear trie layout.");

    const ops = [];
    for (const tok of tokens) {
        const m = tok.match(/^(add|addWord|search|s)\s*:\s*([a-z.]+)$/i);
        if (!m) {
            throw new Error(`Invalid operation "${tok}". Use add:<word> or search:<pattern>.`);
        }
        const kind = /^add/i.test(m[1]) ? "add" : "search";
        const word = m[2].toLowerCase();
        if (word.length < 1 || word.length > 6) {
            throw new Error(`Word "${word}" must be 1 to 6 characters long.`);
        }
        if (kind === "add" && word.includes(".")) {
            throw new Error(`addWord("${word}") may only contain lowercase letters a-z.`);
        }
        ops.push({ kind, word });
    }
    return ops;
}

function createTrieNode(id, ch, depth) {
    return {
        id,
        ch,
        depth,
        isEndOfWord: false,
        children: new Map(), // char -> TrieNode
    };
}

function cloneTrieSnapshot(root) {
    const nodes = [];
    const edges = [];
    let maxDepth = 0;

    function walk(node) {
        maxDepth = Math.max(maxDepth, node.depth);
        const childKeys = [...node.children.keys()].sort();
        nodes.push({
            id: node.id,
            ch: node.ch,
            depth: node.depth,
            isEndOfWord: node.isEndOfWord,
            childCount: childKeys.length,
        });
        for (const k of childKeys) {
            const c = node.children.get(k);
            edges.push({ from: node.id, to: c.id, ch: k });
            walk(c);
        }
    }
    walk(root);
    return { nodes, edges, maxDepth };
}

function layoutTrie(trieSnap, boxX, boxY, boxW, boxH) {
    const { nodes, edges, maxDepth } = trieSnap;
    const nodeById = new Map(nodes.map((n) => [n.id, n]));
    const childrenById = new Map(nodes.map((n) => [n.id, []]));
    for (const e of edges) {
        childrenById.get(e.from).push(e.to);
    }

    let leafCursor = 0;
    const rawX = new Map();
    function assignX(id) {
        const kids = childrenById.get(id);
        if (!kids || kids.length === 0) {
            rawX.set(id, leafCursor);
            leafCursor += 1;
        } else {
            for (const kid of kids) assignX(kid);
            const first = rawX.get(kids[0]);
            const last = rawX.get(kids[kids.length - 1]);
            rawX.set(id, (first + last) / 2);
        }
    }
    if (nodes.length > 0) assignX(0);

    const leaves = Math.max(1, leafCursor);
    const padX = 34;
    const padTop = 36;
    const padBot = 28;
    const usableW = Math.max(120, boxW - padX * 2);
    const usableH = Math.max(120, boxH - padTop - padBot);
    const levelGap = maxDepth === 0 ? 0 : usableH / maxDepth;

    const coords = new Map();
    for (const n of nodes) {
        const rx = rawX.get(n.id) ?? 0;
        const cx = leaves === 1 ? boxX + boxW / 2 : boxX + padX + (rx / (leaves - 1)) * usableW;
        const cy = maxDepth === 0 ? boxY + padTop + usableH * 0.25 : boxY + padTop + n.depth * levelGap;
        coords.set(n.id, { cx, cy, node: nodeById.get(n.id) });
    }
    const radius = Math.max(13, Math.min(20, Math.floor(Math.min(usableW / Math.max(leaves * 2.5, 4), (levelGap || 80) * 0.36))));
    return { coords, radius };
}

function renderWordDictSvg(snap) {
    const opsCardY = 58;
    const opsCardH = 88;
    const mainY = opsCardY + opsCardH + 14;
    const mainH = 344;
    const retY = mainY + mainH + 12;
    const totalH = retY + 64 + 18;

    const svg = createAtelierCanvas(920, totalH, `WordDictionary trie state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "211. WordDictionary",
        subtitle: "|  Trie + Wildcard '.' DFS",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Top Card: Operations strip
    drawCard(svg, 32, opsCardY, 856, opsCardH);
    svg.appendChild(
        svgEl(
            "text",
            { x: 52, y: opsCardY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            "OPERATIONS"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            { x: 868, y: opsCardY + 18, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" },
            `words stored: ${snap.wordCount}  |  nodes: ${snap.trie.nodes.length}`
        )
    );

    const nOps = snap.ops.length;
    const opGap = 8;
    const maxOpW = Math.min(138, Math.floor((816 - (nOps - 1) * opGap) / nOps));
    const totalOpsW = nOps * maxOpW + (nOps - 1) * opGap;
    const opStartX = (920 - totalOpsW) / 2;
    const opY = opsCardY + 34;

    snap.ops.forEach((op, idx) => {
        const x = opStartX + idx * (maxOpW + opGap);
        const status = snap.opResults[idx];
        const isCurrent = snap.activeOpIdx === idx;
        let fill = PALETTE.cardInner;
        let border = PALETTE.border;
        let fg = PALETTE.textSubtle;
        let badgeTxt = op.kind === "add" ? "ADD" : "QUERY";

        if (isCurrent) {
            fill = op.kind === "add" ? PALETTE.brassBg : PALETTE.indigoBg;
            border = op.kind === "add" ? PALETTE.brass : PALETTE.indigo;
            fg = op.kind === "add" ? PALETTE.brassBright : PALETTE.indigo;
        } else if (status === "added") {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
            badgeTxt = "ADDED";
        } else if (status === true) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            badgeTxt = "TRUE";
        } else if (status === false) {
            fill = PALETTE.crimsonBg;
            border = PALETTE.crimson;
            fg = PALETTE.crimsonBright;
            badgeTxt = "FALSE";
        }

        drawCard(svg, x, opY, maxOpW, 42, border, isCurrent ? 1.9 : 1.2, fill, 8);
        const lbl = op.kind === "add" ? `+ "${op.word}"` : `? "${op.word}"`;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: x + maxOpW / 2,
                    y: opY + 15,
                    fill: fg,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(lbl, maxOpW - 10, 11.5, 8.2, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                lbl
            )
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: x + maxOpW / 2,
                    y: opY + 31,
                    fill: isCurrent ? fg : PALETTE.textSubtle,
                    "font-family": FONT_UI,
                    "font-size": 8.4,
                    "font-weight": 700,
                    "letter-spacing": "0.05em",
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                badgeTxt
            )
        );
    });

    // Main Left Card: Trie Structure
    const trieCardX = 32;
    const trieCardW = 556;
    drawCard(svg, trieCardX, mainY, trieCardW, mainH, snap.matchFound ? PALETTE.emerald : PALETTE.border, snap.matchFound ? 1.8 : 1.4);
    svg.appendChild(
        svgEl(
            "text",
            { x: trieCardX + 20, y: mainY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" },
            "TrieNode* root"
        )
    );
    drawPill(svg, trieCardX + trieCardW - 96, mainY + 20, 152, 22, "double ring = EOW", {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 9.5,
        fontWeight: 600,
    });

    const { coords, radius } = layoutTrie(snap.trie, trieCardX + 12, mainY + 36, trieCardW - 24, mainH - 54);
    const activeSet = new Set(snap.activePathIds || []);
    const failEdgeSet = new Set(snap.failedEdgeIds || []);
    const matchSet = new Set(snap.matchedPathIds || []);
    const wildcardSet = new Set(snap.wildcardCandidateIds || []);

    // Draw edges first
    for (const e of snap.trie.edges) {
        const p0 = coords.get(e.from);
        const p1 = coords.get(e.to);
        if (!p0 || !p1) continue;
        const isMatched = matchSet.has(e.from) && matchSet.has(e.to);
        const isActive = activeSet.has(e.from) && activeSet.has(e.to);
        const isWild = wildcardSet.has(e.to) && activeSet.has(e.from);
        const isFailed = failEdgeSet.has(e.to);

        let stroke = PALETTE.borderStrong;
        let sw = 1.6;
        let dash = null;
        if (isMatched) {
            stroke = PALETTE.emerald;
            sw = 3.0;
        } else if (isActive) {
            stroke = PALETTE.brass;
            sw = 2.6;
        } else if (isWild) {
            stroke = PALETTE.indigo;
            sw = 2.0;
            dash = "4 3";
        } else if (isFailed) {
            stroke = PALETTE.crimson;
            sw = 1.8;
            dash = "3 3";
        }

        svg.appendChild(
            svgEl("line", {
                x1: p0.cx,
                y1: p0.cy,
                x2: p1.cx,
                y2: p1.cy,
                stroke,
                "stroke-width": sw,
                "stroke-dasharray": dash,
                "stroke-linecap": "round",
            })
        );
    }

    // Draw nodes
    for (const n of snap.trie.nodes) {
        const pos = coords.get(n.id);
        if (!pos) continue;
        const isCur = snap.activeNodeId === n.id;
        const isMatched = matchSet.has(n.id);
        const isInPath = activeSet.has(n.id);
        const isWild = wildcardSet.has(n.id);
        const isNew = snap.createdNodeId === n.id;
        const isFail = snap.failedNodeId === n.id;

        let fill = PALETTE.cardInner;
        let border = n.isEndOfWord ? PALETTE.teal : PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.5;

        if (isMatched) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.4;
        } else if (isFail) {
            fill = PALETTE.crimsonBg;
            border = PALETTE.crimson;
            fg = PALETTE.crimsonBright;
            bw = 2.2;
        } else if (isNew) {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
            bw = 2.4;
        } else if (isCur) {
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            bw = 2.4;
        } else if (isInPath) {
            fill = PALETTE.indigoBg;
            border = PALETTE.brass;
            fg = PALETTE.text;
            bw = 2.0;
        } else if (isWild) {
            fill = PALETTE.indigoBg;
            border = PALETTE.indigo;
            fg = PALETTE.indigo;
            bw = 1.9;
        }

        if (n.isEndOfWord) {
            svg.appendChild(
                svgEl("circle", {
                    cx: pos.cx,
                    cy: pos.cy,
                    r: radius + 4,
                    fill: "none",
                    stroke: isMatched ? PALETTE.emerald : PALETTE.teal,
                    "stroke-width": 1.3,
                    opacity: isMatched ? 1 : 0.85,
                })
            );
        }

        svg.appendChild(
            svgEl("circle", {
                cx: pos.cx,
                cy: pos.cy,
                r: radius,
                fill,
                stroke: border,
                "stroke-width": bw,
            })
        );

        const label = n.id === 0 ? "∅" : n.ch;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: pos.cx,
                    y: pos.cy,
                    fill: fg,
                    "font-family": FONT_MONO,
                    "font-size": radius >= 16 ? 13 : 11,
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                label
            )
        );
    }

    // Legend bar at bottom of trie card
    const legY = mainY + mainH - 14;
    svg.appendChild(svgEl("circle", { cx: trieCardX + 22, cy: legY, r: 4, fill: PALETTE.brass }));
    svg.appendChild(svgEl("text", { x: trieCardX + 32, y: legY, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.8, "dominant-baseline": "central" }, "active"));
    svg.appendChild(svgEl("circle", { cx: trieCardX + 86, cy: legY, r: 4, fill: PALETTE.indigo }));
    svg.appendChild(svgEl("text", { x: trieCardX + 96, y: legY, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.8, "dominant-baseline": "central" }, "'.' branch"));
    svg.appendChild(svgEl("circle", { cx: trieCardX + 168, cy: legY, r: 4, fill: PALETTE.teal }));
    svg.appendChild(svgEl("text", { x: trieCardX + 178, y: legY, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.8, "dominant-baseline": "central" }, "new / EOW"));
    svg.appendChild(svgEl("circle", { cx: trieCardX + 248, cy: legY, r: 4, fill: PALETTE.emerald }));
    svg.appendChild(svgEl("text", { x: trieCardX + 258, y: legY, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.8, "dominant-baseline": "central" }, "matched"));
    svg.appendChild(svgEl("circle", { cx: trieCardX + 320, cy: legY, r: 4, fill: PALETTE.crimson }));
    svg.appendChild(svgEl("text", { x: trieCardX + 330, y: legY, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.8, "dominant-baseline": "central" }, "miss"));

    // Main Right Card: Active insert/query inspector
    const rx = 602;
    const rw = 286;
    drawCard(svg, rx, mainY, rw, mainH);
    svg.appendChild(
        svgEl(
            "text",
            { x: rx + 18, y: mainY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            snap.modeLabel || "STATE INSPECTOR"
        )
    );

    // Pattern character strip
    const wordStr = snap.activeWord || "";
    const stripY = mainY + 54;
    if (wordStr.length > 0) {
        const cellGap = 6;
        const cellW = Math.min(36, Math.floor((rw - 36 - (wordStr.length - 1) * cellGap) / wordStr.length));
        const totalSW = wordStr.length * cellW + (wordStr.length - 1) * cellGap;
        const sx0 = rx + (rw - totalSW) / 2;
        for (let i = 0; i < wordStr.length; i += 1) {
            const cx = sx0 + i * (cellW + cellGap);
            const isIdx = snap.charIdx === i;
            const isDone = snap.charIdx !== null && i < snap.charIdx;
            const isDot = wordStr[i] === ".";
            let cFill = PALETTE.cardInner;
            let cBord = PALETTE.borderStrong;
            let cFg = isDot ? PALETTE.indigo : PALETTE.text;
            if (isIdx) {
                cFill = isDot ? PALETTE.indigoBg : PALETTE.brassBg;
                cBord = isDot ? PALETTE.indigo : PALETTE.brass;
                cFg = isDot ? PALETTE.indigo : PALETTE.brassBright;
            } else if (isDone) {
                cFill = PALETTE.emeraldBg;
                cBord = PALETTE.emerald;
                cFg = PALETTE.emerald;
            }
            drawCard(svg, cx, stripY, cellW, 38, cBord, isIdx ? 2 : 1.2, cFill, 7);
            svg.appendChild(
                svgEl(
                    "text",
                    { x: cx + cellW / 2, y: stripY + 19, fill: cFg, "font-family": FONT_MONO, "font-size": 15, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" },
                    wordStr[i]
                )
            );
            svg.appendChild(
                svgEl(
                    "text",
                    { x: cx + cellW / 2, y: stripY + 50, fill: isIdx ? cFg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" },
                    String(i)
                )
            );
        }
        if (snap.charIdx !== null && snap.charIdx < wordStr.length) {
            const tx = sx0 + snap.charIdx * (cellW + cellGap) + cellW / 2;
            drawVectorIcon(svg, tx, stripY - 10, "down", wordStr[snap.charIdx] === "." ? PALETTE.indigo : PALETTE.brass, 0.78);
        }
    } else {
        drawCard(svg, rx + 18, stripY, rw - 36, 38, PALETTE.border, 1.1, PALETTE.cardInner, 7);
        svg.appendChild(svgEl("text", { x: rx + rw / 2, y: stripY + 19, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" }, "ready"));
    }

    // Key-Value state cards
    const kvRows = [
        ["current path", snap.prefixText || "∅"],
        ["childIdx", snap.childIdxText || "-"],
        ["DFS depth", String(snap.depth ?? 0)],
        ["node->isEndOfWord", snap.eowText || "-"],
    ];
    let kvY = mainY + 126;
    for (const [k, v] of kvRows) {
        drawCard(svg, rx + 18, kvY, rw - 36, 36, PALETTE.border, 1.1, PALETTE.cardInner, 7);
        svg.appendChild(svgEl("text", { x: rx + 28, y: kvY + 18, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" }, k));
        svg.appendChild(
            svgEl(
                "text",
                { x: rx + rw - 28, y: kvY + 18, fill: v === "true" ? PALETTE.emerald : v === "false" ? PALETTE.crimsonBright : PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(v, 118, 11.5, 8.8, true), "font-weight": 700, "text-anchor": "end", "dominant-baseline": "central" },
                v
            )
        );
        kvY += 44;
    }

    // Action line
    drawCard(svg, rx + 18, mainY + 302, rw - 36, 28, PALETTE.borderStrong, 1.1, PALETTE.cardInner, 7);
    svg.appendChild(
        svgEl(
            "text",
            { x: rx + rw / 2, y: mainY + 316, fill: snap.actionColor || PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(snap.actionText, rw - 52, 10.2, 8.0, true), "text-anchor": "middle", "dominant-baseline": "central" },
            snap.actionText
        )
    );

    // Bottom Return Card
    const retCy = retY + 32;
    const retOutline = snap.footerTone === "emerald" ? PALETTE.emerald : snap.footerTone === "crimson" ? PALETTE.crimson : PALETTE.border;
    drawCard(svg, 32, retY, 856, 64, retOutline, snap.footerTone === "neutral" ? 1.4 : 1.8);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "STATUS"));
    drawPill(svg, 200, retCy, Math.max(140, Math.min(200, estTextWidth(snap.resultPill, 12, true) + 34)), 30, snap.resultPill, {
        fill: (TONES[snap.footerTone] || TONES.neutral).fill,
        border: (TONES[snap.footerTone] || TONES.neutral).border,
        fg: (TONES[snap.footerTone] || TONES.neutral).fg,
        fontFamily: FONT_MONO,
        fontSize: 12,
        fontWeight: 700,
        icon: snap.footerIcon,
    });
    svg.appendChild(
        svgEl(
            "text",
            { x: 868, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(snap.footerRight, 520, 11.2, 8.6, true), "text-anchor": "end", "dominant-baseline": "central" },
            snap.footerRight
        )
    );

    // Decorative arrow between trie & inspector when searching
    if (snap.showBeam) {
        drawArrowSegment(svg, [trieCardX + trieCardW + 2, mainY + 73], [rx - 2, mainY + 73], snap.matchFound ? PALETTE.emerald : PALETTE.brass, { width: 2.0, headLen: 7.5 });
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
                    host.appendChild(renderWordDictSvg(snap));
                },
            },
        ],
    };
}

function traceOps(input) {
    const ops = parseOps(input?.ops);
    const steps = [];
    const root = createTrieNode(0, "∅", 0);
    let nextId = 1;
    let wordCount = 0;
    const opResults = ops.map(() => null);
    const MAX_STEPS = 175;
    let truncated = false;

    const pushStep = (title, note, extra) => {
        if (steps.length >= MAX_STEPS) {
            truncated = true;
            steps.pop();
        }
        steps.push(
            makeStep(title, note, {
                ops,
                opResults: [...opResults],
                wordCount,
                trie: cloneTrieSnapshot(root),
                activePathIds: [],
                failedEdgeIds: [],
                matchedPathIds: [],
                wildcardCandidateIds: [],
                activeNodeId: null,
                createdNodeId: null,
                failedNodeId: null,
                matchFound: false,
                showBeam: false,
                ...extra,
            })
        );
    };

    pushStep("Initialize empty WordDictionary", "root = new TrieNode(); all 26 child pointers start null.", {
        badgeText: "INIT",
        badgeTone: "neutral",
        badgeIcon: null,
        activeOpIdx: null,
        modeLabel: "READY",
        activeWord: "",
        charIdx: null,
        prefixText: "∅",
        childIdxText: "-",
        depth: 0,
        eowText: "false",
        actionText: "Ready to execute operations",
        actionColor: PALETTE.textMuted,
        resultPill: "EMPTY TRIE",
        footerTone: "neutral",
        footerIcon: null,
        footerRight: `${ops.length} operation(s) queued`,
    });

    for (let opIdx = 0; opIdx < ops.length; opIdx += 1) {
        const op = ops[opIdx];
        if (op.kind === "add") {
            let node = root;
            const pathIds = [0];
            let prefix = "";
            for (let i = 0; i < op.word.length; i += 1) {
                const ch = op.word[i];
                const childIdx = ch.charCodeAt(0) - 97;
                let created = false;
                if (!node.children.has(ch)) {
                    node.children.set(ch, createTrieNode(nextId, ch, node.depth + 1));
                    nextId += 1;
                    created = true;
                }
                node = node.children.get(ch);
                pathIds.push(node.id);
                prefix += ch;

                pushStep(
                    `addWord("${op.word}"): '${ch}' (${created ? "new node" : "reuse"})`,
                    created
                        ? `children[${childIdx}] was null; created TrieNode('${ch}') and advanced.`
                        : `children[${childIdx}] already exists; reused TrieNode('${ch}').`,
                    {
                        badgeText: created ? "ALLOC NODE" : "REUSE NODE",
                        badgeTone: created ? "teal" : "brass",
                        badgeIcon: created ? "right" : null,
                        activeOpIdx: opIdx,
                        activePathIds: [...pathIds],
                        activeNodeId: node.id,
                        createdNodeId: created ? node.id : null,
                        modeLabel: `ADDWORD("${op.word}")`,
                        activeWord: op.word,
                        charIdx: i,
                        prefixText: prefix,
                        childIdxText: `${childIdx} ('${ch}')`,
                        depth: node.depth,
                        eowText: String(node.isEndOfWord),
                        actionText: created ? `new TrieNode() at '${ch}'` : `node = node->children[${childIdx}]`,
                        actionColor: created ? PALETTE.tealBright : PALETTE.brassBright,
                        resultPill: `INSERTING "${op.word}"`,
                        footerTone: "teal",
                        footerIcon: null,
                        footerRight: `path: ${prefix}  |  nodes: ${nextId}`,
                    }
                );
            }
            if (!node.isEndOfWord) wordCount += 1;
            node.isEndOfWord = true;
            opResults[opIdx] = "added";

            pushStep(`addWord("${op.word}"): mark isEndOfWord = true`, `Word "${op.word}" is now stored in the trie.`, {
                badgeText: "WORD ADDED",
                badgeTone: "teal",
                badgeIcon: "check",
                activeOpIdx: opIdx,
                activePathIds: [...pathIds],
                activeNodeId: node.id,
                modeLabel: `ADDWORD("${op.word}")`,
                activeWord: op.word,
                charIdx: op.word.length,
                prefixText: prefix,
                childIdxText: "done",
                depth: node.depth,
                eowText: "true",
                actionText: "node->isEndOfWord = true",
                actionColor: PALETTE.tealBright,
                resultPill: `ADDED "${op.word}"`,
                footerTone: "teal",
                footerIcon: "check",
                footerRight: `total unique words: ${wordCount}`,
            });
        } else {
            let finalMatch = null;
            const dfs = (node, idx, pathIds, prefix) => {
                if (idx === op.word.length) {
                    const hit = node.isEndOfWord;
                    pushStep(
                        `search("${op.word}"): end at "${prefix || "∅"}" -> ${hit}`,
                        hit ? `isEndOfWord is true — exact match found!` : `Reached end of pattern, but isEndOfWord is false.`,
                        {
                            badgeText: hit ? "MATCH" : "NOT EOW",
                            badgeTone: hit ? "emerald" : "crimson",
                            badgeIcon: hit ? "check" : "cross",
                            activeOpIdx: opIdx,
                            activePathIds: hit ? [] : [...pathIds],
                            matchedPathIds: hit ? [...pathIds] : [],
                            activeNodeId: node.id,
                            failedNodeId: hit ? null : node.id,
                            matchFound: hit,
                            showBeam: true,
                            modeLabel: `SEARCH("${op.word}")`,
                            activeWord: op.word,
                            charIdx: idx,
                            prefixText: prefix || "∅",
                            childIdxText: "end",
                            depth: node.depth,
                            eowText: String(hit),
                            actionText: hit ? "return true" : "return false (not EOW)",
                            actionColor: hit ? PALETTE.emerald : PALETTE.crimsonBright,
                            resultPill: hit ? "RETURN TRUE" : "BACKTRACK",
                            footerTone: hit ? "emerald" : "crimson",
                            footerIcon: hit ? "check" : "cross",
                            footerRight: hit ? `matched "${prefix}"` : `"${prefix}" is only a prefix`,
                        }
                    );
                    if (hit) finalMatch = [...pathIds];
                    return hit;
                }

                const ch = op.word[idx];
                if (ch === ".") {
                    const kids = [...node.children.keys()].sort();
                    const kidIds = kids.map((k) => node.children.get(k).id);
                    if (kids.length === 0) {
                        pushStep(
                            `search("${op.word}"): '.' at "${prefix || "∅"}" has 0 children`,
                            "Scanned j = 0..25; all children are null -> return false.",
                            {
                                badgeText: "NO BRANCH",
                                badgeTone: "crimson",
                                badgeIcon: "cross",
                                activeOpIdx: opIdx,
                                activePathIds: [...pathIds],
                                failedNodeId: node.id,
                                showBeam: true,
                                modeLabel: `SEARCH("${op.word}")`,
                                activeWord: op.word,
                                charIdx: idx,
                                prefixText: prefix || "∅",
                                childIdxText: "0..25 (all null)",
                                depth: node.depth,
                                eowText: String(node.isEndOfWord),
                                actionText: "no non-null child -> return false",
                                actionColor: PALETTE.crimsonBright,
                                resultPill: "BRANCH MISS",
                                footerTone: "crimson",
                                footerIcon: "cross",
                                footerRight: `wildcard '.' failed at index ${idx}`,
                            }
                        );
                        return false;
                    }
                    pushStep(
                        `search("${op.word}"): '.' branches [${kids.join(", ")}]`,
                        `Skipped ${26 - kids.length} null pointers; trying existing child branches in order.`,
                        {
                            badgeText: "WILDCARD '.'",
                            badgeTone: "indigo",
                            badgeIcon: "down",
                            activeOpIdx: opIdx,
                            activePathIds: [...pathIds],
                            wildcardCandidateIds: kidIds,
                            activeNodeId: node.id,
                            showBeam: true,
                            modeLabel: `SEARCH("${op.word}")`,
                            activeWord: op.word,
                            charIdx: idx,
                            prefixText: prefix || "∅",
                            childIdxText: `'.' -> ${kids.length} live`,
                            depth: node.depth,
                            eowText: String(node.isEndOfWord),
                            actionText: `recurse on: ${kids.join(", ")}`,
                            actionColor: PALETTE.indigo,
                            resultPill: "BRANCHING",
                            footerTone: "indigo",
                            footerIcon: null,
                            footerRight: `remaining suffix: "${op.word.slice(idx + 1)}"`,
                        }
                    );
                    for (const k of kids) {
                        const child = node.children.get(k);
                        if (dfs(child, idx + 1, [...pathIds, child.id], prefix + k)) return true;
                    }
                    return false;
                }

                const childIdx = ch.charCodeAt(0) - 97;
                if (!node.children.has(ch)) {
                    pushStep(
                        `search("${op.word}"): '${ch}' missing at "${prefix || "∅"}"`,
                        `children[${childIdx}] is null -> prune branch and return false.`,
                        {
                            badgeText: "MISS",
                            badgeTone: "crimson",
                            badgeIcon: "cross",
                            activeOpIdx: opIdx,
                            activePathIds: [...pathIds],
                            failedNodeId: node.id,
                            showBeam: true,
                            modeLabel: `SEARCH("${op.word}")`,
                            activeWord: op.word,
                            charIdx: idx,
                            prefixText: prefix || "∅",
                            childIdxText: `${childIdx} ('${ch}' null)`,
                            depth: node.depth,
                            eowText: String(node.isEndOfWord),
                            actionText: `!children[${childIdx}] -> false`,
                            actionColor: PALETTE.crimsonBright,
                            resultPill: "RETURN FALSE",
                            footerTone: "crimson",
                            footerIcon: "cross",
                            footerRight: `missing edge '${ch}'`,
                        }
                    );
                    return false;
                }

                const nextNode = node.children.get(ch);
                pushStep(
                    `search("${op.word}"): follow '${ch}'`,
                    `Matched exact letter '${ch}' (children[${childIdx}]); advancing.`,
                    {
                        badgeText: "FOLLOW EDGE",
                        badgeTone: "brass",
                        badgeIcon: "down",
                        activeOpIdx: opIdx,
                        activePathIds: [...pathIds, nextNode.id],
                        activeNodeId: nextNode.id,
                        showBeam: true,
                        modeLabel: `SEARCH("${op.word}")`,
                        activeWord: op.word,
                        charIdx: idx,
                        prefixText: prefix + ch,
                        childIdxText: `${childIdx} ('${ch}')`,
                        depth: nextNode.depth,
                        eowText: String(nextNode.isEndOfWord),
                        actionText: `node = node->children[${childIdx}]`,
                        actionColor: PALETTE.brassBright,
                        resultPill: `CHECKING "${prefix + ch}"`,
                        footerTone: "brass",
                        footerIcon: null,
                        footerRight: `exact match at index ${idx}`,
                    }
                );
                return dfs(nextNode, idx + 1, [...pathIds, nextNode.id], prefix + ch);
            };

            const ok = dfs(root, 0, [0], "");
            opResults[opIdx] = ok;
            if (!ok) {
                pushStep(`search("${op.word}") finished -> false`, `No stored word matches "${op.word}".`, {
                    badgeText: "FALSE",
                    badgeTone: "crimson",
                    badgeIcon: "cross",
                    activeOpIdx: opIdx,
                    modeLabel: `SEARCH("${op.word}")`,
                    activeWord: op.word,
                    charIdx: null,
                    prefixText: "∅",
                    childIdxText: "done",
                    depth: 0,
                    eowText: "false",
                    actionText: "return false",
                    actionColor: PALETTE.crimsonBright,
                    resultPill: `"${op.word}" -> FALSE`,
                    footerTone: "crimson",
                    footerIcon: "cross",
                    footerRight: "All candidate branches exhausted",
                });
            } else if (finalMatch) {
                pushStep(`search("${op.word}") finished -> true`, `Matched pattern "${op.word}" along the highlighted emerald path.`, {
                    badgeText: "TRUE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    activeOpIdx: opIdx,
                    matchedPathIds: finalMatch,
                    matchFound: true,
                    modeLabel: `SEARCH("${op.word}")`,
                    activeWord: op.word,
                    charIdx: op.word.length,
                    prefixText: op.word,
                    childIdxText: "done",
                    depth: op.word.length,
                    eowText: "true",
                    actionText: "return true",
                    actionColor: PALETTE.emerald,
                    resultPill: `"${op.word}" -> TRUE`,
                    footerTone: "emerald",
                    footerIcon: "check",
                    footerRight: "First matching branch returned early",
                });
            }
        }
    }

    Object.assign(steps[steps.length - 1], { result: opResults.map((value) => value === "added" ? null : value), computationComplete: true });
    if (truncated) steps[steps.length - 1].playbackTruncated = true;
    return steps;
}

function randomInput() {
    const alphabet = "abcdefglmnoprst";
    const pick = () => alphabet[Math.floor(Math.random() * alphabet.length)];
    const wCount = 3 + Math.floor(Math.random() * 2);
    const words = [];
    const base = pick() + pick();
    for (let i = 0; i < wCount; i += 1) {
        if (i < 2) {
            words.push(pick() + base);
        } else {
            const len = 2 + Math.floor(Math.random() * 2);
            let w = "";
            for (let j = 0; j < len; j += 1) w += pick();
            words.push(w);
        }
    }
    const unique = [...new Set(words)];
    const ops = unique.map((w) => `add:${w}`);
    // Add 2-3 search queries with wildcards
    const t1 = unique[0];
    const dotPos = Math.floor(Math.random() * t1.length);
    ops.push(`search:${t1.slice(0, dotPos)}.${t1.slice(dotPos + 1)}`);
    if (unique.length > 1) {
        const t2 = unique[1];
        ops.push(`search:${".".repeat(t2.length - 1)}${t2[t2.length - 1]}`);
    }
    ops.push(`search:${pick()}.${pick()}`);
    return { ops: ops.slice(0, 8).join(", ") };
}

export default {
    id: 211,
    title: "211. Design Add and Search Words Data Structure",
    subtitle: "Stores words in a 26-way `TrieNode` tree and resolves wildcard `.` queries via DFS branching.",
    stageOnly: true,
    presets: [
        { name: "Classic Wildcards", input: { ops: "add:bad, add:dad, add:mad, search:pad, search:bad, search:.ad, search:b.." } },
        { name: "Prefix vs Word", input: { ops: "add:at, add:and, add:an, search:a, search:.at, add:bat, search:.at, search:an." } },
        { name: "Double Wildcard", input: { ops: "add:cat, add:car, add:dog, search:c.., search:.o., search:..z" } },
        { name: "All Dots", input: { ops: "add:a, add:ab, search:., search:.., search:..." } },
    ],
    fields: [
        {
            key: "ops",
            label: "operations (add:word, search:pattern)",
            type: "text",
            placeholder: "add:bad, add:dad, search:.ad",
        },
    ],
    code: [
        "void insert(TrieNode* node, string word) {",
        "    for (char ch : word) {",
        "        int childIdx = ch - 'a';",
        "        if (!node->children[childIdx])",
        "            node->children[childIdx] = new TrieNode();",
        "        node = node->children[childIdx];",
        "    }",
        "    node->isEndOfWord = true;",
        "}",
        "",
        "bool query(TrieNode* node, string word) {",
        "    if (!node) return false;",
        "    for (int i = 0; i < word.size(); ++i) {",
        "        if (word[i] == '.') {",
        "            for (int j = 0; j < 26; ++j)",
        "                if (query(node->children[j], word.substr(i + 1)))",
        "                    return true;",
        "            return false;",
        "        }",
        "        int childIdx = word[i] - 'a';",
        "        if (!node->children[childIdx]) return false;",
        "        node = node->children[childIdx];",
        "    }",
        "    return node->isEndOfWord;",
        "}",
    ],
    randomInput,
    trace(input) {
        return traceOps(input);
    },
};
