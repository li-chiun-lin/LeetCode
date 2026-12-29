import {
    PALETTE as P, TONES, FONT_MONO, svgEl, fitFontSize, drawPill, drawCard,
    drawArrowhead, createAtelierCanvas, drawAtelierHeader,
} from "../site/atelier_svg.js";

const W = 920;

function frame(title, note, vars, state, badgeText, badgeTone = "brass") {
    return {
        title, note, vars,
        views: [{
            type: "custom", frameless: true,
            render(host) {
                const H = state.height;
                const ariaLabel = [title, note, ...Object.entries(vars).map(([k, v]) => `${k} = ${v}`)].join(". ");
                const svg = createAtelierCanvas(W, H, ariaLabel);
                const badgeIcon = badgeTone === "emerald" ? "check" : badgeTone === "crimson" ? "cross" : "right";
                drawAtelierHeader(svg, { title: "", subtitle: "", badgeText, badgeTone, badgeIcon, width: W });

                function label(x, y, value, width, color = P.text, size = 16) {
                    const str = String(value);
                    const font = fitFontSize(str, width, size, 10);
                    svg.appendChild(svgEl("text", {
                        x, y, fill: color, "font-size": font, "font-family": FONT_MONO,
                        "font-weight": 600, "text-anchor": "middle", "dominant-baseline": "central",
                        ...(str.length * font * 0.64 > width ? { textLength: width, lengthAdjust: "spacingAndGlyphs" } : {}),
                    }, str));
                }

                function tile(x, y, w, h, value, tone = "neutral", size = 19) {
                    const ink = TONES[tone];
                    drawCard(svg, x - w / 2, y - h / 2, w, h, ink.border, 1.3, ink.fill, 6);
                    label(x, y, value, w - 6, ink.fg, size);
                }

                function pill(x, y, w, value, tone = "brass") {
                    drawPill(svg, x, y, w, 23, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: 12 });
                }

                function arc(x, y, end, bottom, bend, color = P.brassBright) {
                    const mid = [(x + end) / 2, (y + bottom) / 2 + bend];
                    svg.appendChild(svgEl("path", {
                        d: `M ${x} ${y} Q ${mid.join(" ")} ${end} ${bottom}`,
                        stroke: color, "stroke-width": 2, fill: "none",
                    }));
                    drawArrowhead(svg, mid, [end, bottom], color, 7, 4);
                }

                function metrics(y, entries) {
                    const stride = 864 / entries.length;
                    entries.forEach(([name, value, tone = "teal"], i) => {
                        const x = 28 + (i + 0.5) * stride;
                        drawCard(svg, x - stride / 2 + 4, y - 31, stride - 8, 62);
                        label(x, y - 13, name, stride - 24, P.textMuted, 12);
                        label(x, y + 11, value, stride - 24, TONES[tone].fg, 19);
                    });
                }

                paint(state, { svg, label, tile, pill, arc, metrics });
                drawCard(svg, 32, H - 91, 856, 73, TONES[badgeTone].border, 1.2);
                label(460, H - 68, title, 818, TONES[badgeTone].fg, 18);
                label(460, H - 41, note, 818, P.text, 15);
                host.appendChild(svg);
            },
        }],
    };
}

function paint({ values, mask, active, details, recent, height }, { svg, label, tile, pill, arc, metrics }) {
    const dx = Math.min(123, 716 / values.length);
    const x = i => 500 + (i - (values.length - 1) / 2) * dx;
    drawCard(svg, 32, 58, 856, 198);
    label(86, 103, "bit", 74, P.textMuted);
    label(86, 206, "value", 74, P.textMuted);
    values.forEach((v, i) => {
        const bit = mask >> i & 1;
        const tone = i === active ? "brass" : bit ? "teal" : "neutral";
        tile(x(i), 103, dx - 14, 38, bit, tone);
        if (bit) arc(x(i), 126, x(i), 181, 0, TONES[tone].fg);
        else if (i === active) pill(x(i), 154, 65, "skip");
        tile(x(i), 206, dx - 14, 42, v, tone);
    });
    metrics(299, details);
    recent.forEach((row, j) => {
        const y = 367 + Math.floor(j / 3) * 39;
        const x = 176 + j % 3 * 284;
        label(x - 115, y, `#${row.number}`, 47, P.textMuted, 14);
        tile(x + 22, y, 220, 33, `[${row.items.join(", ")}]`, "emerald", 15);
    });
}

const MAX_TRACE_STEPS = 120;

