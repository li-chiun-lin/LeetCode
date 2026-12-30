/**
 * Interactive atelier SVG visualization for LeetCode #336: Palindrome Pairs.
 * Grounded strictly in `0/336. Palindrome Pairs.md`:
 *   - struct TrieNode { children[26], wordIndex = -1, palPrefixIndices }
 *   - insertWord: walk word in reverse, record wordIdx in palPrefixIndices when isPalindrome(word, 0, i)
 *   - findMatches: walk word forward; Case 1 checks node->wordIndex & leftover suffix palindrome;
 *                  Case 2 attaches all matchIdx in node->palPrefixIndices (matchIdx != wordIdx)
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

const MAX_STEPS = 175;
const MAX_WORDS = 7;
const MAX_WORD_LEN = 6;

function isPalindrome(s, left, right) {
    let l = left;
    let r = right;
    while (l < r) {
        if (s[l] !== s[r]) return false;
        l += 1;
        r -= 1;
    }
    return true;
}

function parseWords(raw) {
    if (typeof raw !== "string") {
        throw new Error("words must be a comma-separated string of lowercase words.");
    }
    const trimmed = raw.trim();
    if (!trimmed) {
        throw new Error("Enter at least 2 words separated by commas (use \"\" for an empty word).");
    }
    const parts = trimmed.split(",").map((part) => {
        const t = part.trim();
        if (t === '""' || t === "''") return "";
        if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
            return t.slice(1, -1);
        }
        return t;
    });
    if (parts.length < 2) {
        throw new Error("Enter at least 2 words separated by commas.");
    }
    if (parts.length > MAX_WORDS) {
        throw new Error(`Please enter at most ${MAX_WORDS} words for clear trie layout.`);
    }
    const seen = new Set();
    for (const w of parts) {
        if (!/^[a-z]*$/.test(w)) {
            throw new Error(`Word "${w}" must contain only lowercase letters a-z (or "" for empty).`);
        }
        if (w.length > MAX_WORD_LEN) {
            throw new Error(`Word "${w}" exceeds max display length of ${MAX_WORD_LEN}.`);
        }
        if (seen.has(w)) {
            throw new Error(`Words must be unique (duplicate "${w}").`);
        }
        seen.add(w);
    }
    return parts;
}

function snapshotTrie(root) {
    const nodes = [];
    const edges = [];

    function cloneNode(node, parentId, edgeChar, depth) {
        const info = {
            id: node.id,
            parentId,
            edgeChar,
            depth,
            wordIndex: node.wordIndex,
            palPrefixIndices: [...node.palPrefixIndices],
            childIds: [],
        };
        nodes.push(info);
        const keys = [...node.children.keys()].sort();
        for (const ch of keys) {
            const child = node.children.get(ch);
            info.childIds.push(child.id);
            edges.push({ from: node.id, to: child.id, ch });
            cloneNode(child, node.id, ch, depth + 1);
        }
    }

    cloneNode(root, null, "ROOT", 0);
    return { nodes, edges };
}

function layoutTrie(trieSnap, boxX, boxY, boxW, boxH) {
    const byId = new Map(trieSnap.nodes.map((n) => [n.id, n]));
    let maxDepth = 0;
    for (const n of trieSnap.nodes) {
        if (n.depth > maxDepth) maxDepth = n.depth;
    }

    let leafCursor = 0;
    const rawX = new Map();

    function assignX(id) {
        const node = byId.get(id);
        if (!node.childIds.length) {
            rawX.set(id, leafCursor);
            leafCursor += 1;
            return rawX.get(id);
        }
        let sum = 0;
        for (const cid of node.childIds) {
            sum += assignX(cid);
        }
        const avg = sum / node.childIds.length;
        rawX.set(id, avg);
        return avg;
    }

    if (trieSnap.nodes.length > 0) assignX(0);

    const leaves = Math.max(1, leafCursor);
    const padX = 28;
    const padTop = 28;
    const padBot = 30;
    const usableW = Math.max(80, boxW - padX * 2);
    const usableH = Math.max(80, boxH - padTop - padBot);

    const pos = new Map();
    for (const n of trieSnap.nodes) {
        const rx = leaves === 1 ? 0.5 : rawX.get(n.id) / (leaves - 1);
        const ry = maxDepth === 0 ? 0.25 : n.depth / maxDepth;
        pos.set(n.id, {
            x: boxX + padX + rx * usableW,
            y: boxY + padTop + ry * usableH,
        });
    }

    const r = Math.max(11, Math.min(18, Math.floor(Math.min(usableW / (leaves * 2.5 + 1), usableH / ((maxDepth + 1) * 2.4)))));
    return { pos, radius: r };
}

function displayWord(w) {
    return w === "" ? '""' : w;
}

function renderSvg(snap) {
    const W = 920;
    const H = 596;
    const svg = createAtelierCanvas(W, H, `Palindrome Pairs state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "336. Palindrome Pairs",
        subtitle: "|  Reverse trie + palindrome split",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 1. Top Word Strip
    const stripY = 58;
    const stripH = 82;
    drawCard(svg, 32, stripY, 856, stripH);
    svg.appendChild(
        svgEl("text", { x: 52, y: stripY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "WORDS")
    );
    svg.appendChild(
        svgEl("text", { x: 108, y: stripY + 18, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "dominant-baseline": "central" }, `(n = ${snap.words.length})`)
    );

    const phaseLbl = snap.phase === "insert" ? "PHASE 1: insertWord (reversed)" : snap.phase === "query" ? "PHASE 2: findMatches (forward)" : snap.phase === "done" ? "COMPLETE" : "READY";
    const phaseTone = snap.phase === "insert" ? PALETTE.brassBright : snap.phase === "query" ? PALETTE.tealBright : snap.phase === "done" ? PALETTE.emerald : PALETTE.textSubtle;
    svg.appendChild(
        svgEl("text", { x: 868, y: stripY + 18, fill: phaseTone, "font-family": FONT_MONO, "font-size": 11, "font-weight": 600, "text-anchor": "end", "dominant-baseline": "central" }, phaseLbl)
    );

    const nWords = snap.words.length;
    const gap = nWords <= 5 ? 16 : 10;
    const tileW = Math.min(144, Math.floor((812 - (nWords - 1) * gap) / nWords));
    const totalW = nWords * tileW + (nWords - 1) * gap;
    const startX = (W - totalW) / 2;
    const tileY = stripY + 34;
    const tileH = 36;

    snap.words.forEach((w, idx) => {
        const tx = startX + idx * (tileW + gap);
        const isActive = snap.activeWordIdx === idx;
        const isPartner = snap.partnerWordIdx === idx;
        const isInserted = snap.insertedCount > idx;

        let fill = PALETTE.cardInner;
        let border = isInserted ? PALETTE.borderStrong : PALETTE.border;
        let fg = isInserted ? PALETTE.text : PALETTE.textSubtle;
        let bw = 1.3;

        if (isPartner) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.0;
        } else if (isActive) {
            const tone = snap.phase === "query" ? TONES.teal : TONES.brass;
            fill = tone.fill;
            border = tone.border;
            fg = tone.fg;
            bw = 2.0;
        }

        drawCard(svg, tx, tileY, tileW, tileH, border, bw, fill, 8);
        const label = `[${idx}] ${displayWord(w)}`;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: tx + tileW / 2,
                    y: tileY + tileH / 2,
                    fill: fg,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(label, tileW - 14, 13, 9, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                label
            )
        );
    });

    // 2. Middle Left: Reverse Trie
    const midY = 152;
    const midH = 346;
    const trieX = 32;
    const trieW = 540;
    drawCard(svg, trieX, midY, trieW, midH);
    svg.appendChild(
        svgEl("text", { x: trieX + 20, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "REVERSE TRIE")
    );
    svg.appendChild(
        svgEl("text", { x: trieX + trieW - 18, y: midY + 18, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.2, "text-anchor": "end", "dominant-baseline": "central" }, "w:wordIndex   L:palPrefixIndices")
    );

    const layout = layoutTrie(snap.trie, trieX + 8, midY + 34, trieW - 16, midH - 44);
    const activePath = new Set(snap.pathNodeIds || []);
    const activeEdgeTone = snap.matchFound ? PALETTE.emerald : snap.phase === "query" ? PALETTE.teal : PALETTE.brass;

    // Edges first
    for (const e of snap.trie.edges) {
        const p0 = layout.pos.get(e.from);
        const p1 = layout.pos.get(e.to);
        if (!p0 || !p1) continue;
        const onPath = activePath.has(e.from) && activePath.has(e.to);
        svg.appendChild(
            svgEl("line", {
                x1: p0.x,
                y1: p0.y,
                x2: p1.x,
                y2: p1.y,
                stroke: onPath ? activeEdgeTone : PALETTE.borderStrong,
                "stroke-width": onPath ? 2.5 : 1.3,
                "stroke-linecap": "round",
            })
        );
    }

    // Nodes on top
    const r = layout.radius;
    for (const node of snap.trie.nodes) {
        const p = layout.pos.get(node.id);
        if (!p) continue;
        const isCurrent = snap.currentNodeId === node.id;
        const onPath = activePath.has(node.id);
        const hasWord = node.wordIndex >= 0;

        let fill = PALETTE.cardInner;
        let border = hasWord ? PALETTE.indigo : PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = hasWord ? 1.8 : 1.3;

        if (isCurrent && snap.matchFound) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.4;
        } else if (isCurrent) {
            const tone = snap.phase === "query" ? TONES.teal : TONES.brass;
            fill = tone.fill;
            border = tone.border;
            fg = tone.fg;
            bw = 2.3;
        } else if (onPath) {
            fill = snap.phase === "query" ? PALETTE.tealBg : PALETTE.brassBg;
            border = activeEdgeTone;
            fg = PALETTE.text;
            bw = 1.8;
        } else if (hasWord) {
            fill = PALETTE.indigoBg;
            fg = PALETTE.indigo;
        }

        if (isCurrent) {
            svg.appendChild(
                svgEl("circle", {
                    cx: p.x,
                    cy: p.y,
                    r: r + 4,
                    fill: "none",
                    stroke: snap.matchFound ? PALETTE.emeraldGlow : snap.phase === "query" ? PALETTE.tealGlow : PALETTE.brassGlow,
                    "stroke-width": 3.5,
                })
            );
        }

        svg.appendChild(svgEl("circle", { cx: p.x, cy: p.y, r, fill, stroke: border, "stroke-width": bw }));

        const charLbl = node.depth === 0 ? "*" : node.edgeChar;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: p.x,
                    y: p.y,
                    fill: fg,
                    "font-family": FONT_MONO,
                    "font-size": node.depth === 0 ? Math.max(10, r * 0.85) : Math.max(9.5, r * 0.78),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                charLbl
            )
        );

        // Compact annotations for wordIndex and palPrefixIndices
        if (hasWord) {
            const tag = `w:${node.wordIndex}`;
            const tagY = p.y - r - 8;
            svg.appendChild(
                svgEl("text", { x: p.x, y: tagY, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": 8.6, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, tag)
            );
        }
        if (node.palPrefixIndices.length > 0 && (node.depth === 0 || node.palPrefixIndices.length <= 4)) {
            const listStr = `[${node.palPrefixIndices.join(",")}]`;
            const listY = p.y + r + 9;
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: p.x,
                        y: listY,
                        fill: isCurrent ? PALETTE.brassBright : PALETTE.textSubtle,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(listStr, 54, 8.2, 6.8, true),
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    listStr
                )
            );
        }
    }

    // 3. Middle Right: Active Check Inspector
    const insX = 588;
    const insW = 300;
    const insBorder = snap.matchFound ? PALETTE.emerald : snap.phase === "query" ? PALETTE.teal : snap.phase === "insert" ? PALETTE.brass : PALETTE.border;
    drawCard(svg, insX, midY, insW, midH, insBorder, snap.matchFound ? 1.8 : 1.4);

    svg.appendChild(
        svgEl("text", { x: insX + 18, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "ACTIVE CHECK")
    );

    // Split display box
    const splitY = midY + 40;
    drawCard(svg, insX + 16, splitY, insW - 32, 92, PALETTE.border, 1.2, PALETTE.cardInner, 9);
    const wordText = snap.activeWordIdx !== null ? `word[${snap.activeWordIdx}] = ${displayWord(snap.words[snap.activeWordIdx])}` : "No active word";
    svg.appendChild(
        svgEl("text", { x: insX + insW / 2, y: splitY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(wordText, insW - 52, 12.5, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, wordText)
    );

    // Two split halves: prefix | suffix
    const halfW = 114;
    const leftX = insX + 26;
    const rightX = insX + insW - 26 - halfW;
    const boxY = splitY + 38;
    drawCard(svg, leftX, boxY, halfW, 40, snap.leftTone === "emerald" ? PALETTE.emerald : snap.leftTone === "crimson" ? PALETTE.crimson : snap.leftTone === "brass" ? PALETTE.brass : snap.leftTone === "teal" ? PALETTE.teal : PALETTE.borderStrong, 1.3, PALETTE.card, 7);
    drawCard(svg, rightX, boxY, halfW, 40, snap.rightTone === "emerald" ? PALETTE.emerald : snap.rightTone === "crimson" ? PALETTE.crimson : snap.rightTone === "brass" ? PALETTE.brass : snap.rightTone === "teal" ? PALETTE.teal : PALETTE.borderStrong, 1.3, PALETTE.card, 7);

    svg.appendChild(svgEl("text", { x: leftX + halfW / 2, y: boxY + 13, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 8.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.leftLabel || "PREFIX"));
    svg.appendChild(svgEl("text", { x: leftX + halfW / 2, y: boxY + 28, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(snap.leftVal || "-", halfW - 12, 12.5, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.leftVal || "-"));

    svg.appendChild(svgEl("text", { x: rightX + halfW / 2, y: boxY + 13, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 8.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.rightLabel || "SUFFIX"));
    svg.appendChild(svgEl("text", { x: rightX + halfW / 2, y: boxY + 28, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(snap.rightVal || "-", halfW - 12, 12.5, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.rightVal || "-"));

    // Palindrome check pill
    const palY = midY + 158;
    const palLabel = snap.palCheckText || "isPalindrome: idle";
    const palFill = snap.palStatus === "yes" ? PALETTE.emeraldBg : snap.palStatus === "no" ? PALETTE.crimsonBg : PALETTE.cardInner;
    const palBorder = snap.palStatus === "yes" ? PALETTE.emerald : snap.palStatus === "no" ? PALETTE.crimson : PALETTE.borderStrong;
    const palFg = snap.palStatus === "yes" ? PALETTE.emerald : snap.palStatus === "no" ? PALETTE.crimsonBright : PALETTE.textSubtle;
    drawPill(svg, insX + insW / 2, palY, insW - 36, 30, palLabel, {
        fill: palFill,
        border: palBorder,
        fg: palFg,
        fontFamily: FONT_MONO,
        fontSize: 11,
        icon: snap.palStatus === "yes" ? "check" : snap.palStatus === "no" ? "cross" : null,
    });

    // Current Trie node metadata
    const metaY = midY + 188;
    drawCard(svg, insX + 16, metaY, insW - 32, 92, PALETTE.border, 1.2, PALETTE.cardInner, 9);
    const curNode = snap.trie.nodes.find((n) => n.id === snap.currentNodeId);
    const nodeDesc = curNode ? (curNode.depth === 0 ? "root" : `node '${curNode.edgeChar}' (depth ${curNode.depth})`) : "-";
    const wIdxDesc = curNode ? `wordIndex = ${curNode.wordIndex}` : "wordIndex = -";
    const listDesc = curNode ? `palPrefix = [${curNode.palPrefixIndices.join(", ")}]` : "palPrefix = []";

    svg.appendChild(svgEl("text", { x: insX + 30, y: metaY + 20, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 11.5, "font-weight": 700, "dominant-baseline": "central" }, nodeDesc));
    svg.appendChild(svgEl("text", { x: insX + 30, y: metaY + 46, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 11.5, "dominant-baseline": "central" }, wIdxDesc));
    svg.appendChild(svgEl("text", { x: insX + 30, y: metaY + 70, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": fitFontSize(listDesc, insW - 58, 11.2, 8.8, true), "dominant-baseline": "central" }, listDesc));

    // Action line
    svg.appendChild(
        svgEl("text", { x: insX + 18, y: midY + 312, fill: snap.actionColor || PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(snap.actionText || "", insW - 36, 10.6, 8.5, true), "dominant-baseline": "central" }, snap.actionText || "")
    );

    // Concat preview when match found
    if (snap.matchConcat) {
        drawPill(svg, insX + insW / 2, midY + 332, insW - 36, 22, snap.matchConcat, {
            fill: PALETTE.emeraldBg,
            border: PALETTE.emerald,
            fg: PALETTE.emerald,
            fontFamily: FONT_MONO,
            fontSize: 10.5,
        });
    }

    // 4. Bottom Card: Result Pairs
    const resY = 510;
    const resH = 66;
    const hasPairs = snap.pairs.length > 0;
    drawCard(svg, 32, resY, 856, resH, snap.phase === "done" && hasPairs ? PALETTE.emerald : PALETTE.border, snap.phase === "done" ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: resY + resH / 2, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RESULT")
    );

    if (!hasPairs) {
        svg.appendChild(
            svgEl("text", { x: 132, y: resY + resH / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "dominant-baseline": "central" }, snap.phase === "done" ? "{ }  (no palindrome pairs)" : "{ }  (collecting pairs...)")
        );
    } else {
        const shown = snap.pairs.slice(0, 8);
        let cx = 160;
        const cy = resY + resH / 2;
        shown.forEach(([a, b], idx) => {
            const isNewest = idx === snap.pairs.length - 1 && snap.matchFound;
            const txt = `{${a},${b}}`;
            const pw = Math.max(66, Math.ceil(estTextWidth(txt, 12.5, true) + 22));
            if (cx + pw / 2 > 840) return;
            drawPill(svg, cx, cy, pw, 30, txt, {
                fill: isNewest ? PALETTE.emeraldGlow : PALETTE.emeraldBg,
                border: PALETTE.emerald,
                fg: PALETTE.emerald,
                fontFamily: FONT_MONO,
                fontSize: 12.5,
                strokeWidth: isNewest ? 2 : 1.3,
            });
            cx += pw + 10;
        });
        if (snap.pairs.length > shown.length) {
            svg.appendChild(
                svgEl("text", { x: 866, y: cy, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "end", "dominant-baseline": "central" }, `+${snap.pairs.length - shown.length} more`)
            );
        }
    }

    if (snap.phase !== "done") {
        drawVectorIcon(svg, 858, resY + resH / 2, "right", PALETTE.textSubtle, 0.85);
    } else {
        svg.appendChild(
            svgEl("text", { x: 866, y: resY + resH / 2, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": 11, "font-weight": 700, "text-anchor": "end", "dominant-baseline": "central" }, `${snap.pairs.length} pair${snap.pairs.length === 1 ? "" : "s"}`)
        );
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
                    host.appendChild(renderSvg(snap));
                },
            },
        ],
    };
}

const WORD_POOL = ["ab", "ba", "a", "abc", "cba", "lls", "s", "sssll", "bat", "tab", "cat", "aba", "xy", "yx", "aa"];

export default {
    id: 336,
    title: "336. Palindrome Pairs — Reverse Trie",
    subtitle: "Inserts every word in reverse into a trie storing palindromic prefix indices, then walks each word forward to find pairs.",
    stageOnly: true,
    presets: [
        { name: "Classic Example", input: { words: "abcd, dcba, lls, s, sssll" } },
        { name: "Simple Reverse", input: { words: "bat, tab, cat" } },
        { name: "With Empty Word", input: { words: 'a, ""' } },
        { name: "Prefix Mirror", input: { words: "a, abc, cba, aba" } },
    ],
    fields: [
        {
            key: "words",
            label: 'words (comma-separated lowercase; use "" for empty)',
            type: "text",
            placeholder: "abcd, dcba, lls, s, sssll",
        },
    ],
    code: [
        "bool isPalindrome(string& s, int left, int right) {",
        "    while (left < right)",
        "        if (s[left++] != s[right--]) return false;",
        "    return true;",
        "}",
        "",
        "void insertWord(TrieNode* node, string& word, int wordIdx) {",
        "    for (int i = word.size() - 1; i >= 0; --i) {",
        "        int ch = word[i] - 'a';",
        "        if (!node->children[ch]) node->children[ch] = new TrieNode();",
        "        if (isPalindrome(word, 0, i))",
        "            node->palPrefixIndices.push_back(wordIdx);",
        "        node = node->children[ch];",
        "    }",
        "    node->palPrefixIndices.push_back(wordIdx);",
        "    node->wordIndex = wordIdx;",
        "}",
        "",
        "void findMatches(TrieNode* node, string& word, int wordIdx, vector<vector<int>>& result) {",
        "    for (int j = 0; j < word.size() && node; ++j) {",
        "        if (node->wordIndex >= 0 && node->wordIndex != wordIdx &&",
        "            isPalindrome(word, j, word.size() - 1))",
        "            result.push_back({wordIdx, node->wordIndex});",
        "        node = node->children[word[j] - 'a'];",
        "    }",
        "    if (!node) return;",
        "    for (int matchIdx : node->palPrefixIndices)",
        "        if (wordIdx != matchIdx) result.push_back({wordIdx, matchIdx});",
        "}",
    ],
    randomInput() {
        const count = 3 + Math.floor(Math.random() * 3); // 3..5 words
        const chosen = [];
        const used = new Set();
        // Guarantee at least one reverse-pair seed for interesting traces
        const seed = WORD_POOL[Math.floor(Math.random() * WORD_POOL.length)];
        const rev = seed.split("").reverse().join("");
        chosen.push(seed);
        used.add(seed);
        if (rev !== seed && chosen.length < count) {
            chosen.push(rev);
            used.add(rev);
        }
        let guard = 0;
        while (chosen.length < count && guard < 40) {
            guard += 1;
            const pick = WORD_POOL[Math.floor(Math.random() * WORD_POOL.length)];
            if (!used.has(pick)) {
                chosen.push(pick);
                used.add(pick);
            }
        }
        return { words: chosen.join(", ") };
    },
    trace(input) {
        const words = parseWords(input?.words);
        let nextId = 1;
        const root = { id: 0, children: new Map(), wordIndex: -1, palPrefixIndices: [] };
        const result = [];
        const steps = [];
        let playbackTruncated = false;

        const pushStep = (title, note, extra) => {
            if (steps.length >= MAX_STEPS - 1 && extra.phase !== "done") {
                playbackTruncated = true;
                return;
            }
            steps.push(
                makeStep(title, note, {
                    words,
                    trie: snapshotTrie(root),
                    pairs: result.map((p) => [...p]),
                    ...extra,
                })
            );
        };

        pushStep(
            "Initialize empty reverse trie",
            "Phase 1 inserts each word backwards, tagging nodes with `palPrefixIndices` when the uninserted prefix is a palindrome.",
            {
                badgeText: "READY", badgeTone: "neutral", badgeIcon: null,
                phase: "ready", activeWordIdx: null, partnerWordIdx: null, insertedCount: 0,
                currentNodeId: 0, pathNodeIds: [0], matchFound: false,
                leftLabel: "PREFIX", leftVal: "-", leftTone: "neutral",
                rightLabel: "SUFFIX", rightVal: "-", rightTone: "neutral",
                palCheckText: "isPalindrome: waiting", palStatus: "idle",
                actionText: "Start Phase 1: insertWord", actionColor: PALETTE.textMuted,
            }
        );

        // Phase 1: insertWord
        for (let wordIdx = 0; wordIdx < words.length; wordIdx += 1) {
            const word = words[wordIdx];
            let node = root;
            const path = [0];

            for (let i = word.length - 1; i >= 0; i -= 1) {
                const ch = word[i];
                const prefix = word.slice(0, i + 1);
                const suffix = word.slice(i + 1);
                const palOk = isPalindrome(word, 0, i);

                if (!node.children.has(ch)) {
                    node.children.set(ch, { id: nextId++, children: new Map(), wordIndex: -1, palPrefixIndices: [] });
                }
                if (palOk) {
                    node.palPrefixIndices.push(wordIdx);
                }

                pushStep(
                    `Insert [${wordIdx}] "${word}": check '${ch}'`,
                    palOk
                        ? `Prefix \`${prefix}\` (0..${i}) is a palindrome; push \`${wordIdx}\` onto node \`palPrefixIndices\`, then step along '${ch}'.`
                        : `Prefix \`${prefix}\` (0..${i}) is not a palindrome; step along '${ch}'.`,
                    {
                        badgeText: "INSERT", badgeTone: "brass", badgeIcon: "down",
                        phase: "insert", activeWordIdx: wordIdx, partnerWordIdx: null, insertedCount: wordIdx,
                        currentNodeId: node.id, pathNodeIds: [...path], matchFound: false,
                        leftLabel: `s[0..${i}]`, leftVal: prefix, leftTone: palOk ? "emerald" : "crimson",
                        rightLabel: `rev s[${i + 1}..]`, rightVal: suffix || '""', rightTone: "brass",
                        palCheckText: `pal("${prefix}") = ${palOk ? "TRUE" : "FALSE"}`, palStatus: palOk ? "yes" : "no",
                        actionText: palOk ? `push ${wordIdx} -> step '${ch}'` : `step '${ch}'`, actionColor: palOk ? PALETTE.emerald : PALETTE.brassBright,
                    }
                );

                node = node.children.get(ch);
                path.push(node.id);
            }

            node.palPrefixIndices.push(wordIdx);
            node.wordIndex = wordIdx;

            pushStep(
                `Finish insert [${wordIdx}] ${displayWord(word)}`,
                `Set \`node->wordIndex = ${wordIdx}\` and append \`${wordIdx}\` to \`palPrefixIndices\` (empty remaining prefix).`,
                {
                    badgeText: "INSERTED", badgeTone: "brass", badgeIcon: "check",
                    phase: "insert", activeWordIdx: wordIdx, partnerWordIdx: null, insertedCount: wordIdx + 1,
                    currentNodeId: node.id, pathNodeIds: [...path], matchFound: false,
                    leftLabel: "PREFIX", leftVal: '""', leftTone: "emerald",
                    rightLabel: "REVERSED", rightVal: word ? word.split("").reverse().join("") : '""', rightTone: "brass",
                    palCheckText: 'pal("") = TRUE', palStatus: "yes",
                    actionText: `wordIndex = ${wordIdx}; push ${wordIdx}`, actionColor: PALETTE.brassBright,
                }
            );
        }

        // Phase 2: findMatches
        for (let wordIdx = 0; wordIdx < words.length; wordIdx += 1) {
            const word = words[wordIdx];
            let node = root;
            const path = [0];

            for (let j = 0; j < word.length && node; j += 1) {
                const prefix = word.slice(0, j);
                const suffix = word.slice(j);

                if (node.wordIndex >= 0 && node.wordIndex !== wordIdx) {
                    const palOk = isPalindrome(word, j, word.length - 1);
                    if (palOk) {
                        result.push([wordIdx, node.wordIndex]);
                        const concat = `${displayWord(word)} + ${displayWord(words[node.wordIndex])} = ${word + words[node.wordIndex]}`;
                        pushStep(
                            `Case 1 match: {${wordIdx}, ${node.wordIndex}}`,
                            `Matched reversed word[${node.wordIndex}] and leftover suffix \`${suffix}\` is a palindrome.`,
                            {
                                badgeText: "MATCH", badgeTone: "emerald", badgeIcon: "check",
                                phase: "query", activeWordIdx: wordIdx, partnerWordIdx: node.wordIndex, insertedCount: words.length,
                                currentNodeId: node.id, pathNodeIds: [...path], matchFound: true,
                                leftLabel: "MATCHED", leftVal: prefix || '""', leftTone: "teal",
                                rightLabel: `s[${j}..]`, rightVal: suffix, rightTone: "emerald",
                                palCheckText: `pal("${suffix}") = TRUE`, palStatus: "yes",
                                actionText: `Case 1 -> push {${wordIdx}, ${node.wordIndex}}`, actionColor: PALETTE.emerald,
                                matchConcat: concat,
                            }
                        );
                    } else {
                        pushStep(
                            `Query [${wordIdx}] "${word}": skip wordIndex ${node.wordIndex}`,
                            `Suffix \`${suffix}\` is not a palindrome, so {${wordIdx}, ${node.wordIndex}} does not form a palindrome.`,
                            {
                                badgeText: "QUERY", badgeTone: "crimson", badgeIcon: "cross",
                                phase: "query", activeWordIdx: wordIdx, partnerWordIdx: null, insertedCount: words.length,
                                currentNodeId: node.id, pathNodeIds: [...path], matchFound: false,
                                leftLabel: "MATCHED", leftVal: prefix || '""', leftTone: "teal",
                                rightLabel: `s[${j}..]`, rightVal: suffix, rightTone: "crimson",
                                palCheckText: `pal("${suffix}") = FALSE`, palStatus: "no",
                                actionText: `Case 1 reject {${wordIdx}, ${node.wordIndex}}`, actionColor: PALETTE.crimsonBright,
                            }
                        );
                    }
                }

                const ch = word[j];
                const nextNode = node.children.get(ch) || null;
                pushStep(
                    `Query [${wordIdx}] "${word}": step '${ch}'`,
                    nextNode ? `Follow edge '${ch}' in the reverse trie.` : `No edge '${ch}' in trie; stop querying word[${wordIdx}].`,
                    {
                        badgeText: nextNode ? "QUERY" : "STOP", badgeTone: nextNode ? "teal" : "neutral", badgeIcon: nextNode ? "right" : "cross",
                        phase: "query", activeWordIdx: wordIdx, partnerWordIdx: null, insertedCount: words.length,
                        currentNodeId: node.id, pathNodeIds: [...path], matchFound: false,
                        leftLabel: "CONSUMED", leftVal: word.slice(0, j + 1), leftTone: "teal",
                        rightLabel: "REMAINING", rightVal: word.slice(j + 1) || '""', rightTone: "neutral",
                        palCheckText: nextNode ? `edge '${ch}' found` : `edge '${ch}' missing`, palStatus: nextNode ? "idle" : "no",
                        actionText: nextNode ? `node = children['${ch}']` : "node == nullptr -> return", actionColor: nextNode ? PALETTE.tealBright : PALETTE.textSubtle,
                    }
                );

                node = nextNode;
                if (node) path.push(node.id);
            }

            if (!node) continue;

            for (const matchIdx of node.palPrefixIndices) {
                if (wordIdx !== matchIdx) {
                    result.push([wordIdx, matchIdx]);
                    const concat = `${displayWord(word)} + ${displayWord(words[matchIdx])} = ${word + words[matchIdx]}`;
                    pushStep(
                        `Case 2 match: {${wordIdx}, ${matchIdx}}`,
                        `Entire word[${wordIdx}] matched; index ${matchIdx} is in \`palPrefixIndices\`.`,
                        {
                            badgeText: "MATCH", badgeTone: "emerald", badgeIcon: "check",
                            phase: "query", activeWordIdx: wordIdx, partnerWordIdx: matchIdx, insertedCount: words.length,
                            currentNodeId: node.id, pathNodeIds: [...path], matchFound: true,
                            leftLabel: "FULL WORD", leftVal: displayWord(word), leftTone: "emerald",
                            rightLabel: "PARTNER", rightVal: displayWord(words[matchIdx]), rightTone: "emerald",
                            palCheckText: `palPrefix has ${matchIdx}`, palStatus: "yes",
                            actionText: `Case 2 -> push {${wordIdx}, ${matchIdx}}`, actionColor: PALETTE.emerald,
                            matchConcat: concat,
                        }
                    );
                }
            }
        }

        pushStep(
            `Done: found ${result.length} pair${result.length === 1 ? "" : "s"}`,
            `Returned ${result.length === 0 ? "empty list `{}`" : result.map(([a, b]) => `{${a},${b}}`).join(", ")}.`,
            {
                badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                phase: "done", activeWordIdx: null, partnerWordIdx: null, insertedCount: words.length,
                currentNodeId: 0, pathNodeIds: [], matchFound: result.length > 0,
                leftLabel: "WORDS", leftVal: String(words.length), leftTone: "neutral",
                rightLabel: "PAIRS", rightVal: String(result.length), rightTone: "emerald",
                palCheckText: `total pairs = ${result.length}`, palStatus: result.length > 0 ? "yes" : "idle",
                actionText: "O(n * k^2) time  |  O(n * k) space", actionColor: PALETTE.emerald,
            }
        );

        Object.assign(steps[steps.length - 1], { result, computationComplete: true, playbackTruncated });
        return steps;
    },
};
