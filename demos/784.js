import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "784. Letter Case Permutation";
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
                const left = width === 420 ? 120 : 184;
                const space = width - left - 26;
                let bottom = 80;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["—"];
                    const size = Math.max(42, ...cells.map(v => String(v).length * 10 + 22));
                    const cols = Math.min(cells.length, Math.max(1, Math.floor(space / size)));
                    const top = bottom;
                    bottom += 44 * Math.ceil(cells.length / cols) + 8;
                    return { label, cells, colors, cols, top };
                });
                const svg = createAtelierCanvas(width, bottom + 78, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, bottom - 56);
                for (const { label, cells, colors, cols, top } of bands) {
                    drawPill(svg, left / 2 + 10, top + 21, left - 34, 30, label, { ...TONES.indigo, fontSize: width === 420 ? 13 : 16 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => drawPill(svg, left + (i % cols + 0.5) * pitch,
                        top + 21 + 44 * Math.floor(i / cols), pitch - 4, 36, String(v), {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                        }));
                }
                drawPill(svg, width / 2, bottom + 42, width - 32, 42, note, {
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
    if (!/^[a-zA-Z0-9]{1,12}$/.test(s)) throw new Error("Enter 1–12 letters or digits.");
    const chars = [...s], result = [], show = playback();
    const rows = idx => [
        ["Path", chars, chars.map((_, i) => i < idx ? "teal" : i === idx ? "brass" : "neutral")],
        ["Fixed", [chars.slice(0, idx).join("") || "—"], ["teal"]],
        ["Latest", result.slice(-3)], ["Saved", [result.length], ["emerald"]]
    ];
    function dfs(idx) {
        if (idx === chars.length) {
            result.push(chars.join(""));
            show("SAVE", "Every position is fixed. Save this string.", () => rows(idx));
            return;
        }
        if (/[a-zA-Z]/.test(chars[idx])) {
            chars[idx] = chars[idx].toUpperCase();
            show("UPPERCASE", "Take the uppercase branch at index " + idx + ".", () => rows(idx));
            dfs(idx + 1);
            chars[idx] = chars[idx].toLowerCase();
            show("LOWERCASE", "Backtrack to index " + idx + " and switch case.", () => rows(idx));
        } else {
            show("DIGIT", "Keep the digit at index " + idx + ".", () => rows(idx));
        }
        dfs(idx + 1);
    }
    dfs(0);
    return show("COMPLETE", "All branches have been explored.", () => rows(chars.length), result);
}

export default {
    id: 784, title, stageOnly: true,
    subtitle: "Branch uppercase first, then lowercase. Digits have a single path.",
    fields: [
        {"key":"s","type":"text","label":"Letters and digits","placeholder":"a1b2"}
    ],
    presets: [
        {"name":"Mixed","input":{"s":"a1b2"}},
        {"name":"Three letters","input":{"s":"AbC"}},
        {"name":"Digits only","input":{"s":"1234"}}
    ],
    randomInput() {
        return { s: Array.from({ length: 5 }, () => "abC123"[roll(6)]).join("") };
    },
    code: `class Solution {
public:
    void dfs(string &s, int idx, vector<string> &ret)
    {
        if (idx == s.size())
        {
            ret.push_back(s);
            return;
        }

        if (isalpha(s[idx]))
        {
            s[idx] = toupper(s[idx]);
            dfs(s, idx + 1, ret);
            s[idx] = tolower(s[idx]);
            dfs(s, idx + 1, ret);
        }
        else
            dfs(s, idx + 1, ret);
    }

    vector<string> letterCasePermutation(string s) {
        vector<string> ret;

        dfs(s, 0, ret);

        return ret;
    }
};`.split("\n"),
    trace
};
