import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "830. Positions of Large Groups";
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
        const rows = build().flatMap(([label, values, colors = []]) => {
            const cells = values.length ? values : ["∅"];
            const longest = Math.max(...cells.map(v => String(v).length));
            const count = Math.min(8, Math.max(1, Math.floor(284 / (20 + 7 * longest))));
            return Array.from({ length: Math.ceil(cells.length / count) }, (_, i) => {
                const start = i * count;
                return [i ? "…" : label, cells.slice(start, start + count), colors.slice(start, start + count)];
            });
        });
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
                const left = width === 420 ? 110 : 176;
                rows.forEach(([label, cells, tones = []], r) => {
                    const y = 106 + 66 * r;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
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

function trace({ s }) {
    const show = playback(), groups = [];
    let st = 0, ed = 0;
    function rows() {
        const start = Math.max(0, Math.min(s.length - 8, ed - 5));
        const chars = [...s.slice(start, start + 8)];
        const indices = chars.map((_, i) => start + i);
        const colors = indices.map(i => i === ed ? "brass" : st <= i && i < ed ? "teal" : "neutral");
        return [
            ["Index", indices, colors], ["Letters", chars, colors],
            ["Run", ["st " + st, "ed " + ed, "len " + (ed - st)], ["teal", "brass", "indigo"]],
            ["Groups", groups.slice(-6).map(pair => "[" + pair + "]"), Array(6).fill("emerald")]
        ];
    }
    function close() {
        const large = ed - st >= 3;
        if (large) groups.push([st, ed - 1]);
        show(large ? "SAVE" : "SKIP", large ? "Include both endpoints [" + st + ", " + (ed - 1) + "]." :
            "Fewer than three equal letters.", rows);
    }
    while (ed < s.length) {
        if (s[st] !== s[ed]) {
            close();
            st = ed;
        }
        ed++;
        show("EXTEND", "Length of the current run · " + (ed - st), rows);
    }
    close();
    return show("COMPLETE", "Large groups · " + groups.length, rows, groups);
}

export default {
    id: 830, title, stageOnly: true,
    subtitle: "Close each run on a change and check the final run at the end of the string.",
    fields: [
        {"key":"s","type":"text","label":"Lowercase letters","placeholder":"abbxxxxzzy"}
    ],
    presets: [
        {"name":"Middle run","input":{"s":"abbxxxxzzy"}},
        {"name":"Two groups","input":{"s":"aaabbcccc"}},
        {"name":"Short runs","input":{"s":"abbcc"}}
    ],
    randomInput() {
        return { s: [..."abca"].map(c => c.repeat(1 + roll(4))).join("") };
    },
    code: `class Solution {
public:
    vector<vector<int>> largeGroupPositions(string s) {
        vector<vector<int>> ret;
        int st = 0;
        int ed = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        while (ed < s.size())
        {
            if (s[st] != s[ed])
            {
                if (ed - st >= 3)
                    ret.push_back({st, ed - 1});
                st = ed;
            }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            ++ ed;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        if (ed - st >= 3)
            ret.push_back({st, ed - 1});
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace
};
