import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "829. Consecutive Numbers Sum";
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
        const rows = build().flatMap(([label, values, colors = []]) => {
            const cells = values.length ? values : ["∅"];
            const longest = Math.max(...cells.map(v => String(v).length));
            const count = Math.min(8, Math.max(1, Math.floor(284 / (20 + 7 * longest))));
            return Array.from({ length: Math.ceil(cells.length / count) }, (_, i) => {
                const start = i * count;
                return [i ? "…" : label, cells.slice(start, start + count), colors.slice(start, start + count)];
            });
        });
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const height = 158 + rows.length * 66;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                const left = width === 420 ? 110 : 176;
                rows.forEach(([label, cells, tones = []], r) => {
                    const y = 106 + 66 * r;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y,
                        pitch - 4, String(v), tones[i], 40));
                });
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal", 44);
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

function trace({ n }) {
    if (!Number.isInteger(n) || n < 1 || n > 1e9) throw Error("Use an integer from 1 to 10⁹.");
    const show = playback(), lengths = [1];
    let ans = 1, k = 1, offset = 0, rest = n;
    function rows() {
        const first = rest / k;
        const terms = rest % k ? ["Remainder " + rest % k] : k > 6 ?
            [first, "…", first + k - 1] : Array.from({ length: k }, (_, i) => first + i);
        return [
            ["Length", [k], ["brass"]], ["Subtract", [n + " − " + offset + " = " + rest]],
            ["Terms", terms, terms.map(() => rest % k ? "crimson" : "teal")],
            ["Lengths", lengths.slice(-8), Array(8).fill("emerald")], ["Ways", [ans], ["emerald"]]
        ];
    }
    show("ONE TERM", "The number itself always works.", rows);
    for (k = 2; k * k < 2 * n; k++) {
        offset = k * (k - 1) / 2;
        rest = n - offset;
        if (rest % k === 0) {
            ans++;
            lengths.push(k);
            show("MATCH", "First term · " + rest + " ÷ " + k + " = " + rest / k, rows);
        } else show("SKIP", rest + " is not divisible by " + k + ".", rows);
    }
    return show("COMPLETE", "Stop at k² ≥ 2n · " + ans + " ways", () => [
        ["Target", [n]], ["Lengths", lengths.slice(-8), Array(8).fill("teal")], ["Ways", [ans], ["emerald"]]
    ], ans);
}

export default {
    id: 829, title, stageOnly: true,
    subtitle: "Subtract the staircase from n and test whether k divides the remainder.",
    fields: [
        {"key":"n","type":"number","label":"Positive integer","placeholder":"15"}
    ],
    presets: [
        {"name":"Four lengths","input":{"n":15}},
        {"name":"Power of two","input":{"n":16}},
        {"name":"Odd square","input":{"n":9}},
        {"name":"Singleton","input":{"n":1}}
    ],
    randomInput() {
        return { n: 1 + roll(100) };
    },
    code: `class Solution {
public:
    int consecutiveNumbersSum(int n) {
        int ans = 1;

        for (int k = 2; k * k < n * 2; ++k)
            if ((n - (k * (k - 1) / 2)) % k == 0)
                ++ ans;

        return ans;
    }
};`.split("\n"),
    trace
};
