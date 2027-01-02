import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, svgEl, fitFontSize, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1422. Maximum Score After Splitting a String";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 90) {
            truncated = true;
            return;
        }
        const snapshot = build();
        const rows = structuredClone(snapshot.slice(0, 24).map(([label, cells, tones = [], count]) =>
            cells.length <= 36 ? [label, cells, tones, count] :
                [label, [...cells.slice(0, 17), "…", ...cells.slice(-17)],
                    [...tones.slice(0, 17), "neutral", ...tones.slice(-17)]]));
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const mobile = width === 420;
                const left = mobile ? 106 : 154;
                const space = width - left - 26;
                let top = 76;
                const bands = rows.map(([label, cells, tones = [], count = cells.length]) => {
                    const size = Math.max(32, ...cells.map(v => String(v).length * 9 + 16));
                    const columns = Math.max(1, Math.min(count, Math.floor(space / size)));
                    const y = top + 22;
                    top += 44 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 80, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                svg.appendChild(svgEl("text", {
                    x: 24, y: 39, fill: TONES.brass.fg, "font-family": FONT_MONO,
                    "font-size": mobile ? 14 : 19, "font-weight": 700
                }, "1422 · Binary split"));
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    const text = String(value);
                    const limit = Math.max(2, Math.floor((w - 12) / 5.6));
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: fitFontSize(text, w - 12, mobile ? 14 : 17) });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 44 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 42, width - 32, note, done ? "emerald" : "teal", 42);
                host.appendChild(svg);
                if (mobile && host.parentElement) host.parentElement.style.minWidth = "0";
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

function trace({ s }) {
    const show = playback();
    if (!/^[01]{2,}$/.test(s)) throw Error("Enter at least two bits.");
    let score = [...s].filter(c => c === "1").length, best = 0, split = 0, winner = 1;
    function build() {
        const left = [...s.slice(Math.max(0, split - 10), split)];
        const right = [...s.slice(split, split + 10)];
        return [
            ["Split", [split, s.length - split]],
            ["Left", left, left.map(c => c === "0" ? "brass" : "neutral")],
            ["Right", right, right.map(c => c === "1" ? "teal" : "neutral")],
            ["Score", [score], ["brass"]], ["Best", [best], ["emerald"]]
        ];
    }
    show("BASE", "Count the ones before moving the split.", build);
    for (let i = 0; i < s.length - 1; ++i) {
        split = i + 1;
        score += s[i] === "1" ? -1 : 1;
        if (score > best) winner = split;
        best = Math.max(best, score);
        show("SHIFT", s[i] === "1" ? "A one leaves the right. Lose one." : "A zero joins the left. Gain one.", build);
    }
    split = winner;
    score = best;
    return show("COMPLETE", "Split after " + winner + " bits for " + best + " points.", build, best);
}

export default {
    id: 1422, title, stageOnly: true,
    subtitle: "Start with all ones on the right. Moving a zero left gains a point and moving a one loses a point.",
    fields: [
        {"key":"s","type":"text","label":"Binary string","placeholder":"011101"}
    ],
    presets: [
        {"name":"Interior peak","input":{"s":"011101"}},
        {"name":"All ones","input":{"s":"1111"}},
        {"name":"Two bits","input":{"s":"10"}}
    ],
    randomInput() {
        return { s: Array.from({ length: 8 }, () => roll(2)).join("") };
    },
    code: `class Solution
{
public:
    int maxScore(string s)
    {
        int maxScore = 0;
        int currentScore = count(s.begin(), s.end(), '1'); // Initial score is the count of '1's in the string.

        for (int i = 0; i < s.size() - 1; ++i) // Exclude the last character for valid splits.
        {
            if (s[i] == '1')
            {
                --currentScore; // Decrease score if the current character is '1'.
            }
            else
            {
                ++currentScore; // Increase score if the current character is '0'.
            }

            maxScore = max(maxScore, currentScore); // Update the maximum score.
        }

        return maxScore;
    }
};`.split("\n"),
    trace
};
