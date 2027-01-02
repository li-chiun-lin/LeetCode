import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1598. Crawler Log Folder";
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
                const left = width === 420 ? 126 : 168;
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
                    const limit = Math.floor((w - 16) / (width === 420 ? 8 : 10));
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

function trace({ logs }) {
    const show = playback();
    const path = ["root"];
    let depth = 0, i = 0;
    const build = () => [
        ["Log", logs, logs.map((_, j) => j === i ? "brass" : j < i ? "teal" : "neutral")],
        ["Path", path, path.map((_, j) => j === depth ? "emerald" : "neutral")],
        ["Depth", [depth], ["teal"]]
    ];
    for (; i < logs.length; i++) {
        if (logs[i] === "../") {
            if (depth === 0) show("ROOT", "The root has no parent.", build);
            else {
                depth--;
                path.pop();
                show("UP", "Move up one level.", build);
            }
        } else if (logs[i] === "./") show("STAY", "Keep the current folder.", build);
        else {
            depth++;
            path.push(logs[i]);
            show("ENTER", "Enter a child folder.", build);
        }
    }
    return show("COMPLETE", "Parent moves needed: " + depth, build, depth);
}

export default {
    id: 1598, title, stageOnly: true,
    subtitle: "Follow each folder change. Every level left at the end needs one parent move.",
    fields: [
        {"key":"logs","type":"array","label":"Folder changes separated by commas","placeholder":"d1/,d2/,../,d21/,./"}
    ],
    presets: [
        {"name":"Nested folders","input":{"logs":["d1/","d2/","../","d21/","./"]}},
        {"name":"Root guard","input":{"logs":["../","a/","../","../"]}},
        {"name":"Stay put","input":{"logs":["a/","./","b/"]}}
    ],
    randomInput() {
        const choices = ["a/", "b/", "../", "./", "c/"];
        return { logs: Array.from({ length: 7 }, () => choices[roll(5)]) };
    },
    code: `class Solution {
public:
    int minOperations(vector<string>& logs) {
        int depth = 0;

        for (int i = 0; i < logs.size(); ++i)
        {
            if (logs[i] == "../")
            {
                if (depth > 0)
                    -- depth;
            }
            else if (logs[i] == "./")
                ;
            else
                ++ depth;
        }

        return depth;
    }
};`.split("\n"),
    trace
};
