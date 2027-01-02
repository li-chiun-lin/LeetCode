import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1585. Check If String Is Transformable With Substring Sort Operations";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    return function show(phase, note, rows, result) {
        const done = result !== undefined;
        const bands = structuredClone(rows);
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const left = mobile ? 120 : 168, space = width - left - 26;
                let top = 78;
                const layout = bands.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["–"];
                    const size = Math.max(34, ...cells.map(v => String(v).length * 10 + 20));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 44 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 82, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 58);
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    const text = String(value);
                    const fontSize = Math.min(mobile ? 14 : 17, (w - 12) / (0.63 * Math.max(1, text.length)));
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize });
                }
                for (const { label, cells, colors, cols, y } of layout) {
                    pill((left + 20) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / cols;
                    cells.forEach((v, i) => pill(left + (i % cols + 0.5) * pitch,
                        y + 44 * Math.floor(i / cols), pitch - 5, v, colors[i]));
                }
                pill(width / 2, top + 44, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (mobile && host.parentElement) host.parentElement.style.minWidth = "0";
            }
        }] };
        if (done) Object.assign(step, { result, computationComplete: true });
        steps.push(step);
        return steps;
    };
}

function trace({ s, t }) {
    if (![s, t].every(x => /^\d{1,24}$/.test(x))) throw Error("Use 1 to 24 digits per string.");
    const show = playback(), idx = Array.from({ length: 10 }, () => []);
    for (let i = s.length - 1; i >= 0; i--) idx[Number(s[i])].push(i);
    const source = [...s];
    let k = 0;
    function rows(pos, block) {
        return [
            ["Source", source, source.map((_, i) => i === block ? "crimson" : i === pos ? "brass" : "neutral")],
            ["Target", [...t], [...t].map((_, i) => i < k ? "teal" : i === k ? "brass" : "neutral")],
            ["Digit→pos", idx.flatMap((list, d) => list.length ? [d + "→" + list.at(-1)] : [])]
        ];
    }
    show("INDEX", "Each stack exposes its leftmost position.", rows());
    while (k < t.length) {
        const d = Number(t[k]), pos = idx[d].at(-1);
        if (pos === undefined) return show("MISSING", "No unused " + d + " remains.", rows(), false);
        for (let j = 0; j < d; j++) {
            const block = idx[j].at(-1);
            if (block !== undefined && block < pos)
                return show("BLOCKED", d + " cannot move left past " + j + ".", rows(pos, block), false);
        }
        show("MATCH", "Take " + d + " from index " + pos + ".", rows(pos));
        idx[d].pop();
        source[pos] = "·";
        k++;
    }
    return show("COMPLETE", "All target digits matched.", rows(), true);
}

export default {
    id: 1585, title, stageOnly: true,
    subtitle: "Take the earliest unused copy of each target digit unless a smaller digit blocks it.",
    fields: [
        {"key":"s","type":"text","label":"Source digits","placeholder":"84532"},
        {"key":"t","type":"text","label":"Target digits","placeholder":"34852"}
    ],
    presets: [
        {"name":"Reachable","input":{"s":"84532","t":"34852"}},
        {"name":"Blocked","input":{"s":"12345","t":"12435"}},
        {"name":"Missing digit","input":{"s":"112","t":"111"}}
    ],
    randomInput() {
        const s = Array.from({ length: 6 }, () => roll(5)).join("");
        const i = roll(5);
        const pair = [...s.slice(i, i + 2)].sort();
        if (roll(2)) pair.reverse();
        return { s, t: s.slice(0, i) + pair.join("") + s.slice(i + 2) };
    },
    code: `class Solution {
public:
    bool isTransformable(string s, string t) {
        int n = size(s);
        vector<vector<int>> idx(10);

        for (int i = n - 1; i >= 0; --i)
            idx[s[i] - '0'].push_back(i);

        for (char c : t)
        {
            int i = c - '0';

            if (idx[i].empty())
                return false;

            for (int j = 0; j < i; ++j)
                if (idx[j].size() && idx[j].back() < idx[i].back())
                    return false;

            idx[i].pop_back();
        }

        return true;
    }
};`.split("\n"),
    trace
};
