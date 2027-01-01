import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "990. Satisfiability of Equality Equations";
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
                const tone = result === false ? "crimson" : "emerald";
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? tone : "brass" });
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
                pill(width / 2, top + 45, width - 32, note, done ? tone : "teal", 44);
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

function trace({ equations }) {
    const list = JSON.parse(equations), show = playback();
    if (!Array.isArray(list) || !list.every(e => typeof e === "string" && /^[a-z][!=]=[a-z]$/.test(e)))
        throw Error("Use equations like a==b or x!=y.");
    const parent = Array.from({ length: 26 }, (_, i) => i);
    const variables = [...new Set(list.flatMap(e => [e[0], e[3]]))].sort();
    const index = c => c.charCodeAt(0) - 97;
    const letter = i => String.fromCharCode(97 + i);
    function find(x) {
        if (x !== parent[x]) parent[x] = find(parent[x]);
        return parent[x];
    }
    function rows(e, x, y) {
        const colors = variables.map(c => c === e[0] || c === e[3] ? "brass" : "neutral");
        return [
            ["Equation", [e], ["brass"]],
            ["Roots", [letter(x), letter(y)], ["teal", "teal"]],
            ["Variable", variables, colors],
            ["Parent", variables.map(c => letter(parent[index(c)])), colors]
        ];
    }
    for (const e of list) {
        if (e[1] === "!") continue;
        const x = find(index(e[0])), y = find(index(e[3]));
        if (x !== y) parent[y] = x;
        show("JOIN", x === y ? "Both variables already share a root."
            : "Attach the second root to the first.", () => rows(e, x, y));
    }
    for (const e of list) {
        if (e[1] === "=") continue;
        const x = find(index(e[0])), y = find(index(e[3]));
        if (x === y) return show("CONFLICT", "Unequal variables share a root.", () => [
            ...rows(e, x, y), ["Possible", ["false"], ["crimson"]]
        ], false);
        show("CHECK", "Different roots satisfy this inequality.", () => rows(e, x, y));
    }
    return show("COMPLETE", "All inequalities are consistent.", () => [
        ["Variable", variables], ["Parent", variables.map(c => letter(parent[index(c)]))],
        ["Possible", ["true"], ["emerald"]]
    ], true);
}

export default {
    id: 990, title, stageOnly: true,
    subtitle: "Join equal variables first. Reject any inequality whose endpoints share a representative.",
    fields: [
        {"key":"equations","type":"text","label":"Equations (JSON)","placeholder":"[\"a!=c\",\"a==b\",\"b==c\"]"}
    ],
    presets: [
        {"name":"Transitive conflict","input":{"equations":"[\"a!=c\",\"a==b\",\"b==c\"]"}},
        {"name":"Separate groups","input":{"equations":"[\"a==b\",\"c==d\",\"a!=d\"]"}},
        {"name":"Self conflict","input":{"equations":"[\"x!=x\"]"}}
    ],
    randomInput() {
        const variable = () => "abcde"[roll(5)];
        return { equations: JSON.stringify(Array.from({ length: 6 }, () =>
            variable() + (roll(2) ? "==" : "!=") + variable())) };
    },
    code: `class Solution {
    int find(int x, vector<int>& g)
    {
        if (x != g[x])
            g[x] = find(g[x], g);

        return g[x];
    }

    void join(int x, int y, vector<int>& g)
    {
        int gx = find(x, g);
        int gy = find(y, g);

        if (gx != gy)
            g[gy] = gx;
    }

public:
    bool equationsPossible(vector<string>& equations) {
        vector<int> g(26);

        for (int i = 0; i < 26; ++i)
            g[i] = i;

        for (auto& e : equations)
        {
            if (e[1] == '!')
                continue;

            join(e[0] - 'a', e[3] - 'a', g);
        }

        for (auto& e : equations)
        {
            if (e[1] == '=')
                continue;

            int gx = find(e[0] - 'a', g);
            int gy = find(e[3] - 'a', g);

            if (gx == gy)
                return false;
        }

        return true;
    }
};`.split("\n"),
    trace
};
