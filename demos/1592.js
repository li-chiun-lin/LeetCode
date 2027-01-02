import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1592. Rearrange Spaces Between Words";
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

function trace({ text }) {
    const words = text.match(/\S+/g) || [];
    if (!words.length || text.length > 100) throw Error("Enter at least one word within 100 characters.");
    const show = playback(), count = [...text].filter(c => c === " ").length;
    let output = "", span = 0, rest = count;
    function strip(label, str) {
        const chunks = str.replaceAll(" ", "·").match(/.{1,24}/g) || [];
        return [label, chunks, chunks.map(() => label === "Output" ? "teal" : "neutral")];
    }
    const rows = () => [
        strip("Input", text),
        ["Words", words],
        ["Spaces", ["total " + count, "gap " + span, "tail " + rest]],
        strip("Output", output)
    ];
    show("COUNT", count + " spaces and " + words.length + " words.", rows());
    output = words[0];
    if (words.length === 1) {
        output += " ".repeat(count);
        return show("ONE WORD", "Move every space to the end.", rows(), output);
    }
    span = Math.floor(count / (words.length - 1));
    rest = count % (words.length - 1);
    show("DIVIDE", "Each gap gets " + span + ". Save " + rest + " for the end.", rows());
    for (let i = 1; i < words.length; i++) {
        output += " ".repeat(span) + words[i];
        show("JOIN", "Append the gap and word " + (i + 1) + ".", rows());
    }
    output += " ".repeat(rest);
    return show("COMPLETE", "Trailing spaces = " + rest, rows(), output);
}

export default {
    id: 1592, title, stageOnly: true,
    subtitle: "Count spaces, fill equal gaps, then append the remainder. Each dot marks one space.",
    fields: [
        {"key":"text","type":"text","label":"Text with spaces","placeholder":"this   is  a sentence"}
    ],
    presets: [
        {"name":"Equal gaps","input":{"text":"this   is  a sentence"}},
        {"name":"Remainder","input":{"text":"practice   makes perfect sense"}},
        {"name":"One word","input":{"text":"  hello  "}},
        {"name":"No gaps","input":{"text":"alone"}}
    ],
    randomInput() {
        const gap = () => " ".repeat(1 + roll(4));
        return { text: "red" + gap() + "blue" + gap() + "gold" };
    },
    code: `class Solution {
public:
    string reorderSpaces(string text) {
        stringstream ss(text);
        string tok = "";
        vector<string> w;

        // count the number of spaces.
        int c = count(text.begin(), text.end(), ' ');

        // count the number of words.
        while (ss >> tok)
            w.push_back(tok);

        // special case when there is only one word in text.
        if (w.size() == 1)
            return w[0] + string(c, ' ');

        // how many spaces should be put between any two words.
        int span = c / (w.size() - 1);
        string inter(span, ' ');
        // the rest of the spaces should be put at the end.
        c %= (w.size() - 1);

        string ret = w[0];

        for (int i = 1; i < w.size(); ++i)
            ret += inter + w[i];

        return ret + string(c, ' ');
    }
};`.split("\n"),
    trace
};
