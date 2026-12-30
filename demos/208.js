/**
 * Interactive atelier SVG stage for LeetCode #208: Implement Trie (Prefix Tree).
 * Grounded strictly in `0/208. Implement Trie (Prefix Tree).md`:
 *   - Trie(): isEndOfWord = false; children = vector<Trie*>(26);
 *   - insert(word): walk/allocate children[ch - 'a'], set curr->isEndOfWord = true
 *   - search(word): walk children[ch - 'a'], return false on null, else return curr->isEndOfWord
 *   - startsWith(prefix): walk children[ch - 'a'], return false on null, else return true
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    createAtelierCanvas,
    drawAtelierHeader,
    drawCard,
    drawPill,
    estTextWidth,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function parseOperations(raw) {
    const chunks = String(raw ?? "")
        .split(/[;\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean);
    if (chunks.length === 0) {
        throw new Error("Enter at least one operation, e.g. insert apple; search app");
    }
    if (chunks.length > 8) {
        throw new Error("Please enter at most 8 operations for a crisp tree layout.");
    }
    const ops = [];
    for (const chunk of chunks) {
        const m = chunk.match(/^(insert|search|startsWith)\s*\(?\s*["']?([a-z]+)["']?\s*\)?$/i);
        if (!m) {
            throw new Error(`Invalid operation "${chunk}". Use: insert word, search word, or startsWith prefix (lowercase letters).`);
        }
        const kind = m[1].toLowerCase() === "startswith" ? "startsWith" : m[1].toLowerCase();
        const word = m[2].toLowerCase();
        if (word.length > 8) {
            throw new Error(`"${word}" is too long (max 8 letters per word for clear display).`);
        }
        ops.push({ kind, word });
    }
    return ops;
}

function cloneTree(node) {
    const children = {};
    for (const [ch, child] of Object.entries(node.children)) {
        children[ch] = cloneTree(child);
    }
    return { id: node.id, ch: node.ch, isEndOfWord: node.isEndOfWord, children };
}

function layoutTrie(root, areaX, areaY, areaW, areaH) {
    const positions = new Map();
    const edges = [];
    let maxDepth = 0;

    function measure(node, depth) {
        maxDepth = Math.max(maxDepth, depth);
        const keys = Object.keys(node.children).sort();
        if (keys.length === 0) return 1;
        let sum = 0;
        for (const k of keys) sum += measure(node.children[k], depth + 1);
        return sum;
    }

    const totalLeaves = Math.max(1, measure(root, 0));
    const padX = 48;
    const padTop = 28;
    const padBot = 24;
    const usableW = areaW - 2 * padX;
    const usableH = areaH - padTop - padBot;
    const levelGap = maxDepth === 0 ? 0 : Math.min(48, usableH / maxDepth);

    function assign(node, depth, leftLeaf, span) {
        const cx = areaX + padX + ((leftLeaf + span / 2) / totalLeaves) * usableW;
        const cy = areaY + padTop + depth * levelGap;
        positions.set(node.id, { node, cx, cy, depth });
        const keys = Object.keys(node.children).sort();
        let cursor = leftLeaf;
        for (const k of keys) {
            const child = node.children[k];
            const childSpan = measure(child, depth + 1);
            assign(child, depth + 1, cursor, childSpan);
            edges.push({ fromId: node.id, toId: child.id, ch: k });
            cursor += childSpan;
        }
    }

    assign(root, 0, 0, totalLeaves);
    return { positions, edges, maxDepth, levelGap };
}

function renderTrieSvg(snap) {
    const pipeY = 58;
    const pipeH = 66;
    const treeY = pipeY + pipeH + 12;
    const treeH = 324;
    const botY = treeY + treeH + 12;
    const botH = 98;
    const totalH = botY + botH + 22;

    const svg = createAtelierCanvas(920, totalH, `Trie state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "208. Implement Trie",
        subtitle: "|  26-way prefix tree",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Top Pipeline Card
    drawCard(svg, 32, pipeY, 856, pipeH);
    svg.appendChild(
        svgEl("text", { x: 52, y: pipeY + 16, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "OPERATIONS")
    );

    const nOps = snap.ops.length;
    const gap = 8;
    const chipW = Math.min(132, Math.floor((820 - (nOps - 1) * gap) / nOps));
    const totalOW = nOps * chipW + (nOps - 1) * gap;
    const ox0 = 460 - totalOW / 2;

    snap.ops.forEach((op, idx) => {
        const x = ox0 + idx * (chipW + gap);
        const y = pipeY + 30;
        const isCurrent = snap.opIdx === idx;
        const res = snap.opResults[idx];
        const hasRes = res !== undefined;
        const border = isCurrent ? PALETTE.brass : hasRes ? (res === true || res === "ok" ? PALETTE.emerald : PALETTE.crimson) : PALETTE.border;
        const fill = isCurrent ? PALETTE.brassBg : hasRes ? (res === true || res === "ok" ? PALETTE.emeraldBg : PALETTE.crimsonBg) : PALETTE.cardInner;
        const fg = isCurrent ? PALETTE.brassBright : hasRes ? (res === true || res === "ok" ? PALETTE.emerald : PALETTE.crimsonBright) : PALETTE.textSubtle;

        drawCard(svg, x, y, chipW, 26, border, isCurrent ? 1.8 : 1.2, fill, 6);
        const shortKind = op.kind === "startsWith" ? "pfx" : op.kind === "search" ? "srch" : "ins";
        const label = chipW >= 106 ? `${op.kind}(${op.word})` : `${shortKind}(${op.word})`;
        svg.appendChild(
            svgEl("text", { x: x + chipW / 2, y: y + 13, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(label, chipW - 10, 10, 7.6, true), "font-weight": isCurrent ? 700 : 500, "text-anchor": "middle", "dominant-baseline": "central" }, label)
        );
    });

    // Main Tree Card
    drawCard(svg, 32, treeY, 856, treeH);
    svg.appendChild(
        svgEl("text", { x: 52, y: treeY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "TRIE STRUCTURE  (double ring = isEndOfWord)")
    );
    drawPill(svg, 816, treeY + 18, 108, 22, `nodes = ${snap.nodeCount}`, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
        fontWeight: 600,
    });

    const { positions, edges, maxDepth, levelGap } = layoutTrie(snap.root, 32, treeY + 26, 856, treeH - 38);
    const baseR = positions.size > 16 ? 13 : 16;
    const nodeR = maxDepth > 0 ? Math.max(9.5, Math.min(baseR, Math.floor(levelGap * 0.42))) : baseR;

    // Draw edges
    for (const e of edges) {
        const a = positions.get(e.fromId);
        const b = positions.get(e.toId);
        const isCreated = snap.createdNodeId === e.toId;
        const onPath = snap.pathNodeIds.has(e.fromId) && snap.pathNodeIds.has(e.toId);
        const color = isCreated ? PALETTE.tealBright : onPath ? (snap.pathTone === "emerald" ? PALETTE.emerald : PALETTE.brassBright) : PALETTE.borderStrong;
        const sw = isCreated || onPath ? 2.6 : 1.5;

        if (isCreated || onPath) {
            svg.appendChild(
                svgEl("line", {
                    x1: a.cx,
                    y1: a.cy,
                    x2: b.cx,
                    y2: b.cy,
                    stroke: isCreated ? PALETTE.tealGlow : snap.pathTone === "emerald" ? PALETTE.emeraldGlow : PALETTE.brassGlow,
                    "stroke-width": 7,
                    "stroke-linecap": "round",
                })
            );
        }
        svg.appendChild(svgEl("line", { x1: a.cx, y1: a.cy, x2: b.cx, y2: b.cy, stroke: color, "stroke-width": sw, "stroke-linecap": "round" }));
    }

    // Draw crimson missing branch stub if search/startsWith missed at currNodeId
    if (snap.missChar !== null && snap.currNodeId !== null && positions.has(snap.currNodeId)) {
        const curPos = positions.get(snap.currNodeId);
        const mx = curPos.cx + 38;
        const my = curPos.cy + 36;
        svg.appendChild(
            svgEl("line", { x1: curPos.cx, y1: curPos.cy, x2: mx, y2: my, stroke: PALETTE.crimson, "stroke-width": 2.1, "stroke-dasharray": "4 3" })
        );
        svg.appendChild(svgEl("circle", { cx: mx, cy: my, r: 12, fill: PALETTE.crimsonBg, stroke: PALETTE.crimson, "stroke-width": 1.6 }));
        svg.appendChild(
            svgEl("text", { x: mx, y: my, fill: PALETTE.crimsonBright, "font-family": FONT_MONO, "font-size": 10.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.missChar)
        );
        svg.appendChild(
            svgEl("text", { x: mx + 18, y: my, fill: PALETTE.crimsonBright, "font-family": FONT_MONO, "font-size": 9.5, "dominant-baseline": "central" }, "null")
        );
    }

    // Draw nodes
    for (const [id, info] of positions.entries()) {
        const { node, cx, cy } = info;
        const isCurr = snap.currNodeId === id;
        const isCreated = snap.createdNodeId === id;
        const onPath = snap.pathNodeIds.has(id);
        const isRoot = id === 0;

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let sw = 1.5;

        if (isCreated) {
            fill = PALETTE.tealBg;
            border = PALETTE.tealBright;
            fg = PALETTE.tealBright;
            sw = 2.1;
        } else if (isCurr) {
            fill = snap.pathTone === "emerald" ? PALETTE.emeraldBg : snap.pathTone === "crimson" ? PALETTE.crimsonBg : PALETTE.brassBg;
            border = snap.pathTone === "emerald" ? PALETTE.emerald : snap.pathTone === "crimson" ? PALETTE.crimson : PALETTE.brassBright;
            fg = border;
            sw = 2.2;
        } else if (onPath) {
            fill = snap.pathTone === "emerald" ? PALETTE.emeraldBg : PALETTE.brassBg;
            border = snap.pathTone === "emerald" ? PALETTE.emerald : PALETTE.brass;
            fg = snap.pathTone === "emerald" ? PALETTE.emerald : PALETTE.brassBright;
            sw = 1.9;
        } else if (node.isEndOfWord) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            sw = 1.8;
        }

        if (node.isEndOfWord && !isRoot) {
            svg.appendChild(svgEl("circle", { cx, cy, r: nodeR + 4.5, fill: "none", stroke: PALETTE.emerald, "stroke-width": 1.3, "stroke-opacity": "0.85" }));
        }
        if (isRoot) {
            svg.appendChild(svgEl("rect", { x: cx - 26, y: cy - 13, width: 52, height: 26, rx: 13, fill, stroke: border, "stroke-width": sw }));
            svg.appendChild(svgEl("text", { x: cx, y: cy, fill: fg, "font-family": FONT_MONO, "font-size": 10.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "root"));
        } else {
            svg.appendChild(svgEl("circle", { cx, cy, r: nodeR, fill, stroke: border, "stroke-width": sw }));
            svg.appendChild(
                svgEl("text", { x: cx, y: cy, fill: fg, "font-family": FONT_MONO, "font-size": nodeR < 15 ? 11.5 : 13.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, node.ch)
            );
        }
    }

    // Bottom Left Card: Character cursor
    drawCard(svg, 32, botY, 470, botH);
    svg.appendChild(
        svgEl("text", { x: 52, y: botY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "CHARACTER WALK  (idx = ch - 'a')")
    );
    if (snap.activeWord) {
        const w = snap.activeWord;
        const tw = Math.min(36, Math.floor((420 - (w.length - 1) * 6) / w.length));
        const startX = 52;
        for (let i = 0; i < w.length; i += 1) {
            const tx = startX + i * (tw + 6);
            const isActive = snap.charIdx === i;
            const isPast = snap.charIdx !== null && i < snap.charIdx;
            const isMiss = isActive && snap.missChar !== null;
            const border = isMiss ? PALETTE.crimson : isActive ? PALETTE.brassBright : isPast ? PALETTE.emerald : PALETTE.borderStrong;
            const fill = isMiss ? PALETTE.crimsonBg : isActive ? PALETTE.brassBg : isPast ? PALETTE.emeraldBg : PALETTE.cardInner;
            const fg = isMiss ? PALETTE.crimsonBright : isActive ? PALETTE.brassBright : isPast ? PALETTE.emerald : PALETTE.textMuted;
            drawCard(svg, tx, botY + 34, tw, 36, border, isActive ? 2.0 : 1.3, fill, 7);
            svg.appendChild(svgEl("text", { x: tx + tw / 2, y: botY + 52, fill: fg, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, w[i]));
            svg.appendChild(svgEl("text", { x: tx + tw / 2, y: botY + 81, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9, "text-anchor": "middle", "dominant-baseline": "central" }, String(w.charCodeAt(i) - 97)));
        }
    } else {
        svg.appendChild(
            svgEl("text", { x: 52, y: botY + 56, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "dominant-baseline": "central" }, "ready for first operation")
        );
    }

    // Bottom Right Card: Current Op Return
    const retBorder = snap.opReturnTone === "emerald" ? PALETTE.emerald : snap.opReturnTone === "crimson" ? PALETTE.crimson : PALETTE.border;
    drawCard(svg, 518, botY, 370, botH, retBorder, snap.opReturnTone !== "neutral" ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 538, y: botY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "OPERATION RESULT")
    );
    drawPill(svg, 703, botY + 54, Math.min(280, Math.max(150, Math.ceil(estTextWidth(snap.opReturnText, 13, true) + 46))), 34, snap.opReturnText, {
        fill: snap.opReturnTone === "emerald" ? PALETTE.emeraldBg : snap.opReturnTone === "crimson" ? PALETTE.crimsonBg : snap.opReturnTone === "teal" ? PALETTE.tealBg : PALETTE.cardInner,
        border: snap.opReturnTone === "emerald" ? PALETTE.emerald : snap.opReturnTone === "crimson" ? PALETTE.crimson : snap.opReturnTone === "teal" ? PALETTE.teal : PALETTE.borderStrong,
        fg: snap.opReturnTone === "emerald" ? PALETTE.emerald : snap.opReturnTone === "crimson" ? PALETTE.crimsonBright : snap.opReturnTone === "teal" ? PALETTE.tealBright : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 13,
        fontWeight: 700,
        icon: snap.opReturnTone === "emerald" ? "check" : snap.opReturnTone === "crimson" ? "cross" : null,
        iconScale: 0.85,
    });
    svg.appendChild(
        svgEl("text", { x: 703, y: botY + 84, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" }, snap.subStatus)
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
                    host.appendChild(renderTrieSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 208,
    title: "208. Implement Trie (Prefix Tree)",
    subtitle: "Stores lowercase words along shared character paths with `children[26]` and `isEndOfWord` flags for $O(L)$ operations.",
    stageOnly: true,
    presets: [
        { name: "Classic Example", input: { operations: "insert apple; search apple; search app; startsWith app; insert app; search app" } },
        { name: "Shared Prefixes", input: { operations: "insert cat; insert car; insert cart; startsWith ca; search car; search care" } },
        { name: "Miss Then Insert", input: { operations: "insert tree; insert trie; search trip; startsWith tri; insert trip; search trip" } },
        { name: "Single Branch", input: { operations: "insert code; startsWith co; search code; startsWith cod; search cod" } },
    ],
    fields: [
        {
            key: "operations",
            label: "operations (separated by ;)",
            type: "text",
            placeholder: "insert apple; search apple; search app; startsWith app",
        },
    ],
    code: [
        "class Trie {",
        "    bool isEndOfWord = false;",
        "    vector<Trie*> children = vector<Trie*>(26);",
        "public:",
        "    void insert(string word) {",
        "        Trie* curr = this;",
        "        for (char ch : word) {",
        "            int idx = ch - 'a';",
        "            if (!curr->children[idx]) curr->children[idx] = new Trie();",
        "            curr = curr->children[idx];",
        "        }",
        "        curr->isEndOfWord = true;",
        "    }",
        "    bool search(string word) { /* walk; return curr->isEndOfWord */ }",
        "    bool startsWith(string prefix) { /* walk; return true */ }",
        "};",
    ],
    randomInput() {
        const banks = [
            ["cat", "car", "cart", "care", "cap"],
            ["app", "apple", "apt", "apply", "ape"],
            ["dog", "dot", "dove", "door", "do"],
            ["try", "trie", "tree", "trip", "trim"],
        ];
        const bank = banks[Math.floor(Math.random() * banks.length)];
        const w1 = bank[Math.floor(Math.random() * 2)];
        const w2 = bank[2 + Math.floor(Math.random() * (bank.length - 2))];
        const miss = bank.find((w) => w !== w1 && w !== w2) || "zen";
        const pfx = w1.slice(0, Math.min(2, w1.length));
        return {
            operations: `insert ${w1}; insert ${w2}; startsWith ${pfx}; search ${w1}; search ${miss}; insert ${miss}`,
        };
    },
    trace(input) {
        const ops = parseOperations(input?.operations);
        const root = { id: 0, ch: "", isEndOfWord: false, children: {} };
        let nextId = 1;
        const opResults = new Array(ops.length);
        const steps = [];

        const snap = (overrides = {}) => ({
            ops,
            opResults: [...opResults],
            root: cloneTree(root),
            nodeCount: nextId,
            opIdx: null,
            activeWord: "",
            charIdx: null,
            currNodeId: 0,
            createdNodeId: null,
            missChar: null,
            pathNodeIds: new Set([0]),
            pathTone: "brass",
            opReturnText: "ready",
            opReturnTone: "neutral",
            subStatus: "O(L) per operation",
            badgeText: "INIT",
            badgeTone: "neutral",
            badgeIcon: null,
            ...overrides,
        });

        steps.push(
            makeStep(
                "Initialize empty Trie root",
                `Created root node with isEndOfWord = false and 26 null child pointers. Queued ${ops.length} operations.`,
                snap()
            )
        );

        ops.forEach((op, opIdx) => {
            let curr = root;
            const pathIds = new Set([0]);

            if (op.kind === "insert") {
                steps.push(
                    makeStep(
                        `insert("${op.word}")`,
                        `Start at root and walk each character in "${op.word}".`,
                        snap({
                            opIdx,
                            activeWord: op.word,
                            currNodeId: 0,
                            pathNodeIds: new Set(pathIds),
                            opReturnText: `insert("${op.word}")`,
                            opReturnTone: "neutral",
                            subStatus: "walking from root",
                            badgeText: "INSERT",
                            badgeTone: "teal",
                        })
                    )
                );

                for (let i = 0; i < op.word.length; i += 1) {
                    const ch = op.word[i];
                    const idx = ch.charCodeAt(0) - 97;
                    let createdId = null;
                    if (!curr.children[ch]) {
                        curr.children[ch] = { id: nextId++, ch, isEndOfWord: false, children: {} };
                        createdId = curr.children[ch].id;
                    }
                    curr = curr.children[ch];
                    pathIds.add(curr.id);

                    steps.push(
                        makeStep(
                            createdId !== null ? `Create child '${ch}' (idx ${idx})` : `Follow existing '${ch}' (idx ${idx})`,
                            createdId !== null
                                ? `children[${idx}] was null, so allocated new Trie node for '${ch}'.`
                                : `Reused existing node for '${ch}'.`,
                            snap({
                                opIdx,
                                activeWord: op.word,
                                charIdx: i,
                                currNodeId: curr.id,
                                createdNodeId: createdId,
                                pathNodeIds: new Set(pathIds),
                                pathTone: createdId !== null ? "teal" : "brass",
                                opReturnText: createdId !== null ? `new('${ch}')` : `step('${ch}')`,
                                opReturnTone: createdId !== null ? "teal" : "neutral",
                                subStatus: `idx = '${ch}' - 'a' = ${idx}`,
                                badgeText: createdId !== null ? "ALLOCATE" : "TRAVERSE",
                                badgeTone: createdId !== null ? "teal" : "brass",
                            })
                        )
                    );
                }

                curr.isEndOfWord = true;
                opResults[opIdx] = "ok";
                steps.push(
                    makeStep(
                        `Mark isEndOfWord = true for "${op.word}"`,
                        `Inserted "${op.word}" successfully.`,
                        snap({
                            opIdx,
                            activeWord: op.word,
                            charIdx: op.word.length,
                            currNodeId: curr.id,
                            pathNodeIds: new Set(pathIds),
                            pathTone: "emerald",
                            opReturnText: "inserted",
                            opReturnTone: "emerald",
                            subStatus: "curr->isEndOfWord = true",
                            badgeText: "INSERTED",
                            badgeTone: "emerald",
                            badgeIcon: "check",
                        })
                    )
                );
            } else {
                const isSearch = op.kind === "search";
                let failed = false;

                steps.push(
                    makeStep(
                        `${op.kind}("${op.word}")`,
                        `Start at root and match "${op.word}".`,
                        snap({
                            opIdx,
                            activeWord: op.word,
                            currNodeId: 0,
                            pathNodeIds: new Set(pathIds),
                            opReturnText: `${op.kind}(...)`,
                            opReturnTone: "neutral",
                            subStatus: isSearch ? "requires isEndOfWord == true" : "requires full prefix path",
                            badgeText: isSearch ? "SEARCH" : "STARTSWITH",
                            badgeTone: "brass",
                        })
                    )
                );

                for (let i = 0; i < op.word.length; i += 1) {
                    const ch = op.word[i];
                    const idx = ch.charCodeAt(0) - 97;
                    if (!curr.children[ch]) {
                        failed = true;
                        opResults[opIdx] = false;
                        steps.push(
                            makeStep(
                                `Missing '${ch}' -> return false`,
                                `children[${idx}] is nullptr while checking "${op.word}".`,
                                snap({
                                    opIdx,
                                    activeWord: op.word,
                                    charIdx: i,
                                    currNodeId: curr.id,
                                    missChar: ch,
                                    pathNodeIds: new Set(pathIds),
                                    pathTone: "crimson",
                                    opReturnText: "false",
                                    opReturnTone: "crimson",
                                    subStatus: `children[${idx}] == nullptr`,
                                    badgeText: "RETURN FALSE",
                                    badgeTone: "crimson",
                                    badgeIcon: "cross",
                                })
                            )
                        );
                        break;
                    }
                    curr = curr.children[ch];
                    pathIds.add(curr.id);
                    steps.push(
                        makeStep(
                            `Matched '${ch}' (idx ${idx})`,
                            `Followed edge '${ch}' to depth ${i + 1}.`,
                            snap({
                                opIdx,
                                activeWord: op.word,
                                charIdx: i,
                                currNodeId: curr.id,
                                pathNodeIds: new Set(pathIds),
                                pathTone: "brass",
                                opReturnText: `match('${ch}')`,
                                opReturnTone: "neutral",
                                subStatus: `isEndOfWord = ${curr.isEndOfWord}`,
                                badgeText: "MATCHING",
                                badgeTone: "brass",
                            })
                        )
                    );
                }

                if (!failed) {
                    const ans = isSearch ? curr.isEndOfWord : true;
                    opResults[opIdx] = ans;
                    steps.push(
                        makeStep(
                            `${op.kind}("${op.word}") -> ${ans}`,
                            isSearch
                                ? ans
                                    ? `Path exists and isEndOfWord is true.`
                                    : `Prefix exists, but isEndOfWord is false so "${op.word}" is not a stored word.`
                                : `Full prefix "${op.word}" exists in the trie.`,
                            snap({
                                opIdx,
                                activeWord: op.word,
                                charIdx: op.word.length,
                                currNodeId: curr.id,
                                pathNodeIds: new Set(pathIds),
                                pathTone: ans ? "emerald" : "crimson",
                                opReturnText: String(ans),
                                opReturnTone: ans ? "emerald" : "crimson",
                                subStatus: isSearch ? `curr->isEndOfWord == ${curr.isEndOfWord}` : "prefix matched",
                                badgeText: ans ? "RETURN TRUE" : "PREFIX ONLY",
                                badgeTone: ans ? "emerald" : "crimson",
                                badgeIcon: ans ? "check" : "cross",
                            })
                        )
                    );
                }
            }
        });

        steps.push(
            makeStep(
                "All operations complete",
                `Executed ${ops.length} trie operations; ${nextId} total nodes allocated.`,
                snap({
                    opReturnText: "complete",
                    opReturnTone: "emerald",
                    subStatus: `${nextId} nodes allocated`,
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                })
            )
        );

        Object.assign(steps[steps.length - 1], { result: opResults.map((value) => value === "ok" ? null : value), computationComplete: true });
        return steps;
    },
};
