/**
 * Bespoke obsidian atelier SVG visualization for LeetCode #140: Word Break II.
 * Grounded strictly in `0/140. Word Break II.md`:
 *   - Builds a TrieNode tree with 1-based wordIndex = idx + 1.
 *   - dfs walks node = node->next[charIdx] forward from pos.
 *   - When node->wordIndex != 0, pushes wordIndex onto chosenIndices, recurses from root at pos + 1, then pops.
 *   - Emits space-joined sentence when pos >= s.size().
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
    estTextWidth,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function buildTrie(wordDict) {
    let nextId = 1;
    const makeNode = (ch = "", depth = 0) => ({
        id: nextId++,
        ch,
        depth,
        wordIndex: 0,
        word: null,
        children: new Map(),
    });
    const root = makeNode("ROOT", 0);
    wordDict.forEach((word, idx) => {
        let node = root;
        for (const ch of word) {
            if (!node.children.has(ch)) {
                node.children.set(ch, makeNode(ch, node.depth + 1));
            }
            node = node.children.get(ch);
        }
        node.wordIndex = idx + 1;
        node.word = word;
    });
    return root;
}

function layoutTrie(root, boxX, boxY, boxW, boxH) {
    const nodes = [];
    const edges = [];
    let leafCursor = 0;
    let maxDepth = 0;

    function assignX(node) {
        if (node.depth > maxDepth) maxDepth = node.depth;
        const kids = [...node.children.values()].sort((a, b) => a.ch.localeCompare(b.ch));
        if (kids.length === 0) {
            node.rawX = leafCursor;
            leafCursor += 1;
        } else {
            kids.forEach(assignX);
            node.rawX = (kids[0].rawX + kids[kids.length - 1].rawX) / 2;
        }
        nodes.push(node);
        for (const k of kids) edges.push({ from: node, to: k });
    }
    assignX(root);

    const totalLeaves = Math.max(1, leafCursor);
    const padX = 32;
    const padTop = 32;
    const padBot = 28;
    const usableW = Math.max(120, boxW - padX * 2);
    const usableH = Math.max(90, boxH - padTop - padBot);

    const posMap = new Map();
    for (const node of nodes) {
        const nx = totalLeaves === 1
            ? boxX + boxW / 2
            : boxX + padX + (node.rawX / (totalLeaves - 1)) * usableW;
        const ny = maxDepth === 0
            ? boxY + boxH / 2
            : boxY + padTop + (node.depth / maxDepth) * usableH;
        posMap.set(node.id, { x: nx, y: ny, node });
    }

    const radius = maxDepth >= 7 || totalLeaves >= 7 ? 10.5 : 13;
    return { nodes, edges, posMap, radius };
}

function renderWordBreak2Svg(snap) {
    const { s, wordDict, trieRoot } = snap;
    const n = s.length;
    const W = 920;

    const topY = 58;
    const topH = 114;
    const midY = topY + topH + 12;
    const midH = 264;
    const retY = midY + midH + 12;
    const maxVisibleResults = Math.min(4, Math.max(1, snap.results.length));
    const retH = 54 + Math.max(0, maxVisibleResults - 1) * 24;
    const totalH = retY + retH + 20;

    const svg = createAtelierCanvas(W, totalH, `Word Break II: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "140. Word Break II",
        subtitle: "|  Prefix Trie + DFS Backtracking",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 1. Top Card: String s tiles
    drawCard(svg, 32, topY, 856, topH);
    svg.appendChild(svgEl("text", { x: 52, y: topY + 19, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "s"));
    svg.appendChild(svgEl("text", { x: 70, y: topY + 19, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.2, "dominant-baseline": "central" }, `= "${s}"   (scanStart = ${snap.scanStart}, pos = ${snap.pos !== null ? snap.pos : "-"})`));

    const gap = n <= 12 ? 7 : 4;
    const tileW = Math.min(48, Math.floor((808 - (n - 1) * gap) / Math.max(1, n)));
    const tileH = 38;
    const totalW = n * tileW + (n - 1) * gap;
    const startX = (W - totalW) / 2;
    const tileY = topY + 46;

    const splitPoints = new Set();
    let cur = 0;
    for (const wIdx of snap.chosenIndices) {
        cur += wordDict[wIdx - 1].length;
        if (cur < n) splitPoints.add(cur);
    }

    for (let i = 0; i < n; i += 1) {
        const tx = startX + i * (tileW + gap);
        const isCommitted = i < snap.scanStart;
        const isCurrentPrefix = snap.pos !== null && i >= snap.scanStart && i <= snap.pos;
        const isActivePos = snap.pos === i;

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.2;

        if (isCommitted) {
            fill = PALETTE.indigoBg;
            border = PALETTE.indigo;
            fg = PALETTE.textMuted;
        } else if (isActivePos && snap.status === "miss") {
            fill = PALETTE.crimsonBg;
            border = PALETTE.crimson;
            fg = PALETTE.crimsonBright;
            bw = 2.1;
        } else if (isActivePos && snap.status === "word") {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.1;
        } else if (isCurrentPrefix) {
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            bw = 1.7;
        }

        drawCard(svg, tx, tileY, tileW, tileH, border, bw, fill, 7);
        svg.appendChild(svgEl("text", { x: tx + tileW / 2, y: tileY + tileH / 2, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(s[i], tileW - 6, 15, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, s[i]));
        svg.appendChild(svgEl("text", { x: tx + tileW / 2, y: tileY + tileH + 11, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 8.8, "text-anchor": "middle", "dominant-baseline": "central" }, String(i)));

        if (splitPoints.has(i + 1)) {
            const dx = tx + tileW + gap / 2;
            svg.appendChild(svgEl("line", { x1: dx, y1: tileY - 5, x2: dx, y2: tileY + tileH + 5, stroke: PALETTE.teal, "stroke-width": 2, "stroke-dasharray": "3 2" }));
        }
    }

    if (snap.pos !== null && snap.pos >= 0 && snap.pos < n) {
        const px = startX + snap.pos * (tileW + gap) + tileW / 2;
        drawPill(svg, px, tileY - 12, 42, 16, `pos=${snap.pos}`, {
            fill: snap.status === "miss" ? PALETTE.crimsonBg : snap.status === "word" ? PALETTE.emeraldBg : PALETTE.brassBg,
            border: snap.status === "miss" ? PALETTE.crimson : snap.status === "word" ? PALETTE.emerald : PALETTE.brass,
            fg: snap.status === "miss" ? PALETTE.crimsonBright : snap.status === "word" ? PALETTE.emerald : PALETTE.brassBright,
            fontFamily: FONT_MONO,
            fontSize: 8.5,
            fontWeight: 700,
        });
    }

    // 2. Middle Left: Prefix Trie Diagram
    const trieX = 32;
    const trieW = 528;
    drawCard(svg, trieX, midY, trieW, midH);
    svg.appendChild(svgEl("text", { x: trieX + 18, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "PREFIX TRIE  (1-BASED wordIndex)"));

    const trieLayout = layoutTrie(trieRoot, trieX + 8, midY + 26, trieW - 16, midH - 36);
    const activePathSet = new Set(snap.activePathIds || []);

    // Edges
    for (const e of trieLayout.edges) {
        const p0 = trieLayout.posMap.get(e.from.id);
        const p1 = trieLayout.posMap.get(e.to.id);
        const onPath = activePathSet.has(e.from.id) && activePathSet.has(e.to.id);
        const color = onPath ? (snap.status === "word" ? PALETTE.emerald : PALETTE.brass) : PALETTE.borderStrong;
        const dx = p1.x - p0.x;
        const dy = p1.y - p0.y;
        const dist = Math.hypot(dx, dy) || 1;
        const r = trieLayout.radius;
        drawArrowSegment(
            svg,
            [p0.x + (dx / dist) * r, p0.y + (dy / dist) * r],
            [p1.x - (dx / dist) * (r + 1), p1.y - (dy / dist) * (r + 1)],
            color,
            { width: onPath ? 2.2 : 1.2, headLen: 5.5, headHalfW: 3.1 }
        );
    }

    // Missing transition preview indicator
    if (snap.status === "miss" && snap.activeNodeId && snap.missChar) {
        const curPos = trieLayout.posMap.get(snap.activeNodeId);
        if (curPos) {
            const mx = Math.min(trieX + trieW - 22, curPos.x + 26);
            const my = Math.min(midY + midH - 18, curPos.y + 26);
            svg.appendChild(svgEl("line", { x1: curPos.x, y1: curPos.y + trieLayout.radius, x2: mx, y2: my - 8, stroke: PALETTE.crimson, "stroke-width": 1.8, "stroke-dasharray": "4 3" }));
            svg.appendChild(svgEl("text", { x: mx, y: my, fill: PALETTE.crimsonBright, "font-family": FONT_MONO, "font-size": 9.2, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `! '${snap.missChar}'`));
        }
    }

    // Nodes
    for (const node of trieLayout.nodes) {
        const pos = trieLayout.posMap.get(node.id);
        const isRoot = node.id === trieRoot.id;
        const isActive = snap.activeNodeId === node.id;
        const onPath = activePathSet.has(node.id);
        const isTerminal = node.wordIndex > 0;
        const r = trieLayout.radius;

        let fill = PALETTE.cardInner;
        let stroke = isTerminal ? PALETTE.teal : PALETTE.borderStrong;
        let fg = isTerminal ? PALETTE.tealBright : PALETTE.text;
        let sw = isTerminal ? 1.7 : 1.2;

        if (isActive) {
            svg.appendChild(svgEl("circle", { cx: pos.x, cy: pos.y, r: r + 4, fill: "none", stroke: snap.status === "word" ? PALETTE.emeraldGlow : snap.status === "miss" ? PALETTE.crimsonGlow : PALETTE.brassGlow, "stroke-width": 4 }));
            fill = snap.status === "word" ? PALETTE.emeraldBg : snap.status === "miss" ? PALETTE.crimsonBg : PALETTE.brassBg;
            stroke = snap.status === "word" ? PALETTE.emerald : snap.status === "miss" ? PALETTE.crimson : PALETTE.brass;
            fg = snap.status === "word" ? PALETTE.emerald : snap.status === "miss" ? PALETTE.crimsonBright : PALETTE.brassBright;
            sw = 2.1;
        } else if (onPath) {
            fill = PALETTE.brassBg;
            stroke = PALETTE.brass;
            fg = PALETTE.brassBright;
            sw = 1.6;
        }

        svg.appendChild(svgEl("circle", { cx: pos.x, cy: pos.y, r, fill, stroke, "stroke-width": sw }));
        svg.appendChild(svgEl("text", { x: pos.x, y: pos.y, fill: fg, "font-family": FONT_MONO, "font-size": isRoot ? 7.5 : r <= 11 ? 9.5 : 11.2, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, isRoot ? "RT" : node.ch));

        if (isTerminal) {
            svg.appendChild(svgEl("text", { x: pos.x, y: pos.y + r + 9, fill: isActive ? PALETTE.emerald : PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 8.2, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `#${node.wordIndex}`));
        }
    }

    // 3. Middle Right: chosenIndices & wordDict index map
    const sideX = 576;
    const sideW = 312;
    drawCard(svg, sideX, midY, sideW, midH);
    svg.appendChild(svgEl("text", { x: sideX + 16, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "chosenIndices  (1-BASED)"));

    if (snap.chosenIndices.length === 0) {
        svg.appendChild(svgEl("text", { x: sideX + 16, y: midY + 46, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5 }, "[ empty ]"));
    } else {
        let bx = sideX + 16;
        let by = midY + 46;
        for (const wIdx of snap.chosenIndices) {
            const label = `#${wIdx} "${wordDict[wIdx - 1]}"`;
            const pw = Math.max(66, estTextWidth(label, 9.8, true) + 18);
            if (bx + pw > sideX + sideW - 14 && bx > sideX + 16) {
                bx = sideX + 16;
                by += 26;
            }
            drawPill(svg, bx + pw / 2, by, pw, 21, label, {
                fill: PALETTE.tealBg,
                border: PALETTE.teal,
                fg: PALETTE.tealBright,
                fontFamily: FONT_MONO,
                fontSize: 9.8,
                fontWeight: 700,
            });
            bx += pw + 6;
        }
    }

    const dictTop = midY + 114;
    svg.appendChild(svgEl("line", { x1: sideX + 16, y1: dictTop - 8, x2: sideX + sideW - 16, y2: dictTop - 8, stroke: PALETTE.border, "stroke-width": 1 }));
    svg.appendChild(svgEl("text", { x: sideX + 16, y: dictTop + 6, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "wordDict LEGEND"));

    const maxLegend = Math.min(wordDict.length, 8);
    for (let i = 0; i < maxLegend; i += 1) {
        const col = i < 4 ? 0 : 1;
        const row = i % 4;
        const lx = sideX + 16 + col * 144;
        const ly = dictTop + 30 + row * 28;
        const w = wordDict[i];
        const isHit = snap.matchedWordIndex === i + 1;
        drawCard(svg, lx, ly - 10, 136, 22, isHit ? PALETTE.emerald : PALETTE.borderStrong, isHit ? 1.6 : 1, isHit ? PALETTE.emeraldBg : PALETTE.cardInner, 5);
        const text = `${i + 1}: "${w}"`;
        svg.appendChild(svgEl("text", { x: lx + 8, y: ly + 1, fill: isHit ? PALETTE.emerald : PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(text, 120, 10, 8.2, true), "dominant-baseline": "central" }, text));
    }

    // 4. Bottom Card: Collected results
    const retOutline = snap.done ? (snap.results.length > 0 ? PALETTE.emerald : PALETTE.crimson) : PALETTE.border;
    drawCard(svg, 32, retY, 856, retH, retOutline, snap.done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retY + 27, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, `RESULTS  (${snap.results.length})`));

    if (snap.results.length === 0) {
        svg.appendChild(svgEl("text", { x: 168, y: retY + 27, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "dominant-baseline": "central" }, snap.done ? "[ ]  (no valid sentences)" : "[ collecting... ]"));
    } else {
        const shown = snap.results.slice(-maxVisibleResults);
        shown.forEach((sentence, idx) => {
            const ry = retY + 27 + idx * 24;
            const isLatest = idx === shown.length - 1 && snap.status === "emit";
            svg.appendChild(svgEl("text", { x: 168, y: ry, fill: isLatest || snap.done ? PALETTE.emerald : PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(`"${sentence}"`, 690, 11.5, 9, true), "font-weight": isLatest ? 700 : 500, "dominant-baseline": "central" }, `"${sentence}"`));
        });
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
                    host.appendChild(renderWordBreak2Svg(snap));
                },
            },
        ],
    };
}

export default {
    id: 140,
    title: "140. Word Break II — Prefix Trie + DFS",
    subtitle:
        "Indexes `wordDict` in a prefix trie with 1-based `wordIndex = idx + 1`, then uses DFS backtracking to emit all valid space-separated sentences.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { s: "catsanddog", wordDict: ["cat", "cats", "and", "sand", "dog"] } },
        { name: "Example 2", input: { s: "pineapplepenapple", wordDict: ["apple", "pen", "applepen", "pine", "pineapple"] } },
        { name: "Example 3 (None)", input: { s: "catsandog", wordDict: ["cats", "dog", "sand", "and", "cat"] } },
        { name: "Overlapping Prefixes", input: { s: "ababa", wordDict: ["a", "b", "ab", "ba"] } },
    ],
    fields: [
        {
            key: "s",
            label: "s (lowercase a-z)",
            type: "text",
            placeholder: "catsanddog",
        },
        {
            key: "wordDict",
            label: "wordDict (comma-separated lowercase words)",
            type: "array",
            placeholder: "cat, cats, and, sand, dog",
        },
    ],
    code: [
        "struct TrieNode { int wordIndex = 0; TrieNode* next[26] = {}; };",
        "void insertWord(TrieNode* root, string& word, int idx) {",
        "    TrieNode* node = root;",
        "    for (char ch : word) {",
        "        int charIdx = ch - 'a';",
        "        if (!node->next[charIdx]) node->next[charIdx] = new TrieNode();",
        "        node = node->next[charIdx];",
        "    }",
        "    node->wordIndex = idx + 1;",
        "}",
        "void dfs(string& s, vector<string>& wordDict, TrieNode* node,",
        "         int pos, vector<int>& chosenIndices, vector<string>& results) {",
        "    if (pos >= s.size()) {",
        "        // Join wordDict[oneBasedIdx - 1] with spaces and push to results",
        "        return;",
        "    }",
        "    TrieNode* root = node;",
        "    while (pos < s.size()) {",
        "        int charIdx = s[pos] - 'a';",
        "        if (!node->next[charIdx]) return;",
        "        node = node->next[charIdx];",
        "        if (node->wordIndex) {",
        "            chosenIndices.push_back(node->wordIndex);",
        "            dfs(s, wordDict, root, pos + 1, chosenIndices, results);",
        "            chosenIndices.pop_back();",
        "        }",
        "        ++pos;",
        "    }",
        "}",
    ],
    randomInput() {
        const sets = [
            { s: "catanddog", wordDict: ["cat", "and", "dog", "ca", "tand"] },
            { s: "abab", wordDict: ["a", "b", "ab", "ba"] },
            { s: "penapple", wordDict: ["pen", "app", "apple", "le"] },
            { s: "sanddog", wordDict: ["sand", "san", "dog", "and"] },
        ];
        return sets[Math.floor(Math.random() * sets.length)];
    },
    trace(input) {
        const s = String(input?.s ?? "").trim().toLowerCase();
        const rawDict = Array.isArray(input?.wordDict) ? input.wordDict : [];
        const wordDict = rawDict.map((w) => String(w).trim().toLowerCase()).filter((w) => w.length > 0);

        if (!s || !/^[a-z]+$/.test(s) || s.length > 18) {
            throw new Error("s must be 1 to 18 lowercase English letters (a-z).");
        }
        if (wordDict.length === 0 || wordDict.length > 8) {
            throw new Error("wordDict must contain 1 to 8 words.");
        }
        if (!wordDict.every((w) => /^[a-z]+$/.test(w) && w.length <= 12)) {
            throw new Error("Each dictionary word must be 1 to 12 lowercase letters (a-z).");
        }

        const trieRoot = buildTrie(wordDict);
        const MAX_STEPS = 175;
        const steps = [];
        const chosenIndices = [];
        const results = [];
        let truncated = false;
        let computationComplete = true;

        const pushStep = (title, note, snap) => {
            if (steps.length >= MAX_STEPS) {
                truncated = true;
                return;
            }
            steps.push(makeStep(title, note, snap));
        };

        pushStep(
            "Build prefix trie from wordDict",
            `Inserted ${wordDict.length} words with 1-based \`wordIndex\` values. Ready to run \`dfs(0)\`.`,
            {
                s, wordDict, trieRoot,
                badgeText: "TRIE BUILT", badgeTone: "neutral", badgeIcon: null,
                scanStart: 0, pos: null, activeNodeId: trieRoot.id, activePathIds: [trieRoot.id],
                status: "idle", missChar: null, matchedWordIndex: null,
                chosenIndices: [], results: [], done: false,
            }
        );

        function dfs(startPos) {
            if (steps.length >= MAX_STEPS) {
                truncated = true;
                computationComplete = false;
                return;
            }
            if (startPos >= s.length) {
                const sentence = chosenIndices.map((idx) => wordDict[idx - 1]).join(" ");
                results.push(sentence);
                pushStep(
                    `Emit sentence #${results.length}: "${sentence}"`,
                    `Reached \`pos >= ${s.length}\`. Joined \`chosenIndices\` into \`"${sentence}"\`.`,
                    {
                        s, wordDict, trieRoot,
                        badgeText: `EMIT #${results.length}`, badgeTone: "emerald", badgeIcon: "check",
                        scanStart: s.length, pos: null, activeNodeId: trieRoot.id, activePathIds: [trieRoot.id],
                        status: "emit", missChar: null, matchedWordIndex: null,
                        chosenIndices: [...chosenIndices], results: [...results], done: false,
                    }
                );
                return;
            }

            let node = trieRoot;
            const pathIds = [trieRoot.id];
            let pos = startPos;

            while (pos < s.length) {
                if (steps.length >= MAX_STEPS) {
                    truncated = true;
                    computationComplete = false;
                    return;
                }
                const ch = s[pos];
                if (!node.children.has(ch)) {
                    pushStep(
                        `Prune at pos = ${pos} ('${ch}' missing)`,
                        `No trie edge for \`'${ch}'\` from current prefix. Returning to backtrack.`,
                        {
                            s, wordDict, trieRoot,
                            badgeText: "PRUNE", badgeTone: "crimson", badgeIcon: "cross",
                            scanStart: startPos, pos, activeNodeId: node.id, activePathIds: [...pathIds],
                            status: "miss", missChar: ch, matchedWordIndex: null,
                            chosenIndices: [...chosenIndices], results: [...results], done: false,
                        }
                    );
                    return;
                }

                node = node.children.get(ch);
                pathIds.push(node.id);

                if (node.wordIndex > 0) {
                    const matchedWord = wordDict[node.wordIndex - 1];
                    pushStep(
                        `Match word #${node.wordIndex} "${matchedWord}" (end pos = ${pos})`,
                        `Found terminal node \`wordIndex = ${node.wordIndex}\`. Push onto \`chosenIndices\` and recurse at \`pos = ${pos + 1}\`.`,
                        {
                            s, wordDict, trieRoot,
                            badgeText: `MATCH #${node.wordIndex}`, badgeTone: "emerald", badgeIcon: "check",
                            scanStart: startPos, pos, activeNodeId: node.id, activePathIds: [...pathIds],
                            status: "word", missChar: null, matchedWordIndex: node.wordIndex,
                            chosenIndices: [...chosenIndices, node.wordIndex], results: [...results], done: false,
                        }
                    );
                    chosenIndices.push(node.wordIndex);
                    dfs(pos + 1);
                    chosenIndices.pop();
                } else {
                    pushStep(
                        `Advance trie on s[${pos}] = '${ch}'`,
                        `Prefix \`"${s.slice(startPos, pos + 1)}"\` exists in trie (not yet a terminal word).`,
                        {
                            s, wordDict, trieRoot,
                            badgeText: "SCAN TRIE", badgeTone: "brass", badgeIcon: "right",
                            scanStart: startPos, pos, activeNodeId: node.id, activePathIds: [...pathIds],
                            status: "scan", missChar: null, matchedWordIndex: null,
                            chosenIndices: [...chosenIndices], results: [...results], done: false,
                        }
                    );
                }

                pos += 1;
            }
        }

        dfs(0);

        steps.push(
            makeStep(
                `Complete: ${results.length} sentence${results.length === 1 ? "" : "s"} found`,
                truncated
                    ? `Step budget reached; showing ${results.length} collected sentence(s).`
                    : `DFS finished exploring the prefix trie and returned ${results.length} sentence${results.length === 1 ? "" : "s"}.`,
                {
                    s, wordDict, trieRoot,
                    badgeText: "COMPLETE", badgeTone: results.length > 0 ? "emerald" : "crimson",
                    badgeIcon: results.length > 0 ? "check" : "cross",
                    scanStart: results.length > 0 ? s.length : 0, pos: null, activeNodeId: trieRoot.id, activePathIds: [trieRoot.id],
                    status: "idle", missChar: null, matchedWordIndex: null,
                    chosenIndices: [], results: [...results], done: true,
                }
            )
        );

        Object.assign(steps.at(-1), { result: results, computationComplete, playbackTruncated: truncated });
        return steps;
    },
};
