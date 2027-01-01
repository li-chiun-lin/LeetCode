import { TONES, createAtelierCanvas, drawAtelierHeader, drawPill, FONT_MONO } from "../site/atelier_svg.js";

const title = "697. Degree of an Array";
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
                drawPill(svg, 122, 33, 210, 30, "697 · Degree spans", {...TONES.indigo, fontSize: 15});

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


function trace({nums}) {
    if (!Array.isArray(nums) || nums.some(x => !Number.isInteger(x) || x < 0)) throw Error("Use nonnegative integers.");
    const show = playback(), hist = new Map(), d = [];
    let m = 0, best = 2147483647, l = 0, r = nums.length - 1, candidate, span;
    const keys = () => [...hist.keys()].sort((a,b) => a-b);
    function build() {
        const start = Math.max(0, Math.min(l, nums.length - 16));
        const values = nums.slice(start, start + 16);
        const colors = values.map((x,i) => {
            if (candidate === undefined || i + start < l || i + start > r) return "";
            return x === candidate ? "brass" : "teal";
        });
        const entries = keys().slice(0,12);
        return {rows: [
            ["Index", values.map((_,i) => i+start), colors, 52],
            ["Values", values, colors, 52],
            ["Counts", entries.map(x => x + "×" + hist.get(x)), entries.map(x => hist.get(x) === m ? "indigo" : ""), 88],
            ["Degree " + m, d.slice(0,12), d.slice(0,12).map(x => x === candidate ? "brass" : ""), 60],
            ["Span", ["[" + l + ", " + r + "]", "Best " + (span ? best : "—")], ["teal","emerald"], 132]
        ]};
    }
    for (const n of nums) {
        hist.set(n, (hist.get(n) ?? 0) + 1);
        show("COUNT", "Record " + n + " · frequency " + hist.get(n), build);
    }
    const ordered = keys();
    for (const x of ordered) m = Math.max(m, hist.get(x));
    for (const x of ordered) if (hist.get(x) === m) d.push(x);
    show("DEGREE", d.length + " values reach frequency " + m + ".", build);
    for (candidate of d) {
        l = 0;
        r = nums.length - 1;
        while (l < r) {
            if (nums[l] !== candidate) l++;
            else if (nums[r] !== candidate) r--;
            else break;
            show("TRIM", "Move inward toward " + candidate + ".", build);
        }
        if (r - l + 1 < best) {
            best = r - l + 1;
            span = [l,r,candidate];
        }
        show("COMPARE", "Value " + candidate + " spans " + (r-l+1) + " positions.", build);
    }
    if (span) [l,r,candidate] = span;
    return show("COMPLETE", "Return " + best, build, best);
}

export default {
    id: 697,
    title,
    subtitle: "Find the most frequent values, then trim both ends to each candidate’s outer occurrences.",
    stageOnly: true,
    fields: [
        {"key":"nums","type":"array","label":"Nonnegative values","placeholder":"1,2,2,3,1"}
    ],
    presets: [
        {"name":"Tied degree","input":{"nums":[1,2,2,3,1]}},
        {"name":"Long span","input":{"nums":[1,2,2,3,1,4,2]}},
        {"name":"All unique","input":{"nums":[4,3,2,1]}},
        {"name":"Singleton","input":{"nums":[0]}}
    ],
    randomInput() {
        return {nums: Array.from({length: 8}, () => roll(5))};
    },
    code: `class Solution {
public:
    int findShortestSubArray(vector<int>& nums) {
        map<int, int> hist;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int n : nums)
            ++ hist[n];
\x20\x20\x20\x20\x20\x20\x20\x20
        int m = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (auto &p : hist)
            m = max(m, p.second);
\x20\x20\x20\x20\x20\x20\x20\x20
        vector<int> d;
        for (auto &p : hist)
        {
            if (p.second == m)
                d.push_back(p.first);
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        int ret = INT_MAX;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i : d)
        {
            int l = 0;
            int r = nums.size() - 1;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            while (l < r)
            {
                if (nums[l] != i)
                    ++ l;
                else if (nums[r] != i)
                    -- r;
                else
                    break;
            }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            ret = min(ret, r - l + 1);
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace
};
