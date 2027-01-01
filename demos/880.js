import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "880. Decoded String at Index";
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
                const height = 158 + rows.length * 60;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                const left = width === 420 ? 122 : 186;
                rows.forEach(([label, cells, tones = []], r) => {
                    const y = 103 + 60 * r;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y,
                        pitch - 4, String(v), tones[i], 40));
                });
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement?.style) host.parentElement.style.minWidth = "0";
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

function trace({ s, k }) {
    if (!/^[a-z][a-z2-9]*$/.test(s) || !Number.isInteger(k) || k < 1 || k > 1e9)
        throw Error("Use letters, repeats 2–9 and a valid positive position.");
    const show = playback();
    let n = 0, i = 0;
    function rows() {
        const start = Math.max(0, Math.min(i - 3, s.length - 7));
        const cells = [...s.slice(start, start + 7)];
        return [
            ["Encoding", cells, cells.map((_, j) => start + j === i ? "brass" : "neutral")],
            ["Index", [i]], ["Length", [n], ["indigo"]], ["Position", [k || "last"], ["teal"]]
        ];
    }
    while (n < k) {
        if (i >= s.length) throw Error("Position exceeds the decoded length.");
        const d = Number(s[i]);
        n = d ? n * d : n + 1;
        show("MEASURE", d ? "Multiply the length by " + d : "Append " + s[i] + " to the tape.", rows);
        i++;
    }
    while (i--) {
        const d = Number(s[i]);
        if (d) {
            n /= d;
            k %= n;
            show("UNDO REPEAT", "Wrap the position into one copy.", rows);
        } else if (k % n) {
            n--;
            show("SKIP", "Remove the trailing letter " + s[i] + ".", rows);
        } else {
            return show("FOUND", "The requested letter is " + s[i] + ".", rows, s[i]);
        }
    }
    return show("COMPLETE", "No letter found.", rows, "");
}

export default {
    id: 880, title, stageOnly: true,
    subtitle: "Measure the encoded prefix, then undo repetitions to locate the requested letter.",
    fields: [
        {key: "s", type: "text", label: "Encoded tape", placeholder: "leet2code3"},
        {key: "k", type: "number", label: "Position (1-based)", placeholder: "10"}
    ],
    presets: [
        {name: "Repeated word", input: {s: "leet2code3", k: 10}},
        {name: "Last of a copy", input: {s: "ha22", k: 4}},
        {name: "Nested copies", input: {s: "ab3c2", k: 13}}
    ],
    randomInput() {
        return { s: "ab" + (2 + roll(4)) + "c3", k: 1 + roll(15) };
    },
    code: `class Solution {
public:
    string decodeAtIndex(string s, int k) {
        long long n = 0;
        long long i = 0;

        for (i = 0; n < k; ++i)
            n = isdigit(s[i]) ? n * (s[i] - '0') : n + 1;

        while (i --)
        {
            if (isdigit(s[i]))
            {
                n /= s[i] - '0';
                k %= n;
            }
            else if (k % n)
                -- n;
            else
                return {s[i]};
        }

        return "";
    }
};`.split("\n"),
    trace
};
