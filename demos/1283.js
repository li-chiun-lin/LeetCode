import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1283. Find the Smallest Divisor Given a Threshold";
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

export function trace({ nums, threshold }) {
    if (!nums.length || nums.some(x => !Number.isInteger(x) || x < 1) ||
        !Number.isInteger(threshold) || threshold < nums.length) throw Error("Use positive integers and a threshold at least as large as the count.");
    const show = playback();
    let l = 1, r = nums.reduce((a, b) => Math.max(a, b)) + 1;
    function test(d, done = false) {
        const parts = nums.map(x => Math.ceil(Math.fround(x / d)));
        const sum = parts.reduce((a, b) => a + b, 0);
        const fits = sum <= threshold;
        const rows = () => [
            ["Bounds", ["L " + l, "÷ " + d, "R " + r], ["neutral", "brass"]],
            [nums.length > 8 ? "First 8" : "Numbers", nums.slice(0, 8)],
            ["Rounded", parts.slice(0, 8), parts.slice(0, 8).map(() => "teal")],
            ["Total", [sum + (fits ? " ≤ " : " > ") + threshold], [fits ? "emerald" : "crimson"]]
        ];
        if (done) return show("COMPLETE", "Smallest valid divisor · " + d, rows, d);
        show(fits ? "FITS" : "TOO LARGE", fits ? "Try a smaller divisor." : "Raise the lower bound to " + (d + 1), rows);
        return fits;
    }
    while (l <= r) {
        const mid = l + Math.floor((r - l) / 2);
        if (test(mid)) r = mid - 1;
        else l = mid + 1;
    }
    return test(l, true);
}

export default {
    id: 1283, title, stageOnly: true,
    subtitle: "Round each quotient up. Search left whenever the sum fits.",
    fields: [
        {"key":"nums","type":"array","label":"Positive integers","placeholder":"1,2,5,9"},
        {"key":"threshold","type":"number","label":"Threshold","placeholder":"6"}
    ],
    presets: [
        {"name":"Tight limit","input":{"nums":[1,2,5,9],"threshold":6}},
        {"name":"No division","input":{"nums":[2,3,4],"threshold":9}},
        {"name":"One per item","input":{"nums":[19,2,7],"threshold":3}}
    ],
    randomInput() {
        return { nums: Array.from({ length: 6 }, () => 1 + roll(40)), threshold: 6 + roll(30) };
    },
    code: `class Solution {
    bool check(vector<int>& nums, int threshold, int d)
    {
        int sum = 0;

        for (int x : nums)
            sum += ceil((float)x / d);

        return sum <= threshold;
    }
public:
    int smallestDivisor(vector<int>& nums, int threshold) {
        int l = 1;
        int r = *max_element(begin(nums), end(nums)) + 1;
        int m = 0;

        while (l <= r)
        {
            m = l + (r - l) / 2;

            if (check(nums, threshold, m))
                r = m - 1;
            else
                l = m + 1;
        }

        return l;
    }
};`.split("\n"),
    trace
};
