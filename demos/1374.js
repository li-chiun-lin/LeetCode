import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1374. Generate a String With Characters That Have Odd Counts";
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
                const left = width === 420 ? 108 : 160;
                const space = width - left - 24;
                let top = 76;
                const bands = rows.map(([label, cells, colors = []]) => {
                    const size = Math.max(40, ...cells.map(v => String(v).length * 9 + 22));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 44 * Math.max(1, Math.ceil(cells.length / cols)) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 80, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, top - 54);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 20) / 2, y, left - 30, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => drawPill(svg, left + (i % cols + 0.5) * pitch,
                        y + 44 * Math.floor(i / cols), pitch - 5, 34, v,
                        { ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: 16 }));
                }
                drawPill(svg, width / 2, top + 43, width - 32, 42, note,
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

function trace({ n }) {
    if (!Number.isInteger(n) || n < 1) throw Error("Enter a positive integer.");
    const show = playback(), odd = n % 2;
    let out = "";
    function build() {
        const cells = [...out.slice(0, 12)];
        if (out.length > 12) cells.push("…", out.at(-1));
        return [
            ["Length", [n, odd ? "odd" : "even"], ["indigo", "brass"]],
            ["Counts", ["a × " + (out.length - Number(out.endsWith("b"))), "b × " + Number(out.endsWith("b"))], ["teal", "brass"]],
            ["Output", cells.length ? cells : ["∅"], cells.map(c => c === "b" ? "brass" : "teal")]
        ];
    }
    show("PARITY", odd ? "Use the full length for a." : "Reserve the last position for b.", build);
    out = "a".repeat(odd ? n : n - 1);
    if (!odd) {
        show("ODD RUN", "Write " + (n - 1) + " copies of a.", build);
        out += "b";
    }
    return show("COMPLETE", odd ? "The only letter occurs an odd number of times." : "Append one b. Both counts are odd.", build, out);
}

export default {
    id: 1374, title, stageOnly: true,
    subtitle: "Use an odd run of a’s and fill any remaining position with one b.",
    fields: [
        {"key":"n","type":"number","label":"Length","placeholder":"6"}
    ],
    presets: [
        {"name":"Even","input":{"n":6}},
        {"name":"Odd","input":{"n":7}},
        {"name":"Single","input":{"n":1}}
    ],
    randomInput() {
        return { n: 1 + roll(18) };
    },
    code: `class Solution {
public:
    string generateTheString(int n) {
        if (n % 2)
            return string(n, 'a');

        return string(n - 1, 'a') + 'b';
    }
};`.split("\n"),
    trace
};