export default {
    stageOnly: true,
    id: 77,
    title: "77. Combinations — Bitmask Backtracking",
    subtitle:
        "Decides include/exclude for each integer from `n` down to `1` using bitmask `mark`, decoding set bits when `k == 0`.",
    presets: [
        { name: "C(4, 2)", input: { n: 4, k: 2 } },
        { name: "C(4, 3)", input: { n: 4, k: 3 } },
        { name: "C(3, 1)", input: { n: 3, k: 1 } },
        { name: "C(1, 1)", input: { n: 1, k: 1 } },
    ],
    fields: [
        { key: "n", label: "n (1 to 6)", type: "number", min: 1, max: 6, placeholder: "4" },
        { key: "k", label: "k (0 to n)", type: "number", min: 0, max: 6, placeholder: "2" },
    ],
    code: [
        "void backtrack(int n, int k, int mark, vector<vector<int>> &result) {",
        "    if (k == 0) {",
        "        result.push_back({});",
        "        int value = 1;",
        "        while (mark) {",
        "            if (mark & 1) result.back().push_back(value);",
        "            mark >>= 1;",
        "            ++value;",
        "        }",
        "        return;",
        "    }",
        "    if (n == 0) return;",
        "    backtrack(n - 1, k - 1, mark | (1 << (n - 1)), result);",
        "    backtrack(n - 1, k, mark, result);",
        "}",
        "vector<vector<int>> combine(int n, int k) {",
        "    vector<vector<int>> result;",
        "    backtrack(n, k, 0, result);",
        "    return result;",
        "}",
    ],
    trace(input) {
        const totalN = input?.n;
        const totalK = input?.k;
        if (!Number.isInteger(totalN) || totalN < 1 || totalN > 6) {
            throw new Error("Please enter an integer n between 1 and 6 for clear visualization.");
        }
        if (!Number.isInteger(totalK) || totalK < 0 || totalK > totalN) {
            throw new Error("k must be an integer between 0 and n.");
        }

        const result = [];
        const steps = [];
        let playbackTruncated = false;
        const values = Array.from({ length: totalN }, (_, i) => i + 1);
        let calls = 0;
        function emit(n, k, mask, active, title, note, badge) {
            const done = badge === "RETURN";
            if (!done && steps.length >= MAX_TRACE_STEPS) {
                playbackTruncated = true;
                return;
            }
            const recent = (done ? result : result.slice(-3)).map((items, j, rows) => ({ items, number: result.length - rows.length + j + 1 }));
            const details = [["remaining n", n], ["still needed", k, "brass"], ["saved", result.length, "emerald"]];
            const vars = { n, k, mask, calls, count: result.length };
            if (done) vars.result = JSON.stringify(result);
            steps.push(frame(title, note, vars, { height: 436 + Math.ceil(recent.length / 3) * 39, values, mask, active, details, recent },
                badge, done || badge === "SAVE" ? "emerald" : badge === "DEAD END" ? "crimson" : "brass"));
        }
        function backtrack(n, k, mark) {
            ++calls;
            if (k === 0) {
                const combo = [], mask = mark;
                let value = 1;
                while (mark) {
                    if (mark & 1) combo.push(value);
                    mark >>= 1;
                    ++value;
                }
                result.push(combo);
                emit(n, k, mask, -1, `Save [${combo.join(", ")}]`, "Read the set bits from low to high. The combination is complete.", "SAVE");
                return;
            }
            if (!n) {
                emit(n, k, mark, -1, "No values remain", "The branch still needs more picks. Return without saving.", "DEAD END");
                return;
            }
            const included = mark | (1 << (n - 1));
            emit(n - 1, k - 1, included, n - 1, `Include ${n}`, `Set bit ${n - 1} and recurse with one fewer pick required.`, "INCLUDE");
            backtrack(n - 1, k - 1, included);
            emit(n - 1, k, mark, n - 1, `Exclude ${n}`, "Restore the parent mask and search the second branch.", "EXCLUDE");
            backtrack(n - 1, k, mark);
        }
        emit(totalN, totalK, 0, -1, "Start with an empty mask", "Bit zero is on the left. Decide on the largest remaining value first.", "START");
        backtrack(totalN, totalK, 0);
        emit(totalN, totalK, 0, -1, `Return ${result.length} combination${result.length === 1 ? "" : "s"}`, steps.length >= MAX_TRACE_STEPS ?
            "Playback shows the first 120 moves. The total includes all branches." : "All branches have returned. The table shows every saved combination.", "RETURN");
        Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated });
        return steps;
    },
};
