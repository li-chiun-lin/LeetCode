/**
 * Interactive atelier SVG visualization for LeetCode #127: Word Ladder.
 * Grounded strictly in `0/127. Word Ladder.md`:
 *   - canTransform(a, b) returns true iff diffCount == 1
 *   - Build adj over wordList indices 0..n-1 and locate endIdx
 *   - Seed bfsQueue with all dictionary words 1 step from beginWord (length = 1)
 *   - Expand BFS level by level, incrementing length before each frontier
 *   - Return length on first pop where curr == endIdx, else return 0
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

function canTransform(a, b) {
    let diffCount = 0;
    for (let i = 0; i < a.length && diffCount < 2; i += 1) {
        if (a[i] !== b[i]) diffCount += 1;
    }
    return diffCount === 1;
}

function computeWaveLayout(beginWord, wordList, finalAdj, endIdx, width, boxY, boxH) {
    const n = wordList.length;
    const wave = new Array(n).fill(-1);
    const q = [];
    for (let i = 0; i < n; i += 1) {
        if (canTransform(beginWord, wordList[i])) {
            wave[i] = 1;
            q.push(i);
        }
    }
    while (q.length > 0) {
        const u = q.shift();
        for (const v of finalAdj[u]) {
            if (wave[v] === -1) {
                wave[v] = wave[u] + 1;
                q.push(v);
            }
        }
    }

    const groups = new Map();
    let maxWave = 0;
    const unreach = [];
    for (let i = 0; i < n; i += 1) {
        if (wave[i] > 0) {
            maxWave = Math.max(maxWave, wave[i]);
            if (!groups.has(wave[i])) groups.set(wave[i], []);
            groups.get(wave[i]).push(i);
        } else {
            unreach.push(i);
        }
    }

    const cols = [{ label: "len = 1", isBegin: true, nodes: ["begin"], unreach: false }];
    for (let w = 1; w <= maxWave; w += 1) {
        cols.push({ label: `len = ${w + 1}`, isBegin: false, nodes: groups.get(w) || [], unreach: false });
    }
    if (unreach.length > 0) {
        cols.push({ label: "unreach", isBegin: false, nodes: unreach, unreach: true });
    }

    const padX = 68;
    const usableW = width - padX * 2;
    const numCols = Math.max(1, cols.length);
    const maxRows = Math.max(1, ...cols.map((c) => c.nodes.length));
    const maxLen = Math.max(3, beginWord.length, ...wordList.map((w) => w.length));
    const nodeW = Math.max(60, Math.min(92, Math.floor(Math.min((usableW / numCols) - 24, maxLen * 11.5 + 34))));
    const nodeH = Math.max(30, Math.min(40, Math.floor((boxH - 68) / Math.max(1, maxRows) - 12)));

    const pos = {};
    const colMeta = [];
    cols.forEach((col, cIdx) => {
        const cx = numCols === 1 ? width / 2 : padX + (usableW * cIdx) / (numCols - 1);
        colMeta.push({ cx, label: col.label, unreach: col.unreach });
        const count = col.nodes.length;
        const innerTop = boxY + 50;
        const innerBottom = boxY + boxH - 18;
        const span = Math.max(0, innerBottom - innerTop - nodeH);
        col.nodes.forEach((key, rIdx) => {
            const cy = count === 1 ? innerTop + (innerBottom - innerTop) / 2 : innerTop + nodeH / 2 + (span * rIdx) / (count - 1);
            pos[key] = { x: cx, y: cy, w: nodeW, h: nodeH, isEnd: key === endIdx };
        });
    });

    return { pos, colMeta, wave };
}

function renderWordLadderSvg(snap) {
    const W = 920;
    const graphY = 58;
    const graphH = 294;
    const bottomY = graphY + graphH + 12;
    const bottomH = 138;
    const totalH = bottomY + bottomH + 22;

    const svg = createAtelierCanvas(W, totalH, `Word Ladder state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "127. Word Ladder",
        subtitle: `|  ${snap.beginWord} -> ${snap.endWord}  |  Shortest BFS length`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    drawCard(svg, 32, graphY, 856, graphH);
    svg.appendChild(
        svgEl("text", { x: 52, y: graphY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "BFS EXPANSION FRONTIER")
    );

    const endTag = snap.endIdx === -1 ? "endIdx = -1" : `endIdx = ${snap.endIdx}  ("${snap.endWord}")`;
    const tagW = Math.max(118, estTextWidth(endTag, 10.2, true) + 22);
    drawPill(svg, 868 - tagW / 2, graphY + 18, tagW, 22, endTag, {
        fill: snap.endIdx === -1 ? PALETTE.crimsonBg : PALETTE.cardInner,
        border: snap.endIdx === -1 ? PALETTE.crimson : PALETTE.borderStrong,
        fg: snap.endIdx === -1 ? PALETTE.crimsonBright : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10.2,
    });

    const { pos, colMeta } = computeWaveLayout(snap.beginWord, snap.wordList, snap.finalAdj, snap.endIdx, W, graphY + 18, graphH - 22);

    for (const col of colMeta) {
        svg.appendChild(
            svgEl("line", {
                x1: col.cx,
                y1: graphY + 48,
                x2: col.cx,
                y2: graphY + graphH - 12,
                stroke: col.unreach ? PALETTE.border : "#1b2735",
                "stroke-width": 1,
                "stroke-dasharray": col.unreach ? "4 4" : "2 5",
            })
        );
        const isCurrLayer = col.label === `len = ${snap.length}`;
        drawPill(svg, col.cx, graphY + 46, 66, 18, col.label, {
            fill: isCurrLayer ? PALETTE.brassBg : col.unreach ? PALETTE.cardInner : PALETTE.indigoBg,
            border: isCurrLayer ? PALETTE.brass : col.unreach ? PALETTE.border : PALETTE.borderStrong,
            fg: isCurrLayer ? PALETTE.brassBright : col.unreach ? PALETTE.textSubtle : PALETTE.textMuted,
            fontFamily: FONT_MONO,
            fontSize: 9.5,
        });
    }

    const shortestEdgeSet = new Set();
    const shortestNodeSet = new Set(snap.shortestPath || []);
    if (snap.shortestPath && snap.shortestPath.length >= 2) {
        for (let i = 0; i < snap.shortestPath.length - 1; i += 1) {
            shortestEdgeSet.add(`${snap.shortestPath[i]}->${snap.shortestPath[i + 1]}`);
        }
    }

    // Seed edges from beginWord
    const beginPos = pos.begin;
    for (const idx of snap.seedList) {
        const tp = pos[idx];
        const isBest = shortestEdgeSet.has(`begin->${idx}`);
        const isProbe = snap.probeEdge && snap.probeEdge[0] === "begin" && snap.probeEdge[1] === idx;
        drawArrowSegment(
            svg,
            [beginPos.x + beginPos.w * 0.48, beginPos.y],
            [tp.x - tp.w * 0.48, tp.y],
            isBest ? PALETTE.emerald : isProbe ? PALETTE.tealBright : PALETTE.brass,
            { width: isBest ? 2.8 : 1.7, headLen: 7, headHalfW: 4 }
        );
    }

    // Dictionary edges
    const seen = new Set();
    const n = snap.wordList.length;
    for (let u = 0; u < n; u += 1) {
        for (const v of snap.finalAdj[u]) {
            const key = u < v ? `${u}-${v}` : `${v}-${u}`;
            if (seen.has(key)) continue;
            seen.add(key);
            const pu = pos[u];
            const pv = pos[v];
            const isBest = shortestEdgeSet.has(`${u}->${v}`) || shortestEdgeSet.has(`${v}->${u}`);
            const isProbe = snap.probeEdge && ((snap.probeEdge[0] === u && snap.probeEdge[1] === v) || (snap.probeEdge[0] === v && snap.probeEdge[1] === u));
            if (isBest) {
                const fwd = shortestEdgeSet.has(`${u}->${v}`);
                const a = fwd ? pu : pv;
                const b = fwd ? pv : pu;
                const dx = b.x - a.x;
                const dy = b.y - a.y;
                const d = Math.hypot(dx, dy) || 1;
                drawArrowSegment(svg, [a.x + (dx / d) * a.w * 0.46, a.y + (dy / d) * a.h * 0.46], [b.x - (dx / d) * b.w * 0.46, b.y - (dy / d) * b.h * 0.46], PALETTE.emerald, { width: 2.9, headLen: 8.2, headHalfW: 4.5 });
            } else if (isProbe) {
                const a = snap.probeEdge[0] === u ? pu : pv;
                const b = snap.probeEdge[0] === u ? pv : pu;
                const dx = b.x - a.x;
                const dy = b.y - a.y;
                const d = Math.hypot(dx, dy) || 1;
                drawArrowSegment(svg, [a.x + (dx / d) * a.w * 0.46, a.y + (dy / d) * a.h * 0.46], [b.x - (dx / d) * b.w * 0.46, b.y - (dy / d) * b.h * 0.46], PALETTE.tealBright, { width: 2.3, headLen: 7.2, headHalfW: 4 });
            } else {
                svg.appendChild(
                    svgEl("line", {
                        x1: pu.x,
                        y1: pu.y,
                        x2: pv.x,
                        y2: pv.y,
                        stroke: PALETTE.borderStrong,
                        "stroke-width": 1.25,
                        "stroke-opacity": snap.builtAdj ? 0.55 : 0.2,
                    })
                );
            }
        }
    }

    // Draw beginWord node
    {
        const isBestBegin = shortestNodeSet.has("begin");
        const fill = isBestBegin ? PALETTE.emeraldBg : PALETTE.brassBg;
        const border = isBestBegin ? PALETTE.emerald : PALETTE.brass;
        const fg = isBestBegin ? PALETTE.emerald : PALETTE.brassBright;
        svg.appendChild(svgEl("rect", { x: beginPos.x - beginPos.w / 2 - 3, y: beginPos.y - beginPos.h / 2 - 3, width: beginPos.w + 6, height: beginPos.h + 6, rx: 12, fill: "none", stroke: isBestBegin ? PALETTE.emeraldGlow : PALETTE.brassGlow, "stroke-width": 3.5 }));
        svg.appendChild(svgEl("rect", { x: beginPos.x - beginPos.w / 2, y: beginPos.y - beginPos.h / 2, width: beginPos.w, height: beginPos.h, rx: 9, fill, stroke: border, "stroke-width": 2.0 }));
        svg.appendChild(svgEl("text", { x: beginPos.x, y: beginPos.y - 3, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(snap.beginWord, beginPos.w - 14, 13.5, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.beginWord));
        svg.appendChild(svgEl("text", { x: beginPos.x, y: beginPos.y + beginPos.h / 2 - 7, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 8.4, "text-anchor": "middle", "dominant-baseline": "central" }, "begin"));
    }

    // Draw wordList nodes
    const qSet = new Set(snap.queue);
    for (let i = 0; i < n; i += 1) {
        const p = pos[i];
        const isBest = shortestNodeSet.has(i);
        const isCurr = snap.currNode === i;
        const isQueued = qSet.has(i);
        const isVisited = Boolean(snap.visited[i]);
        const isEnd = i === snap.endIdx;

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.4;

        if (isBest) {
            svg.appendChild(svgEl("rect", { x: p.x - p.w / 2 - 4, y: p.y - p.h / 2 - 4, width: p.w + 8, height: p.h + 8, rx: 12, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4 }));
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.1;
        } else if (isCurr) {
            const tone = TONES[snap.currTone || "brass"];
            svg.appendChild(svgEl("rect", { x: p.x - p.w / 2 - 4, y: p.y - p.h / 2 - 4, width: p.w + 8, height: p.h + 8, rx: 12, fill: "none", stroke: tone.glow, "stroke-width": 4 }));
            fill = tone.fill;
            border = tone.border;
            fg = tone.fg;
            bw = 2.2;
        } else if (isQueued) {
            fill = PALETTE.indigoBg;
            border = PALETTE.indigo;
            bw = 1.8;
        } else if (isVisited) {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            bw = 1.6;
        } else if (isEnd) {
            fill = PALETTE.crimsonBg;
            border = PALETTE.crimson;
            fg = PALETTE.crimsonBright;
            bw = 1.6;
        }

        svg.appendChild(svgEl("rect", { x: p.x - p.w / 2, y: p.y - p.h / 2, width: p.w, height: p.h, rx: 9, fill, stroke: border, "stroke-width": bw }));
        svg.appendChild(svgEl("text", { x: p.x, y: p.y - 3, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(snap.wordList[i], p.w - 14, 13.5, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.wordList[i]));
        svg.appendChild(svgEl("text", { x: p.x, y: p.y + p.h / 2 - 7, fill: isEnd && !isVisited ? PALETTE.crimsonBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 8.4, "text-anchor": "middle", "dominant-baseline": "central" }, isEnd ? `end · #${i}` : isVisited ? `#${i} · vis` : `#${i}`));
    }

    // Bottom Left: bfsQueue FIFO
    drawCard(svg, 32, bottomY, 444, bottomH);
    svg.appendChild(svgEl("text", { x: 52, y: bottomY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "bfsQueue (FIFO FRONTIER)"));
    drawPill(svg, 424, bottomY + 18, 72, 20, `size = ${snap.queue.length}`, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 9.8,
    });
    drawCard(svg, 50, bottomY + 38, 408, 62, PALETTE.border, 1.2, PALETTE.cardInner, 8);
    if (snap.queue.length === 0) {
        svg.appendChild(svgEl("text", { x: 254, y: bottomY + 69, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "text-anchor": "middle", "dominant-baseline": "central" }, "empty queue"));
    } else {
        const shown = snap.queue.slice(0, 6);
        const chipW = Math.min(60, Math.floor((380 - (shown.length - 1) * 6) / shown.length));
        shown.forEach((idx, k) => {
            const cx = 64 + chipW / 2 + k * (chipW + 6);
            drawPill(svg, cx, bottomY + 69, chipW, 30, snap.wordList[idx], {
                fill: k === 0 ? PALETTE.brassBg : PALETTE.indigoBg,
                border: k === 0 ? PALETTE.brass : PALETTE.indigo,
                fg: k === 0 ? PALETTE.brassBright : PALETTE.text,
                fontFamily: FONT_MONO,
                fontSize: 11.2,
            });
        });
        if (snap.queue.length > shown.length) {
            svg.appendChild(svgEl("text", { x: 446, y: bottomY + 69, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "end", "dominant-baseline": "central" }, `+${snap.queue.length - shown.length}`));
        }
    }
    svg.appendChild(svgEl("text", { x: 52, y: bottomY + 118, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" }, snap.footerLeft));

    // Bottom Right: Counters & Return
    const rx = 492;
    const rw = 396;
    const retOutline = snap.result === null ? PALETTE.border : snap.result > 0 ? PALETTE.emerald : PALETTE.crimson;
    drawCard(svg, rx, bottomY, rw, bottomH, retOutline, snap.result !== null ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: rx + 18, y: bottomY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "COUNTERS & RETURN"));

    const stats = [
        { label: "length", val: snap.length, color: PALETTE.brassBright },
        { label: "levelSize", val: snap.levelSize, color: PALETTE.indigo },
        { label: "visited", val: snap.visited.filter(Boolean).length, color: PALETTE.tealBright },
    ];
    stats.forEach((st, i) => {
        const bx = rx + 18 + i * 122;
        drawCard(svg, bx, bottomY + 34, 114, 42, PALETTE.border, 1.1, PALETTE.cardInner, 8);
        svg.appendChild(svgEl("text", { x: bx + 57, y: bottomY + 46, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, st.label));
        svg.appendChild(svgEl("text", { x: bx + 57, y: bottomY + 63, fill: st.color, "font-family": FONT_MONO, "font-size": 15.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(st.val)));
    });

    const retValText = snap.result === null ? "pending..." : `return ${snap.result}`;
    drawPill(svg, rx + rw / 2, bottomY + 106, 204, 34, retValText, {
        fill: snap.result === null ? PALETTE.cardInner : snap.result > 0 ? PALETTE.emeraldBg : PALETTE.crimsonBg,
        border: snap.result === null ? PALETTE.borderStrong : snap.result > 0 ? PALETTE.emerald : PALETTE.crimson,
        fg: snap.result === null ? PALETTE.textSubtle : snap.result > 0 ? PALETTE.emerald : PALETTE.crimsonBright,
        fontFamily: FONT_MONO,
        fontSize: 15,
        icon: snap.result === null ? null : snap.result > 0 ? "check" : "cross",
    });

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
                    host.appendChild(renderWordLadderSvg(snap));
                },
            },
        ],
    };
}

const RANDOM_TEMPLATES_127 = [
    { beginWord: "hit", endWord: "cog", wordList: ["hot", "dot", "dog", "lot", "log", "cog"] },
    { beginWord: "hit", endWord: "cog", wordList: ["hot", "dot", "dog", "lot", "log"] },
    { beginWord: "cold", endWord: "warm", wordList: ["cord", "card", "ward", "warm", "told"] },
    { beginWord: "cat", endWord: "dog", wordList: ["cot", "cog", "dot", "dog", "hat"] },
    { beginWord: "a", endWord: "c", wordList: ["a", "b", "c"] },
    { beginWord: "lead", endWord: "gold", wordList: ["load", "goad", "gold", "head", "gale"] },
];

export default {
    id: 127,
    title: "127. Word Ladder — Shortest BFS Length",
    subtitle:
        "Builds a 1-edit adjacency list over `wordList`, seeds `bfsQueue` with neighbors of `beginWord`, and returns `length` when `endIdx` is popped.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { beginWord: "hit", endWord: "cog", wordList: ["hot", "dot", "dog", "lot", "log", "cog"] } },
        { name: "No Path", input: { beginWord: "hit", endWord: "cog", wordList: ["hot", "dot", "dog", "lot", "log"] } },
        { name: "Direct Neighbor", input: { beginWord: "hit", endWord: "hot", wordList: ["hot", "dot", "dog"] } },
        { name: "4-Letter Bridge", input: { beginWord: "cold", endWord: "warm", wordList: ["cord", "card", "ward", "warm", "told"] } },
    ],
    fields: [
        { key: "beginWord", label: "beginWord", type: "text", placeholder: "hit" },
        { key: "endWord", label: "endWord", type: "text", placeholder: "cog" },
        { key: "wordList", label: "wordList (comma-separated words)", type: "array", placeholder: "hot, dot, dog, lot, log, cog" },
    ],
    code: [
        "bool canTransform(string& a, string& b) {",
        "    int diffCount = 0;",
        "    for (int i = 0; i < a.size() && diffCount < 2; ++i)",
        "        diffCount += a[i] != b[i];",
        "    return diffCount == 1;",
        "}",
        "// Build adj over wordList and record endIdx",
        "int length = 1;",
        "for (int i = 0; i < n; ++i)",
        "    if (canTransform(beginWord, wordList[i])) {",
        "        bfsQueue.push(i); visited[i] = true;",
        "    }",
        "while ((levelSize = bfsQueue.size())) {",
        "    ++length;",
        "    while (levelSize--) {",
        "        int curr = bfsQueue.front(); bfsQueue.pop();",
        "        if (curr == endIdx) return length;",
        "        for (int next : adj[curr])",
        "            if (!visited[next]) { visited[next] = true; bfsQueue.push(next); }",
        "    }",
        "}",
        "return 0;",
    ],
    randomInput() {
        const tpl = RANDOM_TEMPLATES_127[Math.floor(Math.random() * RANDOM_TEMPLATES_127.length)];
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
        const wordList = Array.isArray(input?.wordList) ? input.wordList.map((w) => String(w).trim()).filter(Boolean) : [];

        if (!beginWord || !endWord) throw new Error("beginWord and endWord must be non-empty.");
        if (beginWord.length !== endWord.length) throw new Error("beginWord and endWord must have equal length.");
        if (wordList.length > 10) throw new Error("Please enter at most 10 words in wordList.");
        if (wordList.some((w) => w.length !== beginWord.length)) throw new Error("Every word in wordList must match beginWord length.");

        const n = wordList.length;
        const finalAdj = Array.from({ length: n }, () => []);
        let endIdx = -1;
        for (let i = 0; i < n; i += 1) {
            if (wordList[i] === endWord) endIdx = i;
            for (let j = i + 1; j < n; j += 1) {
                if (canTransform(wordList[i], wordList[j])) {
                    finalAdj[i].push(j);
                    finalAdj[j].push(i);
                }
            }
        }

        const visited = new Array(n).fill(false);
        const queue = [];
        const seedList = [];
        const parentOf = new Array(n).fill(null);
        const steps = [];

        const snapBase = (extra) => ({
            beginWord,
            endWord,
            wordList,
            finalAdj,
            endIdx,
            builtAdj: true,
            seedList: [...seedList],
            visited: [...visited],
            queue: [...queue],
            length: 1,
            levelSize: 0,
            currNode: null,
            currTone: "brass",
            probeEdge: null,
            shortestPath: [],
            result: null,
            footerLeft: "front -> dequeue next word",
            ...extra,
        });

        steps.push(
            makeStep(
                "Precompute 1-edit graph over wordList",
                `Connected all wordList pairs where canTransform() returns true. endIdx = ${endIdx}.`,
                snapBase({ builtAdj: true, badgeText: "GRAPH READY", badgeTone: "neutral", badgeIcon: null, footerLeft: "Next: seed bfsQueue from beginWord" })
            )
        );

        for (let i = 0; i < n; i += 1) {
            if (canTransform(beginWord, wordList[i])) {
                queue.push(i);
                seedList.push(i);
                visited[i] = true;
                parentOf[i] = "begin";
                steps.push(
                    makeStep(
                        `Seed "${wordList[i]}" (1 edit from "${beginWord}")`,
                        `canTransform("${beginWord}", "${wordList[i]}") == true: push ${i} and mark visited[${i}] = true.`,
                        snapBase({ probeEdge: ["begin", i], badgeText: "SEED QUEUE", badgeTone: "brass", badgeIcon: "right", footerLeft: `seeded ${seedList.length} starting word(s)` })
                    )
                );
            }
        }

        let length = 1;
        let levelSize = 0;
        const MAX_STEPS = 160;

        while (queue.length > 0 && steps.length < MAX_STEPS - 2) {
            levelSize = queue.length;
            length += 1;
            steps.push(
                makeStep(
                    `Expand level: ++length -> ${length}`,
                    `Processing ${levelSize} word(s) at distance ${length} from "${beginWord}".`,
                    snapBase({ length, levelSize, badgeText: `LENGTH = ${length}`, badgeTone: "brass", badgeIcon: null })
                )
            );

            while (levelSize > 0 && steps.length < MAX_STEPS - 2) {
                levelSize -= 1;
                const curr = queue.shift();

                if (curr === endIdx) {
                    const path = [curr];
                    let p = parentOf[curr];
                    while (p !== null && p !== "begin") {
                        path.push(p);
                        p = parentOf[p];
                    }
                    path.push("begin");
                    path.reverse();

                    steps.push(
                        makeStep(
                            `Reached endWord "${endWord}" -> return ${length}`,
                            `Popped curr == endIdx (${endIdx}) on level length = ${length}.`,
                            snapBase({
                                length,
                                levelSize,
                                currNode: curr,
                                currTone: "emerald",
                                shortestPath: path,
                                result: length,
                                badgeText: `RETURN ${length}`,
                                badgeTone: "emerald",
                                badgeIcon: "check",
                                footerLeft: path.map((k) => (k === "begin" ? beginWord : wordList[k])).join(" -> "),
                            })
                        )
                    );
                    Object.assign(steps.at(-1), { result: length, computationComplete: true, playbackTruncated: false });
                    return steps;
                }

                steps.push(
                    makeStep(
                        `Pop curr = ${curr} ("${wordList[curr]}")`,
                        `Not endIdx (${endIdx}); inspect unvisited neighbors in adj[${curr}].`,
                        snapBase({ length, levelSize, currNode: curr, currTone: "teal", badgeText: `POP "${wordList[curr]}"`, badgeTone: "teal", badgeIcon: null })
                    )
                );

                for (const next of finalAdj[curr]) {
                    if (!visited[next] && steps.length < MAX_STEPS - 2) {
                        visited[next] = true;
                        parentOf[next] = curr;
                        queue.push(next);
                        steps.push(
                            makeStep(
                                `Enqueue neighbor "${wordList[next]}" (#${next})`,
                                `Mark visited[${next}] = true and push onto bfsQueue.`,
                                snapBase({
                                    length,
                                    levelSize,
                                    currNode: curr,
                                    currTone: "brass",
                                    probeEdge: [curr, next],
                                    badgeText: `ENQUEUE #${next}`,
                                    badgeTone: "indigo",
                                    badgeIcon: "right",
                                })
                            )
                        );
                    }
                }
            }
        }

        steps.push(
            makeStep(
                "bfsQueue exhausted -> return 0",
                endIdx === -1
                    ? `endWord "${endWord}" is not in wordList.`
                    : `No transformation sequence reaches "${endWord}".`,
                snapBase({ length, levelSize: 0, result: 0, badgeText: "RETURN 0", badgeTone: "crimson", badgeIcon: "cross", footerLeft: "No valid ladder exists" })
            )
        );
        Object.assign(steps.at(-1), { result: 0, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
