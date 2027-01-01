import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, svgEl, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "940. Distinct Subsequences II";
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
        const state = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const top = 260, height = top + 98 + state.rows.length * 54;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                const pill = (x, y, w, value, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                    });
                plot(svg, width, state, pill);
                drawCard(svg, 16, top, width - 32, height - top - 74);
                const left = width === 420 ? 120 : 176;
                state.rows.forEach(([label, values, colors = []], r) => {
                    const y = top + 39 + 54 * r;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (values.length || 1);
                    if (!values.length) pill(left + 36, y, 64, "∅");
                    values.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 5, v, colors[i]));
                });
                pill(width / 2, height - 37, width - 32, note, done ? "emerald" : "teal", 42);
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

const mod = 1000000007;
const sum = counts => counts.reduce((a, b) => a + b, 0);

function plot(svg, width, { last, active }) {
    const pitch = (width - 44) / 26, max = Math.max(1, ...last);
    last.forEach((count, i) => {
        const x = 22 + (i + .5) * pitch, height = 142 * count / max;
        const tone = i === active ? TONES.brass : count ? TONES.teal : TONES.neutral;
        drawCard(svg, x - pitch * .34, 216 - height, pitch * .68, height + 2, tone.border, 0, tone.border, 3);
        svg.appendChild(svgEl("text", { x, y: 238, fill: tone.fg, "font-size": width === 420 ? 12 : 16,
            "font-family": FONT_MONO, "text-anchor": "middle" }, String.fromCharCode(97 + i)));
    });
}

function trace({ s }) {
    if (!/^[a-z]{1,2000}$/.test(s)) throw Error("Enter 1 to 2000 lowercase letters.");
    const show = playback(), last = Array(26).fill(0);
    for (let i = 0; i < s.length; i++) {
        const active = s.charCodeAt(i) - 97, old = last[active], total = sum(last);
        last[active] = (total + 1) % mod;
        show("REPLACE", "Append " + s[i] + " to each sequence and include " + s[i] + " alone.", () => ({
            last, active, rows: [
                ["Prefix", [(i >= 24 ? "…" : "") + s.slice(Math.max(0, i - 23), i + 1)]],
                ["Sum + 1", [total + " + 1"], ["teal"]],
                ["last[" + s[i] + "]", [old + " → " + last[active]], ["brass"]],
                ["Total", [sum(last) % mod], ["emerald"]]
            ]
        }));
    }
    const result = sum(last) % mod;
    return show("COMPLETE", "Sum the 26 ending counts modulo 1,000,000,007.", () => ({
        last, rows: [["Length", [s.length]], ["Distinct", [result], ["emerald"]]]
    }), result);
}

export default {
    id: 940, title, stageOnly: true,
    subtitle: "Replace the count ending in each new character with one plus the sum of all previous counts.",
    fields: [
        {"key":"s","type":"text","label":"Lowercase string","placeholder":"aba"}
    ],
    presets: [
        {"name":"Repeated ending","input":{"s":"aba"}},
        {"name":"All different","input":{"s":"abc"}},
        {"name":"One letter","input":{"s":"aaaa"}},
        {"name":"Interleaved","input":{"s":"abacba"}}
    ],
    randomInput() {
        return { s: Array.from({ length: 8 }, () => "abcd"[roll(4)]).join("") };
    },
    code: `class Solution {
public:
    int distinctSubseqII(string s) {
        vector<long long> last(26);
        int m = 1e9 + 7;

        for (char c : s)
            last[c - 'a'] = accumulate(begin(last), end(last), 1LL) % m;

        return accumulate(begin(last), end(last), 0LL) % m;
    }
};`.split("\n"),
    trace
};
