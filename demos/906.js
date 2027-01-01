import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "906. Super Palindromes";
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

function appendReverse(y, x) {
    while (x) {
        y = y * 10n + x % 10n;
        x /= 10n;
    }
    return y;
}

function trace({ left, right }) {
    if (![left, right].every(s => /^[1-9]\d{0,17}$/.test(s))) throw Error("Use positive bounds below 10¹⁸.");
    const low = BigInt(left), high = BigInt(right);
    if (low > high) throw Error("The lower bound exceeds the upper bound.");
    const show = playback(), roots = Array.from({ length: 9 }, (_, i) => BigInt(i + 1));
    for (let seed = 1n; seed <= 10000n; ++seed)
        for (let d = -1n; d < 10n; ++d)
            roots.push(appendReverse(d === -1n ? seed : seed * 10n + d, seed));

    let count = 0;
    const range = ["Range", [left, right], ["indigo", "indigo"]];
    show("MIRROR", "Seed 1 makes 11, then 101 through 191.", () => [
        range, ["Roots", ["1…9", "11", "101", "111", "…"]], ["Generated", [roots.length]]
    ]);
    for (const root of roots) {
        if (root >= 1000000000n) continue;
        const square = root * root;
        if (low <= square && square <= high) {
            const reversed = appendReverse(0n, square);
            const match = reversed === square;
            if (match) ++count;
            show(match ? "MATCH" : "REJECT", match ? "The square reads the same both ways." : "Reversing the square changes it.", () => [
                range, ["Root", [String(root)], ["brass"]],
                ["Square", [String(square)], ["teal"]],
                ["Reverse", [String(reversed)], [match ? "emerald" : "crimson"]],
                ["Count", [count], ["emerald"]]
            ]);
        }
    }
    return show("COMPLETE", "All eligible roots checked · " + count + " matches.", () => [
        range, ["Generated", [roots.length]], ["Matches", [count], ["emerald"]]
    ], count);
}

export default {
    id: 906, title, stageOnly: true,
    subtitle: "Mirror each seed with or without a center digit. Test the squares inside the inclusive interval.",
    fields: [
        { key: "left", type: "text", label: "Lower bound", placeholder: "4" },
        { key: "right", type: "text", label: "Upper bound", placeholder: "1000" }
    ],
    presets: [
        { name: "Four hits", input: {"left":"4","right":"1000"} },
        { name: "Single square", input: {"left":"121","right":"121"} },
        { name: "Three-digit roots", input: {"left":"10000","right":"50000"} }
    ],
    randomInput() {
        return { left: String(1 + roll(200)), right: String(500 + roll(20000)) };
    },
    code: `class Solution {

    long long append_rev(long long y, long long x)
    {
        while (x)
        {
            y = y * 10 + x % 10;
            x /= 10;
        }

        return y;
    }

    long long make_pal(int x, int m = -1)
    {
        long long y = x;

        if (m != -1)
            y = y * 10 + m;

        return append_rev(y, x);
    }

    bool is_pal(long long x)
    {
        return append_rev(0, x) == x;
    }

public:
    int superpalindromesInRange(string left, string right) {
        long long ll = stoll(left);
        long long rr = stoll(right);
        vector<long long> pal = {1, 2, 3, 4, 5, 6, 7, 8, 9};

        for (int i = 1; i <= 10000; ++i)
            for (int d = -1; d < 10; ++d)
                pal.push_back(make_pal(i, d));
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
        int ans = 0;

        for (auto p : pal)
        {
            if (p >= 1e9)
                continue;

            long long p2 = p * p;
            if (ll <= p2 && p2 <= rr && is_pal(p2))
                ++ ans;
        }

        return ans;
    }
};`.split("\n"),
    trace
};
