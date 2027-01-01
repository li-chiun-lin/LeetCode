import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1124. Longest Well-Performing Interval";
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

export function trace({ hours }) {
    const show = playback(), visited = new Map(), scores = [];
    let sum = 0, best = 0, end = -1;
    function build(i) {
        const start = Math.max(0, i - 9);
        const days = hours.slice(start, start + 10);
        const colors = days.map((_, j) => start + j === i ? "brass" :
            start + j <= end && start + j > end - best ? "emerald" : "neutral");
        return [
            ["Hours", days, colors],
            ["Prefix", scores.slice(start, start + 10), colors],
            ["Lookup", sum > 0 ? ["Full prefix"] : [sum - 1, "index " + (visited.get(sum - 1) ?? "—")], ["teal"]],
            ["Best", best ? [best, "days " + (end - best + 2) + "–" + (end + 1)] : [0], ["emerald"]]
        ];
    }
    hours.forEach((h, i) => {
        sum += h > 8 ? 1 : -1;
        scores.push(sum);
        let length = i + 1;
        if (sum <= 0) {
            if (!visited.has(sum)) visited.set(sum, i);
            length = visited.has(sum - 1) ? i - visited.get(sum - 1) : 0;
        }
        if (length > best) {
            best = length;
            end = i;
        }
        show(sum > 0 ? "POSITIVE" : "LOOK BACK", "Day " + (i + 1) + " scores " +
            (h > 8 ? "+1" : "−1") + " · interval length " + length, () => build(i));
    });
    return show("COMPLETE", "Longest interval · " + best + " days", () => build(hours.length), best);
}

export default {
    id: 1124, title, stageOnly: true,
    subtitle: "Score each day +1 or −1. Look up the earliest prefix one point below the current score.",
    fields: [
        { key: "hours", type: "array", label: "Daily hours", placeholder: "9,9,6,0,6,6,9" }
    ],
    presets: [
        { name: "Early lead", input: { hours: [9,9,6,0,6,6,9] } },
        { name: "Late rally", input: { hours: [6,7,9,9,8,10] } },
        { name: "At threshold", input: { hours: [8,8,8] } }
    ],
    randomInput() {
        return { hours: Array.from({ length: 9 }, () => 6 + roll(6)) };
    },
    code: `class Solution {
public:
    int longestWPI(vector<int>& hours) {
        int n = hours.size();
        int ans = 0;
        int accu = 0;
        map<int, int> visited;

        for (int i = 0; i < n; ++i)
        {
            accu += hours[i] > 8 ? 1 : -1;

            if (accu > 0)
                ans = i + 1;
            else
            {
                if (visited.count(accu) == 0)
                    visited[accu] = i;

                if (visited.count(accu - 1))
                    ans = max(ans, i - visited[accu - 1]);
            }
        }

        return ans;
    }
};`.split("\n"),
    trace
};
