import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1567. Maximum Length of Subarray With Positive Product";
const roll = n => Math.floor(Math.random() * n);

function playback(caption = "Signed suffixes") {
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
    const show = playback();
    let pos = 0, neg = 0, best = 0, end = 0;
    const positive = [], negative = [];
    const build = () => [
        ["Values", nums, nums.map((_, j) => j === positive.length - 1 ? "brass" : "neutral")],
        ["Positive", nums.map((_, i) => positive[i] ?? "·"), "teal"],
        ["Negative", nums.map((_, i) => negative[i] ?? "·"), "crimson"],
        ["Best run", nums.slice(end - best, end), "emerald"], ["Length", [best]]
    ];
    for (const x of nums) {
        if (neg) neg++;
        pos++;
        if (x < 0) [pos, neg] = [neg, pos];
        else if (!x) pos = neg = 0;
        positive.push(pos);
        negative.push(neg);
        if (pos > best) {
            best = pos;
            end = positive.length;
        }
        show(x < 0 ? "SWAP" : x ? "EXTEND" : "RESET", "Ending here: positive " + pos + ", negative " + neg + ".", build);
    }
    return show("LONGEST", "Longest positive product length = " + best, build, best);
}

export default {
    id: 1567, title, stageOnly: true,
    subtitle: "Extend positive and negative suffix lengths. A negative swaps their signs and zero resets both.",
    fields: [
        {"key":"nums","type":"array","label":"Values","placeholder":"1,-2,-3,4"}
    ],
    presets: [
        {"name":"Sign swap","input":{"nums":[1,-2,-3,4]}},
        {"name":"Zero break","input":{"nums":[0,1,-2,-3,-4]}},
        {"name":"No positive","input":{"nums":[-1,0,-2]}}
    ],
    randomInput() {
        return { nums: Array.from({ length: 7 }, () => roll(7) - 3) };
    },
    code: `class Solution {
public:
    int getMaxLen(vector<int>& nums) {
        int ret = 0;
        int pos = 0;
        int neg = 0;
        for (int x : nums)
        {
            if (neg)
                ++ neg;
            ++ pos;
            if (x < 0)
                swap(pos, neg);
            else if (x == 0)
            {
                pos = 0;
                neg = 0;
            }
            ret = max(ret, pos);
        }
        return ret;
    }
};`.split("\n"),
    trace
};
