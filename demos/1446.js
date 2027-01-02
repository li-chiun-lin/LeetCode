import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1446. Consecutive Characters";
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

function trace({ s }) {
    const show = playback();

    let best = 0, len = 1, i = 0;
    const build = () => [
        ["Letters", [...s], [...s].map((_, j) => j === i ? "brass" : j > i - len && j < i ? "teal" : "neutral")],
        ["Run", [len], ["teal"]],
        ["Saved", [best], ["emerald"]]
    ];
    show("START", "Start with one letter.", build);
    for (let j = 1; j < s.length; j++) {
        i = j;
        if (s[i] === s[i - 1]) {
            len++;
            show("EXTEND", "Another " + s[i] + " extends the run to " + len + ".", build);
        } else {
            best = Math.max(best, len);
            len = 1;
            show("RESET", "Save the best length and start a new run.", build);
        }
    }
    best = Math.max(best, len);
    return show("COMPLETE", "Including the last run, power is " + best + ".", build, best);
}

export default {
    id: 1446, title, stageOnly: true,
    subtitle: "Track the current run and save its length when the letter changes. Compare the final run too.",
    fields: [
        {"key":"s","type":"text","label":"Letters","placeholder":"abbcccda"}
    ],
    presets: [
        {"name":"Middle run","input":{"s":"abbcccda"}},
        {"name":"Longest last","input":{"s":"abaaaa"}},
        {"name":"One letter","input":{"s":"z"}}
    ],
    randomInput() {
        return { s: Array.from({ length: 10 }, () => "abc"[roll(3)]).join("") };
    },
    code: `class Solution {
public:
    int maxPower(string s) {
        int p = 0;
        int len = 1;

        for (int i = 1; i < s.size(); ++i)
        {
            if (s[i] == s[i - 1])
                ++ len;
            else
            {
                p = max(p, len);
                len = 1;
            }
        }

        return max(p, len);
    }
};`.split("\n"),
    trace
};
