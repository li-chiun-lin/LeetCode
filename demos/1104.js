import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1104. Path In Zigzag Labelled Binary Tree";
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
                    const size = Math.max(38, ...cells.map(v => String(v).length * 10 + 22));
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
                if (width === 420 && host.parentElement?.style) host.parentElement.style.minWidth = "0";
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

export function trace({ label }) {
    if (!Number.isInteger(label) || label < 1 || label > 1e6) throw Error("Use a label from 1 to 1000000.");
    const show = playback(), ans = [];
    while (label) {
        ans.push(label);
        show("ASCEND", "Save " + label + " and divide by two.", () => [
            ["Leaf first", ans, ans.map(v => v === label ? "brass" : "neutral")]
        ]);
        label = Math.floor(label / 2);
    }
    const raw = ans.slice();
    for (let i = ans.length - 1; i >= 0; --i) {
        if (i % 2 === 0) continue;
        const low = 1 << (ans.length - 1 - i);
        ans[i] = low * 3 - ans[i] - 1;
        show("MIRROR", low + " + " + (2 * low - 1) + " − " + raw[i] + " = " + ans[i], () => [
            ["Original", raw, raw.map((_, j) => j === i ? "brass" : "neutral")],
            ["Adjusted", ans, ans.map((v, j) => j === i ? "teal" : v !== raw[j] ? "indigo" : "neutral")]
        ]);
    }
    ans.reverse();
    return show("COMPLETE", "Reverse to start at the root.", () => [
        ["Path", ans, ans.map(() => "emerald")]
    ], ans);
}

export default {
    id: 1104, title, stageOnly: true,
    subtitle: "Halve the label, mirror alternate ancestors, then reverse the path.",
    fields: [
        {"key":"label","type":"number","label":"Node label","placeholder":"14"}
    ],
    presets: [
        {"name":"Four levels","input":{"label":14}},
        {"name":"Other edge","input":{"label":26}},
        {"name":"Root","input":{"label":1}}
    ],
    randomInput() {
        return { label: 1 + roll(127) };
    },
    code: `class Solution {
public:
    vector<int> pathInZigZagTree(int label) {
        vector<int> ans;

        while (label)
        {
            ans.push_back(label);
            label /= 2;
        }

        for (int i = ans.size() - 1; i >= 0; --i)
            if (i % 2)
                ans[i] = (1 << (ans.size() - 1 - i)) * 3 - ans[i] - 1;
\x20\x20\x20\x20\x20\x20\x20\x20
        reverse(begin(ans), end(ans));
        return ans;
    }
};`.split("\n"),
    trace
};
