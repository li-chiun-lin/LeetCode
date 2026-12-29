import {
    PALETTE as P, TONES, FONT_MONO, svgEl, fitFontSize, drawPill, drawCard,
    createAtelierCanvas, drawAtelierHeader,
} from "../site/atelier_svg.js";

const W = 920;

function frame(title, note, vars, state, badgeText, badgeTone = "brass") {
    return {
        title, note, vars,
        views: [{
            type: "custom", frameless: true,
            render(host) {
                const H = state.height;
                const ariaLabel = [title, note, ...Object.entries(vars).map(([k, v]) => `${k} = ${v}`)].join(". ");
                const svg = createAtelierCanvas(W, H, ariaLabel);
                const badgeIcon = badgeTone === "emerald" ? "check" : badgeTone === "crimson" ? "cross" : "right";
                drawAtelierHeader(svg, { title: "", subtitle: "", badgeText, badgeTone, badgeIcon, width: W });

                function label(x, y, value, width, color = P.text, size = 16) {
                    const str = String(value);
                    const font = fitFontSize(str, width, size, 10);
                    svg.appendChild(svgEl("text", {
                        x, y, fill: color, "font-size": font, "font-family": FONT_MONO,
                        "font-weight": 600, "text-anchor": "middle", "dominant-baseline": "central",
                        ...(str.length * font * 0.64 > width ? { textLength: width, lengthAdjust: "spacingAndGlyphs" } : {}),
                    }, str));
                }

                function tile(x, y, w, h, value, tone = "neutral", size = 19) {
                    const ink = TONES[tone];
                    drawCard(svg, x - w / 2, y - h / 2, w, h, ink.border, 1.3, ink.fill, 6);
                    label(x, y, value, w - 6, ink.fg, size);
                }

                function pill(x, y, w, value, tone = "brass") {
                    drawPill(svg, x, y, w, 23, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: 12 });
                }

                function metrics(y, entries) {
                    const stride = 864 / entries.length;
                    entries.forEach(([name, value, tone = "teal"], i) => {
                        const x = 28 + (i + 0.5) * stride;
                        drawCard(svg, x - stride / 2 + 4, y - 31, stride - 8, 62);
                        label(x, y - 13, name, stride - 24, P.textMuted, 12);
                        label(x, y + 11, value, stride - 24, TONES[tone].fg, 19);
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

function paint({ s, token, last, cuts, rows, done }, { svg, label, tile, pill, metrics }) {
    const stride = Math.min(62, 806 / Math.max(1, Math.min(20, s.length)));
    drawCard(svg, 32, 58, 856, 20 + 119 * rows);
    if (!s.length) label(460, 127, "∅   Empty string", 400, P.textMuted);
    for (let i = 0; i < s.length; ++i) {
        const row = Math.floor(i / 20), size = Math.min(20, s.length - row * 20);
        const x = 460 + (i % 20 - (size - 1) / 2) * stride, y = 127 + row * 119;
        const current = token && i >= token.start && i < token.end;
        const retained = last && i >= last.start && i < last.end;
        const cut = cuts.includes(i);
        tile(x, y, stride - 4, 42, cut ? "␀" : s[i] === " " ? "␣" : s[i],
            current ? "brass" : retained ? "emerald" : cut ? "indigo" : "neutral");
        label(x, y + 36, i, stride, P.textMuted, 12);
        if (i === token?.start) pill(x, y - 40, 51, "token");
        if (i === last?.start) pill(x, y - 40, 48, "last", "emerald");
    }
    metrics(121 + 119 * rows, [["token", token?.word ?? "NULL", "brass"], ["last", last?.word ?? "NULL", "emerald"],
        [done ? "return" : "last length", last?.word.length ?? 0]]);
}

export default {
    stageOnly: true,
    id: 58,
    title: "58. Length of Last Word — strtok Token Scan",
    subtitle:
        "Repeatedly calls `strtok` on space delimiters to overwrite `last` with each word, then returns `last ? strlen(last) : 0`.",
    presets: [
        { name: "Example 1", input: { s: "Hello World" } },
        { name: "Trailing Spaces", input: { s: "   fly me   to   the moon  " } },
        { name: "Multiple Words", input: { s: "luffy is still joyboy" } },
        { name: "Spaces Only", input: { s: "     " } },
    ],
    fields: [
        {
            key: "s",
            label: "s (words and spaces, max 40 chars)",
            type: "text",
            placeholder: "   fly me   to   the moon  ",
        },
    ],
    code: [
        "int lengthOfLastWord(char *s) {",
        "    char *token = strtok(s, \" \");",
        "    char *last = token;",
        "    while (token) {",
        "        last = token;",
        "        token = strtok(NULL, \" \");",
        "    }",
        "    return last ? strlen(last) : 0;",
        "}",
    ],
    trace(input) {
        const s = input?.s;
        if (typeof s !== "string") {
            throw new Error("s must be a string.");
        }
        if (s.length > 40) {
            throw new Error("Please keep s at most 40 characters for clear visualization.");
        }
        const steps = [], cuts = [];
        const rows = Math.max(1, Math.ceil(s.length / 20));
        let cursor = 0, last = null;
        function nextToken() {
            while (cursor < s.length && s[cursor] === " ") ++cursor;
            if (cursor === s.length) return null;
            const start = cursor;
            while (cursor < s.length && s[cursor] !== " ") ++cursor;
            const end = cursor;
            if (cursor < s.length) cuts.push(cursor++);
            return { start, end, word: s.slice(start, end) };
        }
        function emit(token, title, note, done = false) {
            const vars = { cursor, token: token?.word ?? "NULL", last: last?.word ?? "NULL", length: last?.word.length ?? 0 };
            steps.push(frame(title, note, vars, { height: 257 + 119 * rows, rows, s, token, last, cuts: [...cuts], done },
                done ? "RETURN" : "TOKENIZE", done ? "emerald" : "brass"));
        }
        let token = nextToken();
        emit(token, "Find the first token", "Skip spaces (␣). A null byte (␀) replaces the delimiter after each word.");
        while (token) {
            last = token;
            token = nextToken();
            emit(token, token ? "Advance to the next word" : "No more tokens", "Keep the previous token in green while strtok scans for another word.");
        }
        emit(null, `Return ${last?.word.length ?? 0}`, last ? "Measure the saved word up to its terminator." : "No token was found. Return zero.", true);
        Object.assign(steps.at(-1), { result: last?.word.length ?? 0, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
