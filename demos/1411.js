import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1411. Number of Ways to Paint N × 3 Grid";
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
                const left = width === 420 ? 120 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 26));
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
                    const limit = Math.floor((w - 16) / (width === 420 ? 8.5 : 10.5));
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 13 : 16 });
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

function trace({ n }) {
    if (!Number.isInteger(n) || n < 1 || n > 5000) throw Error("Use 1 to 5000 rows.");
    const show = playback(), mod = 1000000007;
    const aba = [0, 6], abc = [0, 6];
    let pre = 1, cur = 0, row = 1;
    const total = () => (aba[pre] + abc[pre]) % mod;
    const build = () => [
        ["Two hues", ["A", "B", "A"], ["crimson", "brass", "crimson"]],
        ["Three", ["A", "B", "C"], ["crimson", "brass", "emerald"]],
        ["Slot", [0, 1], [0, 1].map(k => k === pre ? "teal" : "neutral")],
        ["ABA", aba, [0, 1].map(k => k === pre ? "teal" : "neutral")],
        ["ABC", abc, [0, 1].map(k => k === pre ? "teal" : "neutral")],
        ["Row " + row, [total()], ["emerald"]]
    ];
    show("BASE", "Six ways per pattern for the first row.", build);
    while (row < n) {
        aba[cur] = (3 * aba[pre] + 2 * abc[pre]) % mod;
        abc[cur] = (2 * aba[pre] + 2 * abc[pre]) % mod;
        pre = cur;
        cur = 1 - pre;
        row++;
        show("ROW " + row, "ABA′ = 3 ABA + 2 ABC   ABC′ = 2 ABA + 2 ABC", build);
    }
    return show("COMPLETE", "Total modulo 1,000,000,007 = " + total(), build, total());
}

export default {
    id: 1411, title, stageOnly: true,
    subtitle: "Group rows by color pattern and alternate two storage slots modulo 1,000,000,007.",
    fields: [
        {"key":"n","type":"number","label":"Rows","placeholder":"3"}
    ],
    presets: [
        {"name":"Three rows","input":{"n":3}},
        {"name":"Base case","input":{"n":1}},
        {"name":"Modulo reduction","input":{"n":16}}
    ],
    randomInput() {
        return { n: 1 + roll(12) };
    },
    code: `class Solution {
public:
    int numOfWays(int n) {
        vector<long long> ABA(2), ABC(2);
        int m = 1e9 + 7;
        int cur = 0;
        int pre = 1;

        ABA[pre] = 6;
        ABC[pre] = 6;

        for (int i = 1; i < n; ++i)
        {
            ABA[cur] = (ABA[pre] * 3 + ABC[pre] * 2) % m;
            ABC[cur] = (ABA[pre] * 2 + ABC[pre] * 2) % m;

            pre = cur;
            cur = 1 - pre;
        }

        return (ABA[pre] + ABC[pre]) % m;
    }
};`.split("\n"),
    trace
};
