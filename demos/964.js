import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "964. Least Operators to Express Number";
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

function trace({ x, target }) {
    if (!Number.isInteger(x) || x < 2 || x > 100 || !Number.isInteger(target) || target < 1 || target > 1e8)
        throw Error("Use integers with 2 ≤ x ≤ 100 and 1 ≤ target ≤ 100000000.");
    const show = playback();
    function solve(t, final = false) {
        let sum = x, cnt = 0;
        while (sum < t) {
            sum *= x;
            ++cnt;
        }
        let cost, options, note;
        if (x > t) {
            options = ["units " + (2 * t - 1), "subtract " + (2 * (x - t))];
            cost = Math.min(2 * t - 1, 2 * (x - t));
            note = "Compare copies of x/x with subtracting units from x.";
        } else if (sum === t) {
            cost = cnt;
            options = [x + " ^ " + (cnt + 1)];
            note = "An exact power needs only multiplication.";
        } else {
            const over = sum - t, under = t - sum / x;
            show("SPLIT", "Recurse only on smaller positive differences.", () => ({ rows: [
                ["Target", [t], ["brass"]],
                ["Above", [sum, over < t ? "− " + over : "skip"], ["neutral", "indigo"]],
                ["Below", [sum / x, "+ " + under], ["neutral", "teal"]]
            ] }));
            const l = over < t ? solve(over) + cnt : Infinity;
            const r = solve(under) + cnt - 1;
            cost = Math.min(l, r) + 1;
            options = [l === Infinity ? "skip" : "above " + (l + 1), "below " + (r + 1)];
            note = "Include one operator to join the chosen remainder.";
        }
        const steps = show(final ? "COMPLETE" : "RETURN", note, () => ({ rows: [
            ["Base", [x]], ["Target", [t], ["brass"]],
            ["Choices", options, ["indigo", "teal"]], ["Minimum", [cost], ["emerald"]]
        ] }), final ? cost : undefined);
        return final ? steps : cost;
    }
    return solve(target, true);
}

export default {
    id: 964, title, stageOnly: true,
    subtitle: "Compare subtracting from the next power with adding to the previous power.",
    fields: [
        {"key":"x","type":"number","label":"Base x","placeholder":"3"},
        {"key":"target","type":"number","label":"Target","placeholder":"19"}
    ],
    presets: [
        {"name":"Between powers","input":{"x":3,"target":19}},
        {"name":"Exact power","input":{"x":5,"target":125}},
        {"name":"Below base","input":{"x":7,"target":5}},
        {"name":"Large gap","input":{"x":5,"target":26}}
    ],
    randomInput() {
        return { x: 2 + roll(7), target: 1 + roll(80) };
    },
    code: `class Solution {
public:
    int leastOpsExpressTarget(int x, int target) {
        if (x > target)
            return min(target * 2 - 1, (x - target) * 2);
        else if (x == target)
            return 0;

        long long sum = x;
        int cnt = 0;

        while (sum < target)
        {
            sum *= x;
            ++ cnt;
        }

        if (sum == target)
            return cnt;

        int l = INT_MAX;

        if (sum - target < target)
            l = leastOpsExpressTarget(x, sum - target) + cnt;

        int r = leastOpsExpressTarget(x, target - (sum / x)) + cnt - 1;

        return min(l, r) + 1;
    }
};`.split("\n"),
    trace
};
