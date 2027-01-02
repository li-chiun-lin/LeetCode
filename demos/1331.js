import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1331. Rank Transform of an Array";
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
        const state = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 106 : 154;
                const space = width - left - 24;
                const panelY = 66;
                let top = panelY + 8;
                const bands = state.rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(36, ...cells.map(v => 20 + String(v).length * 8));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 20;
                    top += 40 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 118, 33, 198, 28, state.caption, { ...TONES.indigo, fontSize: 14 });
                drawCard(svg, 14, panelY, width - 28, top - panelY + 6);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 18) / 2, y, left - 26, 28, label, { ...TONES.indigo, fontSize: 13 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => {
                        const tone = typeof colors === "string" ? colors : colors[i];
                        drawPill(svg, left + (i % cols + 0.5) * pitch, y + 40 * Math.floor(i / cols),
                            pitch - 4, 32, String(v), { ...(TONES[tone] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: 15 });
                    });
                }
                drawPill(svg, width / 2, top + 40, width - 28, 40, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17
                });
                host.appendChild(svg);
                if (width === 420 && host.parentElement?.style) host.parentElement.style.minWidth = "0";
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

function trace({ arr }, heap) {
    const show = playback(), tmp = [...arr], ranks = new Map(), ret = [];
    let rank = 0, cur = -2147483648, pos = 0;
    function sift(i) {
        while (2 * i + 1 < tmp.length) {
            let child = 2 * i + 1;
            if (tmp[child + 1] < tmp[child]) child++;
            if (tmp[i] <= tmp[child]) break;
            [tmp[i], tmp[child]] = [tmp[child], tmp[i]];
            i = child;
        }
    }
    if (heap) {
        for (let i = Math.floor(tmp.length / 2) - 1; i >= 0; i--) sift(i);
    } else tmp.sort((a, b) => a - b);
    function build() {
        const limit = arr.some(v => String(v).length > 5) ? 3 : 6;
        const start = Math.max(0, ret.length - limit);
        const values = arr.slice(start, start + limit);
        return { caption: heap ? "Min-heap" : "Sorted copy", rows: [
            [heap ? "Heap" : "Pending", tmp.slice(pos, pos + 8), ["brass"]],
            ["Latest", [...ranks].slice(-4).map(([v, r]) => v + " → " + r), "teal"],
            ["From " + start, values, values.map(v => ranks.has(v) ? "teal" : "neutral")],
            ["Ranks", values.map((_, i) => ret[start + i] ?? "–"), "emerald"]
        ] };
    }
    show("ORDER", heap ? "The smallest value sits at the root." : "Read the sorted copy from left to right.", build);
    while (pos < tmp.length) {
        const p = tmp[pos];
        if (heap) {
            tmp[0] = tmp.at(-1);
            tmp.pop();
            sift(0);
        } else pos++;
        const fresh = p !== cur;
        if (fresh) {
            rank++;
            cur = p;
        }
        ranks.set(p, rank);
        show(fresh ? "NEW RANK" : "REUSE", p + " maps to rank " + rank, build);
    }
    for (const v of arr) {
        ret.push(ranks.get(v));
        show("LOOKUP", "Index " + (ret.length - 1) + " · " + v + " → " + ranks.get(v), build);
    }
    return show("COMPLETE", rank + " distinct ranks across " + arr.length + " positions.", build, ret);
}

export default {
    id: 1331, title, stageOnly: true,
    subtitle: "Assign one rank per distinct value, then look up ranks in the original order.",
    fields: [
        { key: "arr", type: "array", label: "Values" }
    ],
    presets: [
        { name: "Mixed", input: { arr: [40,10,20,30] } },
        { name: "Duplicates", input: { arr: [3,-1,3,2,-1] } },
        { name: "Equal", input: { arr: [5,5,5] } },
        { name: "Empty", input: { arr: [] } }
    ],
    randomInput() {
        return { arr: Array.from({ length: 7 }, () => roll(9) - 4) };
    },
    approaches: [
        { name: "Min-heap and rank map", stageOnly: true, trace: input => trace(input, true), code: `class Solution {
public:
    vector<int> arrayRankTransform(vector<int>& arr) {
        priority_queue<int, vector<int>, greater<int>> pq(arr.begin(), arr.end());
        int rank = 0;
        int cur = INT_MIN;
        map<int, int> rm;
        vector<int> ret(arr.size());

        while (pq.size())
        {
            int p = pq.top();
            pq.pop();

            if (cur != p)
            {
                ++ rank;
                cur = p;
            }

            rm[p] = rank;
        }

        for (int i = 0; i < arr.size(); ++i)
            ret[i] = rm[arr[i]];


        return ret;
    }
};`.split("\n") },
        { name: "Sorted copy and rank map", stageOnly: true, trace: input => trace(input, false), code: `class Solution {
public:
    vector<int> arrayRankTransform(vector<int>& arr) {
        int rank = 0;
        int cur = INT_MIN;
        map<int, int> rm;
        vector<int> ret(arr.size());
        vector<int> tmp = arr;

        sort(begin(tmp), end(tmp), less<>());

        for (int p : tmp)
        {
            if (cur != p)
            {
                ++ rank;
                cur = p;
            }

            rm[p] = rank;
        }

        for (int i = 0; i < arr.size(); ++i)
            ret[i] = rm[arr[i]];

        return ret;
    }
};`.split("\n") }
    ]
};
