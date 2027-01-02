import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1410. HTML Entity Parser";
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
                const left = width === 420 ? 120 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 26));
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
                    const limit = Math.floor((w - 16) / (width === 420 ? 8.5 : 10.5));
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 13 : 16 });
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

function trace({ text }) {
    const show = playback();
    const codes = { "&quot;": '"', "&apos;": "'", "&amp;": "&", "&gt;": ">", "&lt;": "<", "&frasl;": "/" };
    let cmd = "", ret = "", i = -1;
    const cells = s => [...s].map(c => c === " " ? "␣" : c);
    const build = () => [
        ["Input", cells(text), cells(text).map((_, k) => k === i ? "brass" : k < i ? "neutral" : "indigo")],
        ["Buffer", cells(cmd), cells(cmd).map(() => "brass")],
        ["Output", cells(ret), cells(ret).map(() => "emerald")]
    ];
    show("START", "Read once from left to right. ␣ is space.", build);
    for (const ch of text) {
        i++;
        if (cmd && ch === ";") {
            cmd += ch;
            const token = cmd;
            ret += codes[token] ?? token;
            cmd = "";
            show(codes[token] ? "DECODE" : "PRESERVE", codes[token] ? token + " → " + codes[token] : "Keep this unknown entity.", build);
        } else if (ch === "&") {
            const restart = !!cmd;
            ret += cmd;
            cmd = "&";
            show("BUFFER", restart ? "Flush the old buffer and restart." : "Start an entity.", build);
        } else if (cmd) {
            cmd += ch;
            show("BUFFER", "Wait for a semicolon or another &.", build);
        } else {
            ret += ch;
            show("COPY", "Copy this character directly.", build);
        }
    }
    i++;
    const tail = !!cmd;
    ret += cmd;
    cmd = "";
    return show("COMPLETE", tail ? "Keep the unfinished entity verbatim." : "All characters processed.", build, ret);
}

export default {
    id: 1410, title, stageOnly: true,
    subtitle: "Buffer characters after & and decode only complete, recognized entities.",
    fields: [
        {"key":"text","type":"text","label":"Encoded text","placeholder":"x &lt; y &amp; z &gt; 0"}
    ],
    presets: [
        {"name":"Comparison","input":{"text":"x &lt; y &amp; z &gt; 0"}},
        {"name":"Restart and tail","input":{"text":"&&amp;&odd;&lt"}},
        {"name":"Quotes","input":{"text":"&quot;&apos;&frasl;"}},
        {"name":"One pass","input":{"text":"&amp;gt;"}}
    ],
    randomInput() {
        const tokens = ["&lt;", "&amp;", "&gt;", "&quot;", "&apos;", "&frasl;", "&x;", "&", "abc"];
        return { text: Array.from({ length: 4 }, () => tokens[roll(tokens.length)]).join("") };
    },
    code: `class Solution {
public:
    string entityParser(string text) {
        map<string, string> code = {
            {"&quot;", "\\""},
            {"&apos;", "'"},
            {"&amp;", "&"},
            {"&gt;", ">"},
            {"&lt;", "<"},
            {"&frasl;", "/"}
        };

        string cmd = "";
        string ret = "";

        for (char c : text)
        {
            if (cmd.size())
            {
                if (c == ';')
                {
                    cmd += c;

                    if (code[cmd].size())
                        ret += code[cmd];
                    else
                        ret += cmd;

                    cmd = "";
                }
                else if (c == '&')
                {
                    ret += cmd;
                    cmd = "&";
                }
                else
                    cmd += c;
            }
            else
            {
                if (c == '&')
                    cmd = "&";
                else
                    ret += c;
            }
        }

        return ret + cmd;
    }
};`.split("\n"),
    trace
};
