/**
 * Interactive atelier SVG visualizer for LeetCode #212: Word Search II.
 * Grounded strictly in `0/212. Word Search II.md`:
 *   - Approach 1: Trie with isEndOfWord + separate visited matrix + path buffer + set<string> found.
 *   - Approach 2: Trie storing full word + in-place board marking (board[r][c] = 0) + unordered_set<string> found.
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    createAtelierCanvas,
    drawArrowSegment,
    drawAtelierHeader,
    drawCard,
    drawPill,
    estTextWidth,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function parseBoardAndWords(input) {
    const rawBoard = typeof input?.board === "string" ? input.board.trim().toLowerCase() : "";
    const rawWords = typeof input?.words === "string" ? input.words.trim().toLowerCase() : "";
    if (!rawBoard) throw new Error("board must contain rows separated by '/'.");
    if (!rawWords) throw new Error("words must contain comma-separated words.");

    const rows = rawBoard
        .split("/")
        .map((r) => r.trim())
        .filter(Boolean);
    if (rows.length < 1 || rows.length > 5) throw new Error("board must have 1 to 5 rows.");
    const cols = rows[0].length;
    if (cols < 1 || cols > 5) throw new Error("board must have 1 to 5 columns.");
    for (const r of rows) {
        if (r.length !== cols || !/^[a-z]+$/.test(r)) {
            throw new Error("All board rows must have equal length and contain only a-z.");
        }
    }
    const board = rows.map((r) => [...r]);

    const words = [...new Set(rawWords.split(",").map((w) => w.trim()).filter(Boolean))];
    if (words.length < 1 || words.length > 8) throw new Error("Provide 1 to 8 words.");
    for (const w of words) {
        if (!/^[a-z]+$/.test(w) || w.length > 7) {
            throw new Error(`Invalid word "${w}" (use 1-7 lowercase letters a-z).`);
        }
    }
    return { board, words, m: rows.length, n: cols };
}

function buildTrie(words, storeWord) {
    let seq = 0;
    const mk = (ch, depth) => ({ id: seq++, ch, depth, children: new Map(), isEndOfWord: false, word: "" });
    const root = mk("∅", 0);
    for (const w of words) {
        let cur = root;
        for (const ch of w) {
            if (!cur.children.has(ch)) cur.children.set(ch, mk(ch, cur.depth + 1));
            cur = cur.children.get(ch);
        }
        cur.isEndOfWord = true;
        if (storeWord) cur.word = w;
    }
    return root;
}

function renderWordSearchSvg(snap) {
    const { board, words, m, n, approach } = snap;
    const mainY = 58;
    const mainH = 382;
    const retY = mainY + mainH + 12;
    const totalH = retY + 72 + 18;

    const svg = createAtelierCanvas(920, totalH, `Word Search II: ${snap.badgeText}`);
    drawAtelierHeader(svg, {
        title: "212. Word Search II",
        subtitle: approach === 1 ? "|  Approach 1: visited[][] + path" : "|  Approach 2: In-place '\\0' + node->word",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Left Card: Board Grid
    const gx = 32;
    const gw = 468;
    drawCard(svg, gx, mainY, gw, mainH);
    svg.appendChild(svgEl("text", { x: gx + 20, y: mainY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, `board (${m}×${n})`));
    const modeTag = approach === 1 ? "visited[r][c]" : "board[r][c] = '\\0'";
    drawPill(svg, gx + gw - 98, mainY + 20, 156, 22, modeTag, {
        fill: approach === 1 ? PALETTE.indigoBg : PALETTE.brassBg,
        border: approach === 1 ? PALETTE.indigo : PALETTE.brass,
        fg: approach === 1 ? PALETTE.indigo : PALETTE.brassBright,
        fontFamily: FONT_MONO,
        fontSize: 9.8,
        fontWeight: 700,
    });

    const gap = 8;
    const availW = gw - 56;
    const availH = mainH - 96;
    const cellSize = Math.min(72, Math.floor(Math.min((availW - (n - 1) * gap) / n, (availH - (m - 1) * gap) / m)));
    const gridW = n * cellSize + (n - 1) * gap;
    const gridH = m * cellSize + (m - 1) * gap;
    const startX = gx + (gw - gridW) / 2;
    const startY = mainY + 46 + (availH - gridH) / 2;

    const pathCells = snap.pathCells || [];
    const pathSet = new Set(pathCells.map((p) => `${p[0]},${p[1]}`));
    const visitedSet = new Set(snap.visitedKeys || []);
    const foundCellSet = new Set(snap.foundCellKeys || []);
    const cellCenter = (r, c) => [startX + c * (cellSize + gap) + cellSize / 2, startY + r * (cellSize + gap) + cellSize / 2];

    for (let r = 0; r < m; r += 1) {
        for (let c = 0; c < n; c += 1) {
            const x = startX + c * (cellSize + gap);
            const y = startY + r * (cellSize + gap);
            const key = `${r},${c}`;
            const isCur = snap.curCell && snap.curCell[0] === r && snap.curCell[1] === c;
            const isFoundCell = foundCellSet.has(key);
            const isInPath = pathSet.has(key);
            const isVis = visitedSet.has(key);
            const isPruned = snap.prunedCell && snap.prunedCell[0] === r && snap.prunedCell[1] === c;

            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.text;
            let bw = 1.4;

            if (isPruned) {
                fill = PALETTE.crimsonBg;
                border = PALETTE.crimson;
                fg = PALETTE.crimsonBright;
                bw = 2.2;
            } else if (isFoundCell) {
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 2.3;
            } else if (isCur) {
                fill = PALETTE.brassBg;
                border = PALETTE.brass;
                fg = PALETTE.brassBright;
                bw = 2.4;
            } else if (isInPath || isVis) {
                fill = PALETTE.indigoBg;
                border = PALETTE.indigo;
                fg = PALETTE.indigo;
                bw = 1.8;
            }

            drawCard(svg, x, y, cellSize, cellSize, border, bw, fill, 10);

            const ch = board[r][c];
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: x + cellSize / 2,
                        y: y + cellSize / 2 - (isVis && approach === 2 && !isFoundCell ? 5 : 0),
                        fill: fg,
                        "font-family": FONT_MONO,
                        "font-size": Math.max(16, Math.round(cellSize * 0.38)),
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    ch
                )
            );
            svg.appendChild(
                svgEl(
                    "text",
                    { x: x + 6, y: y + 9, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 8.5, "dominant-baseline": "central" },
                    `${r},${c}`
                )
            );
            if (isVis && approach === 2) {
                svg.appendChild(
                    svgEl(
                        "text",
                        { x: x + cellSize / 2, y: y + cellSize - 9, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 8.2, "text-anchor": "middle", "dominant-baseline": "central" },
                        "mask:\\0"
                    )
                );
            }
        }
    }

    // Path arrows on top layer
    for (let i = 0; i < pathCells.length - 1; i += 1) {
        const p0 = cellCenter(pathCells[i][0], pathCells[i][1]);
        const p1 = cellCenter(pathCells[i + 1][0], pathCells[i + 1][1]);
        drawArrowSegment(svg, p0, p1, snap.justFound ? PALETTE.emerald : PALETTE.brass, { width: 2.2, headLen: 7.5, headHalfW: 4 });
    }
    if (snap.prunedCell && pathCells.length > 0) {
        const last = pathCells[pathCells.length - 1];
        drawArrowSegment(svg, cellCenter(last[0], last[1]), cellCenter(snap.prunedCell[0], snap.prunedCell[1]), PALETTE.crimson, { width: 1.9, headLen: 7, dashed: "4 3" });
    }

    // Bottom legend inside grid card
    svg.appendChild(
        svgEl(
            "text",
            { x: gx + gw / 2, y: mainY + mainH - 16, fill: snap.actionColor || PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(snap.actionText, gw - 32, 10.8, 8.4, true), "text-anchor": "middle", "dominant-baseline": "central" },
            snap.actionText
        )
    );

    // Right Card: Candidate Words + Trie Prefix Tracker
    const rx = 514;
    const rw = 374;
    drawCard(svg, rx, mainY, rw, mainH);
    svg.appendChild(svgEl("text", { x: rx + 18, y: mainY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "words & prefix"));
    drawPill(svg, rx + rw - 66, mainY + 20, 96, 22, `${snap.found.length} / ${words.length} found`, {
        fill: snap.found.length > 0 ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: snap.found.length > 0 ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.found.length > 0 ? PALETTE.emerald : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 9.8,
        fontWeight: 700,
    });

    // Current path buffer box
    drawCard(svg, rx + 18, mainY + 42, rw - 36, 48, snap.justFound ? PALETTE.emerald : snap.prunedCell ? PALETTE.crimson : PALETTE.brass, 1.4, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: rx + 30, y: mainY + 56, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.2, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, approach === 1 ? "PATH BUFFER" : "NODE->WORD / PREFIX"));
    const curPrefix = snap.prefix || '""';
    svg.appendChild(
        svgEl(
            "text",
            { x: rx + 30, y: mainY + 76, fill: snap.justFound ? PALETTE.emerald : snap.prunedCell ? PALETTE.crimsonBright : PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 15, "font-weight": 700, "dominant-baseline": "central" },
            curPrefix
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            { x: rx + rw - 30, y: mainY + 66, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" },
            snap.trieStatus || "root"
        )
    );

    // Dictionary rows showing prefix match state for each word
    const listY0 = mainY + 106;
    const rowH = Math.min(30, Math.floor((mainH - 124) / Math.max(words.length, 1)) - 4);
    const foundSet = new Set(snap.found);
    words.forEach((w, idx) => {
        const wy = listY0 + idx * (rowH + 5);
        const isFound = foundSet.has(w);
        const isExactNow = snap.justFound && snap.justFound === w;
        const isPrefixMatch = snap.prefix && snap.prefix.length > 0 && w.startsWith(snap.prefix) && !snap.prunedCell;

        let fill = PALETTE.cardInner;
        let border = PALETTE.border;
        let fg = PALETTE.textMuted;
        let tag = "waiting";
        if (isExactNow) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            tag = "FOUND!";
        } else if (isFound) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            tag = "found";
        } else if (isPrefixMatch) {
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            tag = "active prefix";
        }

        drawCard(svg, rx + 18, wy, rw - 36, rowH, border, isExactNow || isPrefixMatch ? 1.6 : 1.1, fill, 7);
        const wNode = svgEl("text", { x: rx + 30, y: wy + rowH / 2, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "dominant-baseline": "central" });
        if (isPrefixMatch && !isFound) {
            wNode.appendChild(svgEl("tspan", { fill: PALETTE.brassBright }, w.slice(0, snap.prefix.length)));
            wNode.appendChild(svgEl("tspan", { fill: PALETTE.textSubtle }, w.slice(snap.prefix.length)));
        } else {
            wNode.setAttribute("fill", fg);
            wNode.textContent = w;
        }
        svg.appendChild(wNode);
        svg.appendChild(svgEl("text", { x: rx + rw - 30, y: wy + rowH / 2, fill: isFound ? PALETTE.emerald : isPrefixMatch ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "end", "dominant-baseline": "central" }, tag));
    });

    // Bottom Return Card
    const retCy = retY + 36;
    const isDone = snap.phase === "done";
    drawCard(svg, 32, retY, 856, 72, isDone ? PALETTE.emerald : PALETTE.border, isDone ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "FOUND"));
    const outWords = snap.found;
    if (outWords.length === 0) {
        drawPill(svg, 194, retCy, 130, 30, "[ ] (none yet)", {
            fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textSubtle, fontFamily: FONT_MONO, fontSize: 11,
        });
    } else {
        let px = 122;
        for (const fw of outWords) {
            const pw = Math.max(66, Math.ceil(estTextWidth(fw, 11.5, true) + 28));
            if (px + pw > 690) break;
            drawPill(svg, px + pw / 2, retCy, pw, 28, fw, {
                fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 11.5, fontWeight: 700, icon: "check", iconScale: 0.78,
            });
            px += pw + 8;
        }
    }
    svg.appendChild(
        svgEl(
            "text",
            { x: 868, y: retCy, fill: isDone ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.8, "text-anchor": "end", "dominant-baseline": "central" },
            snap.footerRight
        )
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
                    host.appendChild(renderWordSearchSvg(snap));
                },
            },
        ],
    };
}

function runTrace(input, approach) {
    const { board, words, m, n } = parseBoardAndWords(input);
    const root = buildTrie(words, approach === 2);
    const dirs = [0, 1, 0, -1, 0];
    const found = new Set();
    const steps = [];
    const MAX_STEPS = 175;
    let truncated = false;

    const pushStep = (title, note, extra) => {
        if (steps.length >= MAX_STEPS - 1 && extra.phase !== "done") {
            truncated = true;
            return;
        }
        steps.push(
            makeStep(title, note, {
                board: board.map((r) => [...r]),
                words,
                m,
                n,
                approach,
                found: [...found].sort(),
                pathCells: [],
                visitedKeys: [],
                foundCellKeys: [],
                curCell: null,
                prunedCell: null,
                justFound: null,
                prefix: "",
                trieStatus: "root",
                phase: "run",
                ...extra,
            })
        );
    };

    pushStep("Build Trie from words", `Inserted ${words.length} word(s) into the trie. Ready to scan every starting cell.`, {
        badgeText: "TRIE BUILT",
        badgeTone: "neutral",
        badgeIcon: null,
        actionText: approach === 1 ? "Allocate visited[][] per start cell" : "Mark visited cells in place with '\\0'",
        actionColor: PALETTE.textMuted,
        footerRight: `${m * n} start cells`,
    });

    const visited = Array.from({ length: m }, () => Array(n).fill(false));
    const pathCells = [];
    const skippedStarts = [];

    const flushSkipped = () => {
        if (skippedStarts.length === 0) return;
        const sample = skippedStarts.slice(0, 6).map(([r, c]) => `(${r},${c})`).join(" ");
        const more = skippedStarts.length > 6 ? ` +${skippedStarts.length - 6}` : "";
        pushStep(`Skip ${skippedStarts.length} non-starter cell(s)`, `No word starts with the letter at ${sample}${more}; root->children[ch] is null.`, {
            badgeText: "PRUNED STARTS",
            badgeTone: "neutral",
            badgeIcon: null,
            actionText: `root->children[ch] == nullptr (${skippedStarts.length} cells)`,
            actionColor: PALETTE.textSubtle,
            trieStatus: "null at root",
            footerRight: `found: ${found.size}/${words.length}`,
        });
        skippedStarts.length = 0;
    };

    const dfs = (row, col, node, prefix) => {
        const ch = board[row][col];
        const nextNode = node.children.get(ch);
        if (!nextNode) {
            pushStep(`Prune (${row}, ${col}) '${ch}'`, `Trie has no edge for '${ch}' after "${prefix}"; return immediately.`, {
                badgeText: "PRUNE",
                badgeTone: "crimson",
                badgeIcon: "cross",
                pathCells: pathCells.map((p) => [...p]),
                visitedKeys: pathCells.map(([r, c]) => `${r},${c}`),
                curCell: pathCells[pathCells.length - 1] || null,
                prunedCell: [row, col],
                prefix,
                trieStatus: `'${ch}' -> null`,
                actionText: `!node->children['${ch}' - 'a'] -> return`,
                actionColor: PALETTE.crimsonBright,
                footerRight: `pruned at (${row},${col})`,
            });
            return;
        }

        visited[row][col] = true;
        pathCells.push([row, col]);
        const newPrefix = prefix + ch;
        const isWordEnd = approach === 1 ? nextNode.isEndOfWord : nextNode.word.length > 0;
        const matchedWord = approach === 1 ? newPrefix : nextNode.word;

        if (isWordEnd) {
            found.add(matchedWord);
            pushStep(`Found "${matchedWord}" at (${row}, ${col})!`, approach === 1 ? `node->isEndOfWord is true -> found.insert("${matchedWord}").` : `node->word == "${matchedWord}" -> found.insert(node->word).`, {
                badgeText: "WORD FOUND",
                badgeTone: "emerald",
                badgeIcon: "check",
                pathCells: pathCells.map((p) => [...p]),
                visitedKeys: pathCells.map(([r, c]) => `${r},${c}`),
                foundCellKeys: pathCells.map(([r, c]) => `${r},${c}`),
                curCell: [row, col],
                justFound: matchedWord,
                prefix: newPrefix,
                trieStatus: "EOW = true",
                actionText: `found.insert("${matchedWord}")`,
                actionColor: PALETTE.emerald,
                footerRight: `${found.size}/${words.length} found`,
            });
        } else {
            pushStep(`Visit (${row}, ${col}) '${ch}' -> "${newPrefix}"`, `Matched trie edge '${ch}'. Exploring 4 orthogonal neighbors.`, {
                badgeText: "VISIT",
                badgeTone: "brass",
                badgeIcon: "down",
                pathCells: pathCells.map((p) => [...p]),
                visitedKeys: pathCells.map(([r, c]) => `${r},${c}`),
                curCell: [row, col],
                prefix: newPrefix,
                trieStatus: `depth ${nextNode.depth}`,
                actionText: approach === 1 ? `path.push_back('${ch}')` : `board[${row}][${col}] = '\\0'`,
                actionColor: PALETTE.brassBright,
                footerRight: `exploring from (${row},${col})`,
            });
        }

        for (let k = 0; k < 4; k += 1) {
            const nr = row + dirs[k];
            const nc = col + dirs[k + 1];
            if (nr >= 0 && nr < m && nc >= 0 && nc < n && !visited[nr][nc]) {
                // Only emit pruned step if next cell isn't a match (keeps trace super crisp)
                if (nextNode.children.has(board[nr][nc]) || nextNode.children.size > 0) {
                    if (nextNode.children.has(board[nr][nc])) {
                        dfs(nr, nc, nextNode, newPrefix);
                    }
                }
            }
        }

        pathCells.pop();
        visited[row][col] = false;
    };

    for (let r = 0; r < m; r += 1) {
        for (let c = 0; c < n; c += 1) {
            if (!root.children.has(board[r][c])) {
                skippedStarts.push([r, c]);
            } else {
                flushSkipped();
                dfs(r, c, root, "");
            }
        }
    }
    flushSkipped();

    const sortedFound = [...found].sort();
    pushStep(
        `Return [${sortedFound.map((w) => `"${w}"`).join(", ")}]`,
        truncated ? `Playback shortened. Scanned all ${m * n} starting cells.` : `Finished scanning all ${m * n} starting cells.`,
        {
            badgeText: "COMPLETE",
            badgeTone: sortedFound.length > 0 ? "emerald" : "crimson",
            badgeIcon: sortedFound.length > 0 ? "check" : "cross",
            phase: "done",
            prefix: sortedFound.length > 0 ? "done" : "none",
            trieStatus: `${sortedFound.length} matched`,
            actionText: `return { ${sortedFound.map((w) => `"${w}"`).join(", ")} }`,
            actionColor: sortedFound.length > 0 ? PALETTE.emerald : PALETTE.crimsonBright,
            footerRight: `${steps.length} steps  |  ${sortedFound.length}/${words.length} found`,
        }
    );

    Object.assign(steps[steps.length - 1], { result: sortedFound, computationComplete: true });
    if (truncated) steps[steps.length - 1].playbackTruncated = true;
    return steps;
}

function randomInput() {
    const pools = [
        { board: "oaan/etae/ihkr/iflv", words: "oath,pea,eat,rain" },
        { board: "cat/are/ton", words: "car,cat,cart,ten,are,not" },
        { board: "abce/sfcs/adee", words: "see,seed,ab,ad,ace" },
        { board: "stop/line/rate", words: "stop,line,rate,tar,top,art" },
        { board: "mark/eats/dogn", words: "mark,eat,dog,mat,sat,dot" },
    ];
    return pools[Math.floor(Math.random() * pools.length)];
}

export default {
    id: 212,
    title: "212. Word Search II",
    subtitle: "Find all dictionary words on a 2D board using a trie to prune dead prefixes during DFS backtracking.",
    stageOnly: true,
    presets: [
        { name: "Classic 4×4", input: { board: "oaan/etae/ihkr/iflv", words: "oath,pea,eat,rain" } },
        { name: "Shared Prefix", input: { board: "abce/sfcs/adee", words: "see,seed,ab,ad" } },
        { name: "Dense 3×3", input: { board: "cat/are/ton", words: "car,cat,cart,ten,are,not" } },
        { name: "No Matches", input: { board: "ab/cd", words: "abcb,xyz" } },
    ],
    fields: [
        { key: "board", label: "board (rows separated by /)", type: "text", placeholder: "oaan/etae/ihkr/iflv" },
        { key: "words", label: "words (comma-separated)", type: "text", placeholder: "oath,pea,eat,rain" },
    ],
    randomInput,
    approaches: [
        {
            name: "Approach 1: visited + path",
            subtitle: "Uses a `TrieNode` with `isEndOfWord`, a separate `visited` matrix, and a pushed/popped `path` buffer.",
            code: [
                "void dfs(board, row, col, visited, path, node, found) {",
                "    if (!node) return;",
                "    path.push_back(board[row][col]);",
                "    if (node->isEndOfWord) found.insert(path);",
                "    for (int k = 0; k < 4; ++k) {",
                "        int nextRow = row + dirs[k], nextCol = col + dirs[k + 1];",
                "        if (inBounds && !visited[nextRow][nextCol]) {",
                "            visited[nextRow][nextCol] = true;",
                "            dfs(board, nextRow, nextCol, visited, path,",
                "                node->children[board[nextRow][nextCol] - 'a'], found);",
                "            visited[nextRow][nextCol] = false;",
                "        }",
                "    }",
                "    path.pop_back();",
                "}",
            ],
            trace: (input) => runTrace(input, 1),
        },
        {
            name: "Approach 2: In-place '\\0' + node->word",
            subtitle: "Stores full `word` on terminal trie nodes and marks visited cells in place with `0`.",
            code: [
                "void dfs(board, row, col, node, found) {",
                "    if (!node) return;",
                "    if (node->word.size()) found.insert(node->word);",
                "    for (int k = 0; k < 4; ++k) {",
                "        int nextRow = row + dirs[k], nextCol = col + dirs[k + 1];",
                "        if (inBounds && board[nextRow][nextCol]) {",
                "            char saved = board[nextRow][nextCol];",
                "            board[nextRow][nextCol] = 0;",
                "            dfs(board, nextRow, nextCol, node->children[saved - 'a'], found);",
                "            board[nextRow][nextCol] = saved;",
                "        }",
                "    }",
                "}",
            ],
            trace: (input) => runTrace(input, 2),
        },
    ],
};
