import {
    PALETTE as P, TONES, FONT_MONO, svgEl, fitFontSize, drawPill, drawCard,
    drawArrowSegment, createAtelierCanvas, drawAtelierHeader,
} from "../site/atelier_svg.js";

const W = 920;

function frame(title, note, vars, state, badgeText, badgeTone = "brass") {
    return {
        title, note, vars,
        views: [{
            type: "custom", frameless: true,
            render(host) {
                const H = 345 + 57 * state.digits.length;
                const ariaLabel = [title, note, ...Object.entries(vars).map(([k, v]) => k + ": " + v)].join(". ");
                const svg = createAtelierCanvas(W, H, ariaLabel);
                const badgeIcon = badgeTone === "emerald" ? "check" : badgeTone === "crimson" ? "cross" : "right";
                drawAtelierHeader(svg, { title: "", subtitle: "", badgeText, badgeTone, badgeIcon, width: W });

                function label(x, y, value, width, color = P.text, size = 16) {
                    const str = String(value);
                    const shown = str.length > 99 ? str.slice(0, 96) + "…" : str;
                    const font = fitFontSize(shown, width, size, 9);
                    svg.appendChild(svgEl("text", {
                        x, y, fill: color, "font-size": font, "font-family": FONT_MONO,
                        "font-weight": 600, "text-anchor": "middle", "dominant-baseline": "central",
                        ...(shown.length * font * 0.63 > width ? { textLength: width, lengthAdjust: "spacingAndGlyphs" } : {}),
                    }, shown));
                }

                function tile(x, y, w, h, value, tone = "neutral", size = 18) {
                    const ink = TONES[tone];
                    drawCard(svg, x - w / 2, y - h / 2, w, h, ink.border, 1.4, ink.fill, 7);
                    label(x, y, value, w - 8, ink.fg, size);
                }

                function pill(x, y, w, value, tone = "brass") {
                    drawPill(svg, x, y, w, 23, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: 12 });
                }

                function metrics(y, entries) {
                    const stride = 864 / entries.length;
                    entries.forEach(([name, value, tone = "teal"], i) => {
                        const x = 28 + (i + 0.5) * stride;
                        drawCard(svg, x - stride / 2 + 4, y - 33, stride - 8, 66);
                        label(x, y - 14, name, stride - 24, P.textMuted, 12);
                        label(x, y + 11, value, stride - 28, TONES[tone].fg, 20);
                    });
                }

                paint(state, { svg, label, tile, pill, metrics });
                drawCard(svg, 32, H - 91, 856, 73, TONES[badgeTone].border, 1.2);
                label(460, H - 68, title, 818, TONES[badgeTone].fg, 18);
                label(460, H - 41, note, 818, P.text, 15);
                host.appendChild(svg);
            },
        }],
    };
}

const KEYPAD = ["", "", "abc", "def", "ghi", "jkl", "mno", "pqrs", "tuv", "wxyz"];
const MAX_STEPS = 200;

function paint({ digits, current, idx, words, count }, { svg, label, tile, pill, metrics }) {
    const h = 103 + digits.length * 57;
    drawCard(svg, 32, 55, 510, h);
    drawCard(svg, 557, 55, 331, h);
    label(287, 79, "DFS  /  RIGHT TO LEFT", 450, P.brassBright, 14);
    label(723, 79, "LATEST WORDS", 290, P.tealBright, 14);
    let parent = [287, 102];
    [...digits].reverse().forEach((digit, depth) => {
        const j = digits.length - 1 - depth;
        const y = 135 + 57 * depth;
        pill(110, y, 120, "i=" + j + "  key " + digit, idx === j ? "brass" : "neutral");
        const choices = [...KEYPAD[digit]];
        const start = parent;
        choices.forEach((c, k) => {
            const x = 355 + (k - (choices.length - 1) / 2) * 80;
            const selected = j >= idx && c === current[j];
            if (j >= idx) drawArrowSegment(svg, start, [x, y - 17], selected ? P.brass : P.borderStrong);
            tile(x, y, 56, 32, c, selected ? j === idx ? "brass" : "teal" : "neutral");
            if (selected) parent = [x, y + 17];
        });
    });
    if (!digits) label(287, 123, "∅", 100);
    if (!count) label(723, 123, "∅", 100);
    words.forEach((word, i) => tile(645 + i % 2 * 155, 121 + Math.floor(i / 2) * 39, 137, 32, word, i === words.length - 1 ? "emerald" : "indigo"));
    metrics(h + 98, [["index", idx], ["current buffer", current.join("") || "∅", "brass"], ["result size", count]]);
}

