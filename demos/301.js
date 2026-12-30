/**
 * Bespoke obsidian atelier SVG visualization for LeetCode #301: Remove Invalid Parentheses.
 * Grounded strictly in `0/301. Remove Invalid Parentheses.md`:
 *   - Count minimum unmatched '(' (leftRem) and ')' (rightRem) in one scan.
 *   - dfs(s, idx, leftCount, rightCount, leftRem, rightRem, current, validSet)
 *   - Try removing '(' (if leftRem > 0), removing ')' (if rightRem > 0), or keeping s[idx]
 *     (letter always, '(' increments leftCount, ')' only when rightCount < leftCount).
 *   - Base case idx == s.size(): insert current into validSet when leftRem == 0 && rightRem == 0.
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

function renderSvg(snap) {
    const { s } = snap;
    const n = s.length;

    const tapeCardY = 60;
    const tapeCardH = 132;
    const midY = tapeCardY + tapeCardH + 12;
    const midH = 224;
    const resY = midY + midH + 12;

    const validList = snap.validList || [];
    const maxPillsPerRow = 4;
    const pillRows = Math.max(1, Math.min(3, Math.ceil(Math.max(1, validList.length) / maxPillsPerRow)));
    const resH = 44 + pillRows * 34;
    const totalH = resY + resH + 22;

    const svg = createAtelierCanvas(920, totalH, `Remove Invalid Parentheses state: ${snap.badgeText}`);

    // 1. Header
    drawAtelierHeader(svg, {
        title: "301. Remove Invalid Parentheses",
        subtitle: `|  init leftRem = ${snap.initLeftRem}, rightRem = ${snap.initRightRem}`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 2. Top Card: input string s tape
    drawCard(svg, 32, tapeCardY, 856, tapeCardH);
    svg.appendChild(
        svgEl(
            "text",
            { x: 52, y: tapeCardY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" },
            `s  (len = ${n})`
        )
    );

    // Budget pills on top right
    const lrTone = snap.leftRem === 0 ? PALETTE.emerald : PALETTE.brassBright;
    const rrTone = snap.rightRem === 0 ? PALETTE.emerald : PALETTE.crimsonBright;
    drawPill(svg, 676, tapeCardY + 20, 128, 24, `leftRem = ${snap.leftRem}`, {
        fill: snap.leftRem === 0 ? PALETTE.emeraldBg : PALETTE.brassBg,
        border: snap.leftRem === 0 ? PALETTE.emerald : PALETTE.brass,
        fg: lrTone,
        fontFamily: FONT_MONO,
        fontSize: 11,
    });
    drawPill(svg, 814, tapeCardY + 20, 132, 24, `rightRem = ${snap.rightRem}`, {
        fill: snap.rightRem === 0 ? PALETTE.emeraldBg : PALETTE.crimsonBg,
        border: snap.rightRem === 0 ? PALETTE.emerald : PALETTE.crimson,
        fg: rrTone,
        fontFamily: FONT_MONO,
        fontSize: 11,
    });

    const gap = n <= 8 ? 14 : 8;
    const tileW = Math.min(68, Math.floor((804 - Math.max(0, n - 1) * gap) / Math.max(1, n)));
    const tileH = 48;
    const totalW = n * tileW + Math.max(0, n - 1) * gap;
    const startX = (920 - totalW) / 2;
    const tileY = tapeCardY + 56;
    const activeTone = TONES[snap.activeTone] || TONES.brass;

    for (let i = 0; i < n; i += 1) {
        const ch = s[i];
        const tx = startX + i * (tileW + gap);
        const cx = tx + tileW / 2;
        const cy = tileY + tileH / 2;
        const st = snap.charStates ? snap.charStates[i] : "pending";
        const isIdx = snap.idx === i;

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.3;

        if (isIdx) {
            svg.appendChild(svgEl("rect", { x: tx - 3.5, y: tileY - 3.5, width: tileW + 7, height: tileH + 7, rx: 11, fill: "none", stroke: activeTone.glow, "stroke-width": 3.5 }));
            fill = activeTone.fill;
            border = activeTone.border;
            fg = activeTone.fg;
            bw = 2.1;
        } else if (st === "kept") {
            fill = ch === "(" || ch === ")" ? PALETTE.tealBg : PALETTE.indigoBg;
            border = ch === "(" || ch === ")" ? PALETTE.teal : PALETTE.indigo;
            fg = ch === "(" || ch === ")" ? PALETTE.tealBright : PALETTE.indigo;
        } else if (st === "removed") {
            fill = PALETTE.crimsonBg;
            border = PALETTE.crimson;
            fg = PALETTE.crimsonBright;
        } else if (st === "scan-l") {
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
        } else if (st === "scan-r") {
            fill = PALETTE.crimsonBg;
            border = PALETTE.crimson;
            fg = PALETTE.crimsonBright;
        } else if (st === "matched") {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
        }

        svg.appendChild(svgEl("rect", { x: tx, y: tileY, width: tileW, height: tileH, rx: 9, fill, stroke: border, "stroke-width": bw }));
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: cx,
                    y: cy,
                    fill: fg,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(ch, tileW - 10, 21, 13, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                    opacity: st === "removed" ? "0.55" : "1",
                },
                ch
            )
        );

        if (st === "removed") {
            svg.appendChild(
                svgEl("line", {
                    x1: tx + 10,
                    y1: tileY + tileH - 10,
                    x2: tx + tileW - 10,
                    y2: tileY + 10,
                    stroke: PALETTE.crimsonBright,
                    "stroke-width": 1.8,
                    "stroke-linecap": "round",
                })
            );
        }

        svg.appendChild(
            svgEl(
                "text",
                {
                    x: cx,
                    y: tileY + tileH + 14,
                    fill: isIdx ? activeTone.fg : PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 10.5,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                st === "removed" ? "skip" : st === "kept" ? "keep" : `i=${i}`
            )
        );

        if (isIdx) {
            drawPill(svg, cx, tileY - 18, 48, 17, `i=${i}`, {
                fill: activeTone.fill,
                border: activeTone.border,
                fg: activeTone.fg,
                fontFamily: FONT_MONO,
                fontSize: 9.8,
            });
        }
    }

    // 3. Middle Left Card: Counters & Decision Rule
    drawCard(svg, 32, midY, 412, midH);
    svg.appendChild(
        svgEl(
            "text",
            { x: 52, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            "STATE & BALANCE INVARIANT"
        )
    );

    const statBoxes = [
        { label: "idx", val: snap.idx === null ? "-" : String(snap.idx), color: PALETTE.text, border: PALETTE.borderStrong },
        { label: "leftCount", val: String(snap.leftCount), color: PALETTE.tealBright, border: PALETTE.teal },
        { label: "rightCount", val: String(snap.rightCount), color: snap.rightCount <= snap.leftCount ? PALETTE.indigo : PALETTE.crimsonBright, border: snap.rightCount <= snap.leftCount ? PALETTE.indigo : PALETTE.crimson },
    ];
    statBoxes.forEach((b, bi) => {
        const bx = 50 + bi * 128;
        const by = midY + 38;
        drawCard(svg, bx, by, 118, 52, b.border, 1.3, PALETTE.cardInner, 9);
        svg.appendChild(svgEl("text", { x: bx + 59, y: by + 15, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, b.label));
        svg.appendChild(svgEl("text", { x: bx + 59, y: by + 36, fill: b.color, "font-family": FONT_MONO, "font-size": 19, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, b.val));
    });

    // Invariant bar
    const invY = midY + 104;
    const balanceOk = snap.rightCount <= snap.leftCount;
    drawCard(svg, 50, invY, 376, 40, balanceOk ? PALETTE.borderStrong : PALETTE.crimson, 1.3, balanceOk ? PALETTE.cardInner : PALETTE.crimsonBg, 8);
    svg.appendChild(
        svgEl(
            "text",
            { x: 64, y: invY + 20, fill: balanceOk ? PALETTE.textMuted : PALETTE.crimsonBright, "font-family": FONT_MONO, "font-size": 11.5, "dominant-baseline": "central" },
            `open = leftCount - rightCount = ${snap.leftCount - snap.rightCount}`
        )
    );
    drawPill(svg, 366, invY + 20, 96, 22, snap.rightCount < snap.leftCount ? "CAN CLOSE" : "NO CLOSE", {
        fill: snap.rightCount < snap.leftCount ? PALETTE.emeraldBg : PALETTE.card,
        border: snap.rightCount < snap.leftCount ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.rightCount < snap.leftCount ? PALETTE.emerald : PALETTE.textSubtle,
        fontFamily: FONT_UI,
        fontSize: 9.2,
    });

    // Action line box
    const actY = midY + 156;
    drawCard(svg, 50, actY, 376, 52, activeTone.border, 1.4, activeTone.fill, 8);
    svg.appendChild(
        svgEl(
            "text",
            { x: 64, y: actY + 18, fill: activeTone.fg, "font-family": FONT_UI, "font-size": 10.2, "font-weight": 700, "letter-spacing": "0.05em", "dominant-baseline": "central" },
            snap.phaseLabel || "ACTION"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            { x: 64, y: actY + 37, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(snap.actionText, 348, 12, 9.2, true), "dominant-baseline": "central" },
            snap.actionText
        )
    );

    // 4. Middle Right Card: current buffer + call stack
    drawCard(svg, 460, midY, 428, midH);
    svg.appendChild(
        svgEl(
            "text",
            { x: 480, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            "CURRENT BUFFER"
        )
    );
    drawPill(svg, 822, midY + 18, 92, 22, `depth = ${snap.depth}`, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
    });

    const bufY = midY + 38;
    drawCard(svg, 478, bufY, 392, 54, snap.badgeTone === "emerald" ? PALETTE.emerald : PALETTE.borderStrong, 1.3, PALETTE.cardInner, 9);
    const cur = snap.current || "";
    if (cur.length === 0) {
        svg.appendChild(
            svgEl("text", { x: 674, y: bufY + 27, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 13, "text-anchor": "middle", "dominant-baseline": "central" }, '""  (empty buffer)')
        );
    } else {
        const bGap = 6;
        const bw = Math.min(34, Math.floor((368 - (cur.length - 1) * bGap) / cur.length));
        const bTotal = cur.length * bw + (cur.length - 1) * bGap;
        const bx0 = 674 - bTotal / 2;
        for (let bi = 0; bi < cur.length; bi += 1) {
            const c = cur[bi];
            const x = bx0 + bi * (bw + bGap);
            const isParen = c === "(" || c === ")";
            svg.appendChild(
                svgEl("rect", {
                    x,
                    y: bufY + 10,
                    width: bw,
                    height: 34,
                    rx: 6,
                    fill: isParen ? PALETTE.tealBg : PALETTE.indigoBg,
                    stroke: isParen ? PALETTE.teal : PALETTE.indigo,
                    "stroke-width": 1.2,
                })
            );
            svg.appendChild(
                svgEl("text", { x: x + bw / 2, y: bufY + 27, fill: isParen ? PALETTE.tealBright : PALETTE.indigo, "font-family": FONT_MONO, "font-size": 15, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, c)
            );
        }
    }

    // Recent decision trail / recursion trace
    svg.appendChild(
        svgEl(
            "text",
            { x: 480, y: midY + 110, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            "ACTIVE CALL PATH"
        )
    );
    const trail = snap.trail || [];
    const trailShown = trail.slice(-4);
    for (let ti = 0; ti < 4; ti += 1) {
        const ty = midY + 124 + ti * 22;
        const entry = trailShown[ti];
        drawCard(svg, 478, ty, 392, 19, entry ? PALETTE.borderStrong : PALETTE.border, 1, PALETTE.cardInner, 5);
        if (entry) {
            svg.appendChild(
                svgEl(
                    "text",
                    { x: 490, y: ty + 9.5, fill: entry.color || PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(entry.text, 368, 10.5, 8.8, true), "dominant-baseline": "central" },
                    entry.text
                )
            );
        } else if (ti === 0) {
            svg.appendChild(svgEl("text", { x: 490, y: ty + 9.5, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "dominant-baseline": "central" }, "Waiting for DFS start..."));
        }
    }

    // 5. Bottom Card: validSet output
    drawCard(svg, 32, resY, 856, resH, snap.done ? PALETTE.emerald : PALETTE.border, snap.done ? 1.8 : 1.4);
    svg.appendChild(
        svgEl(
            "text",
            { x: 52, y: resY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            "VALID SET"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            { x: 132, y: resY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "dominant-baseline": "central" },
            `(${validList.length} unique)`
        )
    );
    if (snap.truncated) {
        svg.appendChild(
            svgEl(
                "text",
                { x: 868, y: resY + 20, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" },
                "Trace step cap reached — showing all final results"
            )
        );
    } else if (snap.done) {
        svg.appendChild(
            svgEl(
                "text",
                { x: 868, y: resY + 20, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "end", "dominant-baseline": "central" },
                `Returned ${validList.length} valid ${validList.length === 1 ? "string" : "strings"}`
            )
        );
    }

    if (validList.length === 0) {
        svg.appendChild(
            svgEl(
                "text",
                { x: 460, y: resY + 54, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "text-anchor": "middle", "dominant-baseline": "central" },
                "validSet = { }  (no valid strings recorded yet)"
            )
        );
    } else {
        const shown = validList.slice(0, maxPillsPerRow * 3);
        shown.forEach((str, idx) => {
            const row = Math.floor(idx / maxPillsPerRow);
            const col = idx % maxPillsPerRow;
            const display = str === "" ? '""' : `"${str}"`;
            const isNew = snap.newValid === str;
            const pillW = Math.min(192, Math.max(94, Math.ceil(estTextWidth(display, 12.5, true) + 34)));
            const px = 52 + col * 204 + pillW / 2;
            const py = resY + 52 + row * 34;
            drawPill(svg, px, py, pillW, 26, display, {
                fill: isNew || snap.done ? PALETTE.emeraldBg : PALETTE.tealBg,
                border: isNew || snap.done ? PALETTE.emerald : PALETTE.teal,
                fg: isNew || snap.done ? PALETTE.emerald : PALETTE.tealBright,
                fontFamily: FONT_MONO,
                fontSize: 12,
                icon: isNew ? "check" : null,
                iconScale: 0.78,
            });
        });
    }

    if (snap.highlightEdge) {
        drawVectorIcon(svg, 452, midY + 62, "right", PALETTE.teal, 0.9);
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

export default {
    id: 301,
    title: "301. Remove Invalid Parentheses — Backtracking with Exact Budget",
    subtitle:
        "Precomputes exact minimum removals `leftRem` and `rightRem`, then runs DFS keeping `rightCount <= leftCount` and deduplicating into `validSet`.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { s: "()())()" } },
        { name: "With Letters", input: { s: "(a)())()" } },
        { name: "Reversed Pair", input: { s: ")(" } },
        { name: "Extra Opens", input: { s: "(()(" } },
    ],
    fields: [
        {
            key: "s",
            label: "s (parentheses and letters, max 10 chars)",
            type: "text",
            placeholder: "()())()",
        },
    ],
    code: [
        "void dfs(string& s, int idx, int leftCount, int rightCount, int leftRem, int rightRem,",
        "         string& current, set<string>& validSet) {",
        "    if (idx == s.size()) {",
        "        if (leftRem == 0 && rightRem == 0) validSet.insert(current);",
        "        return;",
        "    }",
        "    if (s[idx] == '(' && leftRem)",
        "        dfs(s, idx + 1, leftCount, rightCount, leftRem - 1, rightRem, current, validSet);",
        "    if (s[idx] == ')' && rightRem)",
        "        dfs(s, idx + 1, leftCount, rightCount, leftRem, rightRem - 1, current, validSet);",
        "    current.push_back(s[idx]);",
        "    if (s[idx] != '(' && s[idx] != ')')",
        "        dfs(s, idx + 1, leftCount, rightCount, leftRem, rightRem, current, validSet);",
        "    else if (s[idx] == '(')",
        "        dfs(s, idx + 1, leftCount + 1, rightCount, leftRem, rightRem, current, validSet);",
        "    else if (rightCount < leftCount)",
        "        dfs(s, idx + 1, leftCount, rightCount + 1, leftRem, rightRem, current, validSet);",
        "    current.pop_back();",
        "}",
        "vector<string> removeInvalidParentheses(string s) {",
        "    int leftRem = 0, rightRem = 0;",
        "    for (char c : s) {",
        "        if (c == '(') ++leftRem;",
        "        else if (c == ')') {",
        "            if (leftRem) --leftRem;",
        "            else ++rightRem;",
        "        }",
        "    }",
        "    set<string> validSet; string current;",
        "    dfs(s, 0, 0, 0, leftRem, rightRem, current, validSet);",
        "    return vector<string>(begin(validSet), end(validSet));",
        "}",
    ],
    randomInput() {
        const templates = ["()())()", "(a)())()", "(()())(", "))(()", "()(()", "(b)(()", "))(a)(", "(()))("];
        if (Math.random() < 0.4) {
            return { s: templates[Math.floor(Math.random() * templates.length)] };
        }
        const len = 5 + Math.floor(Math.random() * 3);
        const chars = [];
        for (let i = 0; i < len; i += 1) {
            const r = Math.random();
            if (r < 0.44) chars.push("(");
            else if (r < 0.88) chars.push(")");
            else chars.push("a");
        }
        return { s: chars.join("") };
    },
    trace(input) {
        const s = String(input?.s ?? "").trim();
        if (!s) {
            throw new Error("s must be a non-empty string of parentheses and letters.");
        }
        if (s.length > 10) {
            throw new Error("Please keep s at most 10 characters for responsive visualization.");
        }
        if (!/^[()a-zA-Z]+$/.test(s)) {
            throw new Error("s may only contain '(', ')', and English letters.");
        }

        const steps = [];
        let leftRemInit = 0;
        let rightRemInit = 0;
        const scanStates = Array(s.length).fill("pending");

        // Phase 1: Count minimum unmatched '(' and ')'
        for (let i = 0; i < s.length; i += 1) {
            const c = s[i];
            let note = `Letter '${c}' does not affect balance.`;
            let tone = "indigo";
            if (c === "(") {
                leftRemInit += 1;
                scanStates[i] = "scan-l";
                tone = "brass";
                note = `Unmatched '(' -> increment leftRem to ${leftRemInit}.`;
            } else if (c === ")") {
                if (leftRemInit > 0) {
                    leftRemInit -= 1;
                    scanStates[i] = "matched";
                    tone = "emerald";
                    note = `Matches an earlier '(' -> decrement leftRem to ${leftRemInit}.`;
                } else {
                    rightRemInit += 1;
                    scanStates[i] = "scan-r";
                    tone = "crimson";
                    note = `No unmatched '(' available -> increment rightRem to ${rightRemInit}.`;
                }
            }
            steps.push(
                makeStep(`Count pass i = ${i}: '${c}'`, note, {
                    s,
                    initLeftRem: leftRemInit,
                    initRightRem: rightRemInit,
                    leftRem: leftRemInit,
                    rightRem: rightRemInit,
                    leftCount: 0,
                    rightCount: 0,
                    idx: i,
                    activeTone: tone,
                    charStates: scanStates.slice(),
                    current: "",
                    depth: 0,
                    trail: [{ text: `count('${c}') -> leftRem=${leftRemInit}, rightRem=${rightRemInit}`, color: PALETTE.textMuted }],
                    validList: [],
                    newValid: null,
                    badgeText: "COUNT PASS",
                    badgeTone: tone,
                    badgeIcon: null,
                    phaseLabel: "PRECOMPUTE MINIMUM REMOVALS",
                    actionText: note,
                    done: false,
                    truncated: false,
                })
            );
        }

        // Phase 2: Exact DFS
        const validSet = new Set();
        const charStates = Array(s.length).fill("pending");
        const trail = [];
        let truncated = false;

        function pushStep(title, note, payload) {
            if (steps.length >= MAX_STEPS) {
                truncated = true;
                return false;
            }
            steps.push(
                makeStep(title, note, {
                    s,
                    initLeftRem: leftRemInit,
                    initRightRem: rightRemInit,
                    charStates: charStates.slice(),
                    trail: trail.slice(),
                    validList: [...validSet].sort(),
                    done: false,
                    truncated: false,
                    ...payload,
                })
            );
            return true;
        }

        function dfs(idx, leftCount, rightCount, leftRem, rightRem, current, depth) {
            if (idx === s.length) {
                if (leftRem === 0 && rightRem === 0) {
                    const isNew = !validSet.has(current);
                    validSet.add(current);
                    const disp = current === "" ? '""' : `"${current}"`;
                    pushStep(
                        isNew ? `Valid result: ${disp}` : `Duplicate valid: ${disp}`,
                        isNew
                            ? `Reached end with leftRem = 0 and rightRem = 0. Inserted ${disp} into validSet.`
                            : `Reached end with ${disp}, already present in validSet.`,
                        {
                            idx: null,
                            leftCount,
                            rightCount,
                            leftRem,
                            rightRem,
                            current,
                            depth,
                            activeTone: isNew ? "emerald" : "teal",
                            badgeText: isNew ? "VALID INSERT" : "DUPLICATE",
                            badgeTone: isNew ? "emerald" : "teal",
                            badgeIcon: "check",
                            phaseLabel: "BASE CASE (idx == n)",
                            actionText: isNew ? `validSet.insert(${disp})` : `${disp} already in validSet`,
                            newValid: isNew ? current : null,
                        }
                    );
                }
                return;
            }

            const ch = s[idx];

            // Option 1: remove '(' if leftRem > 0
            if (ch === "(" && leftRem > 0) {
                charStates[idx] = "removed";
                trail.push({ text: `d${depth} i=${idx}: remove '(' (leftRem -> ${leftRem - 1})`, color: PALETTE.crimsonBright });
                pushStep(`d=${depth}, i=${idx}: remove '('`, `Spend 1 leftRem (${leftRem} -> ${leftRem - 1}) to skip '('.`, {
                    idx,
                    leftCount,
                    rightCount,
                    leftRem: leftRem - 1,
                    rightRem,
                    current,
                    depth,
                    activeTone: "crimson",
                    badgeText: "REMOVE '('",
                    badgeTone: "crimson",
                    badgeIcon: "cross",
                    phaseLabel: "REMOVE BRANCH",
                    actionText: `Skip s[${idx}] = '('  (leftRem: ${leftRem} -> ${leftRem - 1})`,
                    newValid: null,
                });
                dfs(idx + 1, leftCount, rightCount, leftRem - 1, rightRem, current, depth + 1);
                trail.pop();
                charStates[idx] = "pending";
            }

            // Option 2: remove ')' if rightRem > 0
            if (ch === ")" && rightRem > 0) {
                charStates[idx] = "removed";
                trail.push({ text: `d${depth} i=${idx}: remove ')' (rightRem -> ${rightRem - 1})`, color: PALETTE.crimsonBright });
                pushStep(`d=${depth}, i=${idx}: remove ')'`, `Spend 1 rightRem (${rightRem} -> ${rightRem - 1}) to skip ')'.`, {
                    idx,
                    leftCount,
                    rightCount,
                    leftRem,
                    rightRem: rightRem - 1,
                    current,
                    depth,
                    activeTone: "crimson",
                    badgeText: "REMOVE ')'",
                    badgeTone: "crimson",
                    badgeIcon: "cross",
                    phaseLabel: "REMOVE BRANCH",
                    actionText: `Skip s[${idx}] = ')'  (rightRem: ${rightRem} -> ${rightRem - 1})`,
                    newValid: null,
                });
                dfs(idx + 1, leftCount, rightCount, leftRem, rightRem - 1, current, depth + 1);
                trail.pop();
                charStates[idx] = "pending";
            }

            // Option 3: keep s[idx]
            const nextCur = current + ch;
            charStates[idx] = "kept";
            if (ch !== "(" && ch !== ")") {
                trail.push({ text: `d${depth} i=${idx}: keep letter '${ch}'`, color: PALETTE.indigo });
                pushStep(`d=${depth}, i=${idx}: keep '${ch}'`, `Non-parenthesis '${ch}' is always kept.`, {
                    idx,
                    leftCount,
                    rightCount,
                    leftRem,
                    rightRem,
                    current: nextCur,
                    depth,
                    activeTone: "indigo",
                    badgeText: "KEEP LETTER",
                    badgeTone: "indigo",
                    badgeIcon: "right",
                    phaseLabel: "KEEP BRANCH",
                    actionText: `current.push_back('${ch}')`,
                    newValid: null,
                    highlightEdge: true,
                });
                dfs(idx + 1, leftCount, rightCount, leftRem, rightRem, nextCur, depth + 1);
                trail.pop();
            } else if (ch === "(") {
                trail.push({ text: `d${depth} i=${idx}: keep '(' (leftCount -> ${leftCount + 1})`, color: PALETTE.tealBright });
                pushStep(`d=${depth}, i=${idx}: keep '('`, `Append '(' and increment leftCount (${leftCount} -> ${leftCount + 1}).`, {
                    idx,
                    leftCount: leftCount + 1,
                    rightCount,
                    leftRem,
                    rightRem,
                    current: nextCur,
                    depth,
                    activeTone: "teal",
                    badgeText: "KEEP '('",
                    badgeTone: "teal",
                    badgeIcon: "right",
                    phaseLabel: "KEEP BRANCH",
                    actionText: `current += '('  (leftCount: ${leftCount} -> ${leftCount + 1})`,
                    newValid: null,
                    highlightEdge: true,
                });
                dfs(idx + 1, leftCount + 1, rightCount, leftRem, rightRem, nextCur, depth + 1);
                trail.pop();
            } else if (rightCount < leftCount) {
                trail.push({ text: `d${depth} i=${idx}: keep ')' (rightCount -> ${rightCount + 1})`, color: PALETTE.tealBright });
                pushStep(`d=${depth}, i=${idx}: keep ')'`, `rightCount (${rightCount}) < leftCount (${leftCount}), so keeping ')' stays valid.`, {
                    idx,
                    leftCount,
                    rightCount: rightCount + 1,
                    leftRem,
                    rightRem,
                    current: nextCur,
                    depth,
                    activeTone: "teal",
                    badgeText: "KEEP ')'",
                    badgeTone: "teal",
                    badgeIcon: "right",
                    phaseLabel: "KEEP BRANCH",
                    actionText: `current += ')'  (rightCount: ${rightCount} -> ${rightCount + 1})`,
                    newValid: null,
                    highlightEdge: true,
                });
                dfs(idx + 1, leftCount, rightCount + 1, leftRem, rightRem, nextCur, depth + 1);
                trail.pop();
            } else {
                pushStep(`d=${depth}, i=${idx}: prune keep ')'`, `Cannot keep ')' because rightCount (${rightCount}) >= leftCount (${leftCount}).`, {
                    idx,
                    leftCount,
                    rightCount,
                    leftRem,
                    rightRem,
                    current,
                    depth,
                    activeTone: "brass",
                    badgeText: "PRUNED",
                    badgeTone: "brass",
                    badgeIcon: "cross",
                    phaseLabel: "BALANCE PRUNE",
                    actionText: `rightCount (${rightCount}) == leftCount (${leftCount}) -> pop_back()`,
                    newValid: null,
                });
            }
            charStates[idx] = "pending";
        }

        dfs(0, 0, 0, leftRemInit, rightRemInit, "", 0);

        const finalList = [...validSet].sort();
        steps.push(
            makeStep(
                `Complete: ${finalList.length} valid ${finalList.length === 1 ? "result" : "results"}`,
                truncated
                    ? `Stopped visual trace at ${MAX_STEPS} steps; found ${finalList.length} unique valid strings in total.`
                    : `Finished exact DFS returning {${finalList.map((x) => `"${x}"`).join(", ")}}.`,
                {
                    s,
                    initLeftRem: leftRemInit,
                    initRightRem: rightRemInit,
                    leftRem: 0,
                    rightRem: 0,
                    leftCount: 0,
                    rightCount: 0,
                    idx: null,
                    activeTone: "emerald",
                    charStates: Array(s.length).fill("matched"),
                    current: "",
                    depth: 0,
                    trail: [{ text: `return vector<string>(begin(validSet), end(validSet))`, color: PALETTE.emerald }],
                    validList: finalList,
                    newValid: null,
                    badgeText: truncated ? "CAPPED" : "COMPLETE",
                    badgeTone: truncated ? "brass" : "emerald",
                    badgeIcon: truncated ? null : "check",
                    phaseLabel: "RESULT",
                    actionText: `${finalList.length} unique valid ${finalList.length === 1 ? "string" : "strings"} returned`,
                    done: true,
                    truncated,
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result: finalList, computationComplete: true, playbackTruncated: truncated });
        return steps;
    },
};
