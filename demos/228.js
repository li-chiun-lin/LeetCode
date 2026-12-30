/**
 * Bespoke obsidian atelier SVG visualization for LeetCode #228: Summary Ranges.
 * Grounded strictly in `0/228. Summary Ranges.md`:
 *   - vector<string> ranges;
 *   - if (nums.size() == 0) return ranges;
 *   - int start = 0, end = 0;
 *   - if (nums.size() == 1) { ranges.push_back(to_string(nums[start])); return ranges; }
 *   - loop i = 1..n-1: extend end if nums[i] == nums[i-1] + 1, else flush [start, end] & reset.
 *   - flush final [start, end] and return ranges.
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

function validateSortedUnique(raw) {
    if (!Array.isArray(raw)) throw new Error("nums must be an array of integers.");
    if (raw.length > 24) throw new Error("Please enter at most 24 elements in nums.");
    for (let i = 0; i < raw.length; i += 1) {
        if (!Number.isInteger(raw[i])) throw new Error("All elements in nums must be integers.");
        if (i > 0 && raw[i] <= raw[i - 1]) {
            throw new Error("nums must be strictly increasing (sorted and unique).");
        }
    }
    return raw;
}

function fmtRange(nums, start, end) {
    return start === end ? String(nums[start]) : `${nums[start]}->${nums[end]}`;
}

function renderSummaryRangesSvg(snap) {
    const W = 920;
    const nums = snap.nums;
    const n = nums.length;
    const twoRows = n > 12;
    const perRow = twoRows ? Math.ceil(n / 2) : Math.max(1, n);
    const gap = twoRows ? 8 : n <= 7 ? 20 : 10;
    const tileW = n === 0 ? 0 : Math.min(82, Math.max(38, Math.floor((808 - (perRow - 1) * gap) / perRow)));
    const tileH = twoRows ? 46 : 54;
    const rowGap = 50;

    const arrCardY = 60;
    const arrCardH = n === 0 ? 150 : twoRows ? 248 : 186;
    const midY = arrCardY + arrCardH + 14;
    const midH = 112;
    const botY = midY + midH + 14;
    const botH = 92;
    const totalH = botY + botH + 20;

    const svg = createAtelierCanvas(W, totalH, `Summary Ranges state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "228. Summary Ranges",
        subtitle: `|  Single-pass consecutive interval scan`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width: W,
    });

    // 1. Array Card
    drawCard(svg, 32, arrCardY, W - 64, arrCardH);
    svg.appendChild(svgEl("text", { x: 52, y: arrCardY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "nums"));
    svg.appendChild(svgEl("text", { x: 100, y: arrCardY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" }, `(n = ${n})`));

    if (n === 0) {
        drawCard(svg, 350, arrCardY + 62, 220, 56, PALETTE.borderStrong, 1.3, PALETTE.cardInner, 10);
        svg.appendChild(svgEl("text", { x: 460, y: arrCardY + 90, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "nums = [ ]  (empty)"));
    } else {
        const tiles = [];
        for (let idx = 0; idx < n; idx += 1) {
            const row = twoRows && idx >= perRow ? 1 : 0;
            const rowStart = row * perRow;
            const rowCount = Math.min(perRow, n - rowStart);
            const totalRowW = rowCount * tileW + (rowCount - 1) * gap;
            const startX = (W - totalRowW) / 2;
            const local = idx - rowStart;
            const x = startX + local * (tileW + gap);
            const y = arrCardY + 64 + row * (tileH + rowGap);
            tiles.push({ x, y, w: tileW, h: tileH, cx: x + tileW / 2, cy: y + tileH / 2, row });
        }

        // Draw connectors between adjacent elements
        for (let idx = 1; idx < n; idx += 1) {
            const a = tiles[idx - 1];
            const b = tiles[idx];
            if (a.row !== b.row) continue;
            const isConsec = nums[idx] === nums[idx - 1] + 1;
            const activeCheck = snap.activeIdx === idx;
            const lineColor = activeCheck ? (isConsec ? PALETTE.emerald : PALETTE.crimson) : isConsec ? PALETTE.teal : PALETTE.border;
            svg.appendChild(
                svgEl("line", {
                    x1: a.x + a.w + 2,
                    y1: a.cy,
                    x2: b.x - 2,
                    y2: b.cy,
                    stroke: lineColor,
                    "stroke-width": activeCheck ? 2.6 : 1.6,
                    "stroke-dasharray": isConsec ? null : "3 3",
                })
            );
            if (activeCheck) {
                const badgeLbl = isConsec ? "+1" : "gap";
                drawPill(svg, (a.x + a.w + b.x) / 2, a.cy - 20, 34, 16, badgeLbl, {
                    fill: isConsec ? PALETTE.emeraldBg : PALETTE.crimsonBg,
                    border: isConsec ? PALETTE.emerald : PALETTE.crimson,
                    fg: isConsec ? PALETTE.emerald : PALETTE.crimsonBright,
                    fontFamily: FONT_MONO,
                    fontSize: 9,
                });
            }
        }

        // Draw active range bracket under [start..end]
        if (snap.start !== null && snap.end !== null) {
            for (let r = 0; r < (twoRows ? 2 : 1); r += 1) {
                const segStart = Math.max(snap.start, r * perRow);
                const segEnd = Math.min(snap.end, r * perRow + perRow - 1);
                if (segStart > segEnd) continue;
                const ta = tiles[segStart];
                const tb = tiles[segEnd];
                const by = ta.y + ta.h + 22;
                const bColor = snap.badgeTone === "emerald" ? PALETTE.emerald : snap.badgeTone === "crimson" ? PALETTE.brass : PALETTE.teal;
                const d = `M ${ta.x + 4} ${by - 6} L ${ta.x + 4} ${by} L ${tb.x + tb.w - 4} ${by} L ${tb.x + tb.w - 4} ${by - 6}`;
                svg.appendChild(svgEl("path", { d, fill: "none", stroke: bColor, "stroke-width": 2.2, "stroke-linecap": "round" }));
                if (segStart === snap.start) {
                    const rngLbl = `[${nums[snap.start]}..${nums[snap.end]}]`;
                    svg.appendChild(
                        svgEl("text", { x: (ta.x + tb.x + tb.w) / 2, y: by + 11, fill: bColor, "font-family": FONT_MONO, "font-size": 9.8, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, rngLbl)
                    );
                }
            }
        }

        // Draw tiles
        for (let idx = 0; idx < n; idx += 1) {
            const tile = tiles[idx];
            const inRange = snap.start !== null && snap.end !== null && idx >= snap.start && idx <= snap.end;
            const isActive = snap.activeIdx === idx;
            const isFlushed = snap.flushedUntil !== null && idx <= snap.flushedUntil;

            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.text;
            let bw = 1.3;

            if (isActive) {
                const t = TONES[snap.activeTone] || TONES.brass;
                svg.appendChild(svgEl("rect", { x: tile.x - 3, y: tile.y - 3, width: tile.w + 6, height: tile.h + 6, rx: 11, fill: "none", stroke: t.glow, "stroke-width": 3.5 }));
                fill = t.fill;
                border = t.border;
                fg = t.fg;
                bw = 2.1;
            } else if (inRange) {
                fill = PALETTE.tealBg;
                border = PALETTE.teal;
                fg = PALETTE.tealBright;
                bw = 1.7;
            } else if (isFlushed) {
                fill = PALETTE.indigoBg;
                border = PALETTE.borderStrong;
                fg = PALETTE.textMuted;
            }

            svg.appendChild(svgEl("rect", { x: tile.x, y: tile.y, width: tile.w, height: tile.h, rx: 8, fill, stroke: border, "stroke-width": bw }));
            const valStr = String(nums[idx]);
            svg.appendChild(
                svgEl("text", { x: tile.cx, y: tile.cy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(valStr, tile.w - 10, twoRows ? 14 : 18, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, valStr)
            );
            svg.appendChild(
                svgEl("text", { x: tile.cx, y: tile.y + tile.h + 11, fill: isActive ? border : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9, "text-anchor": "middle", "dominant-baseline": "central" }, `${idx}`)
            );

            // Top pointer pills (merge labels cleanly if pointers coincide)
            const tags = [];
            if (snap.start === idx) tags.push("s");
            if (snap.end === idx) tags.push("e");
            if (snap.activeIdx === idx) tags.push("i");
            if (tags.length > 0) {
                const lbl = tags.join(",");
                const pTone = tags.includes("i") ? TONES[snap.activeTone] || TONES.brass : TONES.teal;
                drawPill(svg, tile.cx, tile.y - 20, Math.max(30, lbl.length * 9 + 14), 17, lbl, {
                    fill: pTone.fill,
                    border: pTone.border,
                    fg: pTone.fg,
                    fontFamily: FONT_MONO,
                    fontSize: 9.5,
                });
                drawVectorIcon(svg, tile.cx, tile.y - 7, "down", pTone.border, 0.65);
            }
        }
    }

    // 2. Active Check Card
    const checkTone = TONES[snap.checkTone] || TONES.neutral;
    drawCard(svg, 32, midY, W - 64, midH, snap.checkTone ? checkTone.border : PALETTE.border, snap.checkTone ? 1.6 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "ACTIVE CONDITION & RANGE BOUNDS"));

    drawCard(svg, 52, midY + 40, 210, 50, PALETTE.border, 1.2, PALETTE.cardInner, 9);
    const boundsStr = snap.start !== null ? `start = ${snap.start}, end = ${snap.end}` : "start = -, end = -";
    svg.appendChild(svgEl("text", { x: 157, y: midY + 65, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 13, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, boundsStr));

    drawCard(svg, 278, midY + 40, 426, 50, checkTone.border, 1.3, checkTone.fill, 9);
    svg.appendChild(svgEl("text", { x: 491, y: midY + 65, fill: checkTone.fg, "font-family": FONT_MONO, "font-size": fitFontSize(snap.checkText, 398, 13.5, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.checkText));

    drawPill(svg, 796, midY + 65, 148, 36, snap.decisionText, {
        fill: checkTone.fill,
        border: checkTone.border,
        fg: checkTone.fg,
        fontFamily: FONT_UI,
        fontSize: 11,
        fontWeight: 700,
        icon: snap.decisionIcon || null,
    });

    // 3. Output Ranges Card
    const isDone = snap.badgeTone === "emerald";
    drawCard(svg, 32, botY, W - 64, botH, isDone ? PALETTE.emerald : PALETTE.border, isDone ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: botY + 22, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "ranges"));
    drawPill(svg, W - 82, botY + 22, 82, 20, `count = ${snap.ranges.length}`, {
        fill: PALETTE.cardInner,
        border: isDone ? PALETTE.emerald : PALETTE.borderStrong,
        fg: isDone ? PALETTE.emerald : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10,
    });

    if (snap.ranges.length === 0) {
        svg.appendChild(svgEl("text", { x: 52, y: botY + 58, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "dominant-baseline": "central" }, "[ ]   (no ranges flushed yet)"));
    } else {
        let px = 52;
        const py = botY + 58;
        const maxX = W - 52;
        for (let i = 0; i < snap.ranges.length; i += 1) {
            const label = `"${snap.ranges[i]}"`;
            const pw = Math.max(58, Math.ceil(estTextWidth(label, 12, true) + 22));
            if (px + pw > maxX) {
                svg.appendChild(svgEl("text", { x: px + 14, y: py, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "dominant-baseline": "central" }, `+${snap.ranges.length - i}`));
                break;
            }
            const isNewest = snap.justPushed && i === snap.ranges.length - 1;
            drawPill(svg, px + pw / 2, py, pw, 28, label, {
                fill: isDone ? PALETTE.emeraldBg : isNewest ? PALETTE.brassBg : PALETTE.tealBg,
                border: isDone ? PALETTE.emerald : isNewest ? PALETTE.brass : PALETTE.teal,
                fg: isDone ? PALETTE.emerald : isNewest ? PALETTE.brassBright : PALETTE.tealBright,
                fontFamily: FONT_MONO,
                fontSize: 12,
                fontWeight: 700,
            });
            px += pw + 10;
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
                    host.appendChild(renderSummaryRangesSvg(snap));
                },
            },
        ],
    };
}

function randomInput() {
    const n = 5 + Math.floor(Math.random() * 6);
    let cur = Math.floor(Math.random() * 7) - 3;
    const nums = [cur];
    for (let i = 1; i < n; i += 1) {
        cur += Math.random() < 0.62 ? 1 : 2 + Math.floor(Math.random() * 3);
        nums.push(cur);
    }
    return { nums };
}

export default {
    id: 228,
    title: "228. Summary Ranges",
    subtitle: "Track consecutive bounds `[start, end]`, extending on `nums[i] == nums[i - 1] + 1` and flushing on every gap.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { nums: [0, 1, 2, 4, 5, 7] } },
        { name: "Example 2", input: { nums: [0, 2, 3, 4, 6, 8, 9] } },
        { name: "Single Element", input: { nums: [42] } },
        { name: "Empty Array", input: { nums: [] } },
    ],
    fields: [
        {
            key: "nums",
            label: "nums (sorted unique integers)",
            type: "array",
            placeholder: "0, 1, 2, 4, 5, 7",
        },
    ],
    code: [
        "vector<string> ranges;",
        "if (nums.size() == 0) return ranges;",
        "",
        "int start = 0, end = 0;",
        "if (nums.size() == 1) {",
        "    ranges.push_back(to_string(nums[start]));",
        "    return ranges;",
        "}",
        "",
        "for (int i = 1; i < nums.size(); ++i) {",
        "    if (nums[i] == nums[i - 1] + 1) {",
        "        end = i;",
        "    } else {",
        "        ranges.push_back(start == end ? to_string(nums[start])",
        "            : to_string(nums[start]) + \"->\" + to_string(nums[end]));",
        "        start = i; end = i;",
        "    }",
        "}",
        "ranges.push_back(start == end ? to_string(nums[start])",
        "    : to_string(nums[start]) + \"->\" + to_string(nums[end]));",
        "return ranges;",
    ],
    randomInput,
    trace(input) {
        const nums = validateSortedUnique(input?.nums ?? []);
        const ranges = [];
        const steps = [];

        if (nums.length === 0) {
            steps.push(
                makeStep("Empty input: return {}", "nums.size() == 0, so return an empty vector immediately.", {
                    nums,
                    start: null,
                    end: null,
                    activeIdx: null,
                    activeTone: "neutral",
                    flushedUntil: null,
                    ranges: [],
                    justPushed: false,
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    checkText: "nums.size() == 0 -> return {}",
                    checkTone: "emerald",
                    decisionText: "EMPTY",
                    decisionIcon: "check",
                })
            );
            Object.assign(steps.at(-1), { result: ranges, computationComplete: true });
            return steps;
        }

        let start = 0;
        let end = 0;

        if (nums.length === 1) {
            const label = fmtRange(nums, start, end);
            ranges.push(label);
            steps.push(
                makeStep(`Single element: return {"${label}"}`, "nums.size() == 1, push nums[0] directly and return.", {
                    nums,
                    start: 0,
                    end: 0,
                    activeIdx: null,
                    activeTone: "emerald",
                    flushedUntil: 0,
                    ranges: [...ranges],
                    justPushed: true,
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    checkText: `nums.size() == 1 -> push "${label}"`,
                    checkTone: "emerald",
                    decisionText: "RETURN",
                    decisionIcon: "check",
                })
            );
            Object.assign(steps.at(-1), { result: ranges, computationComplete: true });
            return steps;
        }

        steps.push(
            makeStep("Initialize start = 0, end = 0", `Start the first range at nums[0] = ${nums[0]}.`, {
                nums,
                start,
                end,
                activeIdx: null,
                activeTone: "teal",
                flushedUntil: null,
                ranges: [],
                justPushed: false,
                badgeText: "INIT",
                badgeTone: "neutral",
                badgeIcon: null,
                checkText: `Initial range: [${nums[0]}..${nums[0]}]`,
                checkTone: "neutral",
                decisionText: "READY",
            })
        );

        let flushedUntil = null;
        for (let i = 1; i < nums.length; i += 1) {
            if (nums[i] === nums[i - 1] + 1) {
                end = i;
                steps.push(
                    makeStep(
                        `i = ${i}: extend range to ${nums[end]}`,
                        `nums[${i}] (${nums[i]}) == nums[${i - 1}] + 1 (${nums[i - 1] + 1}), so end = ${i}.`,
                        {
                            nums,
                            start,
                            end,
                            activeIdx: i,
                            activeTone: "teal",
                            flushedUntil,
                            ranges: [...ranges],
                            justPushed: false,
                            badgeText: "EXTEND",
                            badgeTone: "teal",
                            badgeIcon: "right",
                            checkText: `${nums[i]} == ${nums[i - 1]} + 1  (true)`,
                            checkTone: "teal",
                            decisionText: "EXTEND end",
                            decisionIcon: "right",
                        }
                    )
                );
            } else {
                const label = fmtRange(nums, start, end);
                ranges.push(label);
                flushedUntil = end;
                const oldStart = start;
                const oldEnd = end;
                start = i;
                end = i;
                steps.push(
                    makeStep(
                        `i = ${i}: gap detected, flush "${label}"`,
                        `nums[${i}] (${nums[i]}) != ${nums[i - 1]} + 1. Flush [${nums[oldStart]}..${nums[oldEnd]}] as "${label}" and restart at i = ${i}.`,
                        {
                            nums,
                            start,
                            end,
                            activeIdx: i,
                            activeTone: "brass",
                            flushedUntil,
                            ranges: [...ranges],
                            justPushed: true,
                            badgeText: "FLUSH",
                            badgeTone: "brass",
                            badgeIcon: "cross",
                            checkText: `${nums[i]} != ${nums[i - 1]} + 1  -> push "${label}"`,
                            checkTone: "brass",
                            decisionText: "FLUSH & RESET",
                        }
                    )
                );
            }
        }

        const finalLabel = fmtRange(nums, start, end);
        ranges.push(finalLabel);
        steps.push(
            makeStep(
                `Flush final range "${finalLabel}" and return`,
                `Loop ended; push remaining [${nums[start]}..${nums[end]}] as "${finalLabel}".`,
                {
                    nums,
                    start,
                    end,
                    activeIdx: null,
                    activeTone: "emerald",
                    flushedUntil: nums.length - 1,
                    ranges: [...ranges],
                    justPushed: true,
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    checkText: `Final range -> push "${finalLabel}"`,
                    checkTone: "emerald",
                    decisionText: "COMPLETE",
                    decisionIcon: "check",
                }
            )
        );

        Object.assign(steps.at(-1), { result: ranges, computationComplete: true });
        return steps;
    },
};
