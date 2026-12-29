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

function paint({ path, entries, key, badge, n, recent, count, remaining }, { svg, label, tile, pill, arc, metrics }) {
    drawCard(svg, 32, 58, 856, 272);
    pill(133, 85, 166, "Ordered counts", "indigo");
    const x = (i, size) => 460 + (i - (size - 1) / 2) * 180;
    entries.forEach(([value, freq], i) => {
        const cx = x(i, entries.length);
        tile(cx, 135, 146, 43, value, value === key ? "brass" : freq ? "indigo" : "neutral");
        for (let j = 0; j < n; ++j) {
            const fill = j < freq ? P.teal : P.borderStrong;
            drawCard(svg, cx + (j - (n - 1) / 2) * 24 - 8, 169, 16, 8, fill, 0, fill, 4);
        }
    });
    for (let j = 0; j < n; ++j) {
        tile(x(j, n), 265, 146, 45, path[j] ?? "·", j >= path.length ? "neutral" : remaining ? "teal" : "emerald");
        label(x(j, n), 305, `slot ${j}`, 120, P.textMuted, 13);
    }
    if (path.length && path.at(-1) === key && badge === "PICK") arc(x(entries.findIndex(([v]) => v === key), entries.length), 182,
        x(path.length - 1, n), 239, 0);
    metrics(373, [["depth", path.length], ["remaining", remaining, "brass"], ["permutations", count, "emerald"]]);
    recent.forEach((v, i) => label(460, 428 + i * 24, v, 810, P.emerald, 15));
}

export default {
    stageOnly: true,
    id: 47,
    title: "47. Permutations II",
    subtitle:
        "Builds a frequency map `freq` so each distinct value is chosen at most once per recursion level, avoiding duplicate permutations.",
    presets: [
        { name: "Example 1 ([1,1,2])", input: { nums: [1, 1, 2] } },
        { name: "All Distinct", input: { nums: [1, 2, 3] } },
        { name: "Two Pairs", input: { nums: [2, 2, 1, 1] } },
        { name: "All Same", input: { nums: [1, 1] } },
    ],
    fields: [
        { key: "nums", label: "nums (1 to 4 integers)", type: "array", placeholder: "1, 1, 2" },
    ],
    code: [
        "void dfs(vector<int>& path, int remaining,",
        "         map<int, int>& freq, vector<vector<int>>& result) {",
        "    if (remaining == 0) {",
        "        result.push_back(path);",
        "        return;",
        "    }",
        "    for (auto& entry : freq) {",
        "        if (entry.second == 0) continue;",
        "        path.push_back(entry.first);",
        "        --entry.second;",
        "        dfs(path, remaining - 1, freq, result);",
        "        path.pop_back();",
        "        ++entry.second;",
        "    }",
        "}",
    ],
    trace(input) {
        const raw = input?.nums;
        if (!Array.isArray(raw) || raw.length < 1 || raw.length > 4 || !raw.every((x) => Number.isInteger(x))) {
            throw new Error("nums must contain 1 to 4 integers.");
        }

        const freq = new Map();
        for (const v of [...raw].sort((a, b) => a - b)) {
            freq.set(v, (freq.get(v) || 0) + 1);
        }

        const path = [];
        const result = [];
        const steps = [];
        function emit(key, remaining, title, note, badge) {
            const recent = result.slice(-3).map(row => `[${row.join(", ")}]`);
            const entries = [...freq];
            const vars = { remaining, path: path.join(", "), freq: JSON.stringify(entries), count: result.length };
            if (badge === "RETURN") vars.result = JSON.stringify(result);
            steps.push(frame(title, note, vars, { height: 509 + recent.length * 24, path: [...path], entries, key, badge,
                n: raw.length, recent, count: result.length, remaining }, badge, !remaining || badge === "RETURN" ? "emerald" : "brass"));
        }
        function dfs(remaining) {
            if (!remaining) {
                result.push([...path]);
                emit(null, 0, `Record permutation ${result.length}`, "All counts reached zero. Save a copy of the filled slots.", "SAVE");
                return;
            }
            for (const key of freq.keys()) {
                if (!freq.get(key)) continue;
                path.push(key);
                freq.set(key, freq.get(key) - 1);
                emit(key, remaining - 1, `Place ${key}`, "Spend one copy and recurse. Teal marks below each key count available copies.", "PICK");
                dfs(remaining - 1);
                path.pop();
                freq.set(key, freq.get(key) + 1);
                emit(key, remaining, `Restore ${key}`, "Release the last slot and try the next available key in ascending order.", "RESTORE");
            }
        }
        emit(null, raw.length, "Count copies by value", "Each distinct key creates one branch per depth, even when it has several copies.", "START");
        dfs(raw.length);
        emit(null, raw.length, `Return ${result.length} unique permutation${result.length === 1 ? "" : "s"}`, "The original counts are restored. The last few permutations appear above.", "RETURN");
        Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
