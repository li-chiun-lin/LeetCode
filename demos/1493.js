import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1493. Longest Subarray of 1's After Deleting One Element";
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
        if (done) rows.push(["Return", [result], ["emerald"]]);
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 158;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(34, ...cells.map(v => String(v).length * 9 + 18));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 44 * Math.max(1, Math.ceil(cells.length / columns)) + 4;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO,
                        fontSize: Math.min(width === 420 ? 13 : 16, (w - 10) / (0.63 * String(value).length))
                    });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 30, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 44 * Math.floor(i / columns), pitch - 5, v, tones[i]));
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

function trace({ nums }) {
    if (!nums.length || !nums.every(x => x === 0 || x === 1)) throw Error("Use binary digits.");
    const show = playback(), runs = [], n = nums.length;
    let count = 0, best = 0, pos = 0, pair = -1;
    const build = () => [
        ["Bits", nums, nums.map((v, i) => i === pos ? "brass" : i < pos && v ? "teal" : "neutral")],
        ["Run now", [count]],
        ["Start,len", runs.map(r => r.join(",")), runs.map((_, i) => i === pair || i === pair - 1 ? "brass" : "neutral")],
        ["Best", [best], ["emerald"]]
    ];
    for (; pos < n; pos++) {
        if (nums[pos]) ++count;
        else {
            best = Math.max(best, count);
            runs.push([pos - count, count]);
            count = 0;
        }
        show("SCAN", nums[pos] ? "Extend the current run." : "Store the run and reset its length.", build);
    }
    if (count === n) {
        best = n - 1;
        return show("DELETE", "All ones. Remove one element.", build, best);
    }
    if (count) runs.push([n - count, count]);
    if (!runs.length) return show("EMPTY", "No runs remain.", build, 0);
    for (pair = 1; pair < runs.length; pair++) {
        const [start, len] = runs[pair - 1];
        if (runs[pair][0] === start + len + 1) {
            pos = start + len;
            best = Math.max(best, len + runs[pair][1]);
            show("JOIN", "Delete index " + pos + " for length " + (len + runs[pair][1]) + ".", build);
        }
    }
    pos = n;
    pair = -1;
    return show("COMPLETE", "Longest run after deletion = " + best, build, best);
}

export default {
    id: 1493, title, stageOnly: true,
    subtitle: "Record each run of ones, then join runs separated by a single zero.",
    fields: [
        {"key":"nums","type":"array","label":"Binary array","placeholder":"1,1,0,1,1,1,0,0"}
    ],
    presets: [
        {"name":"Bridge a zero","input":{"nums":[1,1,0,1,1,1,0,0]}},
        {"name":"Mandatory deletion","input":{"nums":[1,1,1]}},
        {"name":"No ones","input":{"nums":[0,0,0]}}
    ],
    randomInput() {
        return { nums: Array.from({ length: 8 }, () => +!!roll(3)) };
    },
    code: `class Solution {
public:
    int longestSubarray(vector<int>& nums) {
        int n = nums.size();
        vector<pair<int, int>> idx;
        int cnt = 0;
        int m = 0;

        //count each segment of 1's
        for (int i = 0; i < n; ++i)
        {
            if (nums[i])
                ++ cnt;
            else
            {
                m = max(m, cnt);
                idx.push_back({i - cnt, cnt});
                cnt = 0;
            }
        }

        // when the last element is 1,
        if (cnt)
        {
            // special case where the whole array are 1's
            if (cnt == n)
                return n - 1;

            idx.push_back({n - cnt, cnt});
        }

        // special case when the whole array are 0's
        if (idx.empty())
            return 0;

        // check if there are two adjacent segments of 1's that have one 0 in between,
        for (int i = 1; i < idx.size(); ++i)
            if (idx[i].first == idx[i - 1].first + idx[i - 1].second + 1)
                m = max(m, idx[i].second + idx[i - 1].second);

        return m;
    }
};`.split("\n"),
    trace
};
