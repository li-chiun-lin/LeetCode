import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1027. Longest Arithmetic Subsequence";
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
                const left = width === 420 ? 108 : 160;
                const space = width - left - 24;
                let top = 76;
                const bands = state.rows.map(([label, cells, colors = []]) => {
                    const size = Math.max(40, ...cells.map(v => String(v).length * 10 + 22));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 21;
                    top += 44 * Math.max(1, Math.ceil(cells.length / cols)) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 20) / 2, y, left - 30, 30, label, TONES.indigo);
                    const pitch = space / cols;
                    if (!cells.length) drawPill(svg, left + 32, y, 56, 32, "∅", TONES.neutral);
                    cells.forEach((v, i) => drawPill(svg, left + (i % cols + .5) * pitch,
                        y + 44 * Math.floor(i / cols), pitch - 5, 34, v,
                        { ...TONES[colors[i] ?? "neutral"], fontFamily: FONT_MONO, fontSize: width === 420 ? 15 : 18 }));
                }
                drawPill(svg, width / 2, top + 42, width - 32, 42, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: 15 });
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
    const dp = nums.map(() => new Map()), show = playback();
    let best = 0, end = 0, delta = 0;
    for (let i = 0; i < nums.length; i++) {
        for (let j = 0; j < i; j++) {
            const d = nums[i] - nums[j];
            const prev = dp[j].get(d);
            const length = prev === undefined ? 2 : prev + 1;
            dp[i].set(d, length);
            if (length > best) {
                best = length;
                end = i;
                delta = d;
            }
            show(prev ? "EXTEND" : "PAIR", "dp[" + i + "][" + d + "] = " + length, () => ({
                rows: [
                    ["Numbers", nums.slice(0, 16), nums.slice(0, 16).map((_, k) => k === i ? "brass" : k === j ? "teal" : "neutral")],
                    ["Indices", ["j = " + j, "i = " + i], ["teal", "brass"]],
                    ["Step", [nums[i] + " − " + nums[j] + " = " + d]],
                    ["Length", [prev ?? "new", length, "Best " + best], ["teal", "brass", "emerald"]]
                ]
            }));
        }
    }
    return show("COMPLETE", "Longest arithmetic subsequence · " + best, () => ({
        rows: [
            ["Sequence", Array.from({ length: Math.min(12, best) }, (_, k) => nums[end] - (best - 1 - k) * delta)],
            ["Step", [delta], ["teal"]], ["Length", [best], ["emerald"]]
        ]
    }), best);
}

export default {
    id: 1027, title, stageOnly: true,
    subtitle: "Store the length ending at each index for each difference.",
    fields: [
        {"key":"nums","type":"array","label":"Numbers","placeholder":"3,6,9,12"}
    ],
    presets: [
        {"name":"Equal steps","input":{"nums":[3,6,9,12]}},
        {"name":"Skip values","input":{"nums":[9,4,7,2,10]}},
        {"name":"Zero difference","input":{"nums":[5,5,1,5]}}
    ],
    randomInput() {
        return { nums: Array.from({ length: 8 }, () => roll(16)) };
    },
    code: `class Solution {
public:
    int longestArithSeqLength(vector<int>& nums) {
        int n = nums.size();
        int ret = 0;
        vector<unordered_map<int, int>> dp(n);

        for (int i = 0; i < n; ++i)
            for (int j = 0; j < i; ++j)
            {
                int d = nums[i] - nums[j];
                dp[i][d] = dp[j].count(d) > 0 ? dp[j][d] + 1 : 2;
                ret = max(ret, dp[i][d]);
            }

        return ret;
    }
};`.split("\n"),
    trace
};
