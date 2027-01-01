import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "848. Shifting Letters";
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
                const height = 158 + rows.length * 66;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                const left = width === 420 ? 106 : 186;
                rows.forEach(([label, cells, tones = []], r) => {
                    const y = 106 + 66 * r;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y,
                        pitch - 4, String(v), tones[i], 40));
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

function trace({ s, shifts }) {
    if (!/^[a-z]+$/.test(s) || shifts.length !== s.length || !shifts.every(x => Number.isInteger(x) && x >= 0))
        throw Error("Supply one nonnegative integer per lowercase letter.");
    const show = playback(), sums = [...shifts], letters = [...s];
    let i = s.length - 1;
    function build() {
        const start = Math.max(0, Math.min(i - 2, s.length - 6));
        const slice = values => values.slice(start, start + 6);
        const colors = slice(letters).map((_, j) => start + j === i ? "brass" : "teal");
        return { rows: [
            ["Original", [...slice(s)]],
            ["Shift", slice(sums).map(x => x % 26), colors],
            ["Letters", slice(letters), colors]
        ] };
    }
    show("START", "Display shifts modulo 26.", build);
    for (i = sums.length - 2; i >= 0; --i) {
        const a = sums[i], b = sums[i + 1];
        sums[i] = (a + b) % 26;
        show("SUFFIX", "(" + a + " + " + b + ") mod 26 = " + sums[i], build);
    }
    for (i = 0; i < s.length; ++i) {
        letters[i] = String.fromCharCode(97 + (s.charCodeAt(i) - 97 + sums[i]) % 26);
        show("ROTATE", s[i] + " + " + sums[i] + " → " + letters[i], build);
    }
    const result = letters.join("");
    return show("COMPLETE", result.length <= 32 ? "Return " + result : "Shifted " + result.length + " letters.", build, result);
}

export default {
    id: 848, title, stageOnly: true,
    subtitle: "Accumulate shifts from right to left, then rotate each letter from left to right.",
    fields: [
        {"key":"s","label":"Lowercase letters","type":"text","placeholder":"abc"},
        {"key":"shifts","label":"Prefix shifts","type":"array","placeholder":"3,5,9"}
    ],
    presets: [
        {"name":"Suffix sums","input":{"s":"abc","shifts":[3,5,9]}},
        {"name":"Wrap","input":{"s":"zzz","shifts":[1,26,1]}},
        {"name":"Full turn","input":{"s":"a","shifts":[26]}}
    ],
    randomInput() {
        return { s: Array.from({ length: 6 }, () => String.fromCharCode(97 + roll(26))).join(""),
            shifts: Array.from({ length: 6 }, () => roll(40)) };
    },
    code: `class Solution {
public:
    string shiftingLetters(string s, vector<int>& shifts) {
        for (int i = shifts.size() - 2; i >= 0; --i)
            shifts[i] = (shifts[i] + shifts[i + 1]) % 26;

        for (int i = 0; i < s.size(); ++i)
            s[i] = (s[i] - 'a' + shifts[i]) % 26 + 'a';

        return s;
    }
};`.split("\n"),
    trace
};
