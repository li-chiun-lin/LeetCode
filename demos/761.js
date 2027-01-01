import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "761. Special Binary String";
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
                const height = 156 + rows.length * 54;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 138);
                const left = width === 420 ? 120 : 180;
                rows.forEach(([label, values, colors = [], size = 160], r) => {
                    const y = 100 + r * 54;
                    drawPill(svg, (left + 20) / 2, y, left - 32, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const cells = values.length ? values : ["∅"];
                    const pitch = Math.min(size, (width - left - 24) / cells.length);
                    cells.forEach((value, i) => {
                        const x = (left + width - 24) / 2 + (i + 0.5 - cells.length / 2) * pitch;
                        drawPill(svg, x, y, pitch - 4, 36, value, {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: 16
                        });
                    });
                });
                drawPill(svg, width / 2, height - 38, width - 32, 44, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17
                });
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

function trace({ s }) {
    if (!/^[01]{1,50}$/.test(s)) throw Error("Use a binary string of length 1 to 50.");
    const show = playback();
    let finalRows;
    function solve(part, depth) {
        const tokens = [];
        let start = 0, count = 0;
        const build = () => [
            ["Depth", [depth], ["indigo"]],
            ["Input", [part || "ε"], ["neutral"], 640],
            ["Split", [(part.slice(0, start) || "ε") + " | " + (part.slice(start) || "ε")], ["brass"], 640],
            ...((tokens.join("·").match(/.{1,40}/g) ?? ["∅"]).map((chunk, i) => [i ? "…" : "Tokens", [chunk], ["teal"], 640])),
            ["Joined", [tokens.join("") || "ε"], ["emerald"], 640]
        ];
        for (let j = 0; j < part.length; j++) {
            count += part[j] === "1" ? 1 : -1;
            if (count < 0) throw Error("Each prefix needs at least as many ones as zeros.");
            if (count === 0) {
                const inner = part.slice(start + 1, j);
                start = j + 1;
                show("BALANCED", "Balance returns to zero at index " + j + ". Recurse inside.", build);
                tokens.push("1" + solve(inner, depth + 1) + "0");
                show("WRAP", "Restore the outer 1 and 0 around the optimized interior.", build);
            }
        }
        if (count) throw Error("Use equal counts of ones and zeros.");
        tokens.sort((a, b) => a < b ? 1 : a > b ? -1 : 0);
        if (depth && part) show("SORT", "Put larger tokens first at depth " + depth + ".", build);
        if (!depth) finalRows = build;
        return tokens.join("");
    }
    const result = solve(s, 0);
    return show("COMPLETE", "Sort the outer tokens in descending order and join.", finalRows, result);
}

export default {
    id: 761, title, stageOnly: true,
    subtitle: "Split where the balance returns to zero. Maximize each interior before sorting the wrapped tokens.",
    fields: [
        {"key":"s","type":"text","label":"Special binary string","placeholder":"11011000"}
    ],
    presets: [
        {"name":"Inner swap","input":{"s":"11011000"}},
        {"name":"Sibling swap","input":{"s":"10110010"}},
        {"name":"Nested","input":{"s":"111000"}}
    ],
    randomInput() {
        const tokens = ["10", "1100", "11011000", "111000"];
        return { s: Array.from({ length: 3 }, () => tokens[roll(tokens.length)]).join("") };
    },
    code: `class Solution {
public:
    string makeLargestSpecial(string s) {
        vector<string> tok;

        for (int i = 0, j = 0, cnt = 0; j < s.size(); ++j)
        {
            if ((cnt += s[j] == '1' ? 1 : -1) == 0)
            {
                tok.push_back('1' + makeLargestSpecial(s.substr(i + 1, j - i - 1)) + '0');
                i = j + 1;
            }
        }

        sort(begin(tok), end(tok), greater<>());

        string ret = "";

        for (auto& t : tok)
            ret += t;

        return ret;
    }
};`.split("\n"),
    trace
};
