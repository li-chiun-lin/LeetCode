import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "858. Mirror Reflection";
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
                const svg = createAtelierCanvas(width, 370, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, 232);
                const pill = (x, y, w, text, tone = "neutral", h = 34) =>
                    drawPill(svg, x, y, w, h, String(text), { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                pill(117, 33, 198, state.metric, "indigo", 28);
                plot(svg, width, state, pill);
                drawPill(svg, width / 2, 332, width - 32, 42, note, { ...TONES[done ? "emerald" : "teal"], fontSize: width === 420 ? 14 : 17 });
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

function plot(svg, width, { p, q, receptor }, pill) {
    const x = width * 0.32 - 78, y = 102, size = 156;
    drawCard(svg, x, y, size, size, TONES.indigo.border, 2, TONES.indigo.fill, 0);
    // Fold successive vertical and horizontal wall crossings into one room.
    const fold = t => 1 - Math.abs(t % 2 - 1);
    const points = [[x, y + size]];
    for (let i = 1; i <= p; ++i) {
        const h = Math.floor(i * q / p);
        if (h * p > (i - 1) * q && h * p < i * q)
            points.push([x + size * fold(h * p / q), y + size * (1 - h % 2)]);
        points.push([x + size * (i % 2), y + size * (1 - fold(i * q / p))]);
        if (i * q % p === 0) break;
    }
    svg.appendChild(svgEl("polyline", { points: points.join(" "), stroke: TONES.brass.fg, fill: "none",
        "stroke-width": points.length > 70 ? 0.45 : 2 }));
    for (const [id, dx, dy] of [[0, 1, 1], [1, 1, 0], [2, 0, 0], ["S", 0, 1]])
        pill(x + dx * size, y + dy * size, 32, id, receptor === id ? "emerald" : id === "S" ? "brass" : "neutral", 28);
    [p, q].forEach((v, i) => pill(width * 0.75, 152 + i * 56, width * 0.35,
        (i ? "q " : "p ") + v + (v % 2 ? " · odd" : " · even"), v % 2 ? "teal" : "indigo"));
}

function trace({ p, q }) {
    if (!Number.isInteger(p) || !Number.isInteger(q) || p < 1 || p > 1000 || q < 0 || q > p) throw Error("Require 0 ≤ q ≤ p ≤ 1000 and p > 0.");
    const show = playback();
    let halves = 0, receptor;
    const build = () => ({ metric: "Halvings " + halves, p, q, receptor });
    show("START", "The ray starts at S and first reaches height " + q + ".", build);
    while (p % 2 === 0 && q % 2 === 0) {
        p /= 2;
        q /= 2;
        ++halves;
        show("HALVE", "Divide both even values by two. The slope stays fixed.", build);
    }
    receptor = p % 2 === 0 ? 2 : q % 2;
    return show("COMPLETE", p % 2 === 0 ? "Even p · receptor 2" : "Odd p · q mod 2 gives receptor " + receptor, build, receptor);
}

export default {
    id: 858, title, stageOnly: true,
    subtitle: "Remove shared factors of two, then read the receptor from the remaining parities.",
    fields: [
        { key: "p", type: "number", label: "Side length" },
        { key: "q", type: "number", label: "First hit height" }
    ],
    presets: [
        { name: "Northwest", input: {"p":2,"q":1} },
        { name: "Northeast", input: {"p":6,"q":2} },
        { name: "Southeast", input: {"p":12,"q":8} },
        { name: "Diagonal", input: {"p":8,"q":8} }
    ],
    randomInput() {
        const p = 1 + roll(16);
        return { p, q: 1 + roll(p) };
    },
    code: `class Solution {
public:
    int mirrorReflection(int p, int q) {
        while (p % 2 == 0 && q % 2 == 0)
        {
            p /= 2;
            q /= 2;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        if (p % 2 == 0)
            return 2;
\x20\x20\x20\x20\x20\x20\x20\x20
        return q % 2;
    }
};`.split("\n"),
    trace
};
