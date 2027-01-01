import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "905. Sort Array By Parity";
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
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 110 : 166;
                const room = width - left - 26;
                let y = 80;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(42, ...cells.map(v => 22 + String(v).length * 8));
                    const cols = Math.min(cells.length, Math.max(1, Math.floor(room / size)));
                    const top = y;
                    y += Math.ceil(cells.length / cols) * 44 + 12;
                    return { label, cells, colors, cols, top };
                });
                const svg = createAtelierCanvas(width, y + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                const pill = (x, cy, w, h, value, tone = "neutral") =>
                    drawPill(svg, x, cy, w, h, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                drawCard(svg, 16, 64, width - 32, y - 64);
                for (const { label, cells, colors, cols, top } of bands) {
                    pill((left + 20) / 2, top + 20, left - 32, 30, label, "indigo");
                    const pitch = room / cols;
                    cells.forEach((v, i) => pill(left + (i % cols + 0.5) * pitch,
                        top + 20 + 44 * Math.floor(i / cols), pitch - 5, 36, v, colors[i]));
                }
                pill(width / 2, y + 36, width - 32, 44, note, done ? "emerald" : "teal");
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
    if (!nums.length || nums.some(v => !Number.isInteger(v) || v < 0 || v > 5000))
        throw Error("Enter integers from 0 to 5000.");
    const show = playback(), a = [...nums];
    let i = 0, j = a.length - 1;
    function build() {
        const indices = a.length <= 10 ? a.map((_, k) => k) :
            [...new Set([0, i - 1, i, i + 1, j - 1, j, j + 1, a.length - 1])]
                .filter(k => k >= 0 && k < a.length).sort((x, y) => x - y);
        return [
            ["Index", indices, indices.map(k => k === i || k === j ? "brass" : "neutral")],
            ["Values", indices.map(k => a[k]), indices.map(k => a[k] % 2 ? "indigo" : "teal")],
            ["Pointers", ["i = " + i, "j = " + j], ["brass", "brass"]],
            ["Parity", ["Even", "Odd"], ["teal", "indigo"]]
        ];
    }
    show("START", "Inspect the two ends.", build);
    while (i < j) {
        if (a[i] % 2 === 0) {
            show("LEFT", a[i] + " is even · advance i.", build);
            ++i;
        } else if (a[j] % 2 === 1) {
            show("RIGHT", a[j] + " is odd · retreat j.", build);
            --j;
        } else {
            show("SWAP", "Exchange " + a[i] + " and " + a[j] + ", then move both pointers.", build);
            [a[i], a[j]] = [a[j], a[i]];
            ++i;
            --j;
        }
    }
    return show("COMPLETE", "Even values precede odd values.", build, a);
}

export default {
    id: 905, title, stageOnly: true,
    subtitle: "Advance past even values on the left and odd values on the right. Swap misplaced pairs.",
    fields: [
        { key: "nums", type: "array", label: "Nonnegative integers", placeholder: "3,1,2,4" }
    ],
    presets: [
        { name: "Mixed", input: {"nums":[3,1,2,4]} },
        { name: "Partitioned", input: {"nums":[0,2,7,9]} },
        { name: "Odd first", input: {"nums":[7,3,5,2,6,0]} }
    ],
    randomInput() {
        return { nums: Array.from({ length: 8 }, () => roll(20)) };
    },
    code: `class Solution {
public:
    vector<int> sortArrayByParity(vector<int>& nums) {
        int i = 0;
        int j = nums.size() - 1;
\x20\x20\x20\x20\x20\x20\x20\x20
        while (i < j)
        {
            if (nums[i] % 2 == 0)
                ++ i;
            else if (nums[j] % 2 == 1)
                -- j;
            else
                swap(nums[i ++], nums[j --]);
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return nums;
    }
};`.split("\n"),
    trace
};
