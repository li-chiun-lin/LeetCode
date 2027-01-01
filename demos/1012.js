import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1012. Numbers With Repeated Digits";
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
        const rows = build();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 106 : 160;
                const space = width - left - 24;
                let top = 76;
                const bands = rows.map(([label, cells, colors = []]) => {
                    const size = Math.max(29, ...cells.map(v => String(v).length * 8 + 18));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 20;
                    top += 44 * Math.max(1, Math.ceil(cells.length / cols)) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 80, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, top - 56);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 20) / 2, y, left - 28, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = space / cols;
                    if (!cells.length) drawPill(svg, left + 30, y, 52, 32, "∅");
                    cells.forEach((v, i) => drawPill(svg, left + (i % cols + 0.5) * pitch,
                        y + 44 * Math.floor(i / cols), pitch - 4, 34, String(v), {
                            ...TONES[colors[i] ?? "neutral"], fontFamily: FONT_MONO, fontSize: width === 420 ? 15 : 18
                        }));
                }
                drawPill(svg, width / 2, top + 42, width - 32, 42, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17 });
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

export function trace({ n }) {
    const show = playback(), digits = [], visited = Array(10).fill(false);
    for (let tmp = n + 1; tmp; tmp = Math.floor(tmp / 10)) digits.push(tmp % 10);
    const len = digits.length, bound = digits.slice().reverse();
    let cnt = 0, cur = 9;
    const rows = (pos, choices, added) => [
        ["n + 1", bound, bound.map((_, i) => i === pos ? "brass" : i < pos ? "teal" : "neutral")],
        ["Used", Array.from({ length: 10 }, (_, i) => i), visited.map(v => v ? "teal" : "neutral")],
        ["Smaller", choices, choices.map(() => "brass")],
        ["Distinct", ["+" + added, "Total " + cnt], ["teal", "emerald"]]
    ];
    for (let i = 0; i < len - 1; i++) {
        cnt += cur;
        show("SHORTER", "Add " + cur + " numbers of length " + (i + 1) + ".", () => rows(-1, [], cur));
        cur *= 9 - i;
    }
    cur = Math.floor(cur / 9);
    for (let i = 0; i < len; i++) {
        const d = digits[len - 1 - i], choices = [];
        for (let j = i === 0 ? 1 : 0; j < d; j++) {
            if (visited[j]) continue;
            cnt += cur;
            choices.push(j);
        }
        show("PREFIX", choices.length + " choices × " + cur + " suffixes each.",
            () => rows(i, choices, choices.length * cur));
        if (i < 9) cur = Math.floor(cur / (9 - i));
        if (visited[d]) {
            show("REPEAT", "Digit " + d + " already appears. Stop extending this prefix.", () => rows(i, [], 0));
            break;
        }
        visited[d] = true;
    }
    return show("COMPLETE", "Numbers with repeated digits · " + (n - cnt), () => [
        ["Range", [n]], ["Distinct", [cnt], ["teal"]], ["Repeated", [n + " − " + cnt + " = " + (n - cnt)], ["emerald"]]
    ], n - cnt);
}

export default {
    id: 1012, title, stageOnly: true,
    subtitle: "Count distinct-digit numbers below n + 1, then subtract their count from n.",
    fields: [
        {"key":"n","type":"number","label":"Upper limit","placeholder":"20"}
    ],
    presets: [
        {"name":"First repeat","input":{"n":20}},
        {"name":"Three digits","input":{"n":321}},
        {"name":"Repeated prefix","input":{"n":1123}}
    ],
    randomInput() {
        return { n: 1 + roll(9999) };
    },
    code: `class Solution {
public:
    int numDupDigitsAtMostN(int n) {
        vector<int> digits;
        int tmp = n + 1;

        while (tmp)
        {
            digits.push_back(tmp % 10);
            tmp /= 10;
        }

        int cnt = 0;
        int len = size(digits);
        int cur = 9;

        for (int i = 0; i < len - 1; ++i)
        {
            cnt += cur;
            cur *= 9 - i;
        }

        cur /= 9;
        vector<bool> visited(10);

        for (int i = 0; i < len; ++i)
        {
            int d = digits[len - 1 - i];

            for (int j = i == 0 ? 1 : 0; j < d; ++j)
                if (! visited[j])
                    cnt += cur;

            cur /= 9 - i;

            if (visited[d])
                break;

            visited[d] = true;
        }

        return n - cnt;
    }
};`.split("\n"),
    trace
};
