import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1189. Maximum Number of Balloons";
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
                if (width === 420 && host.parentElement?.style) host.parentElement.style.minWidth = "0";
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


function trace({ text }) {
    const show = playback(), hist = Array(26).fill(0), letters = [..."balon"];
    const index = c => c.charCodeAt(0) - 97;
    const need = [1,1,2,2,1], copies = [];
    let best = 2147483647;
    const build = active => {
        const tones = letters.map(c => c === active ? "brass" : "neutral");
        return [
            ["Letter", letters, tones], ["Have", letters.map(c => hist[index(c)]), tones],
            ["Need", need, tones], ["Copies", letters.map((_,i) => copies[i] ?? "·"), tones],
            ["Minimum", [copies.length ? best : "—"], ["emerald"]]
        ];
    };
    for (const c of text) {
        hist[index(c)]++;
        show("COUNT", "Read " + c + " · frequency " + hist[index(c)], () => build(c));
    }
    letters.forEach((c,i) => {
        const count = hist[index(c)];
        copies.push(Math.floor(count / need[i]));
        best = Math.min(best, copies[i]);
        show("LIMIT", c + " · " + count + " ÷ " + need[i] + " supports " + copies[i] + " copies.", () => build(c));
    });
    return show("COMPLETE", "Complete copies of balloon · " + best, () => build(), best);
}

export default {
    id: 1189, title, stageOnly: true,
    subtitle: "Divide each letter count by its required quantity and take the minimum.",
    fields: [
        { key: "text", type: "text", label: "Lowercase text", placeholder: "nlaebolko" }
    ],
    presets: [
        { name: "Scattered", input: { text: "nlaebolko" } },
        { name: "Two copies", input: { text: "loonbalxballpoon" } },
        { name: "Missing pair", input: { text: "balon" } }
    ],
    randomInput() {
        return { text: "balloon".repeat(roll(3)) + Array.from({ length: 9 }, () => "balonxyz"[roll(8)]).join("") };
    },
    code: `class Solution {
public:
    int maxNumberOfBalloons(string text) {
        vector<int> hist(26);

        for (char c : text)
            ++ hist[c - 'a'];

        int m = INT_MAX;

        m = min(m, hist['b' - 'a']);
        m = min(m, hist['a' - 'a']);
        m = min(m, hist['l' - 'a'] / 2);
        m = min(m, hist['o' - 'a'] / 2);
        m = min(m, hist['n' - 'a']);

        return m;
    }
};`.split("\n"),
    trace
};
