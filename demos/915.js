import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "915. Partition Array into Disjoint Intervals";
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
        const { rows } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const mobile = width === 420;
                const left = mobile ? 112 : 172;
                let y = 82;
                const bands = rows.map(([label, values, colors = [], size = 36]) => {
                    const cells = values.length ? values : ["∅"];
                    const cols = Math.max(1, Math.floor((width - left - 26) / size));
                    const pitch = (width - left - 26) / Math.min(cols, cells.length);
                    const top = y;
                    y += Math.ceil(cells.length / cols) * 44 + 10;
                    return { label, cells, colors, cols, pitch, top };
                });
                const svg = createAtelierCanvas(width, y + 78, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, y - 58);
                for (const { label, cells, colors, cols, pitch, top } of bands) {
                    drawPill(svg, (left + 20) / 2, top + 18, left - 30, 30, label, { ...TONES.indigo, fontSize: mobile ? 13 : 16 });
                    cells.forEach((value, i) => {
                        const x = left + (i % cols + 0.5) * pitch;
                        drawPill(svg, x, top + 18 + 44 * Math.floor(i / cols), pitch - 5, 36, value, {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: mobile ? 15 : 18
                        });
                    });
                }
                drawPill(svg, width / 2, y + 42, width - 32, 42, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: mobile ? 14 : 17
                });
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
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
    const show = playback(), n = nums.length, lb = Array(n).fill("·");
    let ub = -Infinity, i = n - 1;
    function build() {
        const start = Math.max(0, Math.min(i - 3, n - 8));
        const values = nums.slice(start, start + 8);
        const scanning = ub !== -Infinity;
        return { rows: [
            ["Index", values.map((_, k) => start + k), [], 58],
            ["Numbers", values, values.map((_, k) => scanning ? (start + k <= i ? "brass" : "teal") : "neutral"), 58],
            ["Min right", lb.slice(start, start + 8), values.map((_, k) => start + k === (scanning ? i + 1 : i) ? "teal" : "neutral"), 58],
            ["Bounds", scanning ? [ub, lb[i + 1]] : [], ["brass", "teal"], 100]
        ] };
    }
    lb[i] = nums[i];
    show("SEED", "The last suffix contains just one value.", build);
    for (i = n - 2; i >= 0; i--) {
        lb[i] = Math.min(lb[i + 1], nums[i]);
        show("SUFFIX", "Minimum from index " + i + " onward is " + lb[i] + ".", build);
    }
    for (i = 0; i < n - 1; i++) {
        ub = Math.max(ub, nums[i]);
        if (ub <= lb[i + 1])
            return show("COMPLETE", ub + " ≤ " + lb[i + 1] + " · shortest left length " + (i + 1), build, i + 1);
        show("EXTEND", ub + " > " + lb[i + 1] + " · move the cut right.", build);
    }
    i = n - 2;
    return show("COMPLETE", "No valid partition.", build, -1);
}

export default {
    id: 915, title, stageOnly: true,
    subtitle: "Build suffix minima from the right. Stop at the first prefix maximum that fits.",
    fields: [
        {"key":"nums","type":"array","label":"Numbers","placeholder":"5,0,3,8,6"}
    ],
    presets: [
        {"name":"First valid cut","input":{"nums":[5,0,3,8,6]}},
        {"name":"Equal boundary","input":{"nums":[1,1,1,0,1,12]}},
        {"name":"Already ordered","input":{"nums":[1,2,3]}}
    ],
    randomInput() {
        return { nums: [...Array.from({ length: 6 }, () => roll(10)), 10] };
    },
    code: `class Solution {
public:
    int partitionDisjoint(vector<int>& nums) {
        int n = nums.size();
        vector<int> lb(n, INT_MAX);
        int ub = INT_MIN;
\x20\x20\x20\x20\x20\x20\x20\x20
        lb[n - 1] = nums[n - 1];
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = n - 2; i >= 0; --i)
            lb[i] = min(lb[i + 1], nums[i]);
\x20\x20\x20\x20
        for (int i = 0; i < n - 1; ++i)
            if ((ub = max(ub, nums[i])) <= lb[i + 1])
                return i + 1;
\x20\x20\x20\x20\x20\x20\x20\x20
        return -1;
    }
};`.split("\n"),
    trace
};
