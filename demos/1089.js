import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1089. Duplicate Zeros";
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

function trace({ arr }) {
    const show = playback(), buffer = [], out = arr.slice(), n = arr.length;
    let i = 0, copying = false;
    function build() {
        const start = Math.max(0, Math.min(i - 3, n - 10));
        const row = (label, a, tone) => {
            const cells = a.slice(start, start + 11);
            return [label, cells, cells.map((_, j) => tone(start + j))];
        };
        return [
            row("Source", arr, j => !copying && j === i ? "brass" : "neutral"),
            row("Buffer", buffer, j => j >= n ? "crimson" : copying && j === i ? "brass" : "teal"),
            row("Array", out, j => copying && j <= i ? "emerald" : "neutral")
        ];
    }
    for (; i < n && buffer.length < n; i++) {
        buffer.push(arr[i]);
        if (arr[i] === 0) buffer.push(0);
        show("EXPAND", arr[i] ? "Append " + arr[i] + "." : "Append two zeros.", build);
    }
    copying = true;
    for (i = 0; i < n; i++) {
        out[i] = buffer[i];
        show("COPY", "Write " + buffer[i] + " at index " + i + ".", build);
    }
    return show("COMPLETE", "Keep the first " + n + " buffer entries.", build, out);
}

export default {
    id: 1089, title, stageOnly: true,
    subtitle: "Expand zeros in a buffer and copy exactly the original length back.",
    fields: [
        { key: "arr", type: "array", label: "Digits", placeholder: "1,0,2,3,0,4,5,0" }
    ],
    presets: [
        { name: "Shift right", input: { arr: [1,0,2,3,0,4,5,0] } },
        { name: "Overflow", input: { arr: [1,2,0] } },
        { name: "No zeros", input: { arr: [1,2,3] } }
    ],
    randomInput() {
        return { arr: Array.from({ length: 8 }, () => roll(3) ? 1 + roll(9) : 0) };
    },
    code: `class Solution {
public:
    void duplicateZeros(vector<int>& arr) {
        vector<int> vec;
        int n = arr.size();

        for (int i = 0; i < n && vec.size() < n; ++i)
        {
            vec.push_back(arr[i]);

            if (arr[i] == 0)
                vec.push_back(arr[i]);
        }

        for (int i = 0; i < n; ++i)
            arr[i] = vec[i];
    }
};`.split("\n"),
    trace
};
