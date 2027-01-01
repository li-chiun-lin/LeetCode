import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "967. Numbers With Same Consecutive Differences";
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
        const state = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 166;
                const room = width - left - 26;
                let top = 76;
                const bands = state.rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(42, ...cells.map(v => String(v).length * 9 + 20));
                    const cols = Math.min(cells.length, Math.max(1, Math.floor(room / size)));
                    const y = top + 22;
                    top += Math.ceil(cells.length / cols) * 46 + 8;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 62);
                const pill = (x, y, w, text, tone = "neutral") =>
                    drawPill(svg, x, y, w, 35, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                for (const { label, cells, colors, cols, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo");
                    const pitch = room / cols;
                    cells.forEach((v, i) => pill(left + (i % cols + 0.5) * pitch,
                        y + Math.floor(i / cols) * 46, pitch - 5, String(v), colors[i]));
                }
                drawPill(svg, width / 2, top + 38, width - 32, 44, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: 16 });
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

function trace({ n, k }) {
    if (!Number.isInteger(n) || n < 2 || n > 9 || !Number.isInteger(k) || k < 0 || k > 9)
        throw Error("Use integers with 2 ≤ n ≤ 9 and 0 ≤ k ≤ 9.");
    const show = playback(), result = [];
    function dfs(remaining, val) {
        const p = val % 10;
        if (!remaining) result.push(val);
        const next = [];
        if (remaining && p + k < 10) next.push(p + k);
        if (remaining && k && p >= k) next.push(p - k);
        show(remaining ? "BRANCH" : "APPEND", remaining ? "Try +" + k + " first, then a distinct lower digit." : "Save " + val + " and backtrack.", () => ({ rows: [
            ["Digits", [...String(val)], Array(n - remaining).fill("brass")],
            ["Next", next, ["teal", "indigo"]],
            ["Recent", result.slice(-6)]
        ] }));
        for (const digit of next) dfs(remaining - 1, val * 10 + digit);
    }
    for (let i = 1; i <= 9; ++i) dfs(n - 1, i);
    return show("COMPLETE", result.length + " numbers with digit gap " + k + ".", () => ({ rows: [
        [result.length > 20 ? "First 20" : "Numbers", result.slice(0, 20)]
    ] }), result);
}

export default {
    id: 967, title, stageOnly: true,
    subtitle: "Explore the larger next digit first. Skip the duplicate branch when k is zero.",
    fields: [
        {"key":"n","type":"number","label":"Digits","placeholder":"3"},
        {"key":"k","type":"number","label":"Difference","placeholder":"7"}
    ],
    presets: [
        {"name":"Wide gap","input":{"n":3,"k":7}},
        {"name":"Same digit","input":{"n":2,"k":0}},
        {"name":"Both branches","input":{"n":2,"k":2}}
    ],
    randomInput() {
        return { n: 2 + roll(3), k: roll(10) };
    },
    code: `class Solution {
    void dfs(int n, int k, int val, vector<int>& ret)
    {
        if (n == 0)
        {
            ret.push_back(val);
        }
        else
        {
            int p = val % 10;
            val *= 10;
            -- n;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if ((p + k) < 10)
                dfs(n, k, val + p + k, ret);
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (k && (p - k) >= 0)
                dfs(n, k, val + p - k, ret);
        }
    }
public:
    vector<int> numsSameConsecDiff(int n, int k) {
        vector<int> ret;
\x20\x20\x20\x20\x20\x20\x20\x20
        -- n;
        for (int i = 1; i <= 9; ++i)
            dfs(n, k, i, ret);
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace
};
