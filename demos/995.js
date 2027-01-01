import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "995. Minimum Number of K Consecutive Bit Flips";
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
    const n = nums.length;
    if (!nums.every(v => v === 0 || v === 1) || !Number.isInteger(k) || k < 1 || k > n)
        throw Error("Enter bits and a flip length within the array.");
    const starts = Array(n).fill(0), show = playback();
    let flip = 0, ans = 0, i = 0;
    const build = () => {
        const start = Math.min(Math.max(0, i - 3), Math.max(0, n - 8));
        const bits = nums.slice(start, start + 8);
        const flags = starts.slice(start, start + 8);
        return { caption: "Flip length · " + k, rows: [
            ["Index", bits.map((_, j) => start + j)],
            ["Original", bits],
            ["Starts", flags, flags.map((v, j) => !v ? "neutral" : start + j > i - k ? "brass" : "indigo")],
            ["Current", bits.map((v, j) => {
                const pos = start + j;
                return starts.slice(Math.max(0, pos - k + 1), pos + 1).reduce((bit, flag) => bit ^ flag, v);
            }), bits.map((_, j) => start + j === i ? "brass" : start + j < i ? "teal" : "neutral")],
            ["State", [i === n ? "Finished" : "Parity " + flip, "Flips " + ans], ["brass", "teal"]]
        ] };
    };
    for (; i < n; i++) {
        if (i >= k) flip ^= starts[i - k];
        if (flip === nums[i]) {
            if (i + k > n) return show("IMPOSSIBLE", "A flip at index " + i + " would overrun the array → −1", build, -1);
            starts[i] = 1;
            flip ^= 1;
            ans++;
            show("FLIP", "Effective zero · flip indices " + i + " through " + (i + k - 1) + ".", build);
        } else show("KEEP", "Index " + i + " already reads as one.", build);
    }
    return show("COMPLETE", "All effective bits are one · " + ans + " flips", build, ans);
}

export default {
    id: 995, title, stageOnly: true,
    subtitle: "Expire old flip starts and use parity to decide whether the next flip is forced.",
    fields: [
        { key: "nums", type: "array", label: "Bits", placeholder: "0,0,0,1,0,1,1,0" },
        { key: "k", type: "number", label: "Flip length", placeholder: "3" }
    ],
    presets: [
        { name: "Overlapping flips", input: { nums: [0,0,0,1,0,1,1,0], k: 3 } },
        { name: "Short tail", input: { nums: [1,1,0], k: 2 } },
        { name: "Single bits", input: { nums: [0,1,0], k: 1 } },
        { name: "Already set", input: { nums: [1,1,1], k: 2 } }
    ],
    randomInput() {
        return { nums: Array.from({ length: 8 }, () => roll(2)), k: 1 + roll(4) };
    },
    code: `class Solution {
public:
    int minKBitFlips(vector<int>& nums, int k) {
        int n = size(nums);
        int flip = 0;
        int ans = 0;
        vector<bool> is_flipped(n);

        for (int i = 0; i < n; ++i)
        {
            if (i >= k)
                flip ^= is_flipped[i - k];

            if (flip == nums[i])
            {
                if (i + k > n)
                    return -1;

                is_flipped[i] = 1;
                flip ^= 1;
                ++ ans;
            }
        }

        return ans;
    }
};`.split("\n"),
    trace
};
