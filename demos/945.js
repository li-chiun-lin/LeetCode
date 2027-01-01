import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "945. Minimum Increment to Make Array Unique";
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
                const left = width === 420 ? 110 : 168;
                const height = 154 + rows.length * 56;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                rows.forEach(([label, cells, colors = []], r) => {
                    const y = 99 + r * 56;
                    pill((left + 22) / 2, y, left - 30, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 4, v, colors[i]));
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

function trace({ nums }) {
    if (!nums.length || !nums.every(x => Number.isInteger(x) && x >= 0 && x <= 100000))
        throw Error("Enter integers from 0 to 100000.");
    const show = playback(), hit = new Map();
    let lb = Infinity, ub = -Infinity, moves = 0, carry = 0;
    for (const x of nums) {
        hit.set(x, (hit.get(x) ?? 0) + 1);
        lb = Math.min(lb, x);
        ub = Math.max(ub, x);
    }
    let i = lb, incoming = 0;
    function build() {
        const start = Math.max(lb, i - 2);
        const values = Array.from({ length: Math.min(5, Math.max(i, ub) - start + 1) }, (_, j) => start + j);
        const colors = values.map(v => v === i ? "brass" : v < i ? "teal" : "neutral");
        return [
            ["Value", values, colors],
            ["Copies", values.map(v => hit.get(v) ?? 0), colors],
            ["Carry", ["In " + incoming, "Out " + carry], ["indigo", "brass"]],
            ["Moves", [moves], ["emerald"]]
        ];
    }
    function place(phase) {
        incoming = carry;
        carry += hit.get(i) ?? 0;
        if (carry) moves += --carry;
        show(phase, "At " + i + " · move " + carry + " copies forward.", build);
        i++;
    }
    while (i <= ub) place("SWEEP");
    while (carry) place("OVERFLOW");
    i--;
    return show("COMPLETE", "Minimum increments · " + moves, build, moves);
}

export default {
    id: 945, title, stageOnly: true,
    subtitle: "Keep one copy at each value and carry all extras one step forward.",
    fields: [
        {"key":"nums","type":"array","label":"Numbers","placeholder":"3,2,1,2,1,7"}
    ],
    presets: [
        {"name":"Duplicates","input":{"nums":[3,2,1,2,1,7]}},
        {"name":"Overflow","input":{"nums":[2,2,2,2]}},
        {"name":"Unique","input":{"nums":[1,3,4]}}
    ],
    randomInput() {
        return { nums: Array.from({ length: 7 }, () => roll(5)) };
    },
    code: `class Solution {
public:
    int minIncrementForUnique(vector<int>& nums) {
        map<int, int> hit;
        int lb = INT_MAX;
        int ub = INT_MIN;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int x : nums)
        {
            ++ hit[x];
            lb = min(lb, x);
            ub = max(ub, x);
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        int cnt = 0;
        int car = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = lb; i <= ub; ++i)
        {
            car += hit[i];
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (car)
            {
                -- car;
                cnt += car;
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        while (car --)
            cnt += car;
\x20\x20\x20\x20\x20\x20\x20\x20
        return cnt;
    }
};`.split("\n"),
    trace
};
