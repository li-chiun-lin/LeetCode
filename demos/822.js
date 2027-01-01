import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "822. Card Flipping Game";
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

function trace({ fronts, backs }) {
    if (!fronts.length || fronts.length !== backs.length) throw Error("Use matching nonempty face lists.");
    const show = playback(), never = new Set(), candidate = new Set();
    let i = 0, key;
    const sorted = set => [...set].sort((a, b) => a - b);
    function rows() {
        const start = Math.max(0, i - 6);
        const faces = list => list.slice(start, start + 7);
        const colors = faces(fronts).map((v, j) => j + start === i ? "brass" :
            j + start < i && v === backs[j + start] ? "crimson" : "neutral");
        const keys = sorted(candidate);
        const offset = Math.max(0, keys.indexOf(key) - 4);
        const visible = keys.slice(offset, offset + 10);
        return [
            ["Front", faces(fronts), colors], ["Back", faces(backs), colors],
            ["Fixed", sorted(never).slice(0, 8), Array(8).fill("crimson")],
            ["Choices", visible, visible.map(v => v === key ? "brass" : never.has(v) ? "crimson" : "teal")]
        ];
    }
    for (; i < fronts.length; i++) {
        const a = fronts[i], b = backs[i];
        if (a === b) never.add(a);
        else candidate.add(a).add(b);
        show(a === b ? "FIXED" : "TWO FACES", a === b ? a + " always faces up." :
            "Add " + a + " and " + b + " to the candidates.", rows);
    }
    for (key of sorted(candidate)) {
        if (!never.has(key)) return show("MINIMUM", "Smallest good number · " + key, rows, key);
        show("SKIP", key + " is fixed on another card.", rows);
    }
    return show("COMPLETE", "No good number · return 0", rows, 0);
}

export default {
    id: 822, title, stageOnly: true,
    subtitle: "Exclude values fixed on both faces, then test candidates in ascending order.",
    fields: [
        {"key":"fronts","type":"array","label":"Fronts","placeholder":"1,2,4,4,7"},
        {"key":"backs","type":"array","label":"Backs","placeholder":"1,3,4,1,3"}
    ],
    presets: [
        {"name":"Mixed faces","input":{"fronts":[1,2,4,4,7],"backs":[1,3,4,1,3]}},
        {"name":"Blocked","input":{"fronts":[1,2,1],"backs":[1,2,2]}},
        {"name":"Back wins","input":{"fronts":[5,6],"backs":[2,3]}}
    ],
    randomInput() {
        const faces = () => Array.from({ length: 6 }, () => 1 + roll(6));
        return { fronts: faces(), backs: faces() };
    },
    code: `class Solution {
public:
    int flipgame(vector<int>& fronts, vector<int>& backs) {
        int n = size(fronts);
        set<int> never, candidate;

        for (int i = 0; i < n; ++i)
            if (fronts[i] == backs[i])
                never.insert(fronts[i]);
            else
            {
                candidate.insert(fronts[i]);
                candidate.insert(backs[i]);
            }

        for (auto& k : candidate)
        {
            if (never.count(k))
                continue;

            return k;
        }

        return 0;
    }
};`.split("\n"),
    trace
};
