import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "891. Sum of Subsequence Widths";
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
                const top = 64;
                const height = top + 92 + rows.length * 54;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, height - 132);
                const left = width === 420 ? 122 : 184;
                rows.forEach(([label, cells, colors = []], r) => {
                    const y = top + 36 + r * 54;
                    drawPill(svg, (left + 22) / 2, y, left - 34, 30, label, TONES.indigo);
                    const pitch = (width - left - 26) / Math.max(1, cells.length);
                    (cells.length ? cells : ["∅"]).forEach((v, i) => {
                        const limit = Math.floor((pitch - 22) / 5.2);
                        const text = String(v);
                        drawPill(svg, left + (i + 0.5) * pitch, y, pitch - 5, 36,
                            text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                            { ...TONES[colors[i] ?? "neutral"], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                    });
                });
                drawPill(svg, width / 2, height - 35, width - 32, 42, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17
                });
                host.appendChild(svg);
                if (width === 420 && host.parentElement) host.parentElement.style.minWidth = "0";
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
    const a = [...nums].sort((x, y) => x - y), show = playback();
    const mod = 1000000007n, n = a.length;
    let p = 1n, ans = 0n;
    show("SORT", "Each position can supply a maximum or a minimum.", () => ({
        rows: [["Input", [nums.slice(0, 10).join(" · ")]], ["Sorted", [a.slice(0, 10).join(" · ")], ["teal"]]]
    }));
    for (let i = 0; i < n; i++) {
        const j = n - i - 1, before = ans;
        const add = p * BigInt(a[i]), subtract = p * BigInt(a[j]);
        ans = (ans + add - subtract) % mod;
        show("PAIR", "Apply both contributions modulo 1,000,000,007.", () => ({ rows: [
            ["Role", ["Maximum", "Minimum"], ["teal", "crimson"]],
            ["Sorted index", [i, j]],
            ["Value", [a[i], a[j]], ["teal", "crimson"]],
            ["Weight", ["2^" + i + " mod M = " + p], ["brass"]],
            ["Change", ["+" + add, "−" + subtract], ["teal", "crimson"]],
            ["Residue", [before + " → " + ans], ["indigo"]]
        ] }));
        p = p * 2n % mod;
    }
    const result = Number((ans + mod) % mod);
    return show("COMPLETE", "Sum of widths · " + result, () => ({ rows: [
        ["Residue", [String(ans)]], ["Modulus", [String(mod)]], ["Normalized", [result], ["emerald"]]
    ] }), result);
}

export default {
    id: 891, title, stageOnly: true,
    subtitle: "Pair symmetric sorted positions and double their subsequence count each round.",
    fields: [
        { key: "nums", type: "array", label: "Numbers", placeholder: "2,1,3" }
    ],
    presets: [
        { name: "Three values", input: {"nums":[2,1,3]} },
        { name: "Repeated values", input: {"nums":[4,2,2,7,1]} },
        { name: "All equal", input: {"nums":[5,5,5]} }
    ],
    randomInput() {
        return { nums: Array.from({ length: 4 + roll(5) }, () => 1 + roll(25)) };
    },
    code: `class Solution {
public:
    int sumSubseqWidths(vector<int>& nums) {
        sort(begin(nums), end(nums));
        int n = size(nums);
        int m = 1e9 + 7;
        long long p = 1;
        long long ans = 0;

        for (int i = 0; i < n; ++i)
        {
            ans = (ans + p * nums[i] - p * nums[n - i - 1]) % m;
            p = (p * 2) % m;
        }\x20
\x20\x20\x20\x20\x20\x20\x20\x20
        return (ans + m) % m;
    }
};`.split("\n"),
    trace
};
