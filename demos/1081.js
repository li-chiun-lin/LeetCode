import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1081. Smallest Subsequence of Distinct Characters";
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
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22));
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

function trace({ s }) {
    if (!/^[a-z]+$/.test(s)) throw Error("Enter lowercase letters.");
    const show = playback(), last = {}, hist = {}, stack = [];
    for (let i = 0; i < s.length; i++) {
        last[s[i]] = i;
        hist[s[i]] = 0;
    }
    let i = 0;
    function build() {
        const start = Math.max(0, Math.min(i - 4, s.length - 10));
        const letters = [...s.slice(start, start + 10)];
        const colors = letters.map((_, j) => start + j === i ? "brass" : "neutral");
        return [
            ["Input", letters, colors],
            ["Last index", letters.map(c => last[c]), colors],
            ["Stack", stack, stack.map(() => "teal")]
        ];
    }
    show("INDEX", "Record the last index of each letter.", build);
    for (; i < s.length; i++) {
        const c = s[i];
        if (hist[c]++) {
            show("SKIP", c + " is already in the stack.", build);
            continue;
        }
        while (stack.length && stack.at(-1) > c && i < last[stack.at(-1)]) {
            const top = stack.pop();
            hist[top] = 0;
            show("POP", top + " > " + c + " and appears again at " + last[top] + ".", build);
        }
        stack.push(c);
        show("PUSH", "Append " + c + " from index " + i + ".", build);
    }
    return show("COMPLETE", "Read the stack from left to right.", build, stack.join(""));
}

export default {
    id: 1081, title, stageOnly: true,
    subtitle: "Pop a larger letter only when it occurs again later.",
    fields: [
        { key: "s", type: "text", label: "Lowercase letters", placeholder: "cbacdcbc" }
    ],
    presets: [
        { name: "Replace twice", input: { s: "cbacdcbc" } },
        { name: "Repeated prefix", input: { s: "bcabc" } },
        { name: "Last chances", input: { s: "zyxzy" } }
    ],
    randomInput() {
        return { s: Array.from({ length: 9 }, () => "abcde"[roll(5)]).join("") };
    },
    code: `class Solution {
public:
    string smallestSubsequence(string s) {
        string ans = "";
        vector<int> idx(26);
        vector<int> hist(26);
        int n = size(s);

        for (int i = 0; i < n; ++i)
            idx[s[i] - 'a'] = i;

        for (int i = 0; i < n; ++i)
        {
            if (hist[s[i] - 'a'] ++)
                continue;

            while (ans.size() && ans.back() > s[i] && i < idx[ans.back() - 'a'])
            {
                hist[ans.back() - 'a'] = 0;
                ans.pop_back();
            }

            ans.push_back(s[i]);
        }

        return ans;
    }
};`.split("\n"),
    trace
};
