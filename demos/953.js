import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "953. Verifying an Alien Dictionary";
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
                    const size = Math.max(34, ...cells.map(v => 20 + String(v).length * 9));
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
    const { order } = input, show = playback();
    const words = typeof input.words === "string" ? JSON.parse(input.words) : input.words;
    if (!Array.isArray(words) || !words.length || words.some(w => !/^[a-z]+$/.test(w)) ||
        !/^[a-z]{26}$/.test(order) || new Set(order).size !== 26) throw Error("Check words and alphabet.");
    const rank = new Map([...order].map((c, i) => [c, i]));
    let a = words[0], b = a, j = 0;
    const build = () => {
        const length = Math.max(a.length, b.length);
        const first = Math.max(0, Math.min(j - 3, length - 8));
        const cols = Array.from({ length: Math.min(length, 8) }, (_, k) => k + first);
        const colors = cols.map(k => k === j ? "brass" : k < j ? "teal" : "neutral");
        return [
            ["Earlier", cols.map(k => a[k] ?? "·"), colors], ["Later", cols.map(k => b[k] ?? "·"), colors],
            ["Ranks", [a[j], b[j]].map(c => c ? c + " = " + rank.get(c) : "end"), ["brass", "brass"]],
            ["Lengths", [a.length, b.length]]
        ];
    };
    for (let i = 1; i < words.length; ++i) {
        a = words[i - 1];
        b = words[i];
        let tied = true;
        for (j = 0; j < a.length && j < b.length; ++j) {
            if (rank.get(a[j]) > rank.get(b[j]))
                return show("RETURN FALSE", "The earlier letter has a higher rank.", build, false);
            if (rank.get(a[j]) < rank.get(b[j])) {
                tied = false;
                show("ORDERED", "The first unequal ranks settle this pair.", build);
                break;
            }
            show("TIE", "Equal ranks. Compare the next position.", build);
        }
        if (tied && a.length > b.length)
            return show("RETURN FALSE", "A longer word precedes its own prefix.", build, false);
        if (tied) show("PREFIX", "Equal prefix and the lengths are in order.", build);
    }
    return show("RETURN TRUE", "All adjacent words are in order.", build, true);
}

export default {
    id: 953, title, stageOnly: true,
    subtitle: "Compare adjacent words by alien rank and break ties by length.",
    fields: [
        {"key":"words","type":"text","label":"Words (JSON)","placeholder":"[\"hello\",\"leetcode\"]"},
        {"key":"order","type":"text","label":"Alphabet","placeholder":"hlabcdefgijkmnopqrstuvwxyz"}
    ],
    presets: [
        {"name":"Alien ranks","input":{"words":"[\"hello\",\"leetcode\"]","order":"hlabcdefgijkmnopqrstuvwxyz"}},
        {"name":"Prefix","input":{"words":"[\"apple\",\"app\"]","order":"abcdefghijklmnopqrstuvwxyz"}},
        {"name":"Inversion","input":{"words":"[\"word\",\"world\",\"row\"]","order":"worldabcefghijkmnpqstuvxyz"}}
    ],
    randomInput() {
        const alphabet = [..."abcdefghijklmnopqrstuvwxyz"];
        const order = Array.from({ length: 26 }, () => alphabet.splice(roll(alphabet.length), 1)[0]).join("");
        return { words: JSON.stringify(["cat", "car", "dog"]), order };
    },
    code: String.raw`class Solution {
public:
    bool isAlienSorted(vector<string>& words, string order) {
        map<char, int> idx;

        for (int i = 0; i < order.size(); ++i)
            idx[order[i]] = i;

        for (int i = 1; i < words.size(); ++i)
        {
            bool ret = true;
            for (int j = 0; j < words[i - 1].size() && j < words[i].size() && ret; ++j)
            {
                if (idx[words[i - 1][j]] > idx[words[i][j]])
                    return false;
                else if (idx[words[i - 1][j]] < idx[words[i][j]])
                    ret = false;
            }

            if (ret && words[i - 1].size() > words[i].size())
                return false;
        }

        return true;
    }
};`.split("\n"),
    trace
};
