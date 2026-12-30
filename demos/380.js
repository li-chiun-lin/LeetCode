/**
 * Interactive obsidian atelier SVG stage for LeetCode #380:
 * Insert Delete GetRandom O(1).
 * Grounded strictly in `0/380. Insert Delete GetRandom O(1).md`:
 *   - Approach 1: vector<int> values + map<int, int> indexMap (swap-with-back remove)
 *   - Approach 2: set<int> elements + reservoir sampling getRandom()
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
    estTextWidth,
    fitFontSize,
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

const STAGE_W = 920;

function makeRng(seed) {
    let s = (Number(seed) | 0) || 42;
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
        throw new Error("Please enter at least one RandomizedSet operation.");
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
    const pool = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    const ops = [];
    const present = new Set();
    const count = 8 + Math.floor(Math.random() * 4);
    for (let i = 0; i < count; i += 1) {
        const r = Math.random();
        if (present.size === 0 || r < 0.48) {
            const v = pool[Math.floor(Math.random() * pool.length)];
            ops.push(`insert(${v})`);
            present.add(v);
        } else if (r < 0.78) {
            const arr = [...present];
            const v = Math.random() < 0.8 ? arr[Math.floor(Math.random() * arr.length)] : pool[Math.floor(Math.random() * pool.length)];
            ops.push(`remove(${v})`);
            present.delete(v);
        } else {
            ops.push("getRandom()");
        }
    }
    if (!ops.includes("getRandom()") && present.size > 0) ops.push("getRandom()");
    return { ops: ops.join("; "), seed: 10 + Math.floor(Math.random() * 90) };
}

function drawOpsStrip(svg, ops, activeIdx, y) {
    drawCard(svg, 32, y, 856, 54);
    const maxW = 816;
    const count = ops.length;
    const gap = 6;
    const pillW = Math.min(104, Math.max(58, Math.floor((maxW - (count - 1) * gap) / Math.max(1, count))));
    const totalW = count * pillW + (count - 1) * gap;
    const x0 = 460 - totalW / 2;
    ops.forEach((op, idx) => {
        const cx = x0 + idx * (pillW + gap) + pillW / 2;
        const isActive = idx === activeIdx;
        const isDone = idx < activeIdx;
        const tone = isActive ? TONES.brass : isDone ? TONES.indigo : TONES.neutral;
        drawPill(svg, cx, y + 27, pillW, 26, op.label, {
            fill: isActive ? tone.fill : isDone ? PALETTE.cardInner : PALETTE.cardInner,
            border: isActive ? tone.border : isDone ? PALETTE.borderStrong : PALETTE.border,
            fg: isActive ? tone.fg : isDone ? PALETTE.textMuted : PALETTE.textSubtle,
            fontFamily: FONT_MONO,
            fontSize: fitFontSize(op.label, pillW - 10, 10, 7.5, true),
            fontWeight: isActive ? 700 : 500,
        });
    });
}

function renderSwapBackSvg(snap) {
    const opsY = 58;
    const arrY = 124;
    const arrH = 148;
    const mapY = 284;
    const mapRows = Math.max(4, Math.min(7, snap.mapEntries.length || 4));
    const mapH = 66 + mapRows * 30;
    const retY = mapY + mapH + 12;
    const totalH = retY + 62 + 22;

    const svg = createAtelierCanvas(STAGE_W, totalH, `RandomizedSet swap-with-back: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "380. RandomizedSet",
        subtitle: "|  values vector + indexMap (swap-with-back)",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    drawOpsStrip(svg, snap.ops, snap.opIdx, opsY);

    // values vector card
    drawCard(svg, 32, arrY, 856, arrH);
    svg.appendChild(svgEl("text", { x: 52, y: arrY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "values"));
    svg.appendChild(svgEl("text", { x: 112, y: arrY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "dominant-baseline": "central" }, `size = ${snap.values.length}`));

    const maxSlots = Math.max(snap.values.length, 1);
    const gap = snap.values.length > 10 ? 6 : 12;
    const tileW = Math.min(82, Math.floor((808 - (maxSlots - 1) * gap) / maxSlots));
    const tileH = 54;
    const totalW = snap.values.length * tileW + Math.max(0, snap.values.length - 1) * gap;
    const startX = 460 - totalW / 2;
    const tileY = arrY + 56;
    const tiles = [];

    if (snap.values.length === 0) {
        svg.appendChild(svgEl("text", { x: 460, y: tileY + 27, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "text-anchor": "middle", "dominant-baseline": "central" }, "empty vector [ ]"));
    } else {
        snap.values.forEach((v, idx) => {
            const x = startX + idx * (tileW + gap);
            const isHi = idx === snap.highlightIdx;
            const isBack = idx === snap.swapFromIdx;
            const isRand = idx === snap.randomIdx;

            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.text;
            let bw = 1.4;

            if (isRand) {
                svg.appendChild(svgEl("rect", { x: x - 4, y: tileY - 4, width: tileW + 8, height: tileH + 8, rx: 12, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4 }));
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 2.2;
            } else if (isHi) {
                const t = TONES[snap.highlightTone] || TONES.brass;
                svg.appendChild(svgEl("rect", { x: x - 3, y: tileY - 3, width: tileW + 6, height: tileH + 6, rx: 11, fill: "none", stroke: t.glow, "stroke-width": 3.5 }));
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

            svg.appendChild(svgEl("rect", { x, y: tileY, width: tileW, height: tileH, rx: 9, fill, stroke: border, "stroke-width": bw }));
            const s = String(v);
            svg.appendChild(svgEl("text", { x: x + tileW / 2, y: tileY + tileH / 2, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(s, tileW - 10, 18, 10, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, s));
            svg.appendChild(svgEl("text", { x: x + tileW / 2, y: tileY + tileH + 15, fill: isHi || isRand ? fg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, `[${idx}]`));
            tiles.push({ x, y: tileY, w: tileW, h: tileH, cx: x + tileW / 2, cy: tileY + tileH / 2 });
        });
    }

    // Swap-with-back curved arrow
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
        drawPill(svg, apex[0], apex[1], 112, 20, `move back=${snap.values[snap.swapFromIdx]}`, {
            fill: PALETTE.tealBg,
            border: PALETTE.teal,
            fg: PALETTE.tealBright,
            fontFamily: FONT_MONO,
            fontSize: 9.5,
            fontWeight: 700,
        });
    }

    // indexMap card
    drawCard(svg, 32, mapY, 856, mapH);
    svg.appendChild(svgEl("text", { x: 52, y: mapY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "indexMap"));
    svg.appendChild(svgEl("text", { x: 132, y: mapY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "dominant-baseline": "central" }, "(value -> index in values, sorted by key)"));
    svg.appendChild(svgEl("text", { x: 180, y: mapY + 42, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10, "font-weight": 700, "text-anchor": "middle", "letter-spacing": "0.06em" }, "VALUE"));
    svg.appendChild(svgEl("text", { x: 460, y: mapY + 42, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10, "font-weight": 700, "text-anchor": "middle", "letter-spacing": "0.06em" }, "INDEX"));
    svg.appendChild(svgEl("text", { x: 740, y: mapY + 42, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10, "font-weight": 700, "text-anchor": "middle", "letter-spacing": "0.06em" }, "STATUS"));

    const visible = snap.mapEntries.slice(0, mapRows);
    for (let i = 0; i < mapRows; i += 1) {
        const sy = mapY + 52 + i * 30;
        const scy = sy + 12;
        const entry = visible[i];
        if (!entry) {
            drawCard(svg, 52, sy, 816, 24, PALETTE.border, 1, PALETTE.cardInner, 6);
            svg.appendChild(svgEl("text", { x: 460, y: scy, fill: PALETTE.borderStrong, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, i === 0 && snap.mapEntries.length === 0 ? "empty map" : "--"));
            continue;
        }
        const isHiKey = snap.highlightKey === entry.key;
        const tone = isHiKey ? (TONES[snap.highlightTone] || TONES.brass) : null;
        drawCard(svg, 52, sy, 816, 24, tone ? tone.border : PALETTE.borderStrong, tone ? 1.6 : 1.1, tone ? tone.fill : PALETTE.cardInner, 6);
        svg.appendChild(svgEl("text", { x: 180, y: scy, fill: tone ? tone.fg : PALETTE.text, "font-family": FONT_MONO, "font-size": 12, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(entry.key)));
        svg.appendChild(svgEl("text", { x: 460, y: scy, fill: tone ? tone.fg : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 12, "text-anchor": "middle", "dominant-baseline": "central" }, `idx = ${entry.idx}`));
        svg.appendChild(svgEl("text", { x: 740, y: scy, fill: tone ? tone.fg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, isHiKey ? snap.keyLabel : "mapped"));
    }

    // Bottom Return Card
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
    svg.appendChild(
        svgEl("text", { x: 868, y: retY + 31, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(snap.detailText, 530, 11.5, 9, true), "text-anchor": "end", "dominant-baseline": "central" }, snap.detailText)
    );

    return svg;
}

function renderSetReservoirSvg(snap) {
    const opsY = 58;
    const setY = 124;
    const setH = 196;
    const resY = 334;
    const resH = 112;
    const retY = 460;
    const totalH = retY + 62 + 22;

    const svg = createAtelierCanvas(STAGE_W, totalH, `RandomizedSet ordered set + reservoir: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "380. RandomizedSet",
        subtitle: "|  set<int> elements + reservoir sampling",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    drawOpsStrip(svg, snap.ops, snap.opIdx, opsY);

    drawCard(svg, 32, setY, 856, setH);
    svg.appendChild(svgEl("text", { x: 52, y: setY + 22, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "elements"));
    svg.appendChild(svgEl("text", { x: 132, y: setY + 22, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "dominant-baseline": "central" }, `(sorted set, size = ${snap.elements.length})`));

    if (snap.elements.length === 0) {
        svg.appendChild(svgEl("text", { x: 460, y: setY + 106, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 13, "text-anchor": "middle", "dominant-baseline": "central" }, "empty set { }"));
    } else {
        const n = snap.elements.length;
        const gap = n > 10 ? 6 : 14;
        const tileW = Math.min(82, Math.floor((792 - (n - 1) * gap) / n));
        const tileH = 56;
        const totalW = n * tileW + (n - 1) * gap;
        const startX = 460 - totalW / 2;
        const ty = setY + 78;

        snap.elements.forEach((val, idx) => {
            const x = startX + idx * (tileW + gap);
            const isCurr = val === snap.currVal;
            const isChosen = val === snap.chosenVal;
            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.text;
            let bw = 1.4;
            if (isChosen && snap.opType === "getRandom") {
                svg.appendChild(svgEl("rect", { x: x - 4, y: ty - 4, width: tileW + 8, height: tileH + 8, rx: 12, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4 }));
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 2.1;
            } else if (isCurr) {
                const t = TONES[snap.highlightTone] || TONES.brass;
                fill = t.fill;
                border = t.border;
                fg = t.fg;
                bw = 2.0;
            }
            svg.appendChild(svgEl("rect", { x, y: ty, width: tileW, height: tileH, rx: 10, fill, stroke: border, "stroke-width": bw }));
            svg.appendChild(svgEl("text", { x: x + tileW / 2, y: ty + tileH / 2, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(String(val), tileW - 10, 18, 10, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(val)));

            if (isCurr && snap.opType === "getRandom") {
                drawPill(svg, x + tileW / 2, ty - 20, Math.min(76, tileW + 10), 19, `c=${snap.count}`, {
                    fill: PALETTE.brassBg,
                    border: PALETTE.brass,
                    fg: PALETTE.brassBright,
                    fontFamily: FONT_MONO,
                    fontSize: 9.5,
                    fontWeight: 700,
                });
            }
            if (isChosen && snap.opType === "getRandom") {
                svg.appendChild(svgEl("text", { x: x + tileW / 2, y: ty + tileH + 16, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": 9.8, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "chosen"));
            }
        });
    }

    // Reservoir state card
    drawCard(svg, 32, resY, 856, resH);
    svg.appendChild(svgEl("text", { x: 52, y: resY + 24, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RESERVOIR SAMPLING STATE"));
    const boxY = resY + 46;
    drawCard(svg, 52, boxY, 240, 48, PALETTE.borderStrong, 1.2, PALETTE.cardInner, 8);
    drawCard(svg, 314, boxY, 260, 48, PALETTE.borderStrong, 1.2, PALETTE.cardInner, 8);
    drawCard(svg, 596, boxY, 272, 48, snap.chosenVal !== null ? PALETTE.emerald : PALETTE.borderStrong, 1.4, snap.chosenVal !== null ? PALETTE.emeraldBg : PALETTE.cardInner, 8);

    svg.appendChild(svgEl("text", { x: 172, y: boxY + 24, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.count !== null ? `count = ${snap.count}` : "count = -"));
    svg.appendChild(svgEl("text", { x: 444, y: boxY + 24, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 13, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.rollText || "rand() % count == 0"));
    svg.appendChild(svgEl("text", { x: 732, y: boxY + 24, fill: snap.chosenVal !== null ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.chosenVal !== null ? `chosen = ${snap.chosenVal}` : "chosen = -"));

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
    });
    svg.appendChild(
        svgEl("text", { x: 868, y: retY + 31, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(snap.detailText, 530, 11.5, 9, true), "text-anchor": "end", "dominant-baseline": "central" }, snap.detailText)
    );

    return svg;
}

function traceSwapBack(input) {
    const ops = parseOps(input?.ops);
    const rng = makeRng(input?.seed ?? 42);
    const steps = [];
    const result = [];
    const values = [];
    const indexMap = new Map();

    const snapMap = () => [...indexMap.entries()].sort((a, b) => a[0] - b[0]).map(([key, idx]) => ({ key, idx }));
    const push = (title, note, extra) => {
        if (steps.length >= 180) return;
        steps.push({
            title,
            note,
            views: [{ type: "custom", frameless: true, render(host) { host.appendChild(renderSwapBackSvg({ ops, values: [...values], mapEntries: snapMap(), ...extra })); } }],
        });
    };

    push("Initialize empty RandomizedSet", "values is empty and indexMap has no keys.", {
        opIdx: -1, badgeText: "INIT", badgeTone: "neutral", badgeIcon: null,
        highlightIdx: null, swapFromIdx: null, randomIdx: null, highlightKey: null, highlightTone: "neutral", keyLabel: "",
        returnVal: "ready", returnTone: "neutral", detailText: "std::map version: O(log n) | unordered_map: avg O(1)",
    });

    ops.forEach((op, opIdx) => {
        if (op.type === "insert") {
            const exists = indexMap.has(op.val);
            result.push(!exists);
            if (exists) {
                const idx = indexMap.get(op.val);
                push(`${op.label} -> false`, `${op.val} already exists at values[${idx}].`, {
                    opIdx, badgeText: "EXISTS", badgeTone: "crimson", badgeIcon: "cross",
                    highlightIdx: idx, swapFromIdx: null, randomIdx: null, highlightKey: op.val, highlightTone: "crimson", keyLabel: "already present",
                    returnVal: "false", returnTone: "crimson", detailText: `indexMap.find(${op.val}) != end(indexMap)`,
                });
            } else {
                const newIdx = values.length;
                indexMap.set(op.val, newIdx);
                values.push(op.val);
                push(`${op.label} -> true`, `Recorded indexMap[${op.val}] = ${newIdx} and pushed ${op.val} to values.`, {
                    opIdx, badgeText: "INSERTED", badgeTone: "teal", badgeIcon: "right",
                    highlightIdx: newIdx, swapFromIdx: null, randomIdx: null, highlightKey: op.val, highlightTone: "teal", keyLabel: "inserted",
                    returnVal: "true", returnTone: "emerald", detailText: `indexMap[${op.val}] = ${newIdx}; values.push_back(${op.val})`,
                });
            }
        } else if (op.type === "remove") {
            const exists = indexMap.has(op.val);
            result.push(exists);
            if (!exists) {
                push(`${op.label} -> false`, `${op.val} is not present in indexMap.`, {
                    opIdx, badgeText: "NOT FOUND", badgeTone: "crimson", badgeIcon: "cross",
                    highlightIdx: null, swapFromIdx: null, randomIdx: null, highlightKey: null, highlightTone: "crimson", keyLabel: "",
                    returnVal: "false", returnTone: "crimson", detailText: `indexMap.find(${op.val}) == end(indexMap)`,
                });
            } else {
                const removeIdx = indexMap.get(op.val);
                const lastIdx = values.length - 1;
                const backVal = values[lastIdx];

                push(`${op.label}: swap with back`, `Copy backVal = ${backVal} from index ${lastIdx} into removeIdx = ${removeIdx}.`, {
                    opIdx, badgeText: "SWAP BACK", badgeTone: "brass", badgeIcon: "left",
                    highlightIdx: removeIdx, swapFromIdx: lastIdx, randomIdx: null, highlightKey: op.val, highlightTone: "brass", keyLabel: "removing",
                    returnVal: "...", returnTone: "brass", detailText: `backVal = values.back() = ${backVal}; removeIdx = ${removeIdx}`,
                });

                indexMap.set(backVal, removeIdx);
                values[removeIdx] = backVal;
                values.pop();
                indexMap.delete(op.val);

                push(`${op.label} -> true`, `Updated indexMap[${backVal}] = ${removeIdx}, popped back, and erased ${op.val}.`, {
                    opIdx, badgeText: "REMOVED", badgeTone: "emerald", badgeIcon: "check",
                    highlightIdx: removeIdx < values.length ? removeIdx : null, swapFromIdx: null, randomIdx: null,
                    highlightKey: op.val === backVal ? null : backVal, highlightTone: "teal", keyLabel: "re-indexed",
                    returnVal: "true", returnTone: "emerald", detailText: `values.pop_back(); indexMap.erase(${op.val})`,
                });
            }
        } else {
            if (values.length === 0) {
                push(`${op.label}: skipped (empty)`, "getRandom() requires at least one element.", {
                    opIdx, badgeText: "EMPTY", badgeTone: "crimson", badgeIcon: "cross",
                    highlightIdx: null, swapFromIdx: null, randomIdx: null, highlightKey: null, highlightTone: "crimson", keyLabel: "",
                    returnVal: "n/a", returnTone: "crimson", detailText: "Precondition violated: values.size() == 0",
                });
            } else {
                const rIdx = rng() % values.length;
                const chosen = values[rIdx];
                result.push(chosen);
                push(`${op.label} -> ${chosen}`, `Picked index ${rIdx} = rand() % ${values.length} uniformly in O(1).`, {
                    opIdx, badgeText: `RANDOM [${rIdx}]`, badgeTone: "emerald", badgeIcon: "check",
                    highlightIdx: null, swapFromIdx: null, randomIdx: rIdx, highlightKey: chosen, highlightTone: "emerald", keyLabel: "selected",
                    returnVal: String(chosen), returnTone: "emerald", detailText: `return values[rand() % ${values.length}] = values[${rIdx}]`,
                });
            }
        }
    });

    Object.assign(steps[steps.length - 1], { result, computationComplete: true });
    return steps;
}

function traceSetReservoir(input) {
    const ops = parseOps(input?.ops);
    const rng = makeRng(input?.seed ?? 42);
    const steps = [];
    const result = [];
    const elements = new Set();

    const sorted = () => [...elements].sort((a, b) => a - b);
    const push = (title, note, extra) => {
        if (steps.length >= 180) return;
        steps.push({
            title,
            note,
            views: [{ type: "custom", frameless: true, render(host) { host.appendChild(renderSetReservoirSvg({ ops, elements: sorted(), ...extra })); } }],
        });
    };

    push("Initialize empty set<int>", "elements starts empty; getRandom() uses single-pass reservoir sampling.", {
        opIdx: -1, opType: "init", badgeText: "INIT", badgeTone: "neutral", badgeIcon: null,
        currVal: null, chosenVal: null, count: null, rollText: "", highlightTone: "neutral",
        returnVal: "ready", returnTone: "neutral", detailText: "O(log n) insert/remove | O(n) getRandom",
    });

    ops.forEach((op, opIdx) => {
        if (op.type === "insert") {
            const exists = elements.has(op.val);
            result.push(!exists);
            if (exists) {
                push(`${op.label} -> false`, `${op.val} is already in elements.`, {
                    opIdx, opType: "insert", badgeText: "EXISTS", badgeTone: "crimson", badgeIcon: "cross",
                    currVal: op.val, chosenVal: null, count: null, rollText: "", highlightTone: "crimson",
                    returnVal: "false", returnTone: "crimson", detailText: `elements.count(${op.val}) == 1`,
                });
            } else {
                elements.add(op.val);
                push(`${op.label} -> true`, `Inserted ${op.val} into ordered set elements.`, {
                    opIdx, opType: "insert", badgeText: "INSERTED", badgeTone: "teal", badgeIcon: "right",
                    currVal: op.val, chosenVal: null, count: null, rollText: "", highlightTone: "teal",
                    returnVal: "true", returnTone: "emerald", detailText: `elements.insert(${op.val})`,
                });
            }
        } else if (op.type === "remove") {
            const exists = elements.has(op.val);
            result.push(exists);
            if (!exists) {
                push(`${op.label} -> false`, `${op.val} not found in elements.`, {
                    opIdx, opType: "remove", badgeText: "NOT FOUND", badgeTone: "crimson", badgeIcon: "cross",
                    currVal: null, chosenVal: null, count: null, rollText: "", highlightTone: "crimson",
                    returnVal: "false", returnTone: "crimson", detailText: `elements.count(${op.val}) == 0`,
                });
            } else {
                elements.delete(op.val);
                push(`${op.label} -> true`, `Erased ${op.val} from ordered set elements.`, {
                    opIdx, opType: "remove", badgeText: "REMOVED", badgeTone: "emerald", badgeIcon: "check",
                    currVal: null, chosenVal: null, count: null, rollText: "", highlightTone: "emerald",
                    returnVal: "true", returnTone: "emerald", detailText: `elements.erase(${op.val})`,
                });
            }
        } else {
            const arr = sorted();
            if (arr.length === 0) {
                push(`${op.label}: skipped (empty)`, "getRandom() requires at least one element.", {
                    opIdx, opType: "getRandom", badgeText: "EMPTY", badgeTone: "crimson", badgeIcon: "cross",
                    currVal: null, chosenVal: null, count: null, rollText: "", highlightTone: "crimson",
                    returnVal: "n/a", returnTone: "crimson", detailText: "elements.empty() == true",
                });
                return;
            }
            let chosen = 0;
            let count = 1;
            for (const val of arr) {
                const mod = rng() % count;
                const hit = mod === 0;
                if (hit) chosen = val;
                push(`${op.label}: visit ${val} (count = ${count})`, `rand() % ${count} = ${mod} -> ${hit ? `replace chosen = ${val}` : `keep chosen = ${chosen}`}.`, {
                    opIdx, opType: "getRandom", badgeText: hit ? "REPLACE" : "KEEP", badgeTone: hit ? "emerald" : "brass", badgeIcon: hit ? "check" : null,
                    currVal: val, chosenVal: chosen, count, rollText: `rand() % ${count} = ${mod}`, highlightTone: hit ? "emerald" : "brass",
                    returnVal: "...", returnTone: "brass", detailText: `p = 1/${count} (${hit ? "hit" : "miss"})`,
                });
                count += 1;
            }
            result.push(chosen);
            push(`${op.label} -> ${chosen}`, `Finished traversing all ${arr.length} elements; returning chosen = ${chosen}.`, {
                opIdx, opType: "getRandom", badgeText: "SELECTED", badgeTone: "emerald", badgeIcon: "check",
                currVal: null, chosenVal: chosen, count: arr.length, rollText: `final p = 1/${arr.length}`, highlightTone: "emerald",
                returnVal: String(chosen), returnTone: "emerald", detailText: `return chosen = ${chosen}`,
            });
        }
    });

    Object.assign(steps[steps.length - 1], { result, computationComplete: true });
    return steps;
}

export default {
    id: 380,
    title: "380. Insert Delete GetRandom O(1)",
    subtitle: "Compare swap-with-back vector indexing against ordered-set reservoir sampling.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { ops: "insert(1); remove(2); insert(2); getRandom(); remove(1); insert(2); getRandom()", seed: 42 } },
        { name: "Swap With Back", input: { ops: "insert(10); insert(20); insert(30); insert(40); remove(20); getRandom()", seed: 17 } },
        { name: "Remove Last Self", input: { ops: "insert(5); insert(9); remove(9); insert(9); getRandom()", seed: 7 } },
        { name: "Duplicate Rejection", input: { ops: "insert(4); insert(4); remove(8); insert(7); remove(4); getRandom()", seed: 23 } },
    ],
    fields: [
        {
            key: "ops",
            label: "Operations (semicolon-separated: insert(v), remove(v), getRandom())",
            type: "text",
            placeholder: "insert(1); remove(2); insert(2); getRandom(); remove(1); insert(2); getRandom()",
        },
        {
            key: "seed",
            label: "Random seed (for reproducible getRandom draws)",
            type: "number",
            placeholder: "42",
        },
    ],
    randomInput,
    approaches: [
        {
            name: "Approach 1: Vector + Swap-with-Back",
            subtitle: "Store values in `values` and indices in `indexMap` so `remove` swaps the tail into the gap.",
            code: [
                "bool insert(int val) {",
                "    if (indexMap.find(val) != end(indexMap))",
                "        return false;",
                "    indexMap[val] = values.size();",
                "    values.push_back(val);",
                "    return true;",
                "}",
                "bool remove(int val) {",
                "    if (indexMap.find(val) == end(indexMap))",
                "        return false;",
                "    int backVal = values.back();",
                "    int removeIdx = indexMap[val];",
                "    indexMap[backVal] = removeIdx;",
                "    values[removeIdx] = backVal;",
                "    values.pop_back();",
                "    indexMap.erase(val);",
                "    return true;",
                "}",
                "int getRandom() {",
                "    return values[rand() % values.size()];",
                "}",
            ],
            trace: traceSwapBack,
        },
        {
            name: "Approach 2: Set + Reservoir Sampling",
            subtitle: "Maintain `set<int> elements` and sample uniformly during a single pass in `getRandom()`.",
            code: [
                "bool insert(int val) {",
                "    if (elements.count(val)) return false;",
                "    elements.insert(val);",
                "    return true;",
                "}",
                "bool remove(int val) {",
                "    if (elements.count(val) == 0) return false;",
                "    elements.erase(val);",
                "    return true;",
                "}",
                "int getRandom() {",
                "    int chosen = 0, count = 1;",
                "    for (int val : elements)",
                "        if (rand() % count++ == 0)",
                "            chosen = val;",
                "    return chosen;",
                "}",
            ],
            trace: traceSetReservoir,
        },
    ],
};
