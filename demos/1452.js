import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1452. People Whose List of Favorite Companies Is Not a Subset of Another List";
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

function trace({ favoriteCompanies }) {
    const show = playback();
    if (typeof favoriteCompanies === "string") favoriteCompanies = JSON.parse(favoriteCompanies);

    const ids = new Map(), result = [];
    const sets = favoriteCompanies.map(row => {
        const values = new Set();
        for (const name of row) {
            if (!ids.has(name)) ids.set(name, ids.size + 2);
            values.add(ids.get(name));
        }
        return new Set([...values].sort((a, b) => a - b));
    });
    const build = (current, other) => [
        ["IDs", [...ids].map(([name, id]) => id + " " + name)],
        ...sets.map((set, i) => ["Person " + i, [...set], [...set].map(id =>
            i === current ? "brass" : i === other && sets[current].has(id) ? "teal" : "neutral")]),
        ["Kept", result, result.map(() => "emerald")]
    ];
    show("ENCODE", "Each company gets one shared ID.", () => build());
    for (let i = 0; i < sets.length; i++) {
        let included = false;
        for (let j = 0; j < sets.length && !included; j++) {
            if (i === j || sets[j].size < sets[i].size) continue;
            const missing = [...sets[i]].find(id => !sets[j].has(id));
            included = missing === undefined;
            show(included ? "SUBSET" : "COMPARE", "Person " + j + (included ?
                " covers all IDs of person " + i + "." : " lacks ID " + missing + " from person " + i + "."), () => build(i, j));
        }
        if (!included) {
            result.push(i);
            show("KEEP", "No other set covers person " + i + ".", () => build(i));
        }
    }
    return show("COMPLETE", "Return the kept indices in ascending order.", () => build(), result);
}

export default {
    id: 1452, title, stageOnly: true,
    subtitle: "Assign each company an ID. Check each person's set against every other set large enough to contain it.",
    fields: [
        {"key":"favoriteCompanies","type":"text","label":"Company lists (JSON)","placeholder":"[[\"leetcode\",\"google\",\"facebook\"],[\"google\",\"microsoft\"],[\"google\",\"facebook\"],[\"google\"],[\"amazon\"]]"}
    ],
    presets: [
        {"name":"Overlapping lists","input":{"favoriteCompanies":"[[\"leetcode\",\"google\",\"facebook\"],[\"google\",\"microsoft\"],[\"google\",\"facebook\"],[\"google\"],[\"amazon\"]]"}},
        {"name":"Nested lists","input":{"favoriteCompanies":"[[\"a\"],[\"a\",\"b\"],[\"a\",\"b\",\"c\"]]"}},
        {"name":"One person","input":{"favoriteCompanies":"[[\"apple\"]]"}}
    ],
    randomInput() {
        const names = ["oak", "elm", "ash", "fir", "pine"];
        const lists = new Map();
        while (lists.size < 4) {
            const row = names.filter(() => roll(2));
            if (row.length) lists.set(row.join(","), row);
        }
        return { favoriteCompanies: JSON.stringify([...lists.values()]) };
    },
    code: `class Solution {
public:
    vector<int> peopleIndexes(vector<vector<string>>& favoriteCompanies) {
        int n = favoriteCompanies.size();
        // Use this map to convert string to unique integer id.
        map<string, int> idx;
        // Turn vector of string into set of integer.
        vector<set<int>> ss(n);
        vector<int> ret;


        for (int i = 0; i < n; ++i)
            for (string &s : favoriteCompanies[i])
            {
                // this is the trick to convert a string into a unique id.
                if (idx[s] == 0)
                    idx[s] = idx.size() + 1;

                ss[i].insert(idx[s]);
            }

        // for each i, we have to check each j,
        for (int i = 0; i < n; ++i)
        {
            bool isIncluded = false;

            for (int j = 0; j < n && ! isIncluded; ++j)
            {
                // The size is a prerequisite.
                if (i == j || ss[j].size() < ss[i].size())
                    continue;

                isIncluded = includes(begin(ss[j]), end(ss[j]), begin(ss[i]), end(ss[i]));
            }

            if (! isIncluded)
                ret.push_back(i);
        }

        return ret;
    }
};`.split("\n"),
    trace
};
