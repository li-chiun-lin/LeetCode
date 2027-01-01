import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "821. Shortest Distance to a Character";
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
                const top = 62;
                const height = top + 90 + rows.length * 58;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, height - 134);
                const left = width === 420 ? 115 : 170;
                rows.forEach(([label, cells, colors = []], r) => {
                    const y = top + 37 + r * 58;
                    drawPill(svg, (left + 20) / 2, y, left - 32, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = (width - left - 26) / (cells.length || 1);
                    (cells.length ? cells : ["∅"]).forEach((value, i) => {
                        const limit = Math.floor((pitch - 20) / 5.3);
                        const raw = String(value);
                        const text = raw.length > limit ? raw.slice(0, limit - 1) + "…" : raw;
                        drawPill(svg, left + (i + 0.5) * pitch, y, pitch - 4, 36, text, {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                        });
                    });
                });
                drawPill(svg, width / 2, height - 36, width - 32, 42, note, {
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

function trace({ s, c }) {
    if (c.length !== 1 || !s.includes(c)) throw Error("Choose one character present in the text.");
    const show = playback(), matches = [], result = [];
    let i = 0, nearest = -1;
    function rows() {
        const start = Math.max(0, Math.min(i - 3, s.length - 7));
        const chars = [...s.slice(start, start + 7)];
        return [
            ["Index", chars.map((_, t) => start + t)],
            ["Text", chars, chars.map((ch, t) => start + t === i ? "brass" : ch === c ? "teal" : "neutral")],
            ["Distance", chars.map((_, t) => result[start + t] ?? "·"),
                chars.map((_, t) => start + t === i ? "brass" : "emerald")],
            ["Matches", [matches.slice(0, 10).join(" · ") || "∅"], ["teal"]]
        ];
    }
    for (; i < s.length; i++) {
        if (s[i] === c) {
            matches.push(i);
            show("COLLECT", "Found " + c + " at index " + i, rows);
        }
    }
    for (i = 0; i < s.length; i++) {
        let min = 2147483647;
        for (const j of matches) {
            const distance = Math.abs(i - j);
            if (distance < min) {
                min = distance;
                nearest = j;
            }
        }
        result.push(min);
        show("MINIMUM", "Closest " + c + " · |" + i + " − " + nearest + "| = " + min, rows);
    }
    const summary = s.length > 28 ? "Showing the first 28 of " + s.length + " distances" :
        "Distances to " + c + " at all " + s.length + " positions";
    return show("COMPLETE", summary, () => {
        const output = [];
        for (let j = 0; j < Math.min(s.length, 28); j += 7) {
            const chars = [...s.slice(j, j + 7)];
            output.push(["From " + j, chars, chars.map(ch => ch === c ? "teal" : "neutral")],
                ["Distance", result.slice(j, j + 7), chars.map(() => "emerald")]);
        }
        return output;
    }, result);
}

export default {
    id: 821, title, stageOnly: true,
    subtitle: "Collect the matching indices, then compare each position with every match.",
    fields: [
        {"key":"s","type":"text","label":"Lowercase text","placeholder":"loveleetcode"},
        {"key":"c","type":"text","label":"Target character","placeholder":"e"}
    ],
    presets: [
        {"name":"Several matches","input":{"s":"loveleetcode","c":"e"}},
        {"name":"Last position","input":{"s":"aaab","c":"b"}},
        {"name":"Equal distances","input":{"s":"abaca","c":"a"}}
    ],
    randomInput() {
        const s = Array.from({ length: 7 }, () => "abcd"[roll(4)]).join("");
        return { s, c: s[roll(s.length)] };
    },
    code: `class Solution {
public:
    vector<int> shortestToChar(string s, char c) {
        vector<int> ret(s.size());
        vector<int> cc;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < s.size(); ++i)
            if (s[i] == c)
                cc.push_back(i);
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < s.size(); ++i)
        {
            int m = INT_MAX;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            for (int j : cc)
                m = min(m, abs(i - j));
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            ret[i] = m;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace
};
