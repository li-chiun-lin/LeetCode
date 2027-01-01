import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1247. Minimum Swaps to Make Strings Equal";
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

function trace({ s1, s2 }) {
    if (s1.length !== s2.length || !/^[xy]+$/.test(s1+s2)) throw Error("Use equal lengths and only x or y.");
    const show = playback();
    let x = 0, xy = 0, i = 0;
    const build = () => {
        const from = Math.max(0, i-5);
        const top = [...s1.slice(from, from+6)], bottom = [...s2.slice(from, from+6)];
        const colors = top.map((c,j) => from+j > i ? "neutral" : c === bottom[j] ? "teal" : c === "x" ? "brass" : "indigo");
        return [
            ["s1", top, colors], ["s2", bottom, colors],
            ["Mismatch", ["x/y " + x, "y/x " + (xy-x), "All " + xy], ["brass","indigo","teal"]]
        ];
    };
    for (; i < s1.length; ++i) {
        const mismatch = s1[i] !== s2[i];
        if (mismatch) {
            if (s1[i] === "x") ++x;
            ++xy;
        }
        show("COLUMN " + i, mismatch ? "Count this unequal pair." : "Equal letters need no swap.", build);
    }
    --i;
    if (xy % 2) return show("IMPOSSIBLE", "Odd mismatch count · return −1.", build, -1);
    const result = xy / 2 + x % 2;
    return show("COMPLETE", "Swaps · " + xy + " / 2 + " + x%2 + " = " + result, build, result);
}

export default {
    id: 1247, title, stageOnly: true,
    subtitle: "Count unequal columns and track how many have x on top.",
    fields: [
        {"key":"s1","type":"text","label":"Top string","placeholder":"xx"},
        {"key":"s2","type":"text","label":"Bottom string","placeholder":"yy"}
    ],
    presets: [
        {"name":"Same direction","input":{"s1":"xx","s2":"yy"}},
        {"name":"Mixed directions","input":{"s1":"xy","s2":"yx"}},
        {"name":"Impossible","input":{"s1":"xx","s2":"xy"}},
        {"name":"Longer pair","input":{"s1":"xxyyxyxyxx","s2":"xyyxyxxxyx"}}
    ],
    randomInput() {
        const row = () => Array.from({length: 8}, () => "xy"[roll(2)]).join("");
        return { s1: row(), s2: row() };
    },
    code: `class Solution {
public:
    int minimumSwap(string s1, string s2) {
        int n = s1.size();
        int x = 0;
        int xy = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
            if (s1[i] != s2[i])
            {
                if (s1[i] == 'x')
                    ++ x;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                ++ xy;
            }
\x20\x20\x20\x20\x20\x20\x20\x20
        if (xy % 2)
            return -1;
\x20\x20\x20\x20\x20\x20\x20\x20
        return xy / 2 + x % 2;
    }
};`.split("\n"),
    trace
};
