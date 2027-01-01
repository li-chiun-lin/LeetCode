import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "925. Long Pressed Name";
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
                const top = 64;
                const height = top + rows.length * 60 + 92;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, top, width - 32, rows.length * 60 + 16);
                const left = width === 420 ? 110 : 166;
                rows.forEach(([label, values, colors = []], r) => {
                    const y = top + 38 + r * 60;
                    drawPill(svg, (left + 20) / 2, y, left - 30, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = (width - left - 24) / values.length;
                    values.forEach((v, i) => {
                        const x = left + (i + 0.5) * pitch;
                        drawPill(svg, x, y, pitch - 4, 38, String(v), {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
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

function strip(label, data, focus, color, limit = 10) {
    const start = Math.max(0, Math.min(focus - Math.floor(limit / 2), data.length - limit));
    const cells = Array.from(data.slice(start, start + limit));
    return [data.length > limit ? label + " @" + start : label, cells, cells.map((_, k) => color(start + k))];
}

function trace({ name, typed }) {
    const show = playback();
    let i = 0, j = 0;
    const row = (label, s, p) => strip(label, s, p, k => k < p ? "teal" : k === p ? "brass" : "neutral");
    const build = () => [
        row("Name", name, i), row("Typed", typed, j),
        ["Next", ["i = " + i, "j = " + j], ["brass", "brass"]],
        ["Held key", [name[i - 1] ?? "—"], ["teal"]]
    ];
    const fail = () => show("REJECT", "Unexpected letter at typed index " + j + ". Return false.", build, false);
    while (i < name.length && j < typed.length) {
        if (name[i] === typed[j]) {
            show("MATCH", "Letters agree. Advance both pointers.", build);
            i++;
            j++;
        } else if (i > 0 && name[i - 1] === typed[j]) {
            show("REPEAT", "Only the typed pointer advances.", build);
            j++;
        } else return fail();
    }
    while (j < typed.length) {
        if (!i || name[i - 1] !== typed[j]) return fail();
        show("SUFFIX", "Accept another copy of the last letter.", build);
        j++;
    }
    const ok = i === name.length && j === typed.length;
    return show("COMPLETE", ok ? "Both strings consumed. Return true." : "Name incomplete. Return false.", build, ok);
}

export default {
    id: 925, title, stageOnly: true,
    subtitle: "Match the next letter or consume a repeat of the previous letter.",
    fields: [
        {"key":"name","type":"text","label":"Name","placeholder":"alex"},
        {"key":"typed","type":"text","label":"Typed letters","placeholder":"aaleex"}
    ],
    presets: [
        {"name":"Repeated keys","input":{"name":"alex","typed":"aaleex"}},
        {"name":"Missing letter","input":{"name":"saeed","typed":"ssaaedd"}},
        {"name":"Extra suffix","input":{"name":"lee","typed":"leeea"}},
        {"name":"Held last key","input":{"name":"abc","typed":"abccc"}}
    ],
    randomInput() {
        const name = Array.from({ length: 5 }, () => "abcd"[roll(4)]).join("");
        return { name, typed: [...name].map(c => c.repeat(1 + roll(2))).join("") + (roll(3) ? "" : "z") };
    },
    code: `class Solution {
public:
    bool isLongPressedName(string name, string typed) {
        int i = 0;
        int j = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        while (i < name.size() && j < typed.size())
        {
            if (name[i] == typed[j])
            {
                ++i;
                ++j;
            }
            else if (i > 0 && name[i - 1] == typed[j])
                ++ j;
            else
                return false;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        while (j < typed.size())
        {
            if (i > 0 && name[i - 1] == typed[j])
                ++ j;
            else
                return false;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return i == name.size() && j == typed.size();
    }
};`.split("\n"),
    trace
};
