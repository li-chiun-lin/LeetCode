import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "930. Binary Subarrays With Sum";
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
                const top = 64;
                const height = top + rows.length * 60 + 92;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, top, width - 32, rows.length * 60 + 16);
                const left = width === 420 ? 110 : 166;
                rows.forEach(([label, values, colors = []], r) => {
                    const y = top + 38 + r * 60;
                    drawPill(svg, (left + 20) / 2, y, left - 30, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = (width - left - 24) / values.length;
                    values.forEach((v, i) => {
                        const x = left + (i + 0.5) * pitch;
                        drawPill(svg, x, y, pitch - 4, 38, String(v), {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                        });
                    });
                });
                drawPill(svg, width / 2, height - 38, width - 32, 44, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17
                });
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

function strip(label, data, focus, color, limit = 10) {
    const start = Math.max(0, Math.min(focus - Math.floor(limit / 2), data.length - limit));
    const cells = Array.from(data.slice(start, start + limit));
    return [data.length > limit ? label + " @" + start : label, cells, cells.map((_, k) => color(start + k))];
}

function trace({ nums, goal }) {
    if (nums.some(x => x !== 0 && x !== 1)) throw Error("Enter only zeros and ones.");
    const show = playback(), prefix = [0], hit = new Map([[0, 1]]);
    let ans = 0, formula = "—";
    for (const v of nums) {
        const sum = prefix.at(-1) + v;
        prefix.push(sum);
        hit.set(sum, (hit.get(sum) ?? 0) + 1);
        show("PREFIX", "Include the empty prefix with sum zero.", () => [
            strip("Bits", nums, prefix.length - 2, k => k === prefix.length - 2 ? "brass" : "neutral"),
            strip("Prefix", prefix, prefix.length - 1, k => prefix[k] === sum ? "teal" : "neutral", 7),
            ["Count", ["hit[" + sum + "] = " + hit.get(sum)], ["teal"]]
        ]);
    }
    // Binary inputs make first occurrences of prefix sums sorted.
    const keys = [...hit.keys()];
    function build(a) {
        const row = strip("Sum", keys, a, k => k === a ? "brass" : k === a - goal ? "teal" : "neutral", 6);
        return [row, ["Count", row[1].map(k => hit.get(k)), row[2]],
            ["Pairs", [formula], ["teal"]], ["Total", [ans], ["emerald"]]];
    }
    for (const [a, count] of hit) {
        const b = a - goal;
        if (!hit.has(b)) {
            formula = "missing sum " + b;
            show("SKIP", "No matching earlier prefix.", () => build(a));
            continue;
        }
        const add = a === b ? count * (count - 1) / 2 : count * hit.get(b);
        formula = (a === b ? "C(" + count + ",2)" : count + " × " + hit.get(b)) + " = " + add;
        ans += add;
        show("PAIR", "Prefix difference " + a + " − " + b + " = " + goal, () => build(a));
    }
    return show("COMPLETE", ans + " subarrays have sum " + goal + ".", () => build(keys.at(-1)), ans);
}

export default {
    id: 930, title, stageOnly: true,
    subtitle: "Count pairs of prefix sums separated by the goal. Equal sums use pairs within one group.",
    fields: [
        {"key":"nums","type":"array","label":"Binary array","placeholder":"1,0,1,0,1"},
        {"key":"goal","type":"number","label":"Goal","placeholder":"2"}
    ],
    presets: [
        {"name":"Two ones","input":{"nums":[1,0,1,0,1],"goal":2}},
        {"name":"Zero goal","input":{"nums":[0,0,0,0,0],"goal":0}},
        {"name":"Unreachable","input":{"nums":[1,0,0],"goal":2}}
    ],
    randomInput() {
        return { nums: Array.from({ length: 8 }, () => roll(2)), goal: roll(5) };
    },
    code: `class Solution {
public:
    int numSubarraysWithSum(vector<int>& nums, int goal) {
        int n = nums.size();
        int ans = 0;
        vector<int> prefix(n + 1);
        map<int, int> hit;
\x20\x20\x20\x20\x20\x20\x20\x20
        ++hit[0];
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
        {
            prefix[i + 1] = prefix[i] + nums[i];
            ++ hit[prefix[i + 1]];
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        for (auto& h : hit)
        {
            int a = h.first;
            int b = a - goal;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (hit.find(b) == end(hit))
                continue;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (a == b)
                ans += h.second * (h.second - 1) / 2;
            else
                ans += h.second * hit[b];
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return ans;
    }
};`.split("\n"),
    trace
};
