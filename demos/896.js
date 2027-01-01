import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "896. Monotonic Array";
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
        const state = build();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 110 : 170;
                let bottom = 78;
                const pairedSize = Math.max(39, ...state.rows.slice(0, 2).flatMap(([, values]) =>
                    values.map(v => String(v).length * 8 + 18)));
                const bands = state.rows.map(([label, values, colors = []], row) => {
                    const cells = values.length ? values : ["∅"];
                    const size = row < 2 ? pairedSize : Math.max(39, ...cells.map(v => String(v).length * 8 + 18));
                    const cols = Math.max(1, Math.floor((width - left - 28) / size));
                    const pitch = Math.min(Math.max(86, size + 32), (width - left - 28) / Math.min(cols, cells.length));
                    const y = bottom + 24;
                    bottom += 48 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, pitch, y };
                });
                const svg = createAtelierCanvas(width, bottom + 84, note);
                drawAtelierHeader(svg, { width, title, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, bottom - 54);
                for (const { label, cells, colors, cols, pitch, y } of bands) {
                    drawPill(svg, (left + 20) / 2, y, left - 30, 29, label, { ...TONES.indigo, fontSize: 13 });
                    cells.forEach((v, i) => {
                        const x = left + (i % cols + 0.5) * pitch;
                        drawPill(svg, x, y + Math.floor(i / cols) * 48, pitch - 5, 36, String(v), {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: width === 420 ? 15 : 17
                        });
                    });
                }
                drawPill(svg, width / 2, bottom + 46, width - 32, 42, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontFamily: FONT_MONO, fontSize: 15
                });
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

function trace({ nums }) {
    if (!Array.isArray(nums) || !nums.length || !nums.every(Number.isInteger)) throw Error("Enter at least one integer.");
    const show = playback();
    let i = 1, pass = 1;
    function build() {
        const start = Math.max(0, Math.min(i - 4, nums.length - 9));
        const values = nums.slice(start, start + 9);
        const colors = values.map((_, j) => j + start === i || j + start === i - 1 ? "brass" : j + start < i ? "teal" : "neutral");
        return { rows: [
            ["Index", values.map((_, j) => j + start), colors],
            ["Values", values, colors],
            ["Test", [pass === 1 ? "left ≥ right" : "left ≤ right"], ["indigo"]]
        ] };
    }
    while (i < nums.length) {
        const rise = nums[i - 1] < nums[i];
        show("NONINCREASING", rise ? "A rise breaks this pass. Restart at 1." : "The pair stays flat or falls.", build);
        if (rise) break;
        i++;
    }
    if (i === nums.length) return show("COMPLETE", "No rises · true", build, true);
    pass = 2;
    i = 1;
    while (i < nums.length) {
        const fall = nums[i - 1] > nums[i];
        show("NONDECREASING", fall ? "A fall breaks the second pass." : "The pair stays flat or rises.", build);
        if (fall) break;
        i++;
    }
    const ok = i === nums.length;
    return show("COMPLETE", ok ? "No falls · true" : "Both a rise and a fall · false", build, ok);
}

export default {
    id: 896, title, stageOnly: true,
    subtitle: "Scan for a rise first. If one appears, restart and look for a fall.",
    fields: [
        { key: "nums", type: "array", label: "Integer values", placeholder: "1,3,2" }
    ],
    presets: [
        { name: "Rise and fall", input: {"nums":[1,3,2]} },
        { name: "Plateau", input: {"nums":[1,2,2,4]} },
        { name: "Descending", input: {"nums":[7,4,4,1]} },
        { name: "Singleton", input: {"nums":[3]} }
    ],
    randomInput() {
        return { nums: Array.from({ length: 7 }, () => roll(12) - 4) };
    },
    code: `class Solution {
public:
    bool isMonotonic(vector<int>& nums) {
        int i = 1;
        int n = nums.size();
\x20\x20\x20\x20\x20\x20\x20\x20
        while (i < n)
        {
            if (nums[i - 1] < nums[i])
                break;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            ++ i;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        if (i == n)
            return true;
\x20\x20\x20\x20\x20\x20\x20\x20
        i = 1;
\x20\x20\x20\x20\x20\x20\x20\x20
        while (i < n)
        {
            if (nums[i - 1] > nums[i])
                break;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            ++ i;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        if (i == n)
            return true;
\x20\x20\x20\x20\x20\x20\x20\x20
        return false;
    }
};`.split("\n"),
    trace
};
