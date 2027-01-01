import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "961. N-Repeated Element in Size 2N Array";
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
                    const size = 62;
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
    const show = playback(), hist = new Map();
    const n = nums.length / 2;
    let i = 0;
    function build() {
        const start = Math.max(0, i - 6);
        const window = nums.slice(start, start + 10);
        const keys = [...hist.keys()].filter(x => x !== nums[i]).slice(-5);
        if (i < nums.length) keys.push(nums[i]);
        const colors = keys.map(x => x === nums[i] ? "brass" : "neutral");
        return { rows: [
            ["From " + start, window, window.map((x, j) => j + start === i ? "brass" : x === nums[i] ? "teal" : "neutral")],
            ["Value", keys, colors],
            ["Count", keys.map(x => hist.get(x)), colors],
            ["Goal", [n], ["emerald"]]
        ] };
    }
    for (; i < nums.length; ++i) {
        const x = nums[i], count = (hist.get(x) ?? 0) + 1;
        hist.set(x, count);
        show("COUNT", "Index " + i + " raises the count of " + x + " to " + count + ".", build);
        if (count === n) return show("FOUND", x + " occurs " + n + " times.", build, x);
    }
    return show("COMPLETE", "No count reached the goal.", build, 0);
}

export default {
    id: 961, title, stageOnly: true,
    subtitle: "Count each value until its frequency reaches half the array length.",
    fields: [
        {"key":"nums","type":"array","label":"Numbers","placeholder":"5,1,5,2,5,3"}
    ],
    presets: [
        {"name":"Early match","input":{"nums":[5,1,5,2,5,3]}},
        {"name":"Last match","input":{"nums":[1,2,3,3]}},
        {"name":"Alternating","input":{"nums":[2,1,2,5,3,2]}}
    ],
    randomInput() {
        const x = roll(50);
        const nums = [x, x, x, x + 1, x + 2, x + 3];
        for (let i = nums.length - 1; i > 0; --i) {
            const j = roll(i + 1);
            [nums[i], nums[j]] = [nums[j], nums[i]];
        }
        return { nums };
    },
    code: `class Solution {
public:
    int repeatedNTimes(vector<int>& nums) {
        int n = nums.size() / 2;
        map<int, int> hist;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int x : nums)
            if (++ hist[x] == n)
                return x;
\x20\x20\x20\x20\x20\x20\x20\x20
        return 0;
    }
};`.split("\n"),
    trace
};
