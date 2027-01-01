import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1016. Binary String With Substrings Representing 1 To N";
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

export function trace({ s, n }) {
    if (!/^[01]+$/.test(s)) throw Error("Use only binary digits.");
    const show = playback(), hit = new Set();
    function coverage() {
        const targets = Array.from({ length: Math.min(n, 10) }, (_, k) => k + 1);
        return [
            [n > 10 ? "First 10" : "Targets", targets, targets.map(v => hit.has(v) ? "emerald" : "neutral")],
            ["Found", [hit.size + " / " + n], ["teal"]]
        ];
    }
    function rows(i, j, val) {
        const start = Math.max(0, Math.min(j - 8, s.length - 10));
        const bits = [...s.slice(start, start + 10)];
        return [
            ["Bits", bits, bits.map((_, k) => start + k >= i && start + k <= j ? "brass" : "neutral")],
            ["Window", [i + "…" + j, val], ["brass", val > n ? "crimson" : "teal"]],
            ...coverage()
        ];
    }
    for (let i = 0; i < s.length && hit.size < n; i++) {
        if (s[i] === "0") {
            show("SKIP", "A leading zero adds no new value.", () => rows(i, i, 0));
            continue;
        }
        let val = 0;
        for (let j = i; j < s.length; j++) {
            val = (val << 1) + Number(s[j]);
            if (val > n) {
                show("STOP WINDOW", val + " exceeds " + n + ". Move the start.", () => rows(i, j, val));
                break;
            }
            const seen = hit.has(val);
            hit.add(val);
            show(seen ? "SEEN" : "INSERT", s.slice(i, j + 1) + " in binary equals " + val + ".", () => rows(i, j, val));
        }
    }
    const ok = hit.size === n;
    return show("COMPLETE", ok ? "All targets found. Return true." : "Missing " + (n - hit.size) + " values. Return false.",
        coverage, ok);
}

export default {
    id: 1016, title, stageOnly: true,
    subtitle: "Start at each one and extend the binary window until its value exceeds n.",
    fields: [
        {"key":"s","type":"text","label":"Binary string","placeholder":"0110"},
        {"key":"n","type":"number","label":"Upper limit","placeholder":"3"}
    ],
    presets: [
        {"name":"Covered","input":{"s":"0110","n":3}},
        {"name":"Missing four","input":{"s":"0110","n":4}},
        {"name":"Overlapping","input":{"s":"101100","n":5}}
    ],
    randomInput() {
        return { s: Array.from({ length: 9 }, () => roll(2)).join(""), n: 1 + roll(8) };
    },
    code: `class Solution {
public:
    bool queryString(string s, int n) {
        int m = s.size();
        set<int> hit;

        for (int i = 0; i < m && hit.size() < n; ++i)
        {
            if (s[i] == '0')
                continue;

            int val = 0;
            for (int j = i; j < m; ++j)
            {
                val <<= 1;
                val += s[j] - '0';

                if (val > n)
                    break;

                hit.insert(val);
            }
        }

        return hit.size() == n;
    }
};`.split("\n"),
    trace
};
