import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1191. K-Concatenation Maximum Sum";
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
                if (width === 420 && host.parentElement?.style) host.parentElement.style.minWidth = "0";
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


function trace({ arr, k }) {
    const show = playback(), n = arr.length, limit = n * Math.min(k, 2);
    let local = 0, best = 0;
    for (let i = 0; i < limit; i++) {
        const x = arr[i % n], extended = local + x;
        local = Math.max(extended, x);
        best = Math.max(best, local);
        show("SCAN", "Extend (" + extended + ") or restart (" + x + ").", () => {
            const start = Math.max(0, i-7);
            const cells = Array.from({ length: Math.min(12, limit-start) }, (_,j) => arr[(start+j)%n]);
            return [
                ["Copies", cells, cells.map((_,j) => start+j === i ? "brass" : start+j < n ? "teal" : "indigo")],
                ["Ending", [local], ["brass"]], ["Best", [best], ["emerald"]]
            ];
        });
    }
    const sum = arr.reduce((a,b) => a+b, 0), extra = Math.max(0, k-2);
    const bonus = Math.max(0, sum * extra), result = (bonus + best) % 1000000007;
    return show("COMPLETE", "Add the bonus and reduce modulo 1,000,000,007.", () => [
        ["Best", [best]], ["Copy sum", [sum]], ["Extra", [extra]], ["Bonus", [bonus], ["teal"]],
        ["Result", [result], ["emerald"]]
    ], result);
}

export default {
    id: 1191, title, stageOnly: true,
    subtitle: "Scan at most two copies, then add the positive contribution of the remaining copies.",
    fields: [
        { key: "arr", type: "array", label: "Values", placeholder: "1,2" },
        { key: "k", type: "number", label: "Copies", placeholder: "3" }
    ],
    presets: [
        { name: "Positive total", input: { arr: [1,2], k: 3 } },
        { name: "Cross boundary", input: { arr: [1,-2,1], k: 5 } },
        { name: "Empty wins", input: { arr: [-1,-2], k: 7 } },
        { name: "One copy", input: { arr: [3,-1,2], k: 1 } }
    ],
    randomInput() {
        return { arr: Array.from({ length: 6 }, () => roll(11)-5), k: 1 + roll(6) };
    },
    code: `class Solution {
public:
    int kConcatenationMaxSum(vector<int>& arr, int k) {
        int n = arr.size();
        int nn = n * min(k, 2);
        int loc = 0;
        int glo = 0;
        int mod = 1e9 + 7;

        for (int i = 0; i < nn; ++i)
        {
            int x = arr[i % n];
            loc = max(loc + x, x);
            glo = max(glo, loc);
        }

        return (max(0ll, accumulate(begin(arr), end(arr), 0ll) * max(0, k - 2)) + glo) % mod;
    }
};`.split("\n"),
    trace
};
