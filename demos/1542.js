import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1542. Find Longest Awesome Substring";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    return function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) return;
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const left = mobile ? 114 : 164;
                const space = width - left - 26;
                let top = 76;
                const bands = rows.map(([label, cells, tones = []]) => {
                    if (!cells.length) cells = ["–"];
                    const size = Math.max(40, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 23;
                    top += 46 * Math.ceil(cells.length / columns) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const fontSize = Math.min(mobile ? 14 : 17, (w - 14) / (0.63 * String(value).length));
                    drawPill(svg, x, y, w, h, String(value), { ...TONES[tone], fontFamily: FONT_MONO, fontSize });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 46 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (mobile && host.parentElement) host.parentElement.style.minWidth = "0";
            }
        }] };
        if (done) Object.assign(step, { result, computationComplete: true });
        steps.push(step);
        return steps;
    };
}

function trace({ s }) {
    const show = playback();
    if (/[^0-9]/.test(s)) throw Error("Use digits 0 through 9.");
    const n = s.length, dp = Array(1 << 10).fill(n);
    dp[0] = -1;
    let ans = 0, mask = 0, start = 0, i = -1, prior = -1, odd = -1;
    const digits = Array.from({ length: 10 }, (_, j) => j);
    const build = () => [
        ["Input", [...s], [...s].map((_, p) => p === i ? "brass" :
            p >= start && p < start + ans ? "emerald" : "neutral")],
        ["Digit", digits, digits.map(j => j === odd ? "brass" : "neutral")],
        ["Parity", digits.map(j => (mask >> j) & 1), digits.map(j => mask & (1 << j) ? "teal" : "neutral")],
        ["Best", [...s.slice(start, start + ans)], Array(ans).fill("emerald")],
        ["Length", [ans]]
    ];
    show("EMPTY PREFIX", "Mask 0 first occurs at index −1.", build);
    for (i = 0; i < n; i++) {
        mask ^= 1 << Number(s[i]);
        prior = dp[mask];
        odd = -1;
        for (let j = 0; j < 10; j++) {
            const p = dp[mask ^ (1 << j)];
            if (p < prior) {
                prior = p;
                odd = j;
            }
        }
        if (i - prior > ans) {
            ans = i - prior;
            start = prior + 1;
        }
        dp[mask] = Math.min(dp[mask], i);
        show(odd < 0 ? "SAME MASK" : "ONE BIT", "Prefix " + prior + " gives [" + (prior + 1) + ", " + i + "] · " +
            (odd < 0 ? "all even" : "only " + odd + " is odd"), build);
    }
    odd = -1;
    return show("LONGEST", "Maximum rearrangeable length = " + ans, build, ans);
}

export default {
    id: 1542, title, stageOnly: true,
    subtitle: "Toggle digit parity and compare with the earliest equal mask or a mask one bit away.",
    fields: [
        {"key":"s","type":"text","label":"Digit string","placeholder":"3242415"}
    ],
    presets: [
        {"name":"One odd digit","input":{"s":"3242415"}},
        {"name":"All distinct","input":{"s":"12345678"}},
        {"name":"All even","input":{"s":"213123"}},
        {"name":"Leading zeros","input":{"s":"00100"}}
    ],
    randomInput() {
        return { s: Array.from({ length: 10 }, () => String(roll(5))).join("") };
    },
    code: `class Solution {
public:
    int longestAwesome(string s) {
        int n = size(s);
        int ans = 0, mask = 0;
        vector<int> dp(1 << 10, n);

        dp[0] = -1;

        for (int i = 0; i < n; ++i)
        {
            mask ^= 1 << (s[i] - '0');
            ans = max(ans, i - dp[mask]);

            for (int j = 0; j <= 9; ++j)
                ans = max(ans, i - dp[mask ^ (1 << j)]);

            dp[mask] = min(dp[mask], i);
        }

        return ans;
    }
};`.split("\n"),
    trace
};
