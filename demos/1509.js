import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1509. Minimum Difference Between Largest and Smallest Value in Three Moves";
const roll = n => Math.floor(Math.random() * n);

function playback(caption) {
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
                const left = width === 420 ? 110 : 154;
                const space = width - left - 24;
                let top = 74;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(35, ...cells.map(v => 16 + String(v).length * 9));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 20;
                    top += 40 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 118, 33, 198, 28, caption, { ...TONES.indigo, fontSize: 14 });
                drawCard(svg, 14, 66, width - 28, top - 60);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 18) / 2, y, left - 26, 28, label, { ...TONES.indigo, fontSize: 13 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => {
                        const tone = typeof colors === "string" ? colors : colors[i];
                        drawPill(svg, left + (i % cols + 0.5) * pitch, y + 40 * Math.floor(i / cols),
                            pitch - 4, 32, String(v), { ...(TONES[tone] ?? TONES.neutral), fontFamily: FONT_MONO,
                                fontSize: Math.min(15, (pitch - 12) / (0.62 * String(v).length || 1)) });
                    });
                }
                drawPill(svg, width / 2, top + 40, width - 28, 40, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: Math.min(width === 420 ? 14 : 17, (width - 56) / (note.length * 0.62))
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

function trace({ nums }) {
    const show = playback("Trim the extremes");
    if (nums.length < 5) return show("SHORTCUT", "Three changes can make all values equal.", () =>
        [["Input", nums], ["Spread", [0], "emerald"]], 0);
    const a = [...nums].sort((x, y) => x - y);
    show("SORT", "Order the values to expose both extremes.", () => [["Input", nums], ["Sorted", a, "teal"]]);
    let best = Infinity, start, end;
    function build(i, r) {
        return () => [
            ["Sorted", a, a.map((_, p) => p < i || p > r ? "crimson" : p === i || p === r ? "brass" : "teal")],
            ["Change", [i + " low", a.length - r - 1 + " high"]],
            ["Best", [a[start] + " to " + a[end], "gap = " + best], "emerald"]
        ];
    }
    for (let i = 0; i <= 3; i++) {
        for (let j = 0; i + j <= 3; j++) {
            const r = a.length - 1 - j, d = a[r] - a[i];
            if (d < best) {
                best = d;
                start = i;
                end = r;
            }
            show("COMPARE", a[r] + " − (" + a[i] + ") = " + d, build(i, r));
        }
    }
    return show("COMPLETE", "Minimum difference = " + best, build(start, end), best);
}

export default {
    id: 1509, title, stageOnly: true,
    subtitle: "Try every split of up to three changes between the two ends of the sorted array.",
    fields: [
        {"key":"nums","type":"array","label":"Values","placeholder":"1,5,0,10,14"}
    ],
    presets: [
        {"name":"Both ends","input":{"nums":[1,5,0,10,14]}},
        {"name":"Short array","input":{"nums":[5,3,2,4]}},
        {"name":"Repeated center","input":{"nums":[-7,4,4,4,6,21]}}
    ],
    randomInput() {
        return { nums: Array.from({ length: 4 + roll(6) }, () => roll(41) - 10) };
    },
    code: `class Solution {
public:
    int minDifference(vector<int>& nums) {
        if (nums.size() < 5)
            return 0;
        
        sort(nums.begin(), nums.end());
        
        // we can reduce the difference by 'removing' element at both ends.
        // when we say 'remove', we actually mean: 
        // 1. select nums[0] and change it to nums[1], or
        // 2. select nums[n - 1] and change it to nums[n - 2].
        // both case will reduce the difference between largest and smallest elements.
        
        int n = nums.size();
        int ret = INT_MAX;
        
        // check if we remove i elements from left and remove j elements from right.
        for (int i = 0; i <= 3; ++i)
        {
            for (int j = 0; i + j <= 3; ++j)
            {
                int d = nums[n - 1 - j] - nums[i];
                ret = min(ret, d);
            }
        }
        
        return ret;
    }
};`.split("\n"),
    trace
};
