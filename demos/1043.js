import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1043. Partition Array for Maximum Sum";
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

function trace({ arr, k }) {
    if (!Number.isInteger(k) || k < 1 || k > arr.length) throw Error("Choose k between 1 and the array length.");
    const show = playback(), dp = Array(arr.length + 1).fill(0);
    for (let i = 1; i <= arr.length; i++) {
        let m = 0, best = 0;
        for (let j = 1; j <= k && j <= i; j++) {
            m = Math.max(m, arr[i - j]);
            const prefix = dp[i - j], sum = prefix + m * j;
            best = Math.max(best, sum);
            show("PREFIX " + i, prefix + " + " + m + " × " + j + " = " + sum, () => {
                const start = Math.max(0, i - 10);
                const values = arr.slice(start, start + 10);
                return [
                    ["Array", values, values.map((_, t) => t + start >= i ? "neutral" : t + start >= i - j ? "brass" : "teal")],
                    ["Block", ["length " + j, "max " + m], ["brass", "brass"]],
                    ["Earlier", ["dp[" + (i - j) + "] = " + prefix], ["teal"]],
                    ["Best", [best], ["emerald"]]
                ];
            });
        }
        dp[i] = best;
    }
    return show("COMPLETE", "Maximum sum · " + dp.at(-1), () => [
        ["Prefix", dp.slice(-10).map((_, i, a) => dp.length - a.length + i)],
        ["Best sum", dp.slice(-10), dp.slice(-10).map(() => "emerald")]
    ], dp.at(-1));
}

export default {
    id: 1043, title, stageOnly: true,
    subtitle: "Extend the last block leftward and combine its maximum with the best earlier prefix.",
    fields: [
        {"key":"arr","type":"array","label":"Values","placeholder":"1,15,7,9,2,5,10"},
        {"key":"k","type":"number","label":"Maximum block length","placeholder":"3"}
    ],
    presets: [
        {"name":"Three blocks","input":{"arr":[1,15,7,9,2,5,10],"k":3}},
        {"name":"Singletons","input":{"arr":[3,1,4],"k":1}},
        {"name":"Whole array","input":{"arr":[2,8,1,5],"k":4}}
    ],
    randomInput() {
        return { arr: Array.from({ length: 7 }, () => roll(20)), k: 1 + roll(5) };
    },
    code: `class Solution {
public:
    int maxSumAfterPartitioning(vector<int>& arr, int k) {
        int n = arr.size();
        vector<int> dp(n + 1);
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 1; i <= n; ++i)
        {
            int m = 0;
            int mj = 0;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            for (int j = 1; j <= k && i - j >= 0; ++j)
            {
                m = max(m, arr[i - j]);
                mj = max(mj, dp[i - j] + m * j);
            }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            dp[i] = mj;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return dp[n];
    }
};`.split("\n"),
    trace
};
