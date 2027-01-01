import { TONES, createAtelierCanvas, drawAtelierHeader, drawPill, FONT_MONO } from "../site/atelier_svg.js";

const title = "692. Top K Frequent Words";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const state = structuredClone(build());
        const step = {title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const left = mobile ? 98 : 168;
                let y = 74 + 0;
                const bands = state.rows.map(([label, values, colors = [], size = 42]) => {
                    const columns = Math.max(1, Math.floor((width - left - 16) / size));
                    const pitch = Math.min(size * 1.6, (width - left - 16) / Math.min(columns, values.length || 1));
                    const top = y;
                    y += 46 * Math.max(1, Math.ceil(values.length / columns)) + 8;
                    return {label, values, colors, columns, pitch, top};
                });
                const svg = createAtelierCanvas(width, y + 68, note);
                drawAtelierHeader(svg, {width, title, badgeText: phase, badgeTone: done ? "emerald" : "brass"});
                drawPill(svg, 122, 33, 210, 30, "692 · Frequency ranks", {...TONES.indigo, fontSize: 15});

                for (const {label, values, colors, columns, pitch, top} of bands) {
                    drawPill(svg, left / 2 + 3, top + 21, left - 14, 32, label, {...TONES.indigo, fontSize: mobile ? 13 : 16});
                    values.forEach((v, i) => {
                        const x = left + (i % columns + 0.5) * pitch;
                        const cy = top + 21 + 46 * Math.floor(i / columns);
                        drawPill(svg, x, cy, pitch - 4, 36, String(v), {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: mobile ? 15 : 18
                        });
                    });
                }
                drawPill(svg, width / 2, y + 26, width - 32, 44, note, {...(done ? TONES.emerald : TONES.teal), fontSize: mobile ? 14 : 17});
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }]};
        if (done) Object.assign(step, {result, computationComplete: true, ...(truncated && {playbackTruncated: true})});
        steps.push(step);
        return steps;
    }
    return show;
}


function trace({words, k}) {
    const list = words.split(",").map(w => w.trim());
    if (!list.every(w => /^[a-z]+$/.test(w)) || !Number.isInteger(k) || k < 1 || k > new Set(list).size)
        throw Error("Enter lowercase words and a rank within the distinct word count.");
    const show = playback(), hit = new Map(), ret = [];
    const pairs = () => [...hit.keys()].sort().map(w => [hit.get(w), w]);
    function table(vec, focus) {
        const start = Math.max(0, focus - 7);
        const page = vec.slice(start, start + 12);
        const colors = page.map(([,w], i) => i + start === focus ? "brass" : ret.includes(w) ? "teal" : "");
        const size = page.some(([,w]) => w.length > 10) ? 148 : 96;
        return {rows: [
            ["Word", page.map(([,w]) => w), colors, size],
            ["Hits", page.map(([n]) => n), colors, size],
            ["Top " + k, ret.slice(-12), ret.slice(-12).map(() => "emerald"), size]
        ]};
    }
    for (const word of list) {
        hit.set(word, (hit.get(word) ?? 0) + 1);
        show("COUNT", word + " × " + hit.get(word), () => {
            const vec = pairs();
            return table(vec, vec.findIndex(([,w]) => w === word));
        });
    }
    const vec = pairs();
    show("COPY", "Copy counts and words in alphabetical order.", () => table(vec, -1));
    vec.sort(([a,x], [b,y]) => b - a || (x < y ? -1 : x > y ? 1 : 0));
    show("SORT", "Higher counts first. Break ties alphabetically.", () => table(vec, -1));
    for (let i = 0; i < k; i++) {
        ret.push(vec[i][1]);
        show("SELECT", "Rank " + (i + 1) + " · " + vec[i][1], () => table(vec, i));
    }
    return show("COMPLETE", "Return the first " + k + " ranked words.", () => table(vec, k - 1), ret);
}

export default {
    id: 692,
    title,
    subtitle: "Count words in key order, then sort by decreasing frequency and alphabetical ties.",
    stageOnly: true,
    fields: [
        {"key":"words","type":"text","label":"Comma-separated words","placeholder":"i,love,leetcode,i,love,coding"},
        {"key":"k","type":"number","label":"Ranks","placeholder":"2"}
    ],
    presets: [
        {"name":"Two leaders","input":{"words":"i,love,leetcode,i,love,coding","k":2}},
        {"name":"Alphabetical tie","input":{"words":"pear,fig,apple,fig,pear,apple","k":3}},
        {"name":"One key","input":{"words":"echo,echo","k":1}}
    ],
    randomInput() {
        const words = Array.from({length: 9}, () => ["ash","oak","elm","pine"][roll(4)]);
        return {words: words.join(","), k: 1 + roll(new Set(words).size)};
    },
    code: `class cmp
{
public:
    bool operator()(pair<int, string>& a, pair<int, string>& b)
    {
        if (a.first == b.first)
            return a.second < b.second;
\x20\x20\x20\x20\x20\x20\x20\x20
        return a.first > b.first;
    }
\x20\x20\x20\x20
};

class Solution {
public:
    vector<string> topKFrequent(vector<string>& words, int k) {
        map<string, int> hit;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (auto& w : words)
            ++ hit[w];
\x20\x20\x20\x20\x20\x20\x20\x20
        vector<pair<int, string>> vec;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (auto& h : hit)
            vec.push_back({h.second, h.first});
\x20\x20\x20\x20\x20\x20\x20\x20
        sort(begin(vec), end(vec), cmp());
\x20\x20\x20\x20\x20\x20\x20\x20
        vector<string> ret(k);
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < k; ++i)
            ret[i] = vec[i].second;
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace
};
