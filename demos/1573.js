import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1573. Number of Ways to Split a String";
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
        const snapshot = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 108 : 158;
                const space = width - left - 26;
                let top = 78;
                const bands = snapshot.map(([label, cells, tones = []]) => {
                    const size = Math.max(35, ...cells.map(v => String(v).length * 9 + 18));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 46 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const fontSize = Math.min(width === 420 ? 14 : 17, (w - 12) / (0.64 * text.length));
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 30, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 46 * Math.floor(i / columns), pitch - 5, v, tones[i]));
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
    const show = playback();
    if (!/^[01]{3,}$/.test(s)) throw Error("Enter at least three binary digits.");
    const idx = [], tones = [], gaps = [], n = s.length, mod = 1000000007;
    const rows = () => [
        ["Index", Array.from(s, (_, i) => i)], ["Bits", [...s], tones],
        ["Ones at", idx], ["Choices", gaps, ["brass", "teal"]]
    ];
    for (let i = 0; i < n; i++) {
        if (s[i] === "1") {
            idx.push(i);
            tones[i] = "emerald";
        }
        show("SCAN", "Through index " + i + " we have " + idx.length + " ones.", rows);
    }
    if (!idx.length) {
        const count = (n - 1) * (n - 2) / 2 % mod;
        gaps.push(n - 1);
        return show("ANY TWO CUTS", "Choose two of " + (n - 1) + " gaps = " + count, rows, count);
    }
    if (idx.length % 3) return show("UNEVEN", "Ones cannot split evenly. Ways = 0", rows, 0);
    const one = idx.length / 3;
    for (const k of [one, 2 * one]) {
        gaps.push(idx[k] - idx[k - 1]);
        tones.fill(k === one ? "brass" : "teal", idx[k - 1], idx[k]);
        show("CUT " + gaps.length, "Cut after any highlighted bit in this gap.", rows);
    }
    const count = gaps[0] * gaps[1] % mod;
    return show("COMPLETE", gaps.join(" × ") + " = " + count + " ways modulo 1e9+7", rows, count);
}

export default {
    id: 1573, title, stageOnly: true,
    subtitle: "Record the positions of ones and count valid choices for both cuts.",
    fields: [
        {"key":"s","type":"text","label":"Binary string","placeholder":"100101"}
    ],
    presets: [
        {"name":"Two gaps","input":{"s":"100101"}},
        {"name":"Only zeros","input":{"s":"00000"}},
        {"name":"Uneven count","input":{"s":"1010"}},
        {"name":"Six ones","input":{"s":"11011011"}}
    ],
    randomInput() {
        return { s: Array.from({ length: 8 }, () => roll(2)).join("") };
    },
    code: `class Solution {
public:
    int numWays(string s) {
        int m = 1e9 + 7;
        long long n = s.size();
        vector<int> idx;

        // find the indexes of '1'.
        for (int i = 0; i < n; ++i)
            if (s[i] == '1')
                idx.push_back(i);

        // special case:
        // when there is no '1' at all,
        // split the '0's into 3 parts in any possible way.
        if (idx.empty())
            return ((n - 1) * (n - 2) / 2) % m ;

        // if the count of '1' can not be splited evenly,
        if (idx.size() % 3)
            return 0;

        int one = idx.size() / 3;

        // find the left gap and the right gap
        // there should be 1/3 '1's before the left gap, and
        // there should be 1/3 '1's after the right gap.
        long long gap1 = idx[one] - idx[one - 1];
        long long gap2 = idx[idx.size() - one] - idx[idx.size() - one - 1];

        return (gap1 * gap2) % m;
    }
};`.split("\n"),
    trace
};
