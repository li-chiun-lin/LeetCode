import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "974. Subarray Sums Divisible by K";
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
                const left = width === 420 ? 100 : 166;
                const room = width - left - 26;
                let top = 76;
                const bands = state.rows.map(([label, cells, colors = []]) => {
                    const values = cells.length ? cells : ["∅"];
                    const size = Math.max(38, ...values.map(v => 19 + String(v).length * 7));
                    const cols = Math.min(values.length, Math.max(1, Math.floor(room / size)));
                    const y = top + 20;
                    top += 42 * Math.ceil(values.length / cols) + 10;
                    return { label, values, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 70, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, top - 54);

                for (const { label, values, colors, cols, y } of bands) {
                    drawPill(svg, (left + 20) / 2, y, left - 30, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = room / cols;
                    values.forEach((v, i) => drawPill(svg, left + (i % cols + 0.5) * pitch,
                        y + 42 * Math.floor(i / cols), pitch - 4, 35, String(v), {
                            ...TONES[colors[i] ?? "neutral"], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                        }));
                }
                drawPill(svg, width / 2, top + 39, width - 32, 40, note,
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
    if (!Number.isInteger(k) || k < 2 || k > 10000) throw Error("Use a divisor between 2 and 10000.");
    const show = playback(), prefix = Array(k).fill(0);
    let acc = 0, total = 0, i = -1;
    prefix[0] = 1;
    function build() {
        const start = Math.max(0, Math.min(i - 3, nums.length - 7));
        const values = nums.slice(start, start + 7);
        const base = Math.max(0, Math.min(acc - 3, k - 7));
        const counts = prefix.slice(base, base + 7);
        const colors = counts.map((_, j) => base + j === acc ? "brass" : "neutral");
        return { rows: [
            ["Numbers", values, values.map((_, j) => start + j === i ? "brass" : start + j < i ? "teal" : "neutral")],
            ["Mod " + k, counts.map((_, j) => base + j), colors],
            ["Counts", counts, colors],
            ["Total", [total], ["emerald"]]
        ] };
    }
    show("SEED", "The empty prefix has remainder zero.", build);
    for (i = 0; i < nums.length; i++) {
        const sum = acc + nums[i];
        acc = (sum % k + k) % k;
        const matches = prefix[acc]++;
        total += matches;
        show("ACCUMULATE", sum + " mod " + k + " = " + acc + " · add " + matches + " earlier matches.", build);
    }
    return show("COMPLETE", total + " subarrays have a sum divisible by " + k + ".", build, total);
}

export default {
    id: 974, title, stageOnly: true,
    subtitle: "Count previous prefixes with the same normalized remainder.",
    fields: [
        {"key":"nums","type":"array","label":"Numbers","placeholder":"4,5,0,-2,-3,1"},
        {"key":"k","type":"number","label":"Divisor","placeholder":"5"}
    ],
    presets: [
        {"name":"Mixed signs","input":{"nums":[4,5,0,-2,-3,1],"k":5}},
        {"name":"Negative prefix","input":{"nums":[-1,2,9],"k":2}},
        {"name":"All zero","input":{"nums":[0,0,0],"k":3}}
    ],
    randomInput() {
        return { nums: Array.from({ length: 7 }, () => roll(15) - 7), k: 2 + roll(6) };
    },
    code: `class Solution {
public:
    int subarraysDivByK(vector<int>& nums, int k) {
        int n = nums.size();
        vector<int> prefix(k);
        int acc = 0;
        int ret = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        prefix[0] = 1;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int x : nums)
        {
            acc += x;
            acc %= k;
            acc += k;
            acc %= k;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            ret += prefix[acc] ++;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace
};
