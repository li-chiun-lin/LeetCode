import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, TONES, FONT_MONO } from "../site/atelier_svg.js";

const title = "719. Find K-th Smallest Pair Distance";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, snapshot, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const state = snapshot();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const svg = createAtelierCanvas(width, 420, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, 280);
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 15 : 17
                    });
                }
                draw({ svg, width, mid: width / 2, pill }, state);
                pill(width / 2, 380, width - 32, note, done ? "emerald" : "teal", 44);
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

function draw({ mid, width, pill }, { nums, l, r, m, i, j, count, k }) {
    pill(mid, 102, width - 72, "Search [" + l + ", " + r + "]   ·   distance " + m, "indigo");
    const start = Math.max(0, Math.min(i - 1, nums.length - 6));
    const cells = nums.slice(start, start + 6), pitch = Math.min(110, (width - 52) / cells.length);
    cells.forEach((v, t) => {
        const index = start + t, x = mid + (t - (cells.length - 1) / 2) * pitch;
        const tone = index === i ? "brass" : index > i && index < j ? "teal" : "neutral";
        pill(x, 162, pitch - 4, index === i ? "i" : index === j ? "j" : index, tone, 26);
        pill(x, 206, pitch - 4, v, tone, 44);
    });
    pill(mid, 260, 280, "Pairs ≤ " + m + "   ·   " + (count ?? "—"), "teal");
    pill(mid, 306, 200, "Target " + k, "brass");
}

function trace({ nums, k }) {
    nums = [...nums].sort((a, b) => a - b);
    const show = playback(), n = nums.length;
    if (!Number.isInteger(k) || k < 1 || k > n * (n - 1) / 2) throw Error("Rank must be between 1 and the pair count.");
    let l = 0, r = nums[n - 1] - nums[0], m = r, count, i = -1, j = -1;
    const snapshot = () => ({ nums, k, l, r, m, count, i, j });
    show("SORT", "Bound the distance by the full spread.", snapshot);
    while (l < r) {
        m = l + Math.floor((r - l) / 2);
        count = 0;
        for (i = 0, j = 0; i < n; ++i) {
            while (j < n && nums[j] <= nums[i] + m) ++j;
            count += j - i - 1;
            show("COUNT", "i = " + i + " · j = " + j + " · add " + (j - i - 1) + " pairs", snapshot);
        }
        i = j = -1;
        if (count < k) l = m + 1;
        else r = m;
        show("NARROW", count < k ? "Too few pairs · raise the lower bound." : "Enough pairs · lower the upper bound.", snapshot);
    }
    if (m !== l) count = undefined;
    m = l;
    return show("COMPLETE", "Distance at rank " + k + " = " + l, snapshot, l);
}

export default {
    id: 719, title, stageOnly: true,
    subtitle: "Binary search the smallest distance that includes at least k pairs.",
    fields: [
        {"key":"nums","label":"Numbers","type":"array","placeholder":"1,3,1"},
        {"key":"k","label":"Pair rank","type":"number","placeholder":"1"}
    ],
    presets: [
        {"name":"Duplicates","input":{"nums":[1,3,1],"k":1}},
        {"name":"Middle rank","input":{"nums":[1,6,1,9],"k":4}},
        {"name":"All equal","input":{"nums":[2,2,2],"k":3}}
    ],
    randomInput() {
        return { nums: Array.from({ length: 6 }, () => roll(20)), k: 1 + roll(15) };
    },
    code: `class Solution {
public:
    int smallestDistancePair(vector<int>& nums, int k) {
        sort(begin(nums), end(nums));
        int n = nums.size();
        int l = 0;
        int r = nums.back() - nums[0];

        while (l < r)
        {
            int m = l + (r - l) / 2;
            int c = 0;

            for (int i = 0, j = 0; i < n; ++i)
            {
                while (j < n && nums[j] <= nums[i] + m)
                    ++ j;

                c += j - i - 1;
            }

            if (c < k)
                l = m + 1;
            else
                r = m;
        }

        return l;
    }
};`.split("\n"),
    trace
};
