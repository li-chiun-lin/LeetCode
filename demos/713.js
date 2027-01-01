import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, TONES, FONT_MONO } from "../site/atelier_svg.js";

const title = "713. Subarray Product Less Than K";
const roll = n => Math.floor(Math.random() * n);

function numbers(value) {
    if (Array.isArray(value)) return value;
    const raw = value.trim();
    return JSON.parse(raw.startsWith("[") ? raw : "[" + raw + "]");
}

function playback(snapshot) {
    const steps = [];
    let truncated = false;
    return function show(phase, note, result) {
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
                const mid = width / 2;
                const svg = createAtelierCanvas(width, 440, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 66, width - 32, 294);
                const pill = (x, y, w, value, tone = "neutral", h = 34) =>
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 15 : 17
                    });
                draw({ svg, width, mid, pill }, state);
                pill(mid, 400, width - 32, note, done ? "emerald" : "teal", 44);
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

function draw({ width, mid, pill }, { cells, start, l, r, k, p, c }) {
    pill(mid, 105, 310, "Product " + p + "   ·   k " + k, p >= k ? "crimson" : "teal");
    const pitch = Math.min(96, (width - 52) / Math.max(1, cells.length));
    cells.forEach((v, j) => {
        const i = start + j, x = mid + (j - (cells.length - 1) / 2) * pitch;
        pill(x, 163, pitch - 4, i, "indigo", 28);
        const tone = i < l || i > r ? "neutral" : p >= k ? "crimson" : "teal";
        pill(x, 215, pitch - 4, v, tone, 50);
        if (i >= l && i <= r && p < k) pill(x, 265, pitch - 4, "↳", "teal", 26);
    });
    pill(mid, 316, 350, "l " + l + "  ·  r " + r + "  ·  count " + c, "brass");
}

function trace({ nums, k }) {
    nums = numbers(nums);
    let p = 1, l = 0, r = -1, c = 0;
    const show = playback(() => {
        const start = Math.max(0, r - 6);
        return { cells: nums.slice(start, start + 7), start, l, r, k, p, c };
    });
    if (k <= 1) return show("COMPLETE", "No positive product is below " + k, 0);
    for (let i = 0; i < nums.length; ++i) {
        r = i;
        p *= nums[r];
        show("EXTEND", "Multiply by " + nums[r] + " → " + p);
        while (p >= k) {
            p /= nums[l++];
            show("SHRINK", "Divide out " + nums[l - 1] + " → " + p);
        }
        c += r - l + 1;
        show("COUNT", "Add " + (r - l + 1) + " valid suffixes ending at " + r);
    }
    return show("COMPLETE", c + " subarrays have product below " + k, c);
}

export default {
    id: 713, title, stageOnly: true,
    subtitle: "Shrink the product window until all suffixes ending at r qualify.",
    fields: [
        {"key":"nums","type":"array","label":"Positive integers","placeholder":"10,5,2,6"},
        {"key":"k","type":"number","label":"Product limit","placeholder":"100"}
    ],
    presets: [
        {"name":"Shrink twice","input":{"nums":[10,5,2,6],"k":100}},
        {"name":"Empty window","input":{"nums":[1,9,2],"k":5}},
        {"name":"Early return","input":{"nums":[1,2,3],"k":1}}
    ],
    randomInput() {
        return { nums: Array.from({ length: 7 }, () => 1 + roll(9)), k: 2 + roll(60) };
    },
    code: `class Solution {
public:
    int numSubarrayProductLessThanK(vector<int>& nums, int k) {
        if (k <= 1)
            return 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        int p = 1;
        int l = 0;
        int c = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int r = 0; r < nums.size(); ++ r)
        {
            p *= nums[r];
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            while (p >= k)
                p /= nums[l ++];
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            c += r - l + 1;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return c;
    }
};`.split("\n"),
    trace
};
