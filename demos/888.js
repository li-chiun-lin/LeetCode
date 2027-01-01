import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "888. Fair Candy Swap";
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
        const { rows } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const top = 64;
                const height = top + 92 + rows.length * 54;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, height - 132);
                const left = width === 420 ? 122 : 184;
                rows.forEach(([label, cells, colors = []], r) => {
                    const y = top + 36 + r * 54;
                    drawPill(svg, (left + 22) / 2, y, left - 34, 30, label, TONES.indigo);
                    const pitch = (width - left - 26) / Math.max(1, cells.length);
                    (cells.length ? cells : ["∅"]).forEach((v, i) => {
                        const limit = Math.floor((pitch - 22) / 5.2);
                        const text = String(v);
                        drawPill(svg, left + (i + 0.5) * pitch, y, pitch - 5, 36,
                            text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                            { ...TONES[colors[i] ?? "neutral"], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                    });
                });
                drawPill(svg, width / 2, height - 35, width - 32, 42, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17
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

function trace({ aliceSizes, bobSizes }) {
    const show = playback(), hit = new Set();
    let sum1 = 0, sum2 = 0;
    for (const a of aliceSizes) sum1 += a;
    for (const b of bobSizes) {
        sum2 += b;
        hit.add(b);
    }
    const totals = [["Owner", ["Alice", "Bob"], ["indigo", "teal"]], ["Before", [sum1, sum2]]];
    show("SUM", "Store Bob’s box sizes for lookup.", () => ({ rows: [
        ...totals, ["Alice", [aliceSizes.slice(0, 10).join(" · ")]], ["Bob", [[...hit].slice(0, 10).join(" · ")]]
    ] }));
    for (const a of aliceSizes) {
        let b = sum2 - sum1 + 2 * a;
        if (b % 2) {
            show("SKIP", "An odd numerator cannot give a whole box.", () => ({ rows: [...totals, ["2 × b", [b]]] }));
            continue;
        }
        b /= 2;
        const found = hit.has(b);
        const rows = [...totals, ["Required", ["(" + sum2 + " − " + sum1 + " + 2 × " + a + ") / 2 = " + b]],
            ["Exchange", [a, b], ["brass", found ? "teal" : "crimson"]]];
        if (found) return show("SWAP", "Exchange " + a + " for " + b + " to balance both totals.", () => ({
            rows: [...rows, ["After", [sum1 - a + b, sum2 - b + a], ["emerald", "emerald"]]]
        }), [a, b]);
        show("LOOKUP", "Bob has no box of size " + b + ".", () => ({ rows }));
    }
    return show("NO PAIR", "Return the fallback pair.", () => ({ rows: [...totals, ["Pair", [0, 0]]] }), [0, 0]);
}

export default {
    id: 888, title, stageOnly: true,
    subtitle: "Sum both collections and test the required Bob box for each Alice box in order.",
    fields: [
        { key: "aliceSizes", type: "array", label: "Alice’s boxes", placeholder: "1,2,5" },
        { key: "bobSizes", type: "array", label: "Bob’s boxes", placeholder: "2,4" }
    ],
    presets: [
        { name: "Second choice", input: {"aliceSizes":[1,2,5],"bobSizes":[2,4]} },
        { name: "Duplicates", input: {"aliceSizes":[1,1],"bobSizes":[2,2]} },
        { name: "Larger Bob box", input: {"aliceSizes":[2],"bobSizes":[1,3]} }
    ],
    randomInput() {
        const a = 1 + roll(6), b = a + 1 + roll(5), x = 1 + roll(8);
        return { aliceSizes: [x, a, b], bobSizes: [x, b, b + b - a] };
    },
    code: `class Solution {
public:
    vector<int> fairCandySwap(vector<int>& aliceSizes, vector<int>& bobSizes) {
        int sum1 = 0;
        int sum2 = 0;
        map<int, bool> hit;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i : aliceSizes)
            sum1 += i;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i : bobSizes)
        {
            sum2 += i;
            hit[i] = true;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int a : aliceSizes)
        {
            int b = (sum2 - sum1 + (2 * a));
            if (b % 2)
                continue;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            b /= 2;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (hit[b])
                return {a, b};
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return {0, 0};
    }
};`.split("\n"),
    trace
};
