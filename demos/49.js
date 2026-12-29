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

                paint(state, { svg, label, tile, pill, arc });
                drawCard(svg, 32, H - 91, 856, 73, TONES[badgeTone].border, 1.2);
                label(460, H - 68, title, 818, TONES[badgeTone].fg, 18);
                label(460, H - 41, note, 818, P.text, 15);
                host.appendChild(svg);
            },
        }],
    };
}

function paint({ rows, word, key, index, total, done }, { svg, label, tile, pill, arc }) {
    drawCard(svg, 32, 58, 856, 104);
    pill(145, 110, 160, done ? "Ordered map" : `Word ${index + 1} / ${total}`, "indigo");
    tile(385, 110, 234, 50, done ? `${total} word${total === 1 ? "" : "s"}` : word || '""', "brass");
    arc(510, 110, 613, 110, 0, P.tealBright);
    label(561, 85, done ? "group" : "sort", 96, P.textMuted, 12);
    tile(744, 110, 237, 50, done ? `${rows.length} group${rows.length === 1 ? "" : "s"}` : key || '""', "teal");
    label(127, 187, "SORTED KEY", 165, P.indigo, 13);
    label(590, 187, "MEMBERS IN INPUT ORDER", 510, P.textMuted, 13);
    let y = 207;
    rows.forEach(([signature, words]) => {
        const active = signature === key && !done;
        const h = Math.ceil(words.length / 4) * 48;
        drawCard(svg, 32, y, 856, h, active ? P.brass : P.border);
        tile(127, y + h / 2, 165, 34, signature || '""', active ? "brass" : "indigo", 16);
        arc(217, y + h / 2, 249, y + h / 2, 0, P.teal);
        words.forEach((v, j) => tile(334 + j % 4 * 156, y + 24 + 48 * Math.floor(j / 4), 146, 34,
            v || '""', done ? "emerald" : active && j === words.length - 1 ? "brass" : "teal", 16));
        y += h + 8;
    });
}

export default {
    stageOnly: true,
    id: 49,
    title: "49. Group Anagrams",
    subtitle:
        "Sorts each word to produce its canonical anagram `key` and appends the word to `groups[key]`.",
    presets: [
        { name: "Example 1", input: { strs: ["eat", "tea", "tan", "ate", "nat", "bat"] } },
        { name: "Two Groups", input: { strs: ["abc", "bca", "cab", "xyz", "zyx"] } },
        { name: "Empty String", input: { strs: [""] } },
        { name: "Single Word", input: { strs: ["a"] } },
    ],
    fields: [
        { key: "strs", label: "strs (comma-separated words, up to 10)", type: "array", placeholder: "eat, tea, tan, ate, nat, bat" },
    ],
    code: [
        "vector<vector<string>> groupAnagrams(vector<string>& strs) {",
        "    string key;",
        "    map<string, vector<string>> groups;",
        "    for (int i = 0; i < strs.size(); ++i) {",
        "        key = strs[i];",
        "        sort(key.begin(), key.end());",
        "        groups[key].push_back(strs[i]);",
        "    }",
        "    vector<vector<string>> result;",
        "    for (auto entry : groups)",
        "        result.push_back(entry.second);",
        "    return result;",
        "}",
    ],
    trace(input) {
        let raw = Array.isArray(input?.strs) ? input.strs.map((s) => String(s)) : [];
        if (raw.length === 0) raw = [""];
        if (raw.length > 10 || raw.some((s) => s.length > 12)) {
            throw new Error("strs must have 1 to 10 words, each at most 12 characters.");
        }

        const groups = new Map();
        const steps = [];
        function emit(index, word, key, done) {
            // std::map iterates in key order. Preserve insertion order inside each vector.
            const rows = [...groups.keys()].sort().map(k => [k, [...groups.get(k)]]);
            const height = 305 + rows.reduce((h, [, words]) => h + Math.ceil(words.length / 4) * 48 + 8, 0);
            const vars = { index, word, key, groups: rows.length, result: JSON.stringify(rows.map(([, words]) => words)) };
            steps.push(frame(done ? `Return ${rows.length} group${rows.length === 1 ? "" : "s"}` : `Append word ${index + 1} to its bucket`,
                done ? "Read the map from top to bottom. Each bucket retains the original word order." :
                    "Sort a copy for the key. Append the original word to the matching vector.", vars,
                { height, rows, word, key, index, total: raw.length, done }, done ? "RETURN" : "GROUP", done ? "emerald" : "brass"));
            if (done) {
                // An empty input uses a blank display row, but has no groups.
                const result = input?.strs?.length === 0 ? [] : rows.map(([, words]) => words);
                Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: false });
            }
        }
        for (let i = 0; i < raw.length; ++i) {
            const word = raw[i], key = [...word].sort().join("");
            if (!groups.has(key)) groups.set(key, []);
            groups.get(key).push(word);
            emit(i, word, key, false);
        }
        emit(raw.length, "", "", true);
        return steps;
    },
};
