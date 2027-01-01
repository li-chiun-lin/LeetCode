import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1095. Find in Mountain Array";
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
        const { rows, chart } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 308;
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
                plot(svg, width, chart);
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

function plot(svg, width, chart) {
    const pitch = Math.min(92, (width - 52) / chart.length);
    const max = Math.max(1, ...chart.map(([v]) => v));
    chart.forEach(([v, label, color], i) => {
        const x = width / 2 + (i + 0.5 - chart.length / 2) * pitch;
        const h = 4 + 150 * v / max, tone = TONES[color];
        drawCard(svg, x - pitch * .32, 268 - h, pitch * .64, h, tone.border, 1.5, tone.fill, 4);
        for (const [y, text] of [[255 - h, v], [291, label]]) {
            svg.appendChild(svgEl("text", { x, y, fill: tone.fg, "text-anchor": "middle",
                "font-family": FONT_MONO, "font-size": Math.min(16, pitch * 1.45 / String(text).length) }, text));
        }
    });
}

function trace({ target, mountainArr }) {
    const show = playback(), n = mountainArr.length;
    const get = index => mountainArr[index];
    let l = 0, r = n - 1, peak = 0, m = 0, locating = true;
    function build() {
        const start = Math.max(0, Math.min(m - 2, n - 5));
        const chart = mountainArr.slice(start, start + 5).map((v, j) => {
            const i = start + j;
            const color = i === m ? "brass" : locating && i === m + 1 ? "indigo"
                : l <= i && i <= r ? "teal" : "neutral";
            return [v, i, color];
        });
        return { chart, rows: [
            ["Target", [target], ["brass"]],
            ["Bounds", [l, r], ["teal", "teal"]],
            ["Peak index", [locating ? "?" : peak], ["indigo"]]
        ] };
    }
    while (l < r) {
        m = l + Math.floor((r - l) / 2);
        const rising = get(m) < get(m + 1);
        show("FIND PEAK", rising ? "Rising · move left bound to " + (m + 1) : "Falling · move right bound to " + m, build);
        if (rising) peak = l = m + 1;
        else r = m;
    }
    locating = false;
    for (const ascending of [true, false]) {
        l = ascending ? 0 : peak;
        r = ascending ? peak : n - 1;
        while (l <= r) {
            m = l + Math.floor((r - l) / 2);
            const v = get(m);
            if (v === target) return show("FOUND", "First match at index " + m + ".", build, m);
            const right = ascending ? v < target : v > target;
            show(ascending ? "ASCENDING" : "DESCENDING", "Index " + m + " holds " + v + " · go " + (right ? "right" : "left"), build);
            if (right) l = m + 1;
            else r = m - 1;
        }
    }
    m = -1;
    return show("COMPLETE", "Neither side contains the target · return −1", build, -1);
}

export default {
    id: 1095, title, stageOnly: true,
    subtitle: "Locate the peak, search the rising side first, then reverse comparisons on the falling side.",
    fields: [
        { key: "target", type: "number", label: "Target", placeholder: "3" },
        { key: "mountainArr", type: "array", label: "Mountain array", placeholder: "1,2,3,4,5,3,1" }
    ],
    presets: [
        { name: "Two matches", input: { target: 3, mountainArr: [1,2,3,4,5,3,1] } },
        { name: "Right only", input: { target: 4, mountainArr: [0,2,6,4,1] } },
        { name: "Missing", input: { target: 3, mountainArr: [0,1,2,1] } }
    ],
    randomInput() {
        const x = roll(10);
        return { target: x + roll(10), mountainArr: [x, x+2, x+4, x+8, x+5, x+2, x+1] };
    },
    code: `class Solution {
public:
    int findInMountainArray(int target, MountainArray &mountainArr) {
        int n = mountainArr.length();
        int l = 0;
        int r = n - 1;
        int m = 0;
        int peak = 0;

        while (l < r)
        {
            m = l + (r - l) / 2;
            if (mountainArr.get(m) < mountainArr.get(m + 1))
                peak = l = m + 1;
            else
                r = m;
        }

        l = 0;
        r = peak;

        while (l <= r)
        {
            m = l + (r - l) / 2;
            int v = mountainArr.get(m);
            if (v < target)
                l = m + 1;
            else if (target < v)
                r = m - 1;
            else
                return m;
        }

        l = peak;
        r = n - 1;

        while (l <= r)
        {
            m = l + (r - l) / 2;
            int v = mountainArr.get(m);
            if (v > target)
                l = m + 1;
            else if (target > v)
                r = m - 1;
            else
                return m;
        }

        return -1;
    }
};`.split("\n"),
    trace
};
