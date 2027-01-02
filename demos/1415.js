import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, svgEl, fitFontSize, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1415. The k-th Lexicographical String of All Happy Strings of Length n";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 90) {
            truncated = true;
            return;
        }
        const snapshot = build();
        const rows = structuredClone(snapshot.slice(0, 24).map(([label, cells, tones = [], count]) =>
            cells.length <= 36 ? [label, cells, tones, count] :
                [label, [...cells.slice(0, 17), "…", ...cells.slice(-17)],
                    [...tones.slice(0, 17), "neutral", ...tones.slice(-17)]]));
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const mobile = width === 420;
                const left = mobile ? 106 : 154;
                const space = width - left - 26;
                let top = 76;
                const bands = rows.map(([label, cells, tones = [], count = cells.length]) => {
                    const size = Math.max(32, ...cells.map(v => String(v).length * 9 + 16));
                    const columns = Math.max(1, Math.min(count, Math.floor(space / size)));
                    const y = top + 22;
                    top += 44 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 80, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                svg.appendChild(svgEl("text", {
                    x: 24, y: 39, fill: TONES.brass.fg, "font-family": FONT_MONO,
                    "font-size": mobile ? 14 : 19, "font-weight": 700
                }, "1415 · Happy strings"));
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    const text = String(value);
                    const limit = Math.max(2, Math.floor((w - 12) / 5.6));
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: fitFontSize(text, w - 12, mobile ? 14 : 17) });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 44 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 42, width - 32, note, done ? "emerald" : "teal", 42);
                host.appendChild(svg);
                if (mobile && host.parentElement) host.parentElement.style.minWidth = "0";
            }
        }] };
        if (done) {
            Object.assign(step, { result, computationComplete: true });
            if (truncated) step.playbackTruncated = true;
        }
        steps.push(step);
        return steps;
    };
}

function trace({ n, k }) {
    const show = playback();
    if (!Number.isInteger(n) || n < 1 || n > 10 || !Number.isInteger(k) || k < 1)
        throw Error("Choose length 1–10 and a positive rank.");
    const buffer = Array(n).fill("·"), results = [];
    let depth = 0, answer;
    const build = () => [
        ["Rank", [k, "found " + results.length]],
        ["Buffer", buffer.map((v, i) => i < depth ? v : "·"),
            buffer.map((_, i) => i === depth - 1 ? "brass" : "neutral")],
        ["Last 6", results.slice(-6), results.slice(-6).map(v => v === answer ? "emerald" : "teal")],
        ["Return", answer === undefined ? [] : [answer || '""'], ["emerald"]]
    ];
    function dfs(index) {
        if (index === n) {
            results.push(buffer.join(""));
            show("SAVE", "String #" + results.length + " = " + results.at(-1), build);
            return;
        }
        for (const c of "abc") {
            if (index && c === buffer[index - 1]) continue;
            buffer[index] = c;
            depth = index + 1;
            if (depth < n) show("PREFIX", "Choose " + c + " at position " + depth + ".", build);
            dfs(index + 1);
        }
    }
    dfs(0);
    // Alphabetical DFS already places the nth_element selection at its rank.
    answer = results.length < k ? "" : results[k - 1];
    depth = 0;
    return show("SELECT", answer ? "Rank " + k + " gives " + answer : "Too few strings. Return an empty string.", build, answer);
}

export default {
    id: 1415, title, stageOnly: true,
    subtitle: "Fill positions alphabetically, skipping adjacent repeats. Select rank k after generating every string.",
    fields: [
        {"key":"n","type":"number","label":"Length","placeholder":"3"},
        {"key":"k","type":"number","label":"Rank","placeholder":"9"}
    ],
    presets: [
        {"name":"Ninth string","input":{"n":3,"k":9}},
        {"name":"Missing rank","input":{"n":1,"k":4}},
        {"name":"Last pair","input":{"n":2,"k":6}}
    ],
    randomInput() {
        return { n: 1 + roll(3), k: 1 + roll(12) };
    },
    code: `class Solution {
public:
    // Depth-first search to generate all happy strings
    void dfs(int index, string &buffer, vector<string> &results)
    {
        int length = buffer.size();

        if (index == 0) // First character case
        {
            for (char c = 'a'; c <= 'c'; ++c)
            {
                buffer[index] = c;
                dfs(index + 1, buffer, results);
            }
        }
        else if (index == length) // Base case: Full string generated
        {
            results.push_back(buffer);
        }
        else // General case: Fill remaining positions
        {
            for (char c = 'a'; c <= 'c'; ++c)
            {
                if (c == buffer[index - 1]) // Avoid consecutive duplicate characters
                    continue;

                buffer[index] = c;
                dfs(index + 1, buffer, results);
            }
        }
    }

    string getHappyString(int n, int k) {
        string buffer(n, ' '); // Buffer to store generated strings
        vector<string> results; // Store all valid happy strings

        dfs(0, buffer, results);

        if (results.size() < k) // Check if k-th string exists
            return "";

        nth_element(begin(results), begin(results) + k - 1, end(results));

        return results[k - 1];
    }
};`.split("\n"),
    trace
};
