import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "937. Reorder Data in Log Files";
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
        const state = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const top = 64, height = top + 98 + state.rows.length * 54;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                const pill = (x, y, w, value, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                    });
                drawCard(svg, 16, top, width - 32, height - top - 74);
                const left = width === 420 ? 120 : 176;
                state.rows.forEach(([label, values, colors = []], r) => {
                    const y = top + 39 + 54 * r;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (values.length || 1);
                    if (!values.length) pill(left + 36, y, 64, "∅");
                    values.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 5, v, colors[i]));
                });
                pill(width / 2, height - 37, width - 32, note, done ? "emerald" : "teal", 42);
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

function trace({ logs }) {
    const input = JSON.parse(logs);
    if (!Array.isArray(input) || !input.every(log => typeof log === "string" &&
        /^[a-z0-9]+ (?:[a-z]+(?: [a-z]+)*|\d+(?: \d+)*)$/.test(log)))
        throw Error("Use a JSON array of letter or digit logs.");
    const show = playback(), letters = [], digits = [];
    const id = log => log.slice(0, log.indexOf(" "));
    const content = log => log.slice(id(log).length);
    const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0;
    function build(list, active) {
        const rows = [["Counts", [letters.length + " letter", digits.length + " digit"], ["teal", "indigo"]]];
        for (const log of list.slice(0, 8)) {
            const digit = /\d/.test(content(log)[1]);
            rows.push([digit ? "Digit" : "Letter", [log.length > 40 ? log.slice(0, 39) + "…" : log],
                [log === active ? "brass" : digit ? "indigo" : "teal"]]);
        }
        if (list.length > 8) rows.push(["More", [list.length - 8]]);
        return { rows };
    }
    for (const log of input) {
        const digit = /\d/.test(content(log)[1]);
        (digit ? digits : letters).push(log);
        show("PARTITION", digit ? "Keep this digit log in arrival order." : "Save this letter log for sorting.",
            () => build([...letters.slice(-4), ...digits.slice(-4)], log));
    }
    letters.sort((a, b) => compare(content(a), content(b)) || compare(id(a), id(b)));
    show("SORT", "Order by content. Break ties by identifier.", () => build(letters));
    const result = letters.concat(digits);
    return show("COMPLETE", "Append the digit logs in their original order.", () => build(result), result);
}

export default {
    id: 937, title, stageOnly: true,
    subtitle: "Separate the logs, sort letters by content and identifier, then append digits in arrival order.",
    fields: [
        {"key":"logs","type":"text","label":"Logs (JSON)","placeholder":"[\"dig1 8 1 5 1\",\"let1 art can\",\"dig2 3 6\",\"let2 own kit dig\",\"let3 art zero\"]"}
    ],
    presets: [
        {"name":"Mixed logs","input":{"logs":"[\"dig1 8 1 5 1\",\"let1 art can\",\"dig2 3 6\",\"let2 own kit dig\",\"let3 art zero\"]"}},
        {"name":"Equal content","input":{"logs":"[\"z dog\",\"a dog\",\"b cat\"]"}},
        {"name":"Keep order","input":{"logs":"[\"d2 9\",\"d1 1\"]"}}
    ],
    randomInput() {
        const words = ["red fox", "blue sky", "red fox", "8 2", "7 1"];
        return { logs: JSON.stringify(Array.from({ length: 6 }, (_, i) => "id" + i + " " + words[roll(5)])) };
    },
    code: `bool cmp_letter(string &a, string &b)
{
    stringstream ssa(a);
    stringstream ssb(b);
    string ida = "";
    string idb = "";
\x20\x20\x20\x20
    ssa >> ida;
    ssb >> idb;
\x20\x20\x20\x20
    string cont_a = a.substr(ida.size());
    string cont_b = b.substr(idb.size());
\x20\x20\x20\x20
    //The letter-logs are sorted lexicographically by their contents. If their contents are the same, then sort them lexicographically by their identifiers.
    return cont_a < cont_b || (cont_a == cont_b && ida < idb);
}

class Solution {
public:
    vector<string> reorderLogFiles(vector<string>& logs) {
        vector<string> letter;
        vector<string> digit;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (string &str : logs)
        {
            stringstream ss(str);
            string id = "";
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            ss >> id;
            string rest = str.substr(id.size() + 1);
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (isdigit(rest[0]))
                digit.push_back(str);
            else
                letter.push_back(str);
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        sort(letter.begin(), letter.end(), cmp_letter);
        letter.insert(letter.end(), digit.begin(), digit.end());
\x20\x20\x20\x20\x20\x20\x20\x20
        return letter;
    }
};`.split("\n"),
    trace
};
