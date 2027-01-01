import { TONES, createAtelierCanvas, drawAtelierHeader, drawPill, FONT_MONO } from "../site/atelier_svg.js";

const title = "693. Binary Number with Alternating Bits";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const state = structuredClone(build());
        const step = {title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const left = mobile ? 98 : 168;
                let y = 74 + 0;
                const bands = state.rows.map(([label, values, colors = [], size = 42]) => {
                    const columns = Math.max(1, Math.floor((width - left - 16) / size));
                    const pitch = Math.min(size * 1.6, (width - left - 16) / Math.min(columns, values.length || 1));
                    const top = y;
                    y += 46 * Math.max(1, Math.ceil(values.length / columns)) + 8;
                    return {label, values, colors, columns, pitch, top};
                });
                const svg = createAtelierCanvas(width, y + 68, note);
                drawAtelierHeader(svg, {width, title, badgeText: phase, badgeTone: done ? "emerald" : "brass"});
                drawPill(svg, 122, 33, 210, 30, "693 · Neighbor bits", {...TONES.indigo, fontSize: 15});

                for (const {label, values, colors, columns, pitch, top} of bands) {
                    drawPill(svg, left / 2 + 3, top + 21, left - 14, 32, label, {...TONES.indigo, fontSize: mobile ? 13 : 16});
                    values.forEach((v, i) => {
                        const x = left + (i % columns + 0.5) * pitch;
                        const cy = top + 21 + 46 * Math.floor(i / columns);
                        drawPill(svg, x, cy, pitch - 4, 36, String(v), {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: mobile ? 15 : 18
                        });
                    });
                }
                drawPill(svg, width / 2, y + 26, width - 32, 44, note, {...(done ? TONES.emerald : TONES.teal), fontSize: mobile ? 14 : 17});
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }]};
        if (done) Object.assign(step, {result, computationComplete: true, ...(truncated && {playbackTruncated: true})});
        steps.push(step);
        return steps;
    }
    return show;
}


function trace({n}) {
    if (!Number.isInteger(n) || n < 1 || n > 2147483647) throw Error("Use a positive signed 32-bit integer.");
    const show = playback(), rows = [];
    const n1 = n ^ (n >> 1);
    const overlap = n1 & (n1 + 1);
    const width = n.toString(2).length + 1;
    const build = () => ({rows});
    function strip(label, value, colors) {
        const bits = [...value.toString(2).padStart(width, "0")];
        rows.push([label, bits, bits.map(b => colors[+b]), 28]);
    }
    strip("n", n, ["", "indigo"]);
    strip("n >> 1", n >> 1, ["", "brass"]);
    show("SHIFT", "Line up each bit with its left neighbor.", build);
    strip("XOR", n1, ["crimson", "teal"]);
    rows[2][2][0] = "";
    show("XOR", "Red zeros mark identical neighbors.", build);
    strip("XOR + 1", n1 + 1, ["", "brass"]);
    show("CARRY", "Add one to flip the trailing ones.", build);
    strip("AND", overlap, ["", "crimson"]);
    return show("COMPLETE", overlap ? "Shared bits remain · false" : "No shared bits · true", build, overlap === 0);
}

export default {
    id: 693,
    title,
    subtitle: "XOR with a right shift, then test whether incrementing clears every set bit.",
    stageOnly: true,
    fields: [
        {"key":"n","type":"number","label":"Positive integer","placeholder":"42"}
    ],
    presets: [
        {"name":"Alternating","input":{"n":42}},
        {"name":"Repeated ones","input":{"n":11}},
        {"name":"Single bit","input":{"n":1}},
        {"name":"Long pattern","input":{"n":1431655765}}
    ],
    randomInput() {
        return {n: 1 + roll(1023)};
    },
    code: `class Solution {
public:
    bool hasAlternatingBits(int n) {
        long int n1 = n ^ (n >> 1);
        return (n1 & (n1 + 1)) == 0;
    }
};`.split("\n"),
    trace
};
