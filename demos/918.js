import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "918. Maximum Sum Circular Subarray";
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
    if (!nums.length) throw Error("Enter at least one number.");
    const show = playback();
    let high = nums[0], low = high, best = high, worst = high, sum = high;
    let i = 0, highStart = 0, lowStart = 0, maxRange = [0, 0], minRange = [0, 0];
    let finished = false;
    function build() {
        const start = Math.max(0, i - 9);
        const values = nums.slice(start, start + 10);
        const wrap = worst !== sum && sum - worst > best;
        const [l, r] = wrap ? minRange : maxRange;
        return { rows: [
            ["Numbers", values, values.map((_, k) => {
                const p = start + k;
                if (!finished) return p === i ? "brass" : p < i ? "teal" : "neutral";
                return (p >= l && p <= r) !== wrap ? "emerald" : "neutral";
            }), 58],
            ["Ending", ["max " + high, "min " + low], ["teal", "crimson"], 110],
            ["Overall", ["max " + best, "min " + worst], ["teal", "crimson"], 110],
            ["Total", [sum, worst === sum ? "No wrap" : "Wrap " + (sum - worst)], ["indigo", "brass"], 110]
        ] };
    }
    show("SEED", "Start both nonempty runs at index 0.", build);
    for (i = 1; i < nums.length; i++) {
        const x = nums[i];
        if (high + x < x) highStart = i;
        if (low + x > x) lowStart = i;
        high = Math.max(high + x, x);
        low = Math.min(low + x, x);
        if (high > best) maxRange = [highStart, i];
        if (low < worst) minRange = [lowStart, i];
        best = Math.max(best, high);
        worst = Math.min(worst, low);
        sum += x;
        show("EXTEND OR RESET", "Update both runs ending at index " + i + ".", build);
    }
    i--;
    finished = true;
    const result = worst === sum ? best : Math.max(best, sum - worst);
    const reason = worst === sum ? "Reject the empty complement" : result > best ? "Wrap across the seam" : "Keep the linear maximum";
    return show("COMPLETE", reason + " · " + result, build, result);
}

export default {
    id: 918, title, stageOnly: true,
    subtitle: "Track maximum and minimum subarray sums together. A wrap excludes the minimum segment.",
    fields: [
        {"key":"nums","type":"array","label":"Numbers","placeholder":"5,-3,5"}
    ],
    presets: [
        {"name":"Across the seam","input":{"nums":[5,-3,5]}},
        {"name":"Linear best","input":{"nums":[1,-2,3,-2]}},
        {"name":"All negative","input":{"nums":[-3,-2,-3]}}
    ],
    randomInput() {
        return { nums: Array.from({ length: 7 }, () => roll(19) - 9) };
    },
    code: `class Solution {
public:
    int maxSubarraySumCircular(vector<int>& nums) {
        int n = nums.size();
\x20\x20\x20\x20\x20\x20\x20\x20
        int acc = nums[0];
        int ret = acc;
        int tmp = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        int acc2 = nums[0];
        int ret2 = acc;
        int tmp2 = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        int sum = nums[0];
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 1; i < n; ++i)
        {
            tmp = acc + nums[i];
            acc = max(tmp, nums[i]);
            ret = max(ret, acc);
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            tmp2 = acc2 + nums[i];
            acc2 = min(tmp2, nums[i]);
            ret2 = min(ret2, acc2);
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            sum += nums[i];
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        if (ret2 == sum )
            return ret;
\x20\x20\x20\x20\x20\x20\x20\x20
        return max(ret, sum - ret2);
    }
};`.split("\n"),
    trace
};
