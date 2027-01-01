import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "831. Masking Personal Information";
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
        const rows = build().flatMap(([label, values, colors = []]) => {
            const cells = values.length ? values.slice() : ["∅"];
            if (cells.length === 1 && String(cells[0]).length > 48) {
                const text = String(cells[0]);
                cells[0] = text.slice(0, 22) + "…" + text.slice(-22);
            }
            const longest = Math.max(...cells.map(v => String(v).length));
            const count = Math.min(8, Math.max(1, Math.floor(284 / (20 + 7 * longest))));
            return Array.from({ length: Math.ceil(cells.length / count) }, (_, i) => {
                const start = i * count;
                return [i ? "…" : label, cells.slice(start, start + count), colors.slice(start, start + count)];
            });
        });
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const height = 158 + rows.length * 66;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                const left = width === 420 ? 110 : 176;
                rows.forEach(([label, cells, tones = []], r) => {
                    const y = 106 + 66 * r;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y,
                        pitch - 4, String(v), tones[i], 40));
                });
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal", 44);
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
    const show = playback(), at = s.indexOf("@");
    let digits = "", ans = "", i = 0;
    function rows() {
        const start = Math.max(0, i - 6);
        const chars = [...s.slice(start, start + 8)].map(c => c === " " ? "␣" : c);
        return [
            ["Input", chars, chars.map((_, j) => start + j === i ? "brass" : "neutral")],
            [at < 0 ? "Digits" : "Domain", [at < 0 ? digits || "∅" : s.slice(at + 1)], ["indigo"]],
            ["Masked", [ans || "∅"], ["emerald"]]
        ];
    }
    if (at < 0) {
        for (; i < s.length; i++) {
            const digit = /[0-9]/.test(s[i]);
            if (digit) digits += s[i];
            show(digit ? "KEEP" : "SKIP", digit ? "Collect digit " + digits.length + "." : "Ignore the separator.", rows);
        }
        const n = digits.length;
        if (n < 10 || n > 13) throw Error("Use a phone with 10–13 digits.");
        ans = ["***-***-", "+*-***-***-", "+**-***-***-", "+***-***-***-"][n - 10];
        show("PREFIX", "Country code digits · " + (n - 10), rows);
        for (let j = n - 4; j < n; j++) ans += digits[j];
    } else {
        if (at < 2) throw Error("Use at least two letters before @.");
        i = at;
        show("EMAIL", "Split the name and domain at @.", rows);
        ans = s[0].toLowerCase() + "*****" + s[at - 1].toLowerCase() + "@";
        show("MASK NAME", "Keep the outer letters and insert five stars.", rows);
        for (i = at + 1; i < s.length; i++) {
            ans += s[i].toLowerCase();
            show("DOMAIN", "Append the lowercase domain character.", rows);
        }
    }
    return show("COMPLETE", at < 0 ? "Reveal only the last four digits." : "Lowercase email mask complete.", () => [
        ["Masked", [ans], ["emerald"]]
    ], ans);
}

export default {
    id: 831, title, stageOnly: true,
    subtitle: "Locate @ to choose between lowercase email masking and digit extraction.",
    fields: [
        {"key":"s","type":"text","label":"Email or phone","placeholder":"LeetCode@LeetCode.com"}
    ],
    presets: [
        {"name":"Email","input":{"s":"LeetCode@LeetCode.com"}},
        {"name":"Short name","input":{"s":"AB@Ex.org"}},
        {"name":"Local","input":{"s":"(123) 456-7890"}},
        {"name":"Country code","input":{"s":"+86(10)12345678"}}
    ],
    randomInput() {
        const digits = Array.from({ length: 10 + roll(4) }, () => roll(10)).join("");
        return { s: roll(2) ? digits : ["Ava", "JAY", "Mi"][roll(3)] + "@Example.org" };
    },
    code: `class Solution {
    int is_email(string& s)
    {
        for (int i = 0; i < size(s); ++i)
            if (s[i] == '@')
                return i;

        return -1;
    }

public:
    string maskPII(string s) {
        int at = is_email(s);

        if (at == -1)
        {
            string num = "";

            for (char c : s)
                if (isdigit(c))
                    num.push_back(c);

            int n = size(num);
            string ans = "";

            if (n == 10)
                ans = "***-***-";
            else if (n == 11)
                ans = "+*-***-***-";
            else if (n == 12)
                ans = "+**-***-***-";
            else
                ans = "+***-***-***-";

            for (int i = n - 4; i < n; ++i)
                ans.push_back(num[i]);

            return ans;
        }
        else
        {
            string ans = "";

            ans.push_back(tolower(s[0]));
            ans += "*****";
            ans.push_back(tolower(s[at - 1]));
            ans.push_back('@');

            for (int i = at + 1; i < size(s); ++i)
                ans.push_back(tolower(s[i]));

            return ans;
        }
    }
};`.split("\n"),
    trace
};
