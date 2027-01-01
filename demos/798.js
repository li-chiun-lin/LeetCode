import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "798. Smallest Rotation with Highest Score";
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
        const state = build();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const height = 162 + state.length * 56;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, height - 138);
                const pill = (x, y, w, value, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                const left = width === 420 ? 112 : 176;
                state.forEach(([label, values, colors = []], row) => {
                    const y = 102 + row * 56;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / values.length;
                    values.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 4, v, colors[i]));
                });
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal", 44);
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

function trace({ nums }) {
    const n = nums.length;
    if (!n || !nums.every(v => Number.isInteger(v) && v >= 0 && v < n)) throw Error("Use values from 0 to n − 1.");
    const show = playback(), sweep = Array(n).fill(0);
    let count = 0, best = -1, k = 0;
    const frame = (i, plus, minus) => () => {
        const start = Math.max(0, Math.min(i - 2, n - 6));
        const part = sweep.slice(start, start + 6);
        const indices = part.map((_, j) => start + j);
        return [
            ["Index", indices, indices.map(j => j === i ? "brass" : "neutral")],
            ["Values", nums.slice(start, start + 6)],
            ["Sweep", part, indices.map(j => j === plus ? "teal" : j === minus ? "crimson" : "neutral")],
            plus === undefined
                ? ["Relative", ["Now " + count, "Max " + best], ["brass", "teal"]]
                : ["Events", ["+1 at " + plus, "−1 at " + minus], ["teal", "crimson"]],
            ["Best k", [plus === undefined ? k : "—"], ["emerald"]]
        ];
    };
    for (let i = 0; i < n; i++) {
        const plus = (i + 1) % n, minus = (i - nums[i] + n + 1) % n;
        sweep[plus]++;
        sweep[minus]--;
        show("MARK", "Record both changes for index " + i + ".", frame(i, plus, minus));
    }
    for (let i = 0; i < n; i++) {
        count += sweep[i];
        const improved = best < count;
        if (improved) {
            best = count;
            k = i;
        }
        show("SWEEP", improved ? "New maximum. Save this rotation." : "Keep the earlier rotation.", frame(i));
    }
    return show("COMPLETE", "Earliest best rotation · " + k, frame(k), k);
}

export default {
    id: 798, title, stageOnly: true,
    subtitle: "Mark where each value starts and stops scoring. Scan relative scores, keeping the first strict improvement.",
    fields: [
        {"key":"nums","type":"array","label":"Values from 0 to n − 1","placeholder":"2,3,1,4,0"}
    ],
    presets: [
        {"name":"Peak","input":{"nums":[2,3,1,4,0]}},
        {"name":"Tie","input":{"nums":[1,3,0,2,4]}},
        {"name":"All zero","input":{"nums":[0,0,0]}}
    ],
    randomInput() {
        const n = 4 + roll(5);
        return { nums: Array.from({ length: n }, () => roll(n)) };
    },
    code: `class Solution {
public:
    int bestRotation(vector<int>& nums) {
        int n = nums.size();
        vector<int> sweep(n);

        /*
        new_index = (i - k + n) % n

        1. start: new_index = n - 1
            this is the highest index
            (i - k + n) % n = n - 1
            1. i - k + n = n - 1
                => k = i + 1
            2. i - k + n = n - 1 + n
                => k = i + 1 + n
            => k = (i + 1) % n
        2. end  : new_index = nums[i]
            this is the lowest index
            (i - k + n) % n = nums[i]
            1. i - k + n = nums[i]
                => k = i - nums[i] + n
            2. i - k + n = nums[i] + n
                => k = i - nums[i]
            => k = (i - nums[i] + n) % n
        */

        for (int i = 0; i < size(nums); ++i)
        {
            ++ sweep[(i + 1) % n];
            -- sweep[(i - nums[i] + n + 1) % n];
        }

        int cnt = 0;
        int m = -1;
        int k = 0;

        for (int i = 0; i < n; ++i)
        {
            cnt += sweep[i];

            if (m < cnt)
            {
                m = cnt;
                k = i;
            }
        }

        return k;
    }
};`.split("\n"),
    trace
};
