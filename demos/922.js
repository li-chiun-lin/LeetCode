import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "922. Sort Array By Parity II";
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

function trace({ nums }) {
    if (!nums.length || nums.filter(x => x % 2).length * 2 !== nums.length)
        throw Error("Provide equal counts of even and odd integers.");
    const a = nums.slice(), show = playback();
    let o = 1, e = 0;
    const build = () => {
        const focus = Math.min(o, e);
        const row = strip("nums", a, focus, k => a[k] % 2 === k % 2 ? "emerald" : "crimson", 7);
        const start = Math.max(0, Math.min(focus - 3, a.length - 7));
        const indices = row[1].map((_, i) => i + start);
        return [
            ["Index", indices, indices.map(i => i === o ? "brass" : i === e ? "teal" : "neutral")],
            row,
            ["Odd", [o < a.length ? "o = " + o + "  →  " + a[o] : "finished"], ["brass"]],
            ["Even", [e < a.length ? "e = " + e + "  →  " + a[e] : "finished"], ["teal"]]
        ];
    };
    while (o < a.length && e < a.length) {
        if (a[o] % 2) {
            show("ODD", "Odd slot correct. Advance o by two.", build);
            o += 2;
        } else if (a[e] % 2 === 0) {
            show("EVEN", "Even slot correct. Advance e by two.", build);
            e += 2;
        } else {
            show("MISMATCH", "Both slots have the wrong parity.", build);
            [a[e], a[o]] = [a[o], a[e]];
            show("SWAP", "Exchange the values and recheck both pointers.", build);
        }
    }
    return show("COMPLETE", "Each value matches its index parity.", build, a);
}

export default {
    id: 922, title, stageOnly: true,
    subtitle: "Advance each pointer by two. Swap when both positions have the wrong parity.",
    fields: [
        {"key":"nums","type":"array","label":"Equal counts of even and odd integers","placeholder":"4,2,5,7"}
    ],
    presets: [
        {"name":"Mixed","input":{"nums":[4,2,5,7]}},
        {"name":"Reversed","input":{"nums":[1,2,3,4,5,6]}},
        {"name":"Aligned","input":{"nums":[0,3,8,1]}}
    ],
    randomInput() {
        const nums = Array.from({ length: 8 }, (_, i) => 2 * roll(10) + i % 2);
        for (let i = nums.length - 1; i > 0; i--) {
            const j = roll(i + 1);
            [nums[i], nums[j]] = [nums[j], nums[i]];
        }
        return { nums };
    },
    code: `class Solution {
public:
    vector<int> sortArrayByParityII(vector<int>& nums) {
        int o = 1;
        int e = 0;
        int n = nums.size();
        int tmp = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        while (o < n && e < n)
        {
            if (nums[o] % 2)
                o += 2;
            else if (nums[e] % 2 == 0)
                e += 2;
            else
            {
                tmp = nums[e];
                nums[e] = nums[o];
                nums[o] = tmp;
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return nums;
    }
};`.split("\n"),
    trace
};
