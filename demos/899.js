import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "899. Orderly Queue";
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
                const bands = state.rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(39, ...cells.map(v => String(v).length * 8 + 18));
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

function trace({ s, k }) {
    if (!/^[a-z]+$/.test(s) || !Number.isInteger(k) || k < 1 || k > s.length)
        throw Error("Use lowercase letters and 1 ≤ k ≤ length.");
    const show = playback();
    let best = s;
    const preview = str => str.length > 26 ? str.slice(0, 25) + "…" : str;
    function build(i = -1, candidate) {
        const start = Math.max(0, Math.min(i - 4, s.length - 10));
        const letters = [...s.slice(start, start + 10)];
        return { rows: [
            ["Source", letters, letters.map((_, j) => k === 1 ? j + start === i ? "brass" : "neutral" : j < k ? "indigo" : "neutral")],
            ...(candidate ? [["Rotation", [preview(candidate)], ["brass"]]] : []),
            ["Best", [preview(best)], ["teal"]]
        ] };
    }
    if (k === 1) {
        let min = s[0];
        for (const c of s) if (c < min) min = c;
        show("MINIMUM", "Only rotations starting with " + min + " can win.", () => build(s.indexOf(min)));
        for (let i = 0; i < s.length; i++) {
            if (s[i] !== min) continue;
            const t = s.slice(i) + s.slice(0, i);
            if (t < best) best = t;
            show("ROTATE", "Compare the rotation at index " + i + ".", () => build(i, t));
        }
    } else {
        show("FREE ORDER", "With k ≥ 2 any permutation is reachable.", build);
        best = [...s].sort().join("");
    }
    return show("COMPLETE", k === 1 ? "Keep the smallest rotation." : "Sort all letters in ascending order.", build, best);
}

export default {
    id: 899, title, stageOnly: true,
    subtitle: "Compare minimum-letter rotations when k is one. Otherwise sort the letters.",
    fields: [
        { key: "s", type: "text", label: "Lowercase string", placeholder: "cba" },
        { key: "k", type: "number", label: "Eligible prefix length", placeholder: "1" }
    ],
    presets: [
        { name: "Rotate", input: {"s":"cba","k":1} },
        { name: "Tied starts", input: {"s":"baca","k":1} },
        { name: "Sort", input: {"s":"baaca","k":3} }
    ],
    randomInput() {
        return { s: Array.from({ length: 7 }, () => "abcd"[roll(4)]).join(""), k: 1 + roll(2) };
    },
    code: `class Solution {
public:
    string orderlyQueue(string s, int k) {
        if (k == 1)
        {
            int n = s.size();
            char m = *min_element(begin(s), end(s));
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            string ret = s;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            for (int i = 0; i < n; ++i)
            {
                if (s[i] != m)
                    continue;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                string t = s.substr(i) + s.substr(0, i);
                ret = min(ret, t);
            }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            return ret;
        }
        else
        {
            sort(begin(s), end(s));
            return s;
        }
    }
};`.split("\n"),
    trace
};
