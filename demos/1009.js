import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1009. Complement of Base 10 Integer";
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

function trace({ n }) {
    if (!Number.isInteger(n) || n < 0 || n > 1e9) throw Error("Use an integer from 0 to 1000000000.");
    const show = playback(), size = n.toString(2).length;
    let mask = 1;
    function build(result) {
        const rows = [];
        function bits(label, v, tone) {
            const text = v.toString(2).padStart(size, "0");
            const groups = text.match(/.{1,4}(?=(?:.{4})*$)/g);
            rows.push([label, groups, groups.map(() => tone)]);
        }
        bits("n", n, "indigo");
        if (result === undefined) bits("Shift", mask, "brass");
        else {
            if (n) bits("Mask − 1", mask - 1, "brass");
            bits("Answer", result, "emerald");
        }
        return rows;
    }
    if (!n) return show("ZERO", "Flip the single bit 0 to 1.", () => build(1), 1);
    show("START", "Begin with mask = 1.", () => build());
    while (mask <= n) {
        mask <<= 1;
        show("SHIFT LEFT", "Double the mask to " + mask + (mask > n ? " > " : " ≤ ") + n + ".", () => build());
    }
    const result = n ^ (mask - 1);
    return show("XOR", n + " XOR " + (mask - 1) + " = " + result, () => build(result), result);
}

export default {
    id: 1009, title, stageOnly: true,
    subtitle: "Shift a single bit past n, subtract one and XOR the resulting mask.",
    fields: [
        { key: "n", type: "number", label: "Nonnegative integer", placeholder: "10" }
    ],
    presets: [
        { name: "Mixed bits", input: { n: 10 } },
        { name: "All ones", input: { n: 15 } },
        { name: "Zero", input: { n: 0 } },
        { name: "Power of two", input: { n: 16 } }
    ],
    randomInput() {
        return { n: roll(256) };
    },
    code: `class Solution {
public:
    int bitwiseComplement(int n) {
        int mask = 1;

        if (n == 0)
            return 1;

        while (mask <= n)
            mask <<= 1;

        return n ^ (mask - 1);
    }
};`.split("\n"),
    trace
};
