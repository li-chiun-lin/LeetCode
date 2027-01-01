import { createAtelierCanvas, drawAtelierHeader, drawPill, TONES, FONT_MONO } from "../site/atelier_svg.js";

const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(phase, note, stats, paint) {
        if (steps.length >= 100 && phase !== "COMPLETE") {
            truncated = true;
            return;
        }
        steps.push({ title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const svg = createAtelierCanvas(width, 470, note);
                const tone = phase === "COMPLETE" ? "emerald" : "brass";
                drawAtelierHeader(svg, { width, title: "658. Find K Closest Elements", badgeText: phase, badgeTone: tone });
                function pill(x, y, w, value, color = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, value, { ...TONES[color], fontFamily: FONT_MONO, fontSize: 16 });
                }
                pill(mobile ? 126 : 218, 33, mobile ? 214 : 390, "Distance heap", "indigo", 28);
                pill(width / 2, 85, width - 44, stats, "teal", 40);
                paint((y, label, values, color, focus = 0) => {
                    const start = Math.max(0, Math.min(focus - 4, values.length - 9));
                    const cells = values.slice(start, start + 9);
                    const pitch = Math.min(100, (width - 34) / Math.max(1, cells.length));
                    const range = values.length > 9 ? "  [" + start + "…" + (start + 8) + "]" : "";
                    pill(width / 2, y - 36, 240, label + range, "indigo", 26);
                    cells.forEach((v, i) => pill(width / 2 + (i - (cells.length - 1) / 2) * pitch,
                        y, pitch - 4, v, color(start + i)));
                });
                pill(width / 2, 429, width - 36, note, tone, 46);
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }] });
    }
    function finish(result) {
        Object.assign(steps.at(-1), { result, computationComplete: true });
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
    return { show, finish };
}

export default {
    id: 658,
    title: "658. Find K Closest Elements",
    subtitle: "Prioritize smaller distances, break ties by value, then sort the selected elements.",
    stageOnly: true,
    fields: [
        {"key":"arr","type":"array","label":"Sorted values","placeholder":"1,2,3,4,5"},
        {"key":"k","type":"number","label":"Count","placeholder":"4"},
        {"key":"x","type":"number","label":"Target","placeholder":"3"}
    ],
    presets: [
        {"name":"Tie at boundary","input":{"arr":[1,2,3,4,5],"k":4,"x":3}},
        {"name":"Duplicates","input":{"arr":[-3,-1,-1,2,4],"k":2,"x":0}},
        {"name":"Outside range","input":{"arr":[2,6,8],"k":1,"x":12}},
        {"name":"Take all","input":{"arr":[1,7],"k":2,"x":4}}
    ],
    randomInput() {
        const arr = Array.from({ length: 7 }, () => roll(17) - 8).sort((a,b) => a-b);
        return { arr, k: 1 + roll(arr.length), x: roll(17) - 8 };
    },
    code: `class Solution {
public:
    bool operator()(pair<int, int> &a, pair<int, int> &b)
    {
        if (a.first == b.first)
            return a.second > b.second;
        else
            return a.first > b.first;
    }
\x20\x20\x20\x20
    vector<int> findClosestElements(vector<int>& arr, int k, int x) {
        priority_queue< pair<int, int>, vector< pair<int, int> >, Solution > pq;
\x20\x20\x20\x20
        for (int a : arr)
        {
            int diff = abs(a - x);
            pq.push(make_pair(diff, a));
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        vector<int> ret(k);
\x20\x20\x20\x20\x20\x20\x20\x20
        while (--k >= 0)
        {
            ret[k] = pq.top().second;
            pq.pop();
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        sort(ret.begin(), ret.end());
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace({ arr, k, x }) {
        const player = playback();
        const { show, finish } = player;
        const pq = [], ret = Array(k).fill("·");
        const before = ([d,a], [e,b]) => d === e ? a < b : d < e;
        function frame(phase, note, index) {
            const pairs = pq.slice(0, 9), output = ret.slice();
            show(phase, note, "x = " + x + "    heap size = " + pq.length, row => {
                row(172, "Distance", pairs.map(p => p[0]), i => i ? "neutral" : "brass");
                row(265, "Heap value", pairs.map(p => p[1]), i => i ? "neutral" : "brass");
                row(358, "ret", output, i => i === index ? "brass" : output[i] === "·" ? "neutral" : "teal", index);
            });
        }
        for (const a of arr) {
            const pair = [Math.abs(a - x), a];
            let i = pq.length;
            while (i && before(pair, pq[(i - 1) >> 1])) {
                pq[i] = pq[(i - 1) >> 1];
                i = (i - 1) >> 1;
            }
            pq[i] = pair;
            if (!player.capped) frame("PUSH", "Insert " + a + " with distance " + pair[0] + ".");
        }
        while (--k >= 0) {
            ret[k] = pq[0][1];
            const last = pq.pop();
            if (pq.length) {
                let i = 0;
                while (2 * i + 1 < pq.length) {
                    let child = 2 * i + 1;
                    if (child + 1 < pq.length && before(pq[child + 1], pq[child])) ++child;
                    if (!before(pq[child], last)) break;
                    pq[i] = pq[child];
                    i = child;
                }
                pq[i] = last;
            }
            if (!player.capped)
                frame("POP", "Place " + ret[k] + " in ret[" + k + "].", k);
        }
        ret.sort((a,b) => a-b);
        frame("COMPLETE", "Sort the selected values in ascending order.");
        return finish(ret);
    }
};
