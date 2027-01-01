import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1156. Swap For Longest Repeated Character Substring";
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
                    const size = Math.max(40, ...cells.map(v => String(v).length * 6 + 14));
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
                if (width === 420 && host.parentElement?.style) host.parentElement.style.minWidth = "0";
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

export function trace({ text }) {
    if (!text.length) throw Error("Enter a nonempty string.");
    const runs = [["", 0], ["", 0]], freq = new Map(), show = playback();
    let run = text[0], len = 1, best = 0, winner = 2;
    function bridge(i) {
        return runs[i - 1][1] === 1 && runs[i][0] === runs[i - 2][0];
    }
    function frame(i, score) {
        const start = Math.max(2, Math.min(i - 3, runs.length - 7));
        const window = runs.slice(start, start + 7);
        const colors = window.map((_, j) => start + j === i ? "brass" :
            score && bridge(i) && start + j === i - 2 ? "teal" : "neutral");
        const ch = runs[i][0];
        return [
            ["Letter", window.map(pair => pair[0]), colors],
            ["Run size", window.map(pair => pair[1]), colors],
            ["Copies", [ch + " × " + freq.get(ch)], ["indigo"]],
            ["Length", [score ?? "·", "Best " + best], ["teal","emerald"]]
        ];
    }
    function record() {
        freq.set(run, (freq.get(run) ?? 0) + len);
        runs.push([run, len]);
        show("GROUP", "Record " + len + " consecutive copies of " + run + ".", () => frame(runs.length - 1));
    }
    for (let i = 1; i < text.length; i++) {
        if (text[i] !== run) {
            record();
            run = text[i];
            len = 1;
        } else len++;
    }
    record();
    for (let i = 2; i < runs.length; i++) {
        const join = bridge(i);
        let score = runs[i][1] + (join ? runs[i - 2][1] : 0);
        const spare = score !== freq.get(runs[i][0]);
        if (spare) score++;
        if (score > best) {
            best = score;
            winner = i;
        }
        show(join ? "BRIDGE" : "SINGLE RUN", spare ? "A spare copy adds one to the length." : "All copies are already counted.",
            () => frame(i, score));
    }
    return show("COMPLETE", "Longest repeated substring · " + best, () => frame(winner, best), best);
}

export default {
    id: 1156, title, stageOnly: true,
    subtitle: "Join matching runs across one letter. Add one more only when another copy exists.",
    fields: [
        {key: "text", type: "text", label: "Lowercase text", placeholder: "aaabaaaca"}
    ],
    presets: [
        {name: "Bridge with spare", input: {text: "aaabaaaca"}},
        {name: "No spare", input: {text: "aaabaaa"}},
        {name: "Wide gap", input: {text: "aabbaa"}},
        {name: "One run", input: {text: "aaaaa"}}
    ],
    randomInput() {
        return { text: Array.from({ length: 10 }, () => "aabc"[roll(4)]).join("") };
    },
    code: `class Solution {
public:
    int maxRepOpt1(string text) {
        vector<pair<char, int>> runlength(2);
        map<char, int> freq;
        int n = text.size();

        char run = text[0];
        int len = 1;

        for (int i = 1; i < n; ++i)
        {
            if (run != text[i])
            {
                freq[run] += len;
                runlength.push_back({run, len});
                run = text[i];
                len = 1;
            }
            else
                ++ len;
        }

        runlength.push_back({run, len});
        freq[run] += len;

        int ret = 0;
        int r = 0;

        for (int i = 2; i < runlength.size(); ++i)
        {
            if (runlength[i - 1].second == 1 && runlength[i].first == runlength[i - 2].first)
            {
                r = runlength[i].second + runlength[i - 2].second;
                if (r != freq[runlength[i].first])
                    ++ r;
            }
            else
            {
                r = runlength[i].second;
                if (r != freq[runlength[i].first])
                    ++ r;
            }

            ret = max(ret, r);
        }

        return ret;
    }
};`.split("\n"),
    trace
};
