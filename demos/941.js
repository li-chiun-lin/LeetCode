import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "941. Valid Mountain Array";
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
        const { rows, graph } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 110 : 168;
                const height = 370 + rows.length * 56;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                plot(svg, width, graph);
                rows.forEach(([label, cells, colors = []], r) => {
                    const y = 315 + r * 56;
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

function plot(svg, width, { arr, l, r }) {
    const peak = arr.reduce((a, b) => Math.max(a, b), 1);
    const x = i => 48 + i * (width - 96) / Math.max(1, arr.length - 1);
    const y = i => 245 - 130 * arr[i] / peak;
    arr.forEach((v, i) => {
        const tone = i === l && i === r ? TONES.emerald : i <= l ? TONES.teal : i >= r ? TONES.brass : TONES.neutral;
        if (i) svg.appendChild(svgEl("line", { x1: x(i - 1), y1: y(i - 1), x2: x(i), y2: y(i),
            stroke: i <= l ? TONES.teal.border : i > r ? TONES.brass.border : TONES.neutral.border, "stroke-width": 3 }));
        if (arr.length <= 9 || i === l || i === r) {
            svg.appendChild(svgEl("circle", { cx: x(i), cy: y(i), r: 5, fill: tone.fg }));
            drawPill(svg, x(i), y(i) - 22, Math.min(54, (width - 40) / Math.min(9, arr.length)), 24, v, tone);
        }
    });
}

function trace({ arr }) {
    const show = playback(), n = arr.length;
    let l = 0, r = n - 1;
    const build = () => ({
        graph: { arr, l, r },
        rows: [["Indices", ["L = " + l, "R = " + r], ["teal", "brass"]]]
    });
    show("START", "Climb only across strict increases.", build);
    while (l + 1 < n && arr[l] < arr[l + 1]) {
        l++;
        show("LEFT CLIMB", arr[l - 1] + " < " + arr[l] + " · advance L", build);
    }
    while (r > 0 && arr[r - 1] > arr[r]) {
        r--;
        show("RIGHT CLIMB", arr[r] + " > " + arr[r + 1] + " · move R left", build);
    }
    const valid = l > 0 && l < n - 1 && l === r;
    return show("COMPLETE", valid ? "True · both climbs meet inside." :
        l !== r ? "False · the climbs stop apart." : "False · the peak is at an end.", build, valid);
}

export default {
    id: 941, title, stageOnly: true,
    subtitle: "Climb from both ends to find a shared interior peak.",
    fields: [
        {"key":"arr","type":"array","label":"Heights","placeholder":"0,3,6,4,1"}
    ],
    presets: [
        {"name":"Peak","input":{"arr":[0,3,6,4,1]}},
        {"name":"Plateau","input":{"arr":[1,3,3,2]}},
        {"name":"Uphill","input":{"arr":[1,2,3]}}
    ],
    randomInput() {
        return { arr: Array.from({ length: 7 }, () => roll(10)) };
    },
    code: `class Solution {
public:
    bool validMountainArray(vector<int>& arr) {
        int n = arr.size();
        int l = 0;
        int r = n - 1;
\x20\x20\x20\x20\x20\x20\x20\x20
        while (l + 1 < n && arr[l] < arr[l + 1])
            ++ l;
\x20\x20\x20\x20\x20\x20\x20\x20
        while (r - 1 >= 0 && arr[r - 1] > arr[r])
            --r;
\x20\x20\x20\x20\x20\x20\x20\x20
        if (l == 0 || l == n - 1 || r == 0 || r == n - 1 || l != r)
            return false;
\x20\x20\x20\x20\x20\x20\x20\x20
        return true;
    }
};`.split("\n"),
    trace
};
