import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, TONES, FONT_MONO } from "../site/atelier_svg.js";

const title = "722. Remove Comments";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, snapshot, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const state = snapshot();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const svg = createAtelierCanvas(width, 420, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, 280);
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 15 : 17
                    });
                }
                draw({ svg, width, mid: width / 2, pill }, state);
                pill(width / 2, 380, width - 32, note, done ? "emerald" : "teal", 44);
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

function draw({ mid, width, pill }, { line, index, j, buffer, comment, output }) {
    const tail = s => s.length > 34 ? "…" + s.slice(-33) : s;
    pill(mid, 95, 256, "Line " + (index + 1) + "  ·  " + (comment ? "BLOCK" : "CODE"), comment ? "crimson" : "teal");
    const start = Math.max(0, Math.min(j - 3, line.length - 10));
    const cells = line.slice(start, start + 10).split("");
    const pitch = Math.min(68, (width - 54) / cells.length);
    cells.forEach((c, i) => pill(mid + (i - (cells.length - 1) / 2) * pitch, 155, pitch - 4,
        c === " " ? "·" : c, start + i === j ? "brass" : "neutral", 42));
    pill(mid, 219, width - 70, "Buffer  " + tail(JSON.stringify(buffer)), "indigo");
    pill(mid, 265, 196, "Latest output", "neutral", 26);
    pill(mid, 305, width - 70, tail(JSON.stringify(output)), "emerald");
}

function trace({ source }) {
    if (typeof source === "string") source = JSON.parse(source);
    if (!Array.isArray(source) || source.some(s => typeof s !== "string")) throw Error("Enter a JSON array of lines.");
    const show = playback(), result = [];
    let buffer = "", comment = false, index = 0, j = 0;
    const snapshot = () => ({ line: source[index] ?? "", index, j, buffer, comment, output: result.slice(-2) });
    for (const [i, line] of source.entries()) {
        index = i;
        for (j = 0; j < line.length; ++j) {
            const pair = line.slice(j, j + 2);
            if (!comment && pair === "//") {
                show("LINE COMMENT", "Skip the rest of this line.", snapshot);
                break;
            } else if (!comment && pair === "/*") {
                comment = true;
                show("OPEN", "Consume both characters of /*.", snapshot);
                ++j;
            } else if (comment && pair === "*/") {
                comment = false;
                show("CLOSE", "Consume */ and resume copying.", snapshot);
                ++j;
            } else if (!comment) {
                buffer += line[j];
                show("COPY", "Append the highlighted character.", snapshot);
            } else show("IGNORE", "Inside a block · leave the buffer unchanged.", snapshot);
        }
        if (!comment && buffer.length) {
            result.push(buffer);
            buffer = "";
            show("EMIT", "Save the nonempty line and clear the buffer.", snapshot);
        } else if (comment) show("CARRY", "Keep the buffer across the newline.", snapshot);
    }
    return show("COMPLETE", result.length + " nonempty lines returned.", snapshot, result);
}

export default {
    id: 722, title, stageOnly: true,
    subtitle: "Scan non-overlapping delimiters and keep the line buffer across block comments.",
    fields: [
        {"key":"source","label":"Source lines (JSON)","type":"text","placeholder":"[\"a/*comment\",\"inside\",\"end*/b\"]"}
    ],
    presets: [
        {"name":"Join lines","input":{"source":"[\"a/*comment\",\"inside\",\"end*/b\"]"}},
        {"name":"No overlap","input":{"source":"[\"x/*/hidden*/y//tail\",\"z\"]"}},
        {"name":"Keep spaces","input":{"source":"[\"int x; // init\",\"  // note\",\"/**/\",\"x++;\"]"}}
    ],
    randomInput() {
        const n = roll(100);
        return { source: JSON.stringify(["int x = /* " + n, "// inside", "*/" + n + ";", "x++; // add"]) };
    },
    code: `class Solution {
public:
    vector<string> removeComments(vector<string>& source) {
        vector<string> ret;
        string t = "";
        bool comment = false;

        for (string& s : source)
        {
            for (int j = 0; j < s.size(); ++j)
            {
                if (! comment && j + 1 < s.size() && s[j] == '/' && s[j + 1] == '/')
                    break;
                else if (! comment && j + 1 < s.size() && s[j] == '/' && s[j + 1] == '*')
                {
                    comment = true;
                    ++ j;
                }
                else if (comment && j + 1 < s.size() && s[j] == '*' && s[j + 1] == '/')
                {
                    comment = false;
                    ++ j;
                }
                else if (! comment)
                {
                    t.push_back(s[j]);
                }
            }

            if (! comment && t.size())
            {
                ret.push_back(t);
                t = "";
            }
        }

        return ret;
    }
};`.split("\n"),
    trace
};
