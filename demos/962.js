import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "962. Maximum Width Ramp";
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
                const left = width === 420 ? 112 : 166;
                const room = width - left - 26;
                let top = 76;
                const bands = state.rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(66, ...cells.map(v => String(v).length * 9 + 20));
                    const cols = Math.min(cells.length, Math.max(1, Math.floor(room / size)));
                    const y = top + 22;
                    top += Math.ceil(cells.length / cols) * 46 + 8;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 62);
                const pill = (x, y, w, text, tone = "neutral") =>
                    drawPill(svg, x, y, w, 35, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                for (const { label, cells, colors, cols, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo");
                    const pitch = room / cols;
                    cells.forEach((v, i) => pill(left + (i % cols + 0.5) * pitch,
                        y + Math.floor(i / cols) * 46, pitch - 5, String(v), colors[i]));
                }
                drawPill(svg, width / 2, top + 38, width - 32, 44, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: 16 });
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
    const show = playback(), stack = [];
    let best = 0, pair = [], i = 0, left = -1;
    function build() {
        const start = Math.max(0, i - 7);
        const values = nums.slice(start, start + 10);
        const colors = values.map((_, j) => start + j === i ? "brass" : start + j === left ? "teal" : "neutral");
        return { rows: [
            ["Index", values.map((_, j) => start + j), colors],
            ["Value", values, colors],
            ["Stack", stack.slice(-8), stack.slice(-8).map(() => "indigo")],
            ["Best", [pair.length ? pair.join(" → ") : "∅", "width " + best], ["teal", "emerald"]]
        ] };
    }
    for (; i < nums.length; ++i) {
        if (!stack.length || nums[stack.at(-1)] > nums[i]) {
            stack.push(i);
            show("PUSH", "New minimum at index " + i + ".", build);
        }
    }
    for (i = nums.length - 1; i > best; --i) {
        while (stack.length && nums[i] >= nums[stack.at(-1)]) {
            left = stack.pop();
            if (i - left > best) {
                best = i - left;
                pair = [left, i];
            }
            show("POP", nums[left] + " ≤ " + nums[i] + " gives width " + i + " − " + left + ".", build);
        }
    }
    [left, i] = pair.length ? pair : [-1, 0];
    return show("COMPLETE", "Maximum ramp width · " + best, build, best);
}

export default {
    id: 962, title, stageOnly: true,
    subtitle: "Push new minima, then pop each left endpoint at its farthest valid right endpoint.",
    fields: [
        {"key":"nums","type":"array","label":"Numbers","placeholder":"6,0,8,2,1,5"}
    ],
    presets: [
        {"name":"Wide ramp","input":{"nums":[6,0,8,2,1,5]}},
        {"name":"Equal ends","input":{"nums":[4,2,1,4]}},
        {"name":"Descending","input":{"nums":[5,4,3,2,1]}}
    ],
    randomInput() {
        return { nums: Array.from({ length: 8 }, () => roll(12)) };
    },
    code: `class Solution {
public:
    int maxWidthRamp(vector<int>& nums) {
        int ans = 0;
        int n = nums.size();
        stack<int> sta;

        for (int i = 0; i < n; ++i)
            if (sta.empty() || nums[sta.top()] > nums[i])
                sta.push(i);

        for (int i = n - 1; i > ans; --i)
        {
            while (sta.size() && nums[i] >= nums[sta.top()])
            {
                ans = max(ans, i - sta.top());
                sta.pop();
            }
        }

        return ans;
    }
};`.split("\n"),
    trace
};