export default {
    stageOnly: true,
    id: 17,
    title: "17. Letter Combinations of a Phone Number — Backtracking DFS",
    subtitle:
        "Passes `const string& digits` and fills `current` from `len - 1` down to `0` using `keypad[digits[idx] - '0']`.",
    presets: [
        { name: "Example 1", input: { digits: "23" } },
        { name: "Single Digit", input: { digits: "2" } },
        { name: "Empty", input: { digits: "" } },
    ],
    fields: [{ key: "digits", label: "digits ('2'–'9', max 4)", type: "text", placeholder: "23" }],
    code: [
        "static const string keypad[10] = {\"\", \"\", \"abc\", \"def\", \"ghi\", \"jkl\", \"mno\", \"pqrs\", \"tuv\", \"wxyz\"};",
        "void dfs(const string& digits, int idx, string &current, vector<string> &result) {",
        "    if (idx < 0) { result.push_back(current); return; }",
        "    for (char c : keypad[digits[idx] - '0']) {",
        "        current[idx] = c;",
        "        dfs(digits, idx - 1, current, result);",
        "    }",
        "}",
        "if (digits.size() == 0) return result;",
        "string current(digits.size(), 0);",
        "dfs(digits, digits.size() - 1, current, result);",
        "return result;",
    ],
    trace(input) {
        const digits = input?.digits;
        if (typeof digits !== "string") {
            throw new Error("digits must be a string.");
        }
        if (digits.length > 4) {
            throw new Error("Please enter at most 4 digits for clear visualization.");
        }
        if (![...digits].every((d) => d >= "2" && d <= "9")) {
            throw new Error("digits may only contain characters '2' through '9'.");
        }
        const steps = [];
        let playbackTruncated = false;
        const current = Array(digits.length).fill("·");
        const result = [];
        function emit(idx, title, note, done = false) {
            if (!done && steps.length >= MAX_STEPS - 1) {
                playbackTruncated = true;
                return;
            }
            const count = result.length;
            const vars = { idx, current: current.join(""), count };
            const state = { digits, current: current.slice(), idx, words: result.slice(-8), count };
            steps.push(frame(title, note, vars, state, done ? "RETURN" : idx < 0 ? "PUSH" : "DFS", done ? "emerald" : "brass"));
        }
        function dfs(idx) {
            if (idx < 0) {
                const word = current.join("");
                result.push(word);
                emit(idx, "Push “" + word + "”", "All positions are assigned. Copy the buffer, then return to the caller.");
                return;
            }
            for (const c of KEYPAD[digits[idx]]) {
                current[idx] = c;
                emit(idx, "Write " + c + " at index " + idx, "Descend to index " + (idx - 1) + ". Lower positions are overwritten on the way down.");
                dfs(idx - 1);
            }
        }
        if (digits.length) {
            emit(digits.length - 1, "Begin at the last key", "The leftmost digit varies fastest because the recursion moves left.");
            dfs(digits.length - 1);
        }
        emit(-1, "Return " + result.length + " combinations", !digits ? "No digits were supplied. Return an empty vector."
            : steps.length === MAX_STEPS - 1 ? "Intermediate frames were capped. DFS continued to completion." : "All branches have returned. The latest results appear in insertion order.", true);
        Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated });
        return steps;
    },
};
