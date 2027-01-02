import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1399. Count Largest Group";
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
    if (!Number.isInteger(n) || n < 1 || n > 10000) throw Error("Enter n from 1 to 10000.");
    const show = playback(), groups = new Map();
    let max = 0, count = 0;
    function build(active, scan = false) {
        const keys = [...groups.keys()].sort((a, b) => a - b);
        const colors = keys.map(k => k === active ? "brass"
            : scan && (active === undefined || k < active) && groups.get(k) === max ? "emerald" : "neutral");
        return [
            ["Digit sum", keys, colors],
            ["Size", keys.map(k => groups.get(k)), colors],
            ["Max size", [max || "—"]],
            ["Ties", [count], ["emerald"]]
        ];
    }
    for (let i = 1; i <= n; i++) {
        let sum = 0;
        for (let x = i; x > 0; x = Math.floor(x / 10)) sum += x % 10;
        groups.set(sum, (groups.get(sum) || 0) + 1);
        show("GROUP", i + " joins group " + sum + ".", () => build(sum));
    }
    const keys = [...groups.keys()].sort((a, b) => a - b);
    for (const k of keys) {
        max = Math.max(max, groups.get(k));
        show("MAXIMUM", "Largest size so far = " + max, () => build(k));
    }
    for (const k of keys) {
        const tied = groups.get(k) === max;
        if (tied) count++;
        show(tied ? "COUNT" : "SKIP", "Group " + k + " has size " + groups.get(k) + ".", () => build(k, true));
    }
    return show("COMPLETE", count + " groups share the largest size.", () => build(undefined, true), count);
}

export default {
    id: 1399, title, stageOnly: true,
    subtitle: "Group numbers by digit sum, find the largest size, then count tied groups.",
    fields: [
        {"key":"n","type":"number","label":"Upper limit","placeholder":"13"}
    ],
    presets: [
        {"name":"Four leaders","input":{"n":13}},
        {"name":"Single digits","input":{"n":7}},
        {"name":"One leader","input":{"n":20}}
    ],
    randomInput() {
        return { n: 10 + roll(21) };
    },
    code: `class Solution {
public:
    int countLargestGroup(int n) {
        // Map to group numbers by the sum of their digits
        map<int, int> digitSumGroups;

        // Count how many numbers fall into each digit sum group
        for (int i = 1; i <= n; ++i) {
            int x = i;
            int digitSum = 0;

            // Compute the digit sum of the current number
            while (x > 0) {
                digitSum += x % 10;
                x /= 10;
            }

            ++digitSumGroups[digitSum];
        }

        // Find the maximum group size
        int maxGroupSize = 0;
        for (auto &entry : digitSumGroups) {
            maxGroupSize = max(maxGroupSize, entry.second);
        }

        // Count how many groups have the maximum size
        int count = 0;
        for (auto &entry : digitSumGroups) {
            if (entry.second == maxGroupSize) {
                ++count;
            }
        }

        return count;
    }
};`.split("\n"),
    trace
};
