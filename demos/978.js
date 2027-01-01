import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "978. Longest Turbulent Subarray";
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
        const state = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 100 : 166;
                const room = width - left - 26;
                let top = 252;
                const bands = state.rows.map(([label, cells, colors = []]) => {
                    const values = cells.length ? cells : ["∅"];
                    const size = Math.max(38, ...values.map(v => 19 + String(v).length * 7));
                    const cols = Math.min(values.length, Math.max(1, Math.floor(room / size)));
                    const y = top + 20;
                    top += 42 * Math.ceil(values.length / cols) + 10;
                    return { label, values, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 70, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, top - 54);
                plot(svg, width, state);
                for (const { label, values, colors, cols, y } of bands) {
                    drawPill(svg, (left + 20) / 2, y, left - 30, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = room / cols;
                    values.forEach((v, i) => drawPill(svg, left + (i % cols + 0.5) * pitch,
                        y + 42 * Math.floor(i / cols), pitch - 4, 35, String(v), {
                            ...TONES[colors[i] ?? "neutral"], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                        }));
                }
                drawPill(svg, width / 2, top + 39, width - 32, 40, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17 });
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

function plot(svg, width, { values, colors }) {
    const low = Math.min(...values), range = Math.max(1, Math.max(...values) - low);
    const pitch = (width - 60) / values.length;
    const coords = values.map((v, i) => [30 + pitch * (i + 0.5), 207 - (v - low) * 100 / range]);
    svg.appendChild(svgEl("polyline", { points: coords.join(" "), fill: "none", stroke: TONES.indigo.border, "stroke-width": 3 }));
    coords.forEach(([cx,cy], i) => {
        svg.appendChild(svgEl("circle", { cx, cy, r: 6, fill: TONES[colors[i]].fg }));
        drawPill(svg, cx, cy < 155 ? cy - 20 : cy + 20, pitch - 2, 22, values[i], TONES[colors[i]]);
    });
}

function trace({ arr }) {
    if (!arr.length) throw Error("Enter at least one value.");
    const show = playback();
    let j = 0, best = 1, end = 0;
    function build(i, start) {
        const base = Math.max(0, Math.min(i - 3, arr.length - 9));
        const values = arr.slice(base, base + 9);
        const colors = values.map((_, k) => base+k === i ? "brass" : base+k >= start && base+k < i ? "teal" : "neutral");
        return { values, colors, rows: [
            ["Window", [start + " … " + i, i - start + 1], ["teal", "brass"]],
            ["Best", [end - best + 1 + " … " + end, best], ["emerald", "emerald"]]
        ] };
    }
    show("START", "A single value forms a run of length one.", () => build(0, 0));
    for (let i = 1; i < arr.length; i++) {
        if (arr[i-1] === arr[i]) {
            j = i;
            show("RESET", "Equal neighbors restart the run at " + i + ".", () => build(i, j));
        } else if (i === arr.length - 1 || (arr[i-1] > arr[i]) === (arr[i] > arr[i+1]) || arr[i] === arr[i+1]) {
            if (i - j + 1 > best) end = i;
            best = Math.max(best, i - j + 1);
            show("CLOSE", "Score this run and restart at index " + i + ".", () => build(i, j));
            j = i;
        } else show("EXTEND", "The next comparison changes direction.", () => build(i, j));
    }
    return show("COMPLETE", "Longest turbulent run · " + best, () => build(end, end - best + 1), best);
}

export default {
    id: 978, title, stageOnly: true,
    subtitle: "Close a turbulent run when the next comparison repeats or reaches equality.",
    fields: [
        {"key":"arr","type":"array","label":"Values","placeholder":"9,4,2,10,7,8,8,1,9"}
    ],
    presets: [
        {"name":"Repeated pair","input":{"arr":[9,4,2,10,7,8,8,1,9]}},
        {"name":"Increasing","input":{"arr":[4,8,12,16]}},
        {"name":"Flat","input":{"arr":[3,3,3]}},
        {"name":"Single","input":{"arr":[42]}}
    ],
    randomInput() {
        return { arr: Array.from({ length: 8 }, () => roll(10)) };
    },
    code: `class Solution {
public:
    int maxTurbulenceSize(vector<int>& arr) {
        int n = arr.size();
        int ret = 1;
        int j = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 1; i < n; ++i)
        {
            if (arr[i - 1] == arr[i])
                j = i;
            else
            {
                if (i == n - 1\x20
                    || (arr[i - 1] > arr[i]) == (arr[i] > arr[i + 1])\x20
                    || (arr[i] == arr[i + 1]))
                {
                    ret = max(ret, i - j + 1);
                    j = i;
                }
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace
};
