import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1365. How Many Numbers Are Smaller Than the Current Number";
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
        const [metric, ...rows] = structuredClone(build());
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
                pill(110, 33, 184, metric, "indigo", 28);
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const limit = Math.floor((w - 16) / 5.3);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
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

export function trace({ nums }) {
    if (!nums.every(x => Number.isInteger(x) && x >= 0 && x <= 100))
        throw Error("Enter integers from 0 to 100.");
    const show = playback(), sorted = [...nums].sort((a, b) => a - b);
    const rank = new Map(), ret = [];
    let index = 0, lookup = false;
    const build = () => {
        const value = (lookup ? nums : sorted)[index];
        const offset = i => Math.max(0, Math.min(i - 2, nums.length - 6));
        const a = offset(lookup ? rank.get(value) - 1 : index), b = offset(lookup ? index : 0);
        const keys = sorted.slice(a, a + 6), input = nums.slice(b, b + 6);
        return ["Index " + index,
            ["Sorted", keys, keys.map((v, i) => v === value ? (!lookup && a + i === index ? "brass" : "teal") : "neutral")],
            ["Rank", keys.map(v => rank.get(v) ?? "·"), keys.map(v => v === value ? "teal" : "neutral")],
            ["Original", input, input.map((_, i) => lookup && b + i === index ? "brass" : "neutral")],
            ["Smaller", input.map((_, i) => ret[b + i] ?? "·"), input.map((_, i) => b + i < ret.length ? "emerald" : "neutral")]
        ];
    };
    show("SORT", "Sort a copy and preserve the original positions.", build);
    sorted.forEach((v, i) => {
        index = i;
        const first = !rank.has(v);
        if (first) rank.set(v, i + 1);
        show(first ? "RANK" : "REUSE", "First rank of " + v + " is " + rank.get(v) + ".", build);
    });
    lookup = true;
    nums.forEach((v, i) => {
        index = i;
        ret.push(rank.get(v) - 1);
        show("LOOKUP", v + " has " + rank.get(v) + " − 1 = " + ret[i] + " smaller values.", build);
    });
    return show("COMPLETE", "Counts follow the original input order.", build, ret);
}

export default {
    id: 1365, title, stageOnly: true,
    subtitle: "Store the first one-based rank of each sorted value. Subtract one in original order.",
    fields: [
        {key: "nums", type: "array", label: "Numbers"}
    ],
    presets: [
        {name: "Duplicates", input: {nums: [8,1,2,2,3]}},
        {name: "Distinct", input: {nums: [6,5,4,8]}},
        {name: "All equal", input: {nums: [7,7,7,7]}}
    ],
    randomInput() {
        return { nums: Array.from({ length: 6 }, () => roll(10)) };
    },
    code: `class Solution {
public:
    vector<int> smallerNumbersThanCurrent(vector<int>& nums) {
        vector<int> tmp = nums;
        vector<int> ret(nums.size());
        map<int, int> rank;

        sort(tmp.begin(), tmp.end());

        for (int i = 0; i < tmp.size(); ++i)
            if (rank[tmp[i]] == 0)
                rank[tmp[i]] = i + 1;

        for (int i = 0; i < nums.size(); ++i)
            ret[i] = rank[nums[i]] - 1;

        return ret;
    }
};`.split("\n"),
    trace
};
