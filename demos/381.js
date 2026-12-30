/**
 * Interactive obsidian atelier SVG stage for LeetCode #381:
 * Insert Delete GetRandom O(1) - Duplicates allowed.
 * Grounded strictly in `0/381. Insert Delete GetRandom O(1) - Duplicates allowed.md`:
 *   - vector<int> values;
 *   - map<int, set<int>> indexSets;
 *   - insert(val): indexSets[val].insert(values.size()); values.push_back(val); return indexSets[val].size() == 1;
 *   - remove(val): pop first index from indexSets[val], overwrite with backVal, insert(removeIdx), erase(values.size()-1), pop_back()
 *   - getRandom(): return values[rand() % values.size()];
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
    fitFontSize,
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

const STAGE_W = 920;

function makeRng(seed) {
    let s = (Number(seed) | 0) || 19;
    return () => {
        s = (s + 0x6d2b79f5) | 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) % 100000;
    };
}

function parseOps(raw) {
    const text = String(raw ?? "").trim();
    if (!text) {
        throw new Error("Please enter at least one RandomizedCollection operation.");
    }
    const parts = text
        .split(/[;\n]+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 0);
    if (parts.length > 18) {
        throw new Error("Please enter at most 18 operations for clear visualization.");
    }
    const ops = [];
    for (const part of parts) {
        const insM = part.match(/^insert\s*\(\s*(-?\d+)\s*\)$/i);
        if (insM) {
            ops.push({ type: "insert", val: Number(insM[1]), label: `insert(${insM[1]})` });
            continue;
        }
        const remM = part.match(/^remove\s*\(\s*(-?\d+)\s*\)$/i);
        if (remM) {
            ops.push({ type: "remove", val: Number(remM[1]), label: `remove(${remM[1]})` });
            continue;
        }
        if (/^getRandom\s*\(\s*\)$/i.test(part)) {
            ops.push({ type: "getRandom", val: null, label: "getRandom()" });
            continue;
        }
        throw new Error(`Invalid operation "${part}". Use insert(v), remove(v), or getRandom() separated by semicolons.`);
    }
    return ops;
}

function randomInput() {
    const pool = [1, 2, 3, 4];
    const ops = [];
    const counts = new Map();
    const total = () => [...counts.values()].reduce((a, b) => a + b, 0);
    const nOps = 9 + Math.floor(Math.random() * 4);
    for (let i = 0; i < nOps; i += 1) {
        const r = Math.random();
        if (total() === 0 || r < 0.55) {
            const v = pool[Math.floor(Math.random() * pool.length)];
            ops.push(`insert(${v})`);
            counts.set(v, (counts.get(v) || 0) + 1);
        } else if (r < 0.82) {
            const keys = [...counts.entries()].filter(([, c]) => c > 0).map(([k]) => k);
            const v = Math.random() < 0.85 ? keys[Math.floor(Math.random() * keys.length)] : pool[Math.floor(Math.random() * pool.length)];
            ops.push(`remove(${v})`);
            if ((counts.get(v) || 0) > 0) counts.set(v, counts.get(v) - 1);
        } else {
            ops.push("getRandom()");
        }
    }
    if (!ops.includes("getRandom()") && total() > 0) ops.push("getRandom()");
    return { ops: ops.join("; "), seed: 10 + Math.floor(Math.random() * 89) };
}

function renderCollectionSvg(snap) {
    const opsY = 58;
    const arrY = 124;
    const arrH = 148;
    const mapY = 284;
    const visibleRows = Math.max(4, Math.min(7, snap.indexRows.length || 4));
    const mapH = 66 + visibleRows * 32;
    const retY = mapY + mapH + 12;
    const totalH = retY + 62 + 22;

    const svg = createAtelierCanvas(STAGE_W, totalH, `RandomizedCollection state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "381. RandomizedCollection",
        subtitle: "|  values + indexSets (duplicates allowed)",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Operations strip
    drawCard(svg, 32, opsY, 856, 54);
    const gapOp = 6;
    const pillW = Math.min(104, Math.max(58, Math.floor((816 - (snap.ops.length - 1) * gapOp) / Math.max(1, snap.ops.length))));
    const totalOpW = snap.ops.length * pillW + (snap.ops.length - 1) * gapOp;
    const ox0 = 460 - totalOpW / 2;
    snap.ops.forEach((op, idx) => {
        const cx = ox0 + idx * (pillW + gapOp) + pillW / 2;
        const isActive = idx === snap.opIdx;
        const isDone = idx < snap.opIdx;
        const tone = isActive ? TONES.brass : isDone ? TONES.indigo : TONES.neutral;
        drawPill(svg, cx, opsY + 27, pillW, 26, op.label, {
            fill: isActive ? tone.fill : PALETTE.cardInner,
            border: isActive ? tone.border : isDone ? PALETTE.borderStrong : PALETTE.border,
            fg: isActive ? tone.fg : isDone ? PALETTE.textMuted : PALETTE.textSubtle,
            fontFamily: FONT_MONO,
            fontSize: fitFontSize(op.label, pillW - 10, 10, 7.5, true),
            fontWeight: isActive ? 700 : 500,
        });
    });

    // values vector card
    drawCard(svg, 32, arrY, 856, arrH);
    svg.appendChild(svgEl("text", { x: 52, y: arrY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "values"));
    svg.appendChild(svgEl("text", { x: 112, y: arrY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "dominant-baseline": "central" }, `size = ${snap.values.length}`));

    const tiles = [];
    if (snap.values.length === 0) {
        svg.appendChild(svgEl("text", { x: 460, y: arrY + 83, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "text-anchor": "middle", "dominant-baseline": "central" }, "empty vector [ ]"));
    } else {
        const n = snap.values.length;
        const gap = n > 10 ? 6 : 12;
        const tileW = Math.min(82, Math.floor((808 - (n - 1) * gap) / n));
        const tileH = 54;
        const totalW = n * tileW + (n - 1) * gap;
        const startX = 460 - totalW / 2;
        const ty = arrY + 56;
        snap.values.forEach((v, idx) => {
            const x = startX + idx * (tileW + gap);
            const isRand = idx === snap.randomIdx;
            const isHi = idx === snap.highlightIdx;
            const isBack = idx === snap.swapFromIdx;
            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.text;
            let bw = 1.4;
            if (isRand) {
                svg.appendChild(svgEl("rect", { x: x - 4, y: ty - 4, width: tileW + 8, height: tileH + 8, rx: 12, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4 }));
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 2.2;
            } else if (isHi) {
                const t = TONES[snap.highlightTone] || TONES.brass;
                svg.appendChild(svgEl("rect", { x: x - 3, y: ty - 3, width: tileW + 6, height: tileH + 6, rx: 11, fill: "none", stroke: t.glow, "stroke-width": 3.5 }));
                fill = t.fill;
                border = t.border;
                fg = t.fg;
                bw = 2.0;
            } else if (isBack) {
                fill = PALETTE.tealBg;
                border = PALETTE.teal;
                fg = PALETTE.tealBright;
                bw = 1.9;
            }
            svg.appendChild(svgEl("rect", { x, y: ty, width: tileW, height: tileH, rx: 9, fill, stroke: border, "stroke-width": bw }));
            svg.appendChild(svgEl("text", { x: x + tileW / 2, y: ty + tileH / 2, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(String(v), tileW - 10, 18, 10, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(v)));
            svg.appendChild(svgEl("text", { x: x + tileW / 2, y: ty + tileH + 15, fill: isHi || isRand ? fg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, `[${idx}]`));
            tiles.push({ x, y: ty, w: tileW, h: tileH, cx: x + tileW / 2, cy: ty + tileH / 2 });
        });
    }

    // Swap-with-back arc
    if (snap.swapFromIdx !== null && snap.highlightIdx !== null && snap.swapFromIdx !== snap.highlightIdx && tiles[snap.swapFromIdx] && tiles[snap.highlightIdx]) {
        const a = tiles[snap.swapFromIdx];
        const b = tiles[snap.highlightIdx];
        const p0 = [a.cx, a.y - 3];
        const p2 = [b.cx, b.y - 3];
        const p1 = [(p0[0] + p2[0]) / 2, arrY + 12];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.tealGlow, "stroke-width": 6, "stroke-linecap": "round" }));
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.teal, "stroke-width": 2.4, "stroke-linecap": "round" }));
        drawArrowhead(svg, quadBezierPoint(p0, p1, p2, 0.85), p2, PALETTE.teal, 8, 4.4);
        const apex = quadBezierPoint(p0, p1, p2, 0.5);
        drawPill(svg, apex[0], apex[1], 116, 20, `swap back=${snap.values[snap.swapFromIdx]}`, {
            fill: PALETTE.tealBg,
            border: PALETTE.teal,
            fg: PALETTE.tealBright,
            fontFamily: FONT_MONO,
            fontSize: 9.5,
            fontWeight: 700,
        });
    }

    // indexSets card
    drawCard(svg, 32, mapY, 856, mapH);
    svg.appendChild(svgEl("text", { x: 52, y: mapY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "indexSets"));
    svg.appendChild(svgEl("text", { x: 140, y: mapY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "dominant-baseline": "central" }, "(value -> set of indices in values)"));
    svg.appendChild(svgEl("text", { x: 112, y: mapY + 42, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10, "font-weight": 700, "text-anchor": "middle", "letter-spacing": "0.06em" }, "VALUE"));
    svg.appendChild(svgEl("text", { x: 420, y: mapY + 42, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10, "font-weight": 700, "text-anchor": "middle", "letter-spacing": "0.06em" }, "INDICES SET"));
    svg.appendChild(svgEl("text", { x: 780, y: mapY + 42, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10, "font-weight": 700, "text-anchor": "middle", "letter-spacing": "0.06em" }, "PROBABILITY"));

    const shown = snap.indexRows.slice(0, visibleRows);
    for (let i = 0; i < visibleRows; i += 1) {
        const sy = mapY + 52 + i * 32;
        const scy = sy + 13;
        const row = shown[i];
        if (!row) {
            drawCard(svg, 52, sy, 816, 26, PALETTE.border, 1, PALETTE.cardInner, 6);
            svg.appendChild(svgEl("text", { x: 460, y: scy, fill: PALETTE.borderStrong, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, i === 0 && snap.indexRows.length === 0 ? "empty map" : "--"));
            continue;
        }
        const isHiKey = snap.highlightKey === row.key;
        const tone = isHiKey ? (TONES[snap.highlightTone] || TONES.brass) : null;
        drawCard(svg, 52, sy, 816, 26, tone ? tone.border : PALETTE.borderStrong, tone ? 1.6 : 1.1, tone ? tone.fill : PALETTE.cardInner, 6);
        svg.appendChild(svgEl("text", { x: 112, y: scy, fill: tone ? tone.fg : PALETTE.text, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(row.key)));

        const setText = row.indices.length > 0 ? `{ ${row.indices.join(", ")} }` : "{ } (empty)";
        svg.appendChild(svgEl("text", { x: 420, y: scy, fill: row.indices.length > 0 ? (tone ? tone.fg : PALETTE.textMuted) : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(setText, 440, 12, 9.5, true), "text-anchor": "middle", "dominant-baseline": "central" }, setText));

        const probText = snap.values.length > 0 ? `${row.indices.length} / ${snap.values.length}` : "0 / 0";
        svg.appendChild(svgEl("text", { x: 780, y: scy, fill: tone ? tone.fg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "middle", "dominant-baseline": "central" }, probText));
    }

    const retTone = TONES[snap.returnTone] || TONES.neutral;
    drawCard(svg, 32, retY, 856, 62, retTone.border, 1.5);
    svg.appendChild(svgEl("text", { x: 52, y: retY + 31, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    drawPill(svg, 210, retY + 31, 160, 32, snap.returnVal, {
        fill: retTone.fill,
        border: retTone.border,
        fg: retTone.fg,
        fontFamily: FONT_MONO,
        fontSize: 15,
        fontWeight: 700,
        icon: snap.returnTone === "emerald" ? "check" : snap.returnTone === "crimson" ? "cross" : null,
        iconScale: 0.85,
    });
    svg.appendChild(svgEl("text", { x: 868, y: retY + 31, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(snap.detailText, 530, 11.5, 9, true), "text-anchor": "end", "dominant-baseline": "central" }, snap.detailText));

    return svg;
}

export default {
    id: 381,
    title: "381. Insert Delete GetRandom O(1) - Duplicates allowed",
    subtitle: "Track every slot of each duplicate value inside `indexSets[val]` so swap-with-back stays accurate.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { ops: "insert(1); insert(1); insert(2); getRandom(); remove(1); getRandom()", seed: 19 } },
        { name: "Swap Same Value", input: { ops: "insert(2); insert(1); insert(2); remove(2); remove(2); getRandom()", seed: 11 } },
        { name: "Remove Last Self", input: { ops: "insert(4); insert(3); insert(3); remove(3); remove(3); getRandom()", seed: 31 } },
        { name: "Weighted Draws", input: { ops: "insert(7); insert(7); insert(7); insert(2); getRandom(); getRandom(); getRandom()", seed: 53 } },
    ],
    fields: [
        {
            key: "ops",
            label: "Operations (semicolon-separated: insert(v), remove(v), getRandom())",
            type: "text",
            placeholder: "insert(1); insert(1); insert(2); getRandom(); remove(1); getRandom()",
        },
        {
            key: "seed",
            label: "Random seed (for reproducible getRandom draws)",
            type: "number",
            placeholder: "19",
        },
    ],
    code: [
        "bool insert(int val) {",
        "    indexSets[val].insert(values.size());",
        "    values.push_back(val);",
        "    return indexSets[val].size() == 1;",
        "}",
        "bool remove(int val) {",
        "    if (indexSets[val].empty()) return false;",
        "    auto it = begin(indexSets[val]);",
        "    int removeIdx = *it;",
        "    indexSets[val].erase(it);",
        "    int backVal = values.back();",
        "    values[removeIdx] = backVal;",
        "    indexSets[backVal].insert(removeIdx);",
        "    indexSets[backVal].erase(values.size() - 1);",
        "    values.pop_back();",
        "    return true;",
        "}",
        "int getRandom() {",
        "    return values[rand() % values.size()];",
        "}",
    ],
    randomInput,
    trace(input) {
        const ops = parseOps(input?.ops);
        const rng = makeRng(input?.seed ?? 19);
        const steps = [];
        const result = [];
        const values = [];
        const indexSets = new Map();

        const getSet = (k) => {
            if (!indexSets.has(k)) indexSets.set(k, new Set());
            return indexSets.get(k);
        };
        const snapRows = () =>
            [...indexSets.entries()]
                .sort((a, b) => a[0] - b[0])
                .map(([key, s]) => ({ key, indices: [...s].sort((x, y) => x - y) }))
                .filter((r) => r.indices.length > 0);

        const push = (title, note, extra) => {
            if (steps.length >= 180) return;
            steps.push({
                title,
                note,
                views: [
                    {
                        type: "custom",
                        frameless: true,
                        render(host) {
                            host.appendChild(renderCollectionSvg({ ops, values: [...values], indexRows: snapRows(), ...extra }));
                        },
                    },
                ],
            });
        };

        push("Initialize empty RandomizedCollection", "Duplicates are allowed; each value maps to a set of slot indices.", {
            opIdx: -1, badgeText: "INIT", badgeTone: "neutral", badgeIcon: null,
            highlightIdx: null, swapFromIdx: null, randomIdx: null, highlightKey: null, highlightTone: "neutral",
            returnVal: "ready", returnTone: "neutral", detailText: "map<int, set<int>>: O(log n) | unordered: avg O(1)",
        });

        ops.forEach((op, opIdx) => {
            if (op.type === "insert") {
                const newIdx = values.length;
                const set = getSet(op.val);
                set.add(newIdx);
                values.push(op.val);
                const isFirst = set.size === 1;
                result.push(isFirst);
                push(`${op.label} -> ${isFirst}`, `Added index ${newIdx} to indexSets[${op.val}] (count = ${set.size}).`, {
                    opIdx, badgeText: isFirst ? "NEW KEY" : "DUPLICATE", badgeTone: isFirst ? "emerald" : "teal", badgeIcon: isFirst ? "check" : "right",
                    highlightIdx: newIdx, swapFromIdx: null, randomIdx: null, highlightKey: op.val, highlightTone: isFirst ? "emerald" : "teal",
                    returnVal: String(isFirst), returnTone: isFirst ? "emerald" : "brass",
                    detailText: `indexSets[${op.val}].size() == ${set.size} -> ${isFirst}`,
                });
            } else if (op.type === "remove") {
                const set = indexSets.get(op.val);
                const exists = !!set?.size;
                result.push(exists);
                if (!exists) {
                    push(`${op.label} -> false`, `indexSets[${op.val}] is empty; nothing removed.`, {
                        opIdx, badgeText: "EMPTY SET", badgeTone: "crimson", badgeIcon: "cross",
                        highlightIdx: null, swapFromIdx: null, randomIdx: null, highlightKey: null, highlightTone: "crimson",
                        returnVal: "false", returnTone: "crimson", detailText: `indexSets[${op.val}].empty() == true`,
                    });
                } else {
                    const sortedIdx = [...set].sort((a, b) => a - b);
                    const removeIdx = sortedIdx[0];
                    const lastIdx = values.length - 1;
                    const backVal = values[lastIdx];

                    push(`${op.label}: swap idx ${lastIdx} -> ${removeIdx}`, `First index of ${op.val} is ${removeIdx}; tail backVal = ${backVal} at ${lastIdx}.`, {
                        opIdx, badgeText: "SWAP BACK", badgeTone: "brass", badgeIcon: "left",
                        highlightIdx: removeIdx, swapFromIdx: lastIdx, randomIdx: null, highlightKey: op.val, highlightTone: "brass",
                        returnVal: "...", returnTone: "brass", detailText: `removeIdx=${removeIdx}, backVal=${backVal}, lastIdx=${lastIdx}`,
                    });

                    set.delete(removeIdx);
                    values[removeIdx] = backVal;
                    const backSet = getSet(backVal);
                    backSet.add(removeIdx);
                    backSet.delete(lastIdx);
                    values.pop();

                    push(`${op.label} -> true`, `Inserted ${removeIdx}, erased ${lastIdx} in indexSets[${backVal}], and popped tail.`, {
                        opIdx, badgeText: "REMOVED", badgeTone: "emerald", badgeIcon: "check",
                        highlightIdx: removeIdx < values.length ? removeIdx : null, swapFromIdx: null, randomIdx: null,
                        highlightKey: backSet.size > 0 ? backVal : null, highlightTone: "teal",
                        returnVal: "true", returnTone: "emerald", detailText: `insert(${removeIdx}); erase(${lastIdx}); pop_back()`,
                    });
                }
            } else {
                if (values.length === 0) {
                    push(`${op.label}: skipped (empty)`, "getRandom() requires at least one element.", {
                        opIdx, badgeText: "EMPTY", badgeTone: "crimson", badgeIcon: "cross",
                        highlightIdx: null, swapFromIdx: null, randomIdx: null, highlightKey: null, highlightTone: "crimson",
                        returnVal: "n/a", returnTone: "crimson", detailText: "values.size() == 0",
                    });
                } else {
                    const rIdx = rng() % values.length;
                    const chosen = values[rIdx];
                    result.push(chosen);
                    const mult = getSet(chosen).size;
                    push(`${op.label} -> ${chosen}`, `Picked values[${rIdx}] = ${chosen}; probability weight is ${mult}/${values.length}.`, {
                        opIdx, badgeText: `RANDOM [${rIdx}]`, badgeTone: "emerald", badgeIcon: "check",
                        highlightIdx: null, swapFromIdx: null, randomIdx: rIdx, highlightKey: chosen, highlightTone: "emerald",
                        returnVal: String(chosen), returnTone: "emerald", detailText: `values[${rIdx}] = ${chosen} (weight ${mult}/${values.length})`,
                    });
                }
            }
        });

        Object.assign(steps[steps.length - 1], { result, computationComplete: true });
        return steps;
    },
};
