import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1234. Replace the Substring for Balanced String";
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
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const limit = Math.floor((w - 16) / 6);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 48 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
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

function trace({ s }) {
    if (!/^[QWER]+$/.test(s) || s.length % 4) throw Error("Use a multiple of four QWER letters.");
    const show = playback(), k = s.length / 4, cnt = { Q: 0, W: 0, E: 0, R: 0 };
    for (const c of s) ++cnt[c];
    let left = 0, right = -1, best = s.length, start = 0;
    const build = () => {
        const from = Math.max(0, Math.min(right - 8, s.length - 12));
        const chars = [...s.slice(from, from + 12)];
        return [
            ["From " + from, chars, chars.map((_, i) => from+i >= left && from+i <= right ? "brass" : "neutral")],
            ["Outside", Object.entries(cnt).map(([c,n]) => c + " " + n), Object.values(cnt).map(n => n > k ? "crimson" : "teal")],
            ["Limit " + k, ["L " + left, "R " + right, "Best " + best], ["brass", "brass", "emerald"]]
        ];
    };
    for (right = 0; right < s.length; ++right) {
        --cnt[s[right]];
        show("EXPAND", "Remove " + s[right] + " from the outside counts.", build);
        while (left < s.length && Object.values(cnt).every(c => c <= k)) {
            if (right - left + 1 < best) {
                best = right - left + 1;
                start = left;
            }
            show("SHRINK", "All counts fit. Restore the left letter next.", build);
            ++cnt[s[left++]];
        }
    }
    left = start;
    right = start + best - 1;
    for (const c in cnt) cnt[c] = 0;
    for (let i = 0; i < s.length; ++i) if (i < left || i > right) ++cnt[s[i]];
    return show("COMPLETE", "Shortest replacement · " + best, build, best);
}

export default {
    id: 1234, title, stageOnly: true,
    subtitle: "Shrink the replacement window while every outside count stays within n / 4.",
    fields: [
        {"key":"s","type":"text","label":"QWER string","placeholder":"QQQW"}
    ],
    presets: [
        {"name":"Excess Q","input":{"s":"QQQW"}},
        {"name":"Balanced","input":{"s":"QWER"}},
        {"name":"Two excess letters","input":{"s":"QQQWWWER"}}
    ],
    randomInput() {
        return { s: Array.from({length: 12}, () => "QWER"[roll(4)]).join("") };
    },
    code: `class Solution {
public:
    int balancedString(string s) {
        map<int, int> cnt;
        int n = size(s);
        int k = n / 4;
        int ans = n;
        int left = 0;

        auto check = [&]()
        {
            for (auto& [a, c] : cnt)
                if (c > k)
                    return false;

            return true;
        };

        for (char c : s)
            ++ cnt[c];

        for (int right = 0; right < n; ++right)
        {
            -- cnt[s[right]];

            while (left < n && check())
            {
                ans = min(ans, right - left + 1);
                ++ cnt[s[left ++]];
            }
        }

        return ans;
    }
};`.split("\n"),
    trace
};
