import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1438. Longest Continuous Subarray With Absolute Diff Less Than or Equal to Limit";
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
                const left = width === 420 ? 120 : 168;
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
                    const limit = Math.floor((w - 16) / (width === 420 ? 8.5 : 10.5));
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 13 : 16 });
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

function trace({ nums, limit }) {
    if (limit < 0) throw Error("Use a nonnegative limit.");
    const show = playback(), ms = [];
    let left = 0, right = -1;
    const spread = () => ms.at(-1) - ms[0];
    function build() {
        return [
            ["Numbers", nums, nums.map((_, j) => j === right ? "brass" : j >= left && j < right ? "teal" : "neutral")],
            ["Sorted", ms, ms.map(x => x === ms[0] || x === ms.at(-1) ? "indigo" : "neutral")],
            ["Range", ["Δ = " + (ms.length ? spread() : 0), "Limit " + limit]],
            ["Window", ["Left " + left, "Size " + ms.length], ["neutral", "teal"]]
        ];
    }
    for (let i = 0; i < nums.length; ++i) {
        right = i;
        ms.push(nums[i]);
        ms.sort((a, b) => a - b);
        if (spread() > limit) {
            show("OVER LIMIT", spread() + " > " + limit + ". Remove one copy of " + nums[left] + ".", build);
            ms.splice(ms.indexOf(nums[left++]), 1);
            show("SLIDE", "Keep the best length even if still invalid.", build);
        } else show("GROW", "Valid spread. Best length = " + ms.length, build);
    }
    const result = nums.length - left;
    return show("COMPLETE", "Best length = " + nums.length + " − " + left + " = " + result, build, result);
}

export default {
    id: 1438, title, stageOnly: true,
    subtitle: "Insert into a sorted multiset. If the spread exceeds the limit, remove the leftmost value once.",
    fields: [
        {"key":"nums","type":"array","label":"Numbers","placeholder":"10,1,2,4,7,2"},
        {"key":"limit","type":"number","label":"Maximum spread","placeholder":"5"}
    ],
    presets: [
        {"name":"Slide once","input":{"nums":[10,1,2,4,7,2],"limit":5}},
        {"name":"Duplicates","input":{"nums":[4,2,2,2,4,4,2,2],"limit":0}},
        {"name":"Invalid final window","input":{"nums":[1,2,3,10],"limit":2}}
    ],
    randomInput() {
        return { nums: Array.from({ length: 8 }, () => 1 + roll(12)), limit: roll(6) };
    },
    code: `class Solution {
public:
    int longestSubarray(vector<int>& nums, int limit) {
        multiset<int> ms;
        int n = nums.size();
        int ret = 0;
        int j = 0;

        for (int i = 0; i < n; ++i)
        {
            ms.insert(nums[i]);

            if (*ms.rbegin() - *ms.begin() > limit)
                ms.erase(ms.find(nums[j ++]));
        }

        return n - j;
    }
};`.split("\n"),
    trace
};
