import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1540. Can Convert String in K Moves";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    return function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) return;
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const left = mobile ? 114 : 164;
                const space = width - left - 26;
                let top = 76;
                const bands = rows.map(([label, cells, tones = []]) => {
                    if (!cells.length) cells = ["–"];
                    const size = Math.max(40, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 23;
                    top += 46 * Math.ceil(cells.length / columns) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const fontSize = Math.min(mobile ? 14 : 17, (w - 14) / (0.63 * String(value).length));
                    drawPill(svg, x, y, w, h, String(value), { ...TONES[tone], fontFamily: FONT_MONO, fontSize });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 46 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (mobile && host.parentElement) host.parentElement.style.minWidth = "0";
            }
        }] };
        if (done) Object.assign(step, { result, computationComplete: true });
        steps.push(step);
        return steps;
    };
}

function trace({ s, t, k }) {
    const show = playback();
    if (s.length !== t.length) return show("LENGTH", "Unequal lengths cannot match.", () => [
        ["Source", [...s]], ["Target", [...t]], ["Possible", [false], ["crimson"]]
    ], false);
    const q = Math.floor(k / 26), r = k % 26;
    const quota = Array(26).fill(q);
    for (let i = 0; i <= r; i++) quota[i]++;
    const shifts = [...s].map((ch, p) => (t.charCodeAt(p) - ch.charCodeAt(0) + 26) % 26);
    const groups = [...new Set(shifts.filter(Boolean))].sort((a, b) => a - b);
    let i = 0;
    const build = () => {
        const colors = shifts.map((_, p) => p === i ? "brass" : p < i ? "teal" : "neutral");
        return [
            ["Source", [...s], colors], ["Target", [...t], colors], ["Shift", shifts, colors],
            ["Group", groups], ["Moves left", groups.map(d => quota[d]),
                groups.map(d => quota[d] < 0 ? "crimson" : d === shifts[i] ? "brass" : "neutral")]
        ];
    };
    show("QUOTAS", k + " moves = " + q + " full cycles + " + r + " extra.", build);
    for (; i < s.length; i++) {
        const d = shifts[i];
        if (d && --quota[d] < 0)
            return show("FALSE", "No move left for shift " + d + ".", build, false);
        show(d ? "SPEND" : "SKIP", d ? "Use one move for shift " + d + "." : "Same letter. Keep every move.", build);
    }
    return show("TRUE", "Every required shift fits the budget.", build, true);
}

export default {
    id: 1540, title, stageOnly: true,
    subtitle: "Group moves by their remainder modulo 26. Each changed letter spends one move from its group.",
    fields: [
        {"key":"s","type":"text","label":"Source","placeholder":"aab"},
        {"key":"t","type":"text","label":"Target","placeholder":"bbb"},
        {"key":"k","type":"number","label":"Move limit","placeholder":"27"}
    ],
    presets: [
        {"name":"Repeat shift","input":{"s":"aab","t":"bbb","k":27}},
        {"name":"One short","input":{"s":"abc","t":"bcd","k":52}},
        {"name":"Wrap around","input":{"s":"zaz","t":"aba","k":53}},
        {"name":"Unequal lengths","input":{"s":"ab","t":"abc","k":10}},
        {"name":"Unchanged","input":{"s":"abc","t":"abc","k":0}}
    ],
    randomInput() {
        const s = Array.from({ length: 6 }, () => "xyzabc"[roll(6)]).join("");
        const t = [...s].map(c => String.fromCharCode(97 + (c.charCodeAt(0) - 97 + roll(4)) % 26)).join("");
        return { s, t, k: roll(80) };
    },
    code: `class Solution {
public:
    bool canConvertString(string s, string t, int k) {

        if (s.size() != t.size())
            return false;

        // count the quota of every possible shift 1 ~ 25 given by k wrapping around 26.
        int q = k / 26;
        int r = k % 26;

        vector<int> quota(26, q);

        for (int i = 0; i <= r; ++i)
            ++ quota[i];

        // compare each char
        for (int i = 0; i < s.size(); ++i)
        {
            // find the difference
            int d = (t[i] - s[i] + 26) % 26;

            // skip when d == 0
            // if run out of quota of any d, sad, can not convert.
            if (d && -- quota[d] < 0)
                return false;
        }

        return true;
    }
};`.split("\n"),
    trace
};
