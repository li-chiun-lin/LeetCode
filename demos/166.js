/**
 * Interactive obsidian atelier SVG visualization for LeetCode #166:
 * Fraction to Recurring Decimal.
 * Grounded strictly in `0/166. Fraction to Recurring Decimal.md`:
 *   - if (numerator == 0) return "0";
 *   - if ((numerator < 0) ^ (denominator < 0)) result += '-';
 *   - dividend / divisor, remainder = dividend % divisor; if (remainder == 0) return result;
 *   - result += '.'; map<long long, int> remainderIndex;
 *   - while (remainder != 0) { if (remainderIndex[remainder]) { insert '('; += ')'; break; } ... }
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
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

function randInt(lo, hi) {
    return lo + Math.floor(Math.random() * (hi - lo + 1));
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
                    host.appendChild(renderFractionSvg(snap));
                },
            },
        ],
    };
}

function selectRemainderWindow(entries, focusRem) {
    const MAX_ROWS = 6;
    if (entries.length <= MAX_ROWS) {
        return { rows: entries.map((e) => ({ kind: "entry", ...e })), slots: Math.max(4, entries.length) };
    }
    const fIdx = focusRem === null ? -1 : entries.findIndex((e) => e.rem === focusRem);
    let start = Math.max(0, entries.length - (MAX_ROWS - 1));
    if (fIdx !== -1 && fIdx < start) {
        start = Math.max(0, fIdx - 2);
    }
    const end = Math.min(entries.length, start + (MAX_ROWS - 1));
    const rows = [];
    if (start > 0) rows.push({ kind: "ellipsis", text: `... ${start} earlier ...` });
    entries.slice(start, end).forEach((e) => rows.push({ kind: "entry", ...e }));
    if (end < entries.length) rows.push({ kind: "ellipsis", text: `... ${entries.length - end} later ...` });
    return { rows, slots: MAX_ROWS };
}

function renderFractionSvg(snap) {
    const { numerator, denominator, resultStr, cycleStart, cycleEnd, mapEntries, focusRem, hitRem, insertRem, divEq, done, truncated } = snap;
    const width = 920;
    const resY = 60;
    const resH = 126;

    const win = selectRemainderWindow(mapEntries, focusRem);
    const slotH = 26;
    const slotGap = 5;
    const midY = resY + resH + 14;
    const midH = Math.max(182, 52 + win.slots * (slotH + slotGap) + 12);
    const retY = midY + midH + 12;
    const totalH = retY + 66 + 22;

    const svg = createAtelierCanvas(width, totalH, `Fraction to Recurring Decimal: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "166. Fraction to Recurring Decimal",
        subtitle: `|  ${numerator} / ${denominator}  |  Remainder cycle detection`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Top Card: result string tiles with 0-based indices
    drawCard(svg, 32, resY, 856, resH, cycleStart !== null ? PALETTE.emerald : PALETTE.border, cycleStart !== null ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: resY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RESULT STRING BUILDER (0-based indices)"));
    svg.appendChild(svgEl("text", { x: 868, y: resY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" }, `result.size() = ${resultStr.length}`));

    const chars = [...resultStr];
    const maxShow = 22;
    let displayChars = chars.map((ch, i) => ({ ch, idx: i }));
    let ellipsis = false;
    if (displayChars.length > maxShow) {
        ellipsis = true;
        displayChars = [...displayChars.slice(0, 6), { ch: "...", idx: -1 }, ...displayChars.slice(-(maxShow - 7))];
    }

    const tileW = Math.min(34, Math.floor((812 - Math.max(0, displayChars.length - 1) * 4) / Math.max(1, displayChars.length)));
    const tileH = 38;
    const gap = 4;
    const totalW = displayChars.length * tileW + Math.max(0, displayChars.length - 1) * gap;
    const startX = (width - totalW) / 2;
    const tileY = resY + 52;

    let openIdxPos = null;
    let closeIdxPos = null;

    displayChars.forEach((item, k) => {
        const x = startX + k * (tileW + gap);
        const cx = x + tileW / 2;
        if (item.idx === -1) {
            svg.appendChild(svgEl("text", { x: cx, y: tileY + tileH / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "text-anchor": "middle", "dominant-baseline": "central" }, "..."));
            return;
        }
        const isParen = item.ch === "(" || item.ch === ")";
        const isDot = item.ch === ".";
        const isSign = item.ch === "-" && item.idx === 0;
        const inCycle = cycleStart !== null && cycleEnd !== null && item.idx >= cycleStart && item.idx <= cycleEnd;

        if (item.ch === "(") openIdxPos = [cx, tileY];
        if (item.ch === ")") closeIdxPos = [cx, tileY];

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.3;

        if (inCycle || isParen) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 1.9;
        } else if (isSign) {
            fill = PALETTE.crimsonBg;
            border = PALETTE.crimson;
            fg = PALETTE.crimsonBright;
        } else if (isDot) {
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
        } else if (snap.highlightIdx === item.idx) {
            fill = PALETTE.tealBg;
            border = PALETTE.tealBright;
            fg = PALETTE.tealBright;
            bw = 2.0;
        }

        svg.appendChild(svgEl("rect", { x, y: tileY, width: tileW, height: tileH, rx: 6, fill, stroke: border, "stroke-width": bw }));
        svg.appendChild(svgEl("text", { x: cx, y: tileY + tileH / 2, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(item.ch, tileW - 4, 15, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, item.ch));
        svg.appendChild(svgEl("text", { x: cx, y: tileY + tileH + 14, fill: inCycle ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9, "text-anchor": "middle", "dominant-baseline": "central" }, String(item.idx)));
    });

    if (openIdxPos && closeIdxPos && !ellipsis) {
        const midX = (openIdxPos[0] + closeIdxPos[0]) / 2;
        const p0 = [openIdxPos[0], openIdxPos[1] - 2];
        const p2 = [closeIdxPos[0], closeIdxPos[1] - 2];
        const p1 = [midX, resY + 26];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.emerald, "stroke-width": 2, "stroke-linecap": "round" }));
        drawPill(svg, midX, resY + 34, 88, 17, "repeats", { fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 9.2 });
    }

    // Middle Left Card: Long Division
    drawCard(svg, 32, midY, 412, midH, hitRem !== null ? PALETTE.emerald : PALETTE.border, hitRem !== null ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "LONG DIVISION STEP"));

    drawCard(svg, 50, midY + 40, 376, 36, PALETTE.border, 1.2, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: 238, y: midY + 58, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(snap.setupLine, 356, 12, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.setupLine));

    const eqBoxY = midY + 86;
    const eqBoxH = 44;
    const eqRight = 426;
    drawCard(svg, 50, eqBoxY, eqRight - 50, eqBoxH, hitRem !== null ? PALETTE.emerald : insertRem !== null ? PALETTE.teal : PALETTE.border, 1.5, hitRem !== null ? PALETTE.emeraldBg : insertRem !== null ? PALETTE.tealBg : PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: 238, y: eqBoxY + eqBoxH / 2, fill: hitRem !== null ? PALETTE.emerald : insertRem !== null ? PALETTE.tealBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(divEq, 356, 12, 8.8, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, divEq));

    svg.appendChild(svgEl("text", { x: 52, y: midY + midH - 22, fill: snap.actionColor, "font-family": FONT_MONO, "font-size": fitFontSize(snap.actionText, 372, 11, 8.5, true), "dominant-baseline": "central" }, snap.actionText));

    // Middle Right Card: remainderIndex map
    drawCard(svg, 480, midY, 408, midH, hitRem !== null ? PALETTE.emerald : PALETTE.border, hitRem !== null ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 498, y: midY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 13.5, "font-weight": 700, "dominant-baseline": "central" }, "remainderIndex"));
    drawPill(svg, 830, midY + 20, 78, 20, `size = ${mapEntries.length}`, { fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 10 });

    const colHdrY = midY + 42;
    svg.appendChild(svgEl("text", { x: 544, y: colHdrY, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.8, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "REMAINDER"));
    svg.appendChild(svgEl("text", { x: 668, y: colHdrY, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.8, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "INDEX"));
    svg.appendChild(svgEl("text", { x: 798, y: colHdrY, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.8, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "STATE"));

    const slotX = 498;
    const slotW = 372;
    const slotY0 = midY + 54;
    let beamTargetY = null;

    for (let s = 0; s < win.slots; s += 1) {
        const sy = slotY0 + s * (slotH + slotGap);
        const scy = sy + slotH / 2;
        if (s < win.rows.length) {
            const row = win.rows[s];
            if (row.kind === "ellipsis") {
                svg.appendChild(svgEl("rect", { x: slotX, y: sy, width: slotW, height: slotH, rx: 6, fill: PALETTE.cardInner, stroke: PALETTE.border, "stroke-width": 1, "stroke-dasharray": "4 3" }));
                svg.appendChild(svgEl("text", { x: slotX + slotW / 2, y: scy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, row.text));
                continue;
            }
            const isHit = hitRem !== null && row.rem === hitRem;
            const isIns = insertRem !== null && row.rem === insertRem;
            if (isHit || isIns) beamTargetY = scy;
            drawCard(svg, slotX, sy, slotW, slotH, isHit ? PALETTE.emerald : isIns ? PALETTE.teal : PALETTE.borderStrong, isHit ? 1.8 : 1.2, isHit ? PALETTE.emeraldBg : isIns ? PALETTE.tealBg : PALETTE.cardInner, 6);
            svg.appendChild(svgEl("text", { x: 544, y: scy, fill: isHit ? PALETTE.emerald : isIns ? PALETTE.tealBright : PALETTE.text, "font-family": FONT_MONO, "font-size": 12, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(row.rem)));
            svg.appendChild(svgEl("text", { x: 668, y: scy, fill: isHit ? PALETTE.emerald : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" }, `idx = ${row.idx}`));
            svg.appendChild(svgEl("text", { x: 798, y: scy, fill: isHit ? PALETTE.emerald : isIns ? PALETTE.tealBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, isHit ? "CYCLE HIT" : isIns ? "RECORDED" : "stored"));
        } else {
            drawCard(svg, slotX, sy, slotW, slotH, PALETTE.border, 1, PALETTE.cardInner, 6);
            svg.appendChild(svgEl("text", { x: slotX + slotW / 2, y: scy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, mapEntries.length === 0 && s === 0 ? "empty map" : "--"));
        }
    }

    // Beam connecting division card to matching remainder row
    if (beamTargetY !== null && (hitRem !== null || insertRem !== null)) {
        const p0 = [eqRight + 2, eqBoxY + eqBoxH / 2];
        const p2 = [slotX - 4, beamTargetY];
        const p1 = [462, (p0[1] + p2[1]) / 2];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        const col = hitRem !== null ? PALETTE.emerald : PALETTE.tealBright;
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: col, "stroke-width": hitRem !== null ? 2.6 : 1.9, "stroke-dasharray": hitRem !== null ? null : "5 4", "stroke-linecap": "round" }));
        drawArrowhead(svg, quadBezierPoint(p0, p1, p2, 0.86), p2, col, 8.5, 4.5);
    }

    // Bottom Return Card
    const retCy = retY + 33;
    drawCard(svg, 32, retY, 856, 66, done ? PALETTE.emerald : PALETTE.border, done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 118, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "dominant-baseline": "central" }, `fractionToDecimal(${numerator}, ${denominator})`));

    const retShow = resultStr.length > 18 ? `"${resultStr.slice(0, 16)}..."` : `"${resultStr}"`;
    const pillW = Math.max(120, Math.min(280, Math.ceil(estTextWidth(retShow, 14, true) + 48)));
    drawPill(svg, 480, retCy, pillW, 36, retShow, {
        fill: done ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: done ? PALETTE.emerald : PALETTE.borderStrong,
        fg: done ? PALETTE.emerald : PALETTE.textSubtle,
        icon: done ? "check" : null,
        fontFamily: FONT_MONO,
        fontSize: 14,
        strokeWidth: 1.6,
    });
    const noteRight = truncated ? "capped at 40 decimal digits" : snap.returnRight;
    svg.appendChild(svgEl("text", { x: 868, y: retCy, fill: done ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(noteRight, 235, 11, 8.5, true), "text-anchor": "end", "dominant-baseline": "central" }, noteRight));

    return svg;
}

export default {
    id: 166,
    title: "166. Fraction to Recurring Decimal — Remainder Map",
    subtitle: "Tracks each seen `remainder` $\\to$ output index in `remainderIndex` to detect repeating cycles.",
    stageOnly: true,
    presets: [
        { name: "Repeating Cycle", input: { numerator: 4, denominator: 333 } },
        { name: "Delayed Repeat", input: { numerator: 1, denominator: 6 } },
        { name: "Negative Exact", input: { numerator: -50, denominator: 8 } },
        { name: "Six-Digit Cycle", input: { numerator: 1, denominator: 7 } },
    ],
    fields: [
        { key: "numerator", label: "numerator", type: "number", placeholder: "4" },
        { key: "denominator", label: "denominator (non-zero)", type: "number", placeholder: "333" },
    ],
    code: [
        "if (numerator == 0) return \"0\";",
        "string result = \"\";",
        "if ((numerator < 0) ^ (denominator < 0)) result += '-';",
        "long long dividend = llabs((long long)numerator);",
        "long long divisor = llabs((long long)denominator);",
        "result += to_string(dividend / divisor);",
        "long long remainder = dividend % divisor;",
        "if (remainder == 0) return result;",
        "result += '.';",
        "map<long long, int> remainderIndex;",
        "while (remainder != 0) {",
        "    if (remainderIndex[remainder]) {",
        "        result.insert(remainderIndex[remainder], 1, '(');",
        "        result += ')'; break;",
        "    }",
        "    remainderIndex[remainder] = result.size();",
        "    remainder *= 10;",
        "    result += to_string(remainder / divisor);",
        "    remainder %= divisor;",
        "}",
        "return result;",
    ],
    randomInput() {
        const denoms = [2, 3, 4, 6, 7, 8, 9, 11, 12, 15, 37, 333];
        const d = denoms[randInt(0, denoms.length - 1)];
        const sign = Math.random() < 0.3 ? -1 : 1;
        return { numerator: sign * randInt(1, 25), denominator: d };
    },
    trace(input) {
        const numerator = input?.numerator;
        const denominator = input?.denominator;
        if (!Number.isInteger(numerator) || !Number.isInteger(denominator)) {
            throw new Error("numerator and denominator must be integers.");
        }
        if (denominator === 0) {
            throw new Error("denominator cannot be zero.");
        }
        if (Math.abs(numerator) > 100000 || Math.abs(denominator) > 100000) {
            throw new Error("Keep |numerator| and |denominator| <= 100000 for readable steps.");
        }

        const steps = [];
        if (numerator === 0) {
            steps.push(
                makeStep(
                    "Zero numerator: return \"0\"",
                    "Early guard prevents returning `\"-0\"`.",
                    {
                        numerator, denominator, resultStr: "0", cycleStart: null, cycleEnd: null,
                        mapEntries: [], focusRem: null, hitRem: null, insertRem: null, highlightIdx: 0,
                        setupLine: "numerator == 0", divEq: "early return \"0\"",
                        badgeText: "RETURN \"0\"", badgeTone: "emerald", badgeIcon: "check",
                        actionText: "return \"0\"", actionColor: PALETTE.emerald,
                        done: true, truncated: false, returnRight: "exact zero",
                    }
                )
            );
            Object.assign(steps.at(-1), { result: "0", computationComplete: true, playbackTruncated: false });
            return steps;
        }

        const negative = (numerator < 0) !== (denominator < 0);
        const dividend = Math.abs(numerator);
        const divisor = Math.abs(denominator);
        const intPart = Math.floor(dividend / divisor);
        let remainder = dividend % divisor;
        let result = (negative ? "-" : "") + String(intPart);

        const setupLine = `sign='${negative ? "-" : "+"}'  dividend=${dividend}  divisor=${divisor}`;

        if (remainder === 0) {
            steps.push(
                makeStep(
                    `Exact division: return "${result}"`,
                    `${dividend} % ${divisor} == 0, so there is no fractional part.`,
                    {
                        numerator, denominator, resultStr: result, cycleStart: null, cycleEnd: null,
                        mapEntries: [], focusRem: null, hitRem: null, insertRem: null, highlightIdx: null,
                        setupLine, divEq: `${dividend} / ${divisor} = ${intPart}, rem = 0`,
                        badgeText: "EXACT", badgeTone: "emerald", badgeIcon: "check",
                        actionText: `remainder == 0 -> return "${result}"`, actionColor: PALETTE.emerald,
                        done: true, truncated: false, returnRight: "no fractional part",
                    }
                )
            );
            Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: false });
            return steps;
        }

        result += ".";
        steps.push(
            makeStep(
                `Integer part "${result}" with remainder ${remainder}`,
                "Append `'.'` and begin long division while recording seen remainders.",
                {
                    numerator, denominator, resultStr: result, cycleStart: null, cycleEnd: null,
                    mapEntries: [], focusRem: null, hitRem: null, insertRem: null, highlightIdx: result.length - 1,
                    setupLine, divEq: `${dividend} = ${intPart} * ${divisor} + ${remainder}`,
                    badgeText: "START FRACTION", badgeTone: "brass", badgeIcon: "right",
                    actionText: `Enter while (remainder != 0) with rem = ${remainder}`, actionColor: PALETTE.brassBright,
                    done: false, truncated: false, returnRight: "expanding decimals",
                }
            )
        );

        const remainderIndex = new Map();
        const snapshotMap = () => [...remainderIndex.entries()].map(([rem, idx]) => ({ rem, idx }));
        let iter = 0;
        const MAX_DIGITS = 40;
        let truncated = false;

        while (remainder !== 0) {
            if (remainderIndex.has(remainder)) {
                const startIdx = remainderIndex.get(remainder);
                const cycleLen = result.length - startIdx;
                result = `${result.slice(0, startIdx)}(${result.slice(startIdx)})`;
                if (truncated) break;
                steps.push(
                    makeStep(
                        `Remainder ${remainder} repeated -> insert '(' at ${startIdx}`,
                        `Cycle of length ${cycleLen} detected in \`remainderIndex\`; wrap digits in parentheses and break.`,
                        {
                            numerator, denominator, resultStr: result,
                            cycleStart: startIdx, cycleEnd: result.length - 1,
                            mapEntries: snapshotMap(), focusRem: remainder, hitRem: remainder, insertRem: null, highlightIdx: null,
                            setupLine, divEq: `remainderIndex[${remainder}] == ${startIdx} (REPEAT)`,
                            badgeText: "CYCLE FOUND", badgeTone: "emerald", badgeIcon: "check",
                            actionText: `insert '(' at ${startIdx}, append ')' -> break`, actionColor: PALETTE.emerald,
                            done: true, truncated: false, returnRight: `cycle length = ${cycleLen}`,
                        }
                    )
                );
                Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: false });
                return steps;
            }

            if (iter === MAX_DIGITS) {
                truncated = true;
                steps.push(
                    makeStep(
                        `Stopped display at ${MAX_DIGITS} digits`,
                        `Long period exceeds the ${MAX_DIGITS}-digit display cap for this stage.`,
                        {
                            numerator, denominator, resultStr: result, cycleStart: null, cycleEnd: null,
                            mapEntries: snapshotMap(), focusRem: null, hitRem: null, insertRem: null, highlightIdx: null,
                            setupLine, divEq: `display cap reached (${MAX_DIGITS} digits)`,
                            badgeText: "CAPPED", badgeTone: "brass", badgeIcon: null,
                            actionText: `Cycle length > ${MAX_DIGITS}`, actionColor: PALETTE.brassBright,
                            done: true, truncated: true, returnRight: "display cap reached",
                        }
                    )
                );
            }

            const curRem = remainder;
            const pos = result.length;
            remainderIndex.set(curRem, pos);
            const scaled = curRem * 10;
            const digit = Math.floor(scaled / divisor);
            const nextRem = scaled % divisor;
            result += String(digit);
            remainder = nextRem;
            iter += 1;
            if (truncated) continue;

            steps.push(
                makeStep(
                    `rem ${curRem} -> digit ${digit}, next rem ${nextRem}`,
                    `Recorded \`remainderIndex[${curRem}] = ${pos}\`, computed \`(${curRem} * 10) / ${divisor} = ${digit}\`.`,
                    {
                        numerator, denominator, resultStr: result, cycleStart: null, cycleEnd: null,
                        mapEntries: snapshotMap(), focusRem: curRem, hitRem: null, insertRem: curRem, highlightIdx: pos,
                        setupLine, divEq: `${curRem} * 10 = ${scaled} -> q = ${digit}, rem = ${nextRem}`,
                        badgeText: nextRem === 0 ? "TERMINATED" : `DIGIT ${digit}`,
                        badgeTone: nextRem === 0 ? "emerald" : "teal",
                        badgeIcon: nextRem === 0 ? "check" : "right",
                        actionText: `remainderIndex[${curRem}] = ${pos}  |  result += '${digit}'`,
                        actionColor: nextRem === 0 ? PALETTE.emerald : PALETTE.tealBright,
                        done: nextRem === 0, truncated: false,
                        returnRight: nextRem === 0 ? "terminating decimal" : `${iter} decimal digit(s)`,
                    }
                )
            );
        }

        Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: truncated });
        return steps;
    },
};
