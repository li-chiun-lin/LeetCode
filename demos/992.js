import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "992. Subarrays with K Different Integers";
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
                const left = width === 420 ? 108 : 168;
                let y = 84;
                const bands = state.rows.map(([label, cells, colors = []]) => {
                    const size = Math.max(36, ...cells.map(v => String(v).length * 9 + 20));
                    const cols = Math.max(1, Math.floor((width - left - 26) / size));
                    const top = y;
                    y += 48 * Math.ceil(cells.length / cols);
                    return { label, cells, colors, top, cols };
                });
                const svg = createAtelierCanvas(width, y + 86, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 120, 33, 204, 30, state.caption, { ...TONES.indigo, fontSize: 14 });
                drawCard(svg, 16, 62, width - 32, y - 52);

                for (const { label, cells, colors, top, cols } of bands) {
                    drawPill(svg, left / 2 + 8, top + 18, left - 32, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = (width - left - 26) / Math.min(cols, cells.length);
                    cells.forEach((v, i) => drawPill(svg, left + (i % cols + 0.5) * pitch,
                        top + 18 + Math.floor(i / cols) * 48, pitch - 5, 36, v,
                        { ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: 16 }));
                }
                drawPill(svg, width / 2, y + 48, width - 32, 42, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17 });
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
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

function trace({ nums, k }) {
    if (!nums.length || !nums.every(Number.isInteger) || !Number.isInteger(k) || k < 1)
        throw Error("Enter integers and a positive k.");
    const show = playback();
    const totals = [0, 0];
    function count(limit, pass) {
        const hist = new Map();
        let j = 0, ans = 0;
        for (let i = 0; i < nums.length; i++) {
            const build = () => {
                const start = Math.max(0, i - 7);
                const values = nums.slice(start, start + 8);
                return { caption: "At most " + limit + " distinct", rows: [
                    ["Index", values.map((_, t) => start + t)],
                    ["Window", values, values.map((_, t) => start + t === i && j <= i ? "brass" :
                        start + t >= j && start + t < i ? "teal" : "neutral")],
                    ["Bounds", ["j = " + j, "i = " + i, "types " + hist.size]],
                    ["Totals", totals.map((v, t) => "≤" + (k - t) + " → " + v), ["teal", "indigo"]]
                ] };
            };
            hist.set(nums[i], (hist.get(nums[i]) ?? 0) + 1);
            while (hist.size > limit) {
                const v = nums[j++];
                hist.set(v, hist.get(v) - 1);
                if (!hist.get(v)) hist.delete(v);
                show("SHRINK", "Remove " + v + " from the left to meet the limit.", build);
            }
            ans += i - j + 1;
            totals[pass] = ans;
            show("COUNT", "Add " + (i - j + 1) + " valid suffixes ending at index " + i + ".", build);
        }
        return ans;
    }
    const result = count(k, 0) - count(k - 1, 1);
    return show("COMPLETE", totals.join(" − ") + " = " + result, () => ({
        caption: "Exactly " + k + " distinct", rows: [
            ["At most " + k, [totals[0]], ["teal"]],
            ["At most " + (k - 1), [totals[1]], ["indigo"]],
            ["Exactly", [result], ["emerald"]]
        ]
    }), result);
}

export default {
    id: 992, title, stageOnly: true,
    subtitle: "Subtract the two at-most counts to isolate exactly k distinct values.",
    fields: [
        { key: "nums", type: "array", label: "Numbers", placeholder: "1,2,1,2,3" },
        { key: "k", type: "number", label: "Distinct values", placeholder: "2" }
    ],
    presets: [
        { name: "Repeated pairs", input: { nums: [1,2,1,2,3], k: 2 } },
        { name: "Three distinct", input: { nums: [1,2,1,3,4], k: 3 } },
        { name: "One value", input: { nums: [1,1,1], k: 1 } }
    ],
    randomInput() {
        return { nums: Array.from({ length: 8 }, () => 1 + roll(4)), k: 1 + roll(4) };
    },
    code: `class Solution {
public:
    int subarraysWithKDistinct(vector<int>& nums, int k) {
        auto count = [&](int k)
        {
            int j = 0;
            int ans = 0;
            map<int, int> hist;

            for (int i = 0; i < size(nums); ++i)
            {
                ++ hist[nums[i]];

                while (size(hist) > k)
                {
                    if (-- hist[nums[j]] == 0)
                        hist.erase(nums[j]);

                    ++ j;
                }

                ans += i - j + 1;
            }

            return ans;
        };

        return count(k) - count(k - 1);
    }
};`.split("\n"),
    trace
};
