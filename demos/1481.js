import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, fitFontSize, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1481. Least Number of Unique Integers after K Removals";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, rows, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const snapshot = structuredClone(rows);
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = snapshot.map(([label, cells, tones = []]) => {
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
                    const limit = Math.floor((w - 14) / 6);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: fitFontSize(text, w - 14, width === 420 ? 14 : 17) });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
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

function trace({ arr, k }) {
    const show = playback(), hit = new Map();
    for (const x of arr) hit.set(x, (hit.get(x) || 0) + 1);
    const keys = [...hit.keys()].sort((a, b) => a - b);
    const freq = keys.map(x => hit.get(x));
    show("COUNT", "Count occurrences of each distinct value.",
        [["Input", arr], ["Value", keys], ["Count", freq]]);
    freq.sort((a, b) => b - a);
    const rows = () => [
        ["Counts", freq, freq.map((v, i) => i !== freq.length - 1 ? "neutral" : v <= k ? "brass" : "crimson")],
        ["Budget", [k]], ["Distinct", [freq.length], ["emerald"]]
    ];
    show("SORT", "The smallest group is on the right.", rows());
    while (freq.length && freq.at(-1) <= k && k) {
        const cost = freq.pop();
        k -= cost;
        show("REMOVE", "Spend " + cost + " to eliminate one value.", rows());
    }
    return show("COMPLETE", k ? "Partial removal leaves the distinct count unchanged." :
        "All removals are accounted for.", rows(), freq.length);
}

export default {
    id: 1481, title, stageOnly: true,
    subtitle: "Sort frequencies in descending order and remove affordable groups from the end.",
    fields: [
        {"key":"arr","type":"array","label":"Values","placeholder":"4,3,1,1,3,3,2"},
        {"key":"k","type":"number","label":"Removals","placeholder":"3"}
    ],
    presets: [
        {"name":"Partial group","input":{"arr":[4,3,1,1,3,3,2],"k":3}},
        {"name":"No budget","input":{"arr":[5,5,4],"k":0}},
        {"name":"Remove all","input":{"arr":[1,2,2],"k":3}}
    ],
    randomInput() {
        return { arr: Array.from({ length: 8 }, () => 1 + roll(4)), k: roll(9) };
    },
    code: `class Solution {
public:
    int findLeastNumOfUniqueInts(vector<int>& arr, int k) {
        map<int, int> hit;

        // count the frequency
        for (int x : arr)
            ++ hit[x];

        vector<int> freq;

        // only the frequency matters, we don't care the exact value of the element.
        for (auto &h : hit)
            freq.push_back(h.second);

        // sort so that the smaller frequency will be at the end.
        sort(begin(freq), end(freq), greater());

        // always remove small frequency elements first.
        while (freq.size() && freq.back() <= k && k)
        {
            k -= freq.back();
            freq.pop_back();
        }

        return freq.size();
    }
};`.split("\n"),
    trace
};
