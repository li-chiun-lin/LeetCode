import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1170. Compare Strings by Frequency of the Smallest Character";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const limit = Math.floor((w - 16) / 6);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = Math.min(180, space / columns);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 48 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420 && host.parentElement) host.parentElement.style.minWidth = "0";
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

function frequency(word) {
    const counts = new Map();
    for (const c of word) counts.set(c, (counts.get(c) || 0) + 1);
    const smallest = [...counts.keys()].sort()[0];
    return [smallest, counts.get(smallest)];
}

export function trace({ queries, words }) {
    const list = JSON.parse(words), show = playback(), result = [];
    const freq = new Map();
    function buckets(g, query) {
        const keys = [...freq.keys()].sort((a, b) => a - b);
        const colors = keys.map(k => query ? k <= g ? "neutral" : "emerald" : k === g ? "brass" : "neutral");
        return [["f", keys, colors], ["Words", keys.map(k => freq.get(k)), colors]];
    }
    for (const word of list) {
        const [letter, g] = frequency(word);
        freq.set(g, (freq.get(g) || 0) + 1);
        show("BUCKET", "Smallest letter " + letter + " occurs " + g + " times.", () => [
            ["Word", [word], ["brass"]], ...buckets(g, false)
        ]);
    }
    const answers = () => [result.length > 10 ? "Last 10" : "Answers", result.slice(-10)];
    for (const query of JSON.parse(queries)) {
        const [letter, g] = frequency(query);
        let count = 0;
        for (let j = 1; j <= g; j++) count += freq.get(j) || 0;
        result.push(list.length - count);
        show("QUERY", "Keep f > " + g + " · " + list.length + " − " + count + " = " + (list.length - count), () => [
            ["Query", [query, letter + "×" + g], ["indigo", "brass"]], ...buckets(g, true), answers()
        ]);
    }
    return show("COMPLETE", result.length + " queries answered.", () => [
        ...buckets(0, true), answers()
    ], result);
}

export default {
    id: 1170, title, stageOnly: true,
    subtitle: "Group words by the count of their smallest letter. Subtract buckets through the query count.",
    fields: [
        {"key":"queries","type":"text","label":"Queries (JSON)","placeholder":"[\"bbb\",\"cc\"]"},
        {"key":"words","type":"text","label":"Words (JSON)","placeholder":"[\"a\",\"aa\",\"aaa\",\"aaaa\"]"}
    ],
    presets: [
        {"name":"Two cutoffs","input":{"queries":"[\"bbb\",\"cc\"]","words":"[\"a\",\"aa\",\"aaa\",\"aaaa\"]"}},
        {"name":"Smallest letter","input":{"queries":"[\"cbd\"]","words":"[\"zaaaz\"]"}},
        {"name":"Ties","input":{"queries":"[\"aa\",\"b\"]","words":"[\"cc\",\"dd\",\"aba\"]"}}
    ],
    randomInput() {
        const list = n => JSON.stringify(Array.from({ length: n }, () =>
            Array.from({ length: 2 + roll(5) }, () => "abc"[roll(3)]).join("")));
        return { queries: list(3), words: list(5) };
    },
    code: `class Solution {
    int f(string& s)
    {
        map<char, int> hit;

        for (char c : s)
            ++ hit[c];

        return (*begin(hit)).second;
    }
public:
    vector<int> numSmallerByFrequency(vector<string>& queries, vector<string>& words) {
        int n = words.size();
        int m = queries.size();
        vector<int> ret(m);
        map<int, int> freq;

        for (int i = 0; i < n; ++i)
            ++ freq[f(words[i])];

        for (int i = 0; i < m; ++i)
        {
            int g = f(queries[i]);
            int c = 0;

            for (int j = 1; j <= g; ++j)
                c += freq[j];

            ret[i] = n - c;
        }

        return ret;
    }
};`.split("\n"),
    trace
};
