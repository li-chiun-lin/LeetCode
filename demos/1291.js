import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1291. Sequential Digits";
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

export function trace({ low, high }) {
    if (!Number.isInteger(low) || !Number.isInteger(high) || low < 10 || high > 1e9 || low > high)
        throw Error("Enter ordered bounds from 10 to 1000000000.");
    const show = playback(), result = [], queue = Array.from({ length: 9 }, (_, i) => i + 1);
    const matches = () => [result.length > 6 ? "Last 6" : "Matches", result.slice(-6), result.slice(-6).map(() => "emerald")];
    while (queue.length) {
        const f = queue.shift(), d = f % 10;
        const keep = low <= f && f <= high;
        if (keep) result.push(f);
        const extend = f < high && d < 9;
        if (extend) queue.push(f * 10 + d + 1);
        show(keep ? "ACCEPT" : "SKIP", extend ? "Append digit " + (d + 1) + " and enqueue the new number." :
            d === 9 ? "No digit follows 9." : "Stop growing at the upper bound.", () => [
            ["Range", [low, high]],
            ["Popped", [f], [keep ? "emerald" : "brass"]],
            ["Queue", queue, queue.map((_, i) => extend && i === queue.length - 1 ? "teal" : "neutral")],
            matches()
        ]);
    }
    return show("COMPLETE", result.length + " matches in increasing order.", () => [
        ["Range", [low, high]], ["Matches", result, result.map(() => "emerald")]
    ], result);
}

export default {
    id: 1291, title, stageOnly: true,
    subtitle: "Pop numbers in order and append the next digit when possible.",
    fields: [
        {"key":"low","type":"number","label":"Lower bound","placeholder":"100"},
        {"key":"high","type":"number","label":"Upper bound","placeholder":"300"}
    ],
    presets: [
        {"name":"Three digits","input":{"low":100,"high":300}},
        {"name":"Cross lengths","input":{"low":700,"high":1500}},
        {"name":"Empty range of matches","input":{"low":90,"high":110}}
    ],
    randomInput() {
        const low = 10 + roll(900);
        return { low, high: low + 200 + roll(3000) };
    },
    code: `class Solution {
public:
    vector<int> sequentialDigits(int low, int high) {
        vector<int> ret;
        queue<int> que;

        for (int i = 1; i <= 9; ++i)
            que.push(i);

        while (que.size())
        {
            int f = que.front();
            que.pop();

            if (low <= f && f <= high)
                ret.push_back(f);

            int d = f % 10;

            if (f < high && d < 9)
                que.push(f * 10 + (d + 1));
        }

        return ret;
    }
};`.split("\n"),
    trace
};
