import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "955. Delete Columns to Make Sorted II";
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
                const left = width === 420 ? 112 : 170;
                const space = width - left - 26;
                let bottom = 76;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(35, ...cells.map(v => 14 + String(v).length * 9));
                    const count = Math.min(cells.length, Math.max(1, Math.floor(space / size)));
                    const top = bottom;
                    bottom += Math.ceil(cells.length / count) * 44 + 8;
                    return { label, cells, colors, count, top };
                });
                const svg = createAtelierCanvas(width, bottom + 72, note);
                const tone = done ? result === false ? "crimson" : "emerald" : "brass";
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: tone });
                drawCard(svg, 16, 64, width - 32, bottom - 62);
                const pill = (x, y, w, value, color = "neutral") =>
                    drawPill(svg, x, y, w, 32, value, { ...TONES[color], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                for (const { label, cells, colors, count, top } of bands) {
                    pill((left + 22) / 2, top + 20, left - 30, label, "indigo");
                    const pitch = space / count;
                    cells.forEach((v, i) => pill(left + (i % count + 0.5) * pitch,
                        top + 20 + 44 * Math.floor(i / count), pitch - 4, v, colors[i]));
                }
                drawPill(svg, width / 2, bottom + 36, width - 32, 42, note,
                    { ...TONES[done ? tone : "teal"], fontSize: width === 420 ? 14 : 17 });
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

function trace(input) {
    const strs = typeof input.strs === "string" ? JSON.parse(input.strs) : input.strs;
    if (!Array.isArray(strs) || !strs.length || strs.some(s => typeof s !== "string" || !s.length || s.length !== strs[0].length))
        throw Error("Enter equal-length strings.");
    const n = strs[0].length, show = playback();
    const tied = new Set(strs.slice(1).map((_, i) => i + 1)), deleted = new Set();
    let col = -1, row = 0;
    const build = () => {
        const left = Math.max(0, Math.min(col - 3, n - 8));
        const first = Math.max(0, Math.min(row - 2, strs.length - 6));
        const cols = Array.from({ length: Math.min(n, 8) }, (_, k) => left + k);
        const colors = cols.map(k => deleted.has(k) ? "crimson" : k === col ? "indigo" : k < col ? "teal" : "neutral");
        return [
            ["Column", cols, colors],
            ...strs.slice(first, first + 6).map((s, i) => {
                const r = first + i;
                return ["Row " + r, cols.map(k => s[k]), colors.map((c, j) =>
                    !deleted.has(col) && cols[j] === col && (r === row || r === row - 1) ? "brass" : c)];
            }),
            ["Ties", [...tied].slice(0, 5).map(r => (r - 1) + "=" + r)],
            ["Deleted", [deleted.size], ["crimson"]]
        ];
    };
    for (let j = 0; j < n && tied.size; ++j) {
        col = j;
        const strict = new Set();
        let valid = true;
        for (const i of tied) {
            row = i;
            const a = strs[i - 1][j], b = strs[i][j];
            if (a > b) valid = false;
            else if (a < b) strict.add(i);
            show("COMPARE", "Rows " + (i - 1) + " and " + i + " give " + a + (a > b ? " > " : a < b ? " < " : " = ") + b + ".", build);
            if (!valid) break;
        }
        if (valid) {
            for (const i of strict) tied.delete(i);
            show("KEEP " + j, "Resolve " + strict.size + " adjacent pair(s).", build);
        } else {
            deleted.add(j);
            show("DELETE " + j, "Discard the column and preserve all prior ties.", build);
        }
    }
    return show("RETURN " + deleted.size, "The remaining rows are in order.", build, deleted.size);
}

export default {
    id: 955, title, stageOnly: true,
    subtitle: "Delete any column that reverses a still-tied pair of adjacent rows.",
    fields: [
        {"key":"strs","type":"text","label":"Equal-length rows (JSON)","placeholder":"[\"ca\",\"bb\",\"ac\"]"}
    ],
    presets: [
        {"name":"First cut","input":{"strs":"[\"ca\",\"bb\",\"ac\"]"}},
        {"name":"Ties","input":{"strs":"[\"xc\",\"yb\",\"za\"]"}},
        {"name":"All cut","input":{"strs":"[\"zyx\",\"wvu\",\"tsr\"]"}}
    ],
    randomInput() {
        const rows = Array.from({ length: 4 }, () => Array.from({ length: 5 }, () => "abcd"[roll(4)]).join(""));
        return { strs: JSON.stringify(rows) };
    },
    code: String.raw`class Solution {
public:
    int minDeletionSize(vector<string>& strs) {
        int n = strs.size();
        int m = strs[0].size();
        int del = 0;

        // a set of each index of strs
        set<int> ss;

        for (int i = 1; i < n; ++i)
            ss.insert(i);

        // we move from left to right
        for (int j = 0; j < m && ss.size(); ++j)
        {
            bool valid = true;
            set<int> strict;

            // for each remaining strs
            for (int i : ss)
            {
                // if the current column violates the requirement,
                if (strs[i - 1][j] > strs[i][j])
                    valid = false;
                // record those that are strictly larger indexes.
                else if (strs[i - 1][j] < strs[i][j])
                    strict.insert(i);

                if (! valid)
                    break;
            }

            // if the current column is valid, we remove those strictly larger indexes, since they are already be in position.
            if (valid)
            {
                for (int i : strict)
                    ss.erase(i);
            }
            // if the current column is invalid, we delete it.
            else
                ++ del;
        }

        return del;
    }
};`.split("\n"),
    trace
};
