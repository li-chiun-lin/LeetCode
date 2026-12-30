/**
 * Interactive atelier SVG visualization for LeetCode #126: Word Ladder II.
 * Grounded strictly in `0/126. Word Ladder II.md`:
 *   - Append beginWord at end of wordList (beginIdx = n - 1)
 *   - Build undirected adj where char diff == 1, locate endIdx
 *   - Layered BFS computing dist[] and parents[] (recording equal-depth ties)
 *   - DFS backtracking from endIdx to beginIdx via parents[]
 *   - Reverse each reversePath into result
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

function diffChars(a, b) {
    let diff = 0;
    for (let k = 0; k < a.length; k += 1) {
        if (a[k] !== b[k]) diff += 1;
    }
    return diff;
}

function computeLayerLayout(words, beginIdx, endIdx, adj, width, boxY, boxH) {
    const n = words.length;
    const bfsLayer = new Array(n).fill(-1);
    bfsLayer[beginIdx] = 0;
    const q = [beginIdx];
    while (q.length > 0) {
        const u = q.shift();
        for (const v of adj[u]) {
            if (bfsLayer[v] === -1) {
                bfsLayer[v] = bfsLayer[u] + 1;
                q.push(v);
            }
        }
    }

    const groups = new Map();
    let maxReachableLayer = 0;
    const unreachable = [];
    for (let i = 0; i < n; i += 1) {
        if (bfsLayer[i] >= 0) {
            maxReachableLayer = Math.max(maxReachableLayer, bfsLayer[i]);
            if (!groups.has(bfsLayer[i])) groups.set(bfsLayer[i], []);
            groups.get(bfsLayer[i]).push(i);
        } else {
            unreachable.push(i);
        }
    }

    // Keep endIdx visually prominent at the bottom of its layer if tied
    for (const [, list] of groups) {
        list.sort((a, b) => {
            if (a === endIdx) return 1;
            if (b === endIdx) return -1;
            return a - b;
        });
    }

    const columns = [];
    for (let l = 0; l <= maxReachableLayer; l += 1) {
        columns.push({ label: `d = ${l + 1}`, nodes: groups.get(l) || [], unreachable: false });
    }
    if (unreachable.length > 0) {
        columns.push({ label: "unreach", nodes: unreachable, unreachable: true });
    }

    const padX = 68;
    const usableW = width - padX * 2;
    const numCols = Math.max(1, columns.length);
    const maxNodesInCol = Math.max(1, ...columns.map((c) => c.nodes.length));
    const maxWordLen = Math.max(3, ...words.map((w) => w.length));
    const nodeW = Math.max(60, Math.min(92, Math.floor(Math.min((usableW / numCols) - 24, maxWordLen * 11.5 + 34))));
    const nodeH = Math.max(30, Math.min(40, Math.floor((boxH - 68) / Math.max(1, maxNodesInCol) - 12)));

    const pos = new Array(n);
    const colMeta = [];

    columns.forEach((col, cIdx) => {
        const cx = numCols === 1 ? width / 2 : padX + (usableW * cIdx) / (numCols - 1);
        colMeta.push({ cx, label: col.label, unreachable: col.unreachable });
        const count = col.nodes.length;
        const innerTop = boxY + 50;
        const innerBottom = boxY + boxH - 18;
        const span = Math.max(0, innerBottom - innerTop - nodeH);
        col.nodes.forEach((idx, rIdx) => {
            const cy = count === 1 ? innerTop + (innerBottom - innerTop) / 2 : innerTop + nodeH / 2 + (span * rIdx) / (count - 1);
            pos[idx] = { x: cx, y: cy, w: nodeW, h: nodeH, layer: bfsLayer[idx], unreachable: col.unreachable };
        });
    });

    return { pos, colMeta, nodeW, nodeH };
}

function renderWordLadderIISvg(snap) {
    const W = 920;
    const words = snap.words;
    const n = words.length;
    const graphY = 58;
    const graphH = 290;
    const bottomY = graphY + graphH + 12;
    const maxPathsShown = 4;
    const shownPathRows = Math.max(2, Math.min(maxPathsShown, snap.resultPaths.length || 1));
    const bottomH = 148 + Math.max(0, shownPathRows - 2) * 26;
    const totalH = bottomY + bottomH + 22;

    const svg = createAtelierCanvas(W, totalH, `Word Ladder II state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "126. Word Ladder II",
        subtitle: `|  ${snap.beginWord} -> ${snap.endWord}  |  Layered BFS + DFS backtrack`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Graph Stage Card
    drawCard(svg, 32, graphY, 856, graphH);
    svg.appendChild(
        svgEl(
            "text",
            { x: 52, y: graphY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            "WORD GRAPH & SHORTEST-PATH DAG"
        )
    );
    const metaLabel = snap.endIdx === -1 ? "endIdx = -1" : `beginIdx = ${snap.beginIdx}  |  endIdx = ${snap.endIdx}  |  n = ${n}`;
    drawPill(svg, 868 - Math.max(120, estTextWidth(metaLabel, 10.5, true) + 22) / 2, graphY + 18, Math.max(120, estTextWidth(metaLabel, 10.5, true) + 22), 22, metaLabel, {
        fill: snap.endIdx === -1 ? PALETTE.crimsonBg : PALETTE.cardInner,
        border: snap.endIdx === -1 ? PALETTE.crimson : PALETTE.borderStrong,
        fg: snap.endIdx === -1 ? PALETTE.crimsonBright : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10.2,
    });

    const layout = computeLayerLayout(words, snap.beginIdx, snap.endIdx, snap.finalAdj, W, graphY + 18, graphH - 22);
    const { pos, colMeta } = layout;

    // Layer Column Headers + subtle guides
    for (const col of colMeta) {
        svg.appendChild(
            svgEl("line", {
                x1: col.cx,
                y1: graphY + 48,
                x2: col.cx,
                y2: graphY + graphH - 12,
                stroke: col.unreachable ? PALETTE.border : "#1b2735",
                "stroke-width": 1,
                "stroke-dasharray": col.unreachable ? "4 4" : "2 5",
            })
        );
        drawPill(svg, col.cx, graphY + 46, 62, 18, col.label, {
            fill: col.unreachable ? PALETTE.cardInner : PALETTE.indigoBg,
            border: col.unreachable ? PALETTE.border : PALETTE.borderStrong,
            fg: col.unreachable ? PALETTE.textSubtle : PALETTE.textMuted,
            fontFamily: FONT_MONO,
            fontSize: 9.5,
        });
    }

    // Build set of directed parent edges for quick lookup
    const parentEdgeSet = new Set();
    for (let v = 0; v < n; v += 1) {
        for (const u of snap.parents[v] || []) {
            parentEdgeSet.add(`${u}->${v}`);
        }
    }

    const activePathEdges = new Set();
    if (snap.activeDfsPath && snap.activeDfsPath.length >= 2) {
        for (let i = 0; i < snap.activeDfsPath.length - 1; i += 1) {
            const a = snap.activeDfsPath[i];
            const b = snap.activeDfsPath[i + 1];
            activePathEdges.add(`${b}->${a}`);
        }
    }

    const completedEdgeSet = new Set();
    if (snap.highlightCompleted) {
        for (const p of snap.completedIdxPaths || []) {
            for (let i = 0; i < p.length - 1; i += 1) {
                completedEdgeSet.add(`${p[i]}->${p[i + 1]}`);
            }
        }
    }

    // 1. Base undirected edges (built so far)
    const drawnUndir = new Set();
    for (let u = 0; u < n; u += 1) {
        for (const v of snap.adj[u] || []) {
            const key = u < v ? `${u}-${v}` : `${v}-${u}`;
            if (drawnUndir.has(key)) continue;
            drawnUndir.add(key);
            if (parentEdgeSet.has(`${u}->${v}`) || parentEdgeSet.has(`${v}->${u}`)) continue;
            const pu = pos[u];
            const pv = pos[v];
            if (!pu || !pv) continue;
            const isRecentEdge = snap.recentEdges && snap.recentEdges.has(key);
            svg.appendChild(
                svgEl("line", {
                    x1: pu.x,
                    y1: pu.y,
                    x2: pv.x,
                    y2: pv.y,
                    stroke: isRecentEdge ? PALETTE.brass : PALETTE.borderStrong,
                    "stroke-width": isRecentEdge ? 2.1 : 1.25,
                    "stroke-opacity": isRecentEdge ? 0.95 : 0.45,
                })
            );
        }
    }

    // 2. Shortest-path DAG directed edges (u -> v where u in parents[v])
    for (let v = 0; v < n; v += 1) {
        for (const u of snap.parents[v] || []) {
            const pu = pos[u];
            const pv = pos[v];
            if (!pu || !pv) continue;
            const edgeKey = `${u}->${v}`;
            const isDfs = activePathEdges.has(edgeKey);
            const isDone = completedEdgeSet.has(edgeKey);
            const isProbe = snap.probeEdge && snap.probeEdge[0] === u && snap.probeEdge[1] === v;
            const dx = pv.x - pu.x;
            const dy = pv.y - pu.y;
            const len = Math.hypot(dx, dy) || 1;
            const ux = dx / len;
            const uy = dy / len;
            const start = [pu.x + ux * (pu.w * 0.46), pu.y + uy * (pu.h * 0.46)];
            const end = [pv.x - ux * (pv.w * 0.46), pv.y - uy * (pv.h * 0.46)];
            const color = isDone ? PALETTE.emerald : isDfs ? PALETTE.brassBright : isProbe ? PALETTE.tealBright : PALETTE.teal;
            drawArrowSegment(svg, start, end, color, {
                width: isDone || isDfs ? 2.8 : isProbe ? 2.5 : 1.8,
                headLen: isDone || isDfs ? 8 : 6.5,
                headHalfW: 4.2,
            });
        }
    }

    // 3. Draw Word Nodes
    const dfsNodeSet = new Set(snap.activeDfsPath || []);
    const queueSet = new Set(snap.queue || []);
    for (let i = 0; i < n; i += 1) {
        const p = pos[i];
        if (!p) continue;
        const isBegin = i === snap.beginIdx;
        const isEnd = i === snap.endIdx;
        const isCurr = snap.currNode === i;
        const isProbeTarget = snap.probeEdge && snap.probeEdge[1] === i;
        const isInDfs = dfsNodeSet.has(i);
        const isQueued = queueSet.has(i);
        const d = snap.dist[i] || 0;

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.4;

        if (snap.highlightCompleted && snap.completedNodes?.has(i)) {
            svg.appendChild(svgEl("rect", { x: p.x - p.w / 2 - 4, y: p.y - p.h / 2 - 4, width: p.w + 8, height: p.h + 8, rx: 12, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4 }));
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.1;
        } else if (isCurr) {
            const t = TONES[snap.currTone || "brass"];
            svg.appendChild(svgEl("rect", { x: p.x - p.w / 2 - 4, y: p.y - p.h / 2 - 4, width: p.w + 8, height: p.h + 8, rx: 12, fill: "none", stroke: t.glow, "stroke-width": 4 }));
            fill = t.fill;
            border = t.border;
            fg = t.fg;
            bw = 2.2;
        } else if (isInDfs) {
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            bw = 2.0;
        } else if (isProbeTarget) {
            fill = PALETTE.tealBg;
            border = PALETTE.tealBright;
            fg = PALETTE.tealBright;
            bw = 2.0;
        } else if (isQueued) {
            fill = PALETTE.indigoBg;
            border = PALETTE.indigo;
            fg = PALETTE.text;
            bw = 1.8;
        } else if (d > 0) {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.text;
            bw = 1.6;
        } else if (isEnd) {
            fill = PALETTE.crimsonBg;
            border = PALETTE.crimson;
            fg = PALETTE.crimsonBright;
            bw = 1.6;
        }

        svg.appendChild(svgEl("rect", { x: p.x - p.w / 2, y: p.y - p.h / 2, width: p.w, height: p.h, rx: 9, fill, stroke: border, "stroke-width": bw }));

        const wordText = words[i];
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: p.x,
                    y: p.y - (d > 0 || isBegin || isEnd ? 3 : 0),
                    fill: fg,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(wordText, p.w - 14, 13.5, 9.5, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                wordText
            )
        );

        const tag = isBegin ? `begin · d=${d || 1}` : isEnd ? `end · d=${d || "?"}` : d > 0 ? `#${i} · d=${d}` : `#${i}`;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: p.x,
                    y: p.y + p.h / 2 - 7,
                    fill: isEnd && d === 0 ? PALETTE.crimsonBright : PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 8.4,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                tag
            )
        );
    }

    // Bottom Left Card: BFS Queue / DFS reversePath
    const leftW = 398;
    drawCard(svg, 32, bottomY, leftW, bottomH);
    const inDfsPhase = snap.phase === "dfs" || snap.phase === "reverse" || snap.phase === "done";
    svg.appendChild(
        svgEl(
            "text",
            { x: 52, y: bottomY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            inDfsPhase ? "DFS reversePath (endIdx -> beginIdx)" : "BFS STATE (bfsQueue & depth)"
        )
    );

    if (!inDfsPhase) {
        drawCard(svg, 50, bottomY + 34, 114, 30, PALETTE.border, 1.2, PALETTE.cardInner, 7);
        svg.appendChild(
            svgEl("text", { x: 107, y: bottomY + 49, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `depth = ${snap.depth}`)
        );
        drawCard(svg, 174, bottomY + 34, 116, 30, PALETTE.border, 1.2, PALETTE.cardInner, 7);
        svg.appendChild(
            svgEl("text", { x: 232, y: bottomY + 49, fill: PALETTE.indigo, "font-family": FONT_MONO, "font-size": 12, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `level = ${snap.levelSize}`)
        );
        drawCard(svg, 300, bottomY + 34, 112, 30, PALETTE.border, 1.2, PALETTE.cardInner, 7);
        svg.appendChild(
            svgEl("text", { x: 356, y: bottomY + 49, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 12, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `|Q| = ${snap.queue.length}`)
        );

        const qBoxY = bottomY + 76;
        drawCard(svg, 50, qBoxY, 362, 54, PALETTE.border, 1.1, PALETTE.cardInner, 8);
        if (snap.queue.length === 0) {
            svg.appendChild(
                svgEl("text", { x: 231, y: qBoxY + 27, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" }, "bfsQueue is empty")
            );
        } else {
            const shown = snap.queue.slice(0, 5);
            const chipW = Math.min(62, Math.floor((336 - (shown.length - 1) * 6) / shown.length));
            shown.forEach((idx, k) => {
                const cx = 64 + chipW / 2 + k * (chipW + 6);
                drawPill(svg, cx, qBoxY + 27, chipW, 28, words[idx], {
                    fill: k === 0 ? PALETTE.brassBg : PALETTE.indigoBg,
                    border: k === 0 ? PALETTE.brass : PALETTE.indigo,
                    fg: k === 0 ? PALETTE.brassBright : PALETTE.text,
                    fontFamily: FONT_MONO,
                    fontSize: 11,
                });
            });
            if (snap.queue.length > shown.length) {
                svg.appendChild(
                    svgEl("text", { x: 398, y: qBoxY + 27, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "end", "dominant-baseline": "central" }, `+${snap.queue.length - shown.length}`)
                );
            }
        }
    } else {
        const revWords = (snap.activeDfsPath || []).map((idx) => words[idx]);
        drawCard(svg, 50, bottomY + 36, 362, 46, snap.phase === "done" ? PALETTE.emerald : PALETTE.brass, 1.3, PALETTE.cardInner, 8);
        const revStr = revWords.length > 0 ? revWords.join(" -> ") : "(complete)";
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: 231,
                    y: bottomY + 59,
                    fill: snap.phase === "done" ? PALETTE.emerald : PALETTE.brassBright,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(revStr, 336, 12.5, 9, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                revStr
            )
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: 52,
                    y: bottomY + 104,
                    fill: PALETTE.textMuted,
                    "font-family": FONT_MONO,
                    "font-size": 11,
                    "dominant-baseline": "central",
                },
                `reversePaths collected: ${snap.reversePathsCount}`
            )
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: 52,
                    y: bottomY + 124,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 10.5,
                    "dominant-baseline": "central",
                },
                snap.endIdx !== -1 && snap.dist[snap.endIdx] > 0
                    ? `shortest dist[endIdx] = ${snap.dist[snap.endIdx]} words`
                    : "endWord unreachable -> return {}"
            )
        );
    }

    // Bottom Right Card: RESULT LADDERS
    const rightX = 446;
    const rightW = 442;
    const hasResult = snap.resultPaths.length > 0;
    drawCard(svg, rightX, bottomY, rightW, bottomH, hasResult && snap.phase === "done" ? PALETTE.emerald : PALETTE.border, hasResult && snap.phase === "done" ? 1.8 : 1.4);
    svg.appendChild(
        svgEl(
            "text",
            { x: rightX + 18, y: bottomY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            snap.phase === "dfs" ? "CAPTURED REVERSE PATHS" : "RESULT SHORTEST LADDERS"
        )
    );
    drawPill(svg, rightX + rightW - 58, bottomY + 18, 86, 20, `${snap.resultPaths.length} found`, {
        fill: hasResult ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: hasResult ? PALETTE.emerald : PALETTE.borderStrong,
        fg: hasResult ? PALETTE.emerald : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 9.8,
    });

    if (snap.resultPaths.length === 0) {
        drawCard(svg, rightX + 16, bottomY + 38, rightW - 32, bottomH - 54, PALETTE.border, 1.1, PALETTE.cardInner, 8);
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: rightX + rightW / 2,
                    y: bottomY + 38 + (bottomH - 54) / 2,
                    fill: snap.badgeTone === "crimson" ? PALETTE.crimsonBright : PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 12,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                snap.badgeTone === "crimson" ? "return {}  (no valid ladder)" : "Waiting for DFS backtracking..."
            )
        );
    } else {
        const displayList = snap.resultPaths.slice(0, maxPathsShown);
        displayList.forEach((pWords, rIdx) => {
            const ry = bottomY + 38 + rIdx * 28;
            const text = `[ ${pWords.join(" -> ")} ]`;
            drawCard(svg, rightX + 16, ry, rightW - 32, 23, snap.phase === "done" ? PALETTE.emerald : PALETTE.teal, 1.2, snap.phase === "done" ? PALETTE.emeraldBg : PALETTE.tealBg, 6);
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: rightX + rightW / 2,
                        y: ry + 11.5,
                        fill: snap.phase === "done" ? PALETTE.emerald : PALETTE.tealBright,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(text, rightW - 50, 11.2, 8.5, true),
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    text
                )
            );
        });
        if (snap.resultPaths.length > maxPathsShown) {
            svg.appendChild(
                svgEl(
                    "text",
                    { x: rightX + rightW - 18, y: bottomY + bottomH - 12, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "end", "dominant-baseline": "central" },
                    `+ ${snap.resultPaths.length - maxPathsShown} more ladders`
                )
            );
        }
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
                    host.appendChild(renderWordLadderIISvg(snap));
                },
            },
        ],
    };
}

const RANDOM_TEMPLATES_126 = [
    { beginWord: "hit", endWord: "cog", wordList: ["hot", "dot", "dog", "lot", "log", "cog"] },
    { beginWord: "red", endWord: "tax", wordList: ["ted", "tex", "tad", "den", "rex", "tax"] },
    { beginWord: "cat", endWord: "dog", wordList: ["cot", "cog", "bat", "bog", "dot", "dog"] },
    { beginWord: "a", endWord: "c", wordList: ["a", "b", "c"] },
    { beginWord: "hit", endWord: "cog", wordList: ["hot", "dot", "dog", "lot", "log"] },
    { beginWord: "pin", endWord: "dot", wordList: ["pit", "pot", "pan", "pat", "dot", "cot"] },
    { beginWord: "cold", endWord: "warm", wordList: ["cord", "card", "ward", "warm", "wold"] },
];

export default {
    id: 126,
    title: "126. Word Ladder II — Layered BFS + DFS Backtrack",
    subtitle:
        "Builds a 1-edit graph, records all equal-depth shortest predecessors in `parents[]`, then backtracks from `endIdx` to `beginIdx`.",
    stageOnly: true,
    presets: [
        { name: "Classic Diamond", input: { beginWord: "hit", endWord: "cog", wordList: ["hot", "dot", "dog", "lot", "log", "cog"] } },
        { name: "Missing endWord", input: { beginWord: "hit", endWord: "cog", wordList: ["hot", "dot", "dog", "lot", "log"] } },
        { name: "Single Hop", input: { beginWord: "hot", endWord: "dot", wordList: ["dot", "dog", "lot"] } },
        { name: "Two-Way Bridge", input: { beginWord: "red", endWord: "tax", wordList: ["ted", "tex", "tad", "rex", "tax"] } },
    ],
    fields: [
        { key: "beginWord", label: "beginWord", type: "text", placeholder: "hit" },
        { key: "endWord", label: "endWord", type: "text", placeholder: "cog" },
        { key: "wordList", label: "wordList (comma-separated words)", type: "array", placeholder: "hot, dot, dog, lot, log, cog" },
    ],
    code: [
        "void dfs(int curr, int beginIdx, vector<vector<int>>& parents,",
        "         vector<int>& reversePath, vector<vector<int>>& reversePaths) {",
        "    if (curr == beginIdx) { reversePaths.push_back(reversePath); return; }",
        "    for (int prev : parents[curr]) {",
        "        reversePath.push_back(prev);",
        "        dfs(prev, beginIdx, parents, reversePath, reversePaths);",
        "        reversePath.pop_back();",
        "    }",
        "}",
        "wordList.push_back(beginWord);",
        "int beginIdx = n - 1;",
        "// Build adj where diff == 1 and locate endIdx",
        "if (endIdx == -1) return {};",
        "bfsQueue.push(beginIdx); dist[beginIdx] = 1;",
        "while ((levelSize = bfsQueue.size())) {",
        "    ++depth;",
        "    while (levelSize--) {",
        "        int curr = bfsQueue.front(); bfsQueue.pop();",
        "        for (int next : adj[curr]) {",
        "            if (dist[next] == 0) { dist[next] = depth; parents[next].push_back(curr); bfsQueue.push(next); }",
        "            else if (dist[next] == depth) parents[next].push_back(curr);",
        "        }",
        "    }",
        "}",
        "vector<int> reversePath = {endIdx};",
        "dfs(endIdx, beginIdx, parents, reversePath, reversePaths);",
        "// Reverse each path into result",
    ],
    randomInput() {
        const tpl = RANDOM_TEMPLATES_126[Math.floor(Math.random() * RANDOM_TEMPLATES_126.length)];
        const copy = [...tpl.wordList];
        for (let i = copy.length - 1; i > 0; i -= 1) {
            const j = Math.floor(Math.random() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return { beginWord: tpl.beginWord, endWord: tpl.endWord, wordList: copy };
    },
    trace(input) {
        const beginWord = String(input?.beginWord ?? "").trim();
        const endWord = String(input?.endWord ?? "").trim();
        const rawList = Array.isArray(input?.wordList) ? input.wordList.map((w) => String(w).trim()).filter(Boolean) : [];

        if (!beginWord || !endWord) throw new Error("beginWord and endWord must be non-empty.");
        if (beginWord.length !== endWord.length) throw new Error("beginWord and endWord must have equal length.");
        if (rawList.length > 10) throw new Error("Please enter at most 10 words in wordList for a clear graph layout.");
        if (rawList.some((w) => w.length !== beginWord.length)) throw new Error("Every word in wordList must match beginWord length.");

        const words = [...rawList, beginWord];
        const n = words.length;
        const beginIdx = n - 1;

        // Precompute full adj for stable layout coordinates
        const finalAdj = Array.from({ length: n }, () => []);
        let endIdx = -1;
        for (let i = 0; i < n; i += 1) {
            for (let j = 0; j < i; j += 1) {
                if (diffChars(words[i], words[j]) === 1) {
                    finalAdj[i].push(j);
                    finalAdj[j].push(i);
                }
            }
            if (words[i] === endWord) endIdx = i;
        }

        const adj = Array.from({ length: n }, () => []);
        const dist = new Array(n).fill(0);
        const parents = Array.from({ length: n }, () => []);
        const steps = [];
        const MAX_STEPS = 160;

        const cloneState = (extra) => ({
            words,
            beginWord,
            endWord,
            beginIdx,
            endIdx,
            finalAdj,
            adj: adj.map((r) => [...r]),
            dist: [...dist],
            parents: parents.map((r) => [...r]),
            queue: [],
            depth: 1,
            levelSize: 0,
            currNode: null,
            currTone: "brass",
            probeEdge: null,
            recentEdges: new Set(),
            phase: "build",
            activeDfsPath: [],
            reversePathsCount: 0,
            resultPaths: [],
            completedIdxPaths: [],
            completedNodes: new Set(),
            highlightCompleted: false,
            ...extra,
        });

        steps.push(
            makeStep(
                `Append beginWord "${beginWord}" at index ${beginIdx}`,
                `All ${n} words now have numeric indices. Ready to connect pairs differing by 1 character.`,
                cloneState({ badgeText: "BUILD GRAPH", badgeTone: "neutral", badgeIcon: null })
            )
        );

        // Build adjacency list incrementally (1 step per vertex that adds edges)
        for (let i = 0; i < n; i += 1) {
            const added = new Set();
            for (let j = 0; j < i; j += 1) {
                if (diffChars(words[i], words[j]) === 1) {
                    adj[i].push(j);
                    adj[j].push(i);
                    added.add(`${j}-${i}`);
                }
            }
            if (added.size > 0 && steps.length < MAX_STEPS - 25) {
                steps.push(
                    makeStep(
                        `Link "${words[i]}" (#${i}) to ${added.size} neighbor${added.size > 1 ? "s" : ""}`,
                        `Connected every earlier word differing by 1 character from "${words[i]}".`,
                        cloneState({ badgeText: "BUILD GRAPH", badgeTone: "indigo", badgeIcon: "right", currNode: i, currTone: "indigo", recentEdges: added })
                    )
                );
            }
        }

        if (endIdx === -1) {
            steps.push(
                makeStep(
                    `endWord "${endWord}" not found -> return {}`,
                    `endIdx stayed -1 after scanning wordList, so no transformation sequence exists.`,
                    cloneState({ badgeText: "NO PATH", badgeTone: "crimson", badgeIcon: "cross" })
                )
            );
            Object.assign(steps.at(-1), { result: [], computationComplete: true, playbackTruncated: false });
            return steps;
        }

        // Layered BFS
        const queue = [beginIdx];
        dist[beginIdx] = 1;
        let depth = 1;
        let levelSize = 0;

        steps.push(
            makeStep(
                `Seed BFS queue with beginIdx = ${beginIdx} ("${beginWord}")`,
                `Set dist[${beginIdx}] = 1 before starting level-by-level expansion.`,
                cloneState({ phase: "bfs", queue: [...queue], depth, levelSize: 1, currNode: beginIdx, currTone: "teal", badgeText: "BFS INIT", badgeTone: "teal", badgeIcon: "right" })
            )
        );

        while (queue.length > 0 && steps.length < MAX_STEPS - 25) {
            levelSize = queue.length;
            depth += 1;

            steps.push(
                makeStep(
                    `Start BFS layer depth = ${depth} (levelSize = ${levelSize})`,
                    `Expand all ${levelSize} frontier word${levelSize > 1 ? "s" : ""} at distance ${depth - 1}.`,
                    cloneState({ phase: "bfs", queue: [...queue], depth, levelSize, badgeText: `BFS d = ${depth}`, badgeTone: "brass", badgeIcon: null })
                )
            );

            while (levelSize > 0 && steps.length < MAX_STEPS - 25) {
                levelSize -= 1;
                const curr = queue.shift();

                for (const next of adj[curr]) {
                    if (dist[next] === 0) {
                        dist[next] = depth;
                        parents[next].push(curr);
                        queue.push(next);
                        if (steps.length < MAX_STEPS - 25) {
                            steps.push(
                                makeStep(
                                    `Discover "${words[next]}" at dist = ${depth} from "${words[curr]}"`,
                                    `dist[${next}] == 0: set dist[${next}] = ${depth}, push ${curr} to parents[${next}], enqueue ${next}.`,
                                    cloneState({
                                        phase: "bfs",
                                        queue: [...queue],
                                        depth,
                                        levelSize,
                                        currNode: curr,
                                        currTone: "brass",
                                        probeEdge: [curr, next],
                                        badgeText: `BFS d = ${depth}`,
                                        badgeTone: "teal",
                                        badgeIcon: "right",
                                    })
                                )
                            );
                        }
                    } else if (dist[next] === depth) {
                        parents[next].push(curr);
                        if (steps.length < MAX_STEPS - 25) {
                            steps.push(
                                makeStep(
                                    `Equal-depth parent: "${words[curr]}" -> "${words[next]}"`,
                                    `dist[${next}] == ${depth}: append ${curr} to parents[${next}] without re-enqueuing.`,
                                    cloneState({
                                        phase: "bfs",
                                        queue: [...queue],
                                        depth,
                                        levelSize,
                                        currNode: curr,
                                        currTone: "brass",
                                        probeEdge: [curr, next],
                                        badgeText: "TIE PARENT",
                                        badgeTone: "indigo",
                                        badgeIcon: "check",
                                    })
                                )
                            );
                        }
                    }
                }
            }
        }

        // DFS backtracking from endIdx to beginIdx
        const reversePaths = [];
        const reversePath = [endIdx];
        let playbackTruncated = false;

        function dfs(curr) {
            if (curr === beginIdx) {
                reversePaths.push([...reversePath]);
                if (steps.length < MAX_STEPS - 3) {
                    steps.push(
                        makeStep(
                            `DFS hit beginIdx! Recorded path #${reversePaths.length}`,
                            `reversePath = [${reversePath.map((idx) => words[idx]).join(" -> ")}]`,
                            cloneState({
                                phase: "dfs",
                                depth,
                                activeDfsPath: [...reversePath],
                                reversePathsCount: reversePaths.length,
                                resultPaths: reversePaths.map((p) => p.map((idx) => words[idx])),
                                currNode: curr,
                                currTone: "emerald",
                                badgeText: `PATH #${reversePaths.length}`,
                                badgeTone: "emerald",
                                badgeIcon: "check",
                            })
                        )
                    );
                } else {
                    playbackTruncated = true;
                }
                return;
            }

            for (const prev of parents[curr]) {
                reversePath.push(prev);
                if (steps.length < MAX_STEPS - 3) {
                    steps.push(
                        makeStep(
                            `DFS backtrack: "${words[curr]}" -> "${words[prev]}"`,
                            `Explore predecessor #${prev} from parents[${curr}].`,
                            cloneState({
                                phase: "dfs",
                                depth,
                                activeDfsPath: [...reversePath],
                                reversePathsCount: reversePaths.length,
                                resultPaths: reversePaths.map((p) => p.map((idx) => words[idx])),
                                currNode: prev,
                                currTone: "brass",
                                badgeText: "DFS BACKTRACK",
                                badgeTone: "brass",
                                badgeIcon: "left",
                            })
                        )
                    );
                } else {
                    playbackTruncated = true;
                }
                dfs(prev);
                reversePath.pop();
            }
        }

        if (dist[endIdx] > 0) {
            steps.push(
                makeStep(
                    `Start DFS backtrack from endIdx = ${endIdx} ("${endWord}")`,
                    `BFS shortest distance is ${dist[endIdx]} words. Walking parents[] back to beginIdx.`,
                    cloneState({
                        phase: "dfs",
                        depth,
                        activeDfsPath: [endIdx],
                        currNode: endIdx,
                        currTone: "brass",
                        badgeText: "DFS START",
                        badgeTone: "brass",
                        badgeIcon: "left",
                    })
                )
            );
            dfs(endIdx);
        }

        const completedIdxPaths = reversePaths.map((p) => [...p].reverse());
        const resultPaths = completedIdxPaths.map((p) => p.map((idx) => words[idx]));
        const completedNodes = new Set();
        completedIdxPaths.forEach((p) => p.forEach((idx) => completedNodes.add(idx)));

        steps.push(
            makeStep(
                resultPaths.length > 0 ? `Reversed ${resultPaths.length} shortest ladder${resultPaths.length > 1 ? "s" : ""}` : "No shortest ladder exists -> return {}",
                resultPaths.length > 0
                    ? `All shortest transformation sequences of length ${dist[endIdx]} are returned.`
                    : `endWord "${endWord}" was unreachable from "${beginWord}".`,
                cloneState({
                    phase: "done",
                    depth,
                    reversePathsCount: reversePaths.length,
                    resultPaths,
                    completedIdxPaths,
                    completedNodes,
                    highlightCompleted: resultPaths.length > 0,
                    badgeText: resultPaths.length > 0 ? "COMPLETE" : "NO PATH",
                    badgeTone: resultPaths.length > 0 ? "emerald" : "crimson",
                    badgeIcon: resultPaths.length > 0 ? "check" : "cross",
                })
            )
        );

        Object.assign(steps.at(-1), { result: resultPaths, computationComplete: true, playbackTruncated });
        return steps;
    },
};
