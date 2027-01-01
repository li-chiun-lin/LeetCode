import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1268. Search Suggestions System";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, paint, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const height = 410;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, height - 138);
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                    });
                }
                paint(pill, width, svg);
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal", 42);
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

function trace({ products, searchWord }) {
    const names = typeof products === "string" ? JSON.parse(products) : products;
    if (!Array.isArray(names) || !names.length || ![...names, searchWord].every(s => typeof s === "string" && /^[a-z]+$/.test(s)))
        throw Error("Use lowercase product names and a lowercase search word.");
    const show = playback(), result = [], sets = [new Set([...names].sort()), new Set()];
    let from = 0;
    function frame(i, source, count, matches, picks) {
        const shorten = s => s.length > 14 ? s.slice(0, 13) + "…" : s;
        const prefix = searchWord.slice(0, i + 1);
        return (pill, width) => {
            pill(115, 33, 184, prefix.length > 16 ? "…" + prefix.slice(-15) : prefix, "brass", 28);
            pill(width * .28, 101, width * .4, "Set " + source + " · " + count, "indigo");
            pill(width * .72, 101, width * .4, "Set " + (1 - source) + " · " + matches, "teal");
            pill(width / 2, 151, width - 76, "Keep character " + (i + 1) + " = " + searchWord[i], "brass");
            for (let rank = 0; rank < 3; rank++) {
                const value = picks[rank];
                pill(width / 2, 205 + rank * 46, width - 100, (rank + 1) + "   " + (value ? shorten(value) : "—"), value ? "emerald" : "neutral");
            }
        };
    }
    let paint;
    for (let i = 0; i < searchWord.length; i++) {
        const to = 1 - from;
        sets[to].clear();
        for (const name of sets[from]) if (name[i] === searchWord[i]) sets[to].add(name);
        const picks = [];
        for (const name of sets[to]) {
            picks.push(name);
            if (picks.length === 3) break;
        }
        result.push(picks);
        paint = frame(i, from, sets[from].size, sets[to].size, picks);
        show("FILTER", picks.length + " suggestions for prefix length " + (i + 1), paint);
        from = to;
    }
    return show("COMPLETE", result.length + " prefixes processed", paint, result);
}

export default {
    id: 1268, title, stageOnly: true,
    subtitle: "Alternate two sorted sets and take up to three suggestions per prefix.",
    fields: [
        {"key":"products","type":"text","label":"Products (JSON)","placeholder":"[\"mobile\",\"mouse\",\"moneypot\",\"monitor\",\"mousepad\"]"},
        {"key":"searchWord","type":"text","label":"Search word","placeholder":"mouse"}
    ],
    presets: [
        {"name":"Mouse","input":{"products":"[\"mobile\",\"mouse\",\"moneypot\",\"monitor\",\"mousepad\"]","searchWord":"mouse"}},
        {"name":"No match","input":{"products":"[\"hat\",\"hen\"]","searchWord":"hex"}},
        {"name":"Short names","input":{"products":"[\"a\",\"ab\",\"abc\",\"abd\"]","searchWord":"abc"}}
    ],
    randomInput() {
        const words = ["car", "cart", "cat", "can", "cap", "cup", "cut", "cake"].filter(() => roll(3));
        return { products: JSON.stringify(words.length ? words : ["car"]), searchWord: ["cart", "cats", "cup", "can"][roll(4)] };
    },
    code: `class Solution {
public:
    vector<vector<string>> suggestedProducts(vector<string>& products, string searchWord) {
        int n = searchWord.size();
        vector<vector<string>> ret(n);
        vector<set<string>> ss(2);
        int from = 0;
        int to = 1;

        ss[from] = set<string>(products.begin(), products.end());

        for (int i = 0; i < n; ++i)
        {
            to = 1 - from;
            ss[to].clear();

            for (const string &s : ss[from])
                if (s[i] == searchWord[i])
                    ss[to].insert(s);

            for (const string &s : ss[to])
            {
                ret[i].push_back(s);
                if (ret[i].size() == 3)
                    break;
            }

            from = to;
        }

        return ret;
    }
};`.split("\n"),
    trace
};
