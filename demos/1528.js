import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, fitFontSize, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1528. Shuffle String";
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
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const left = mobile ? 114 : 164;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = cells.reduce((w, v) => Math.max(w, String(v).length * 10 + 22), mobile ? 32 : 46);
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 46 * Math.max(1, Math.ceil(cells.length / columns)) + 8;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const limit = Math.floor((w - 10) / 6);
                    const text = String(value).length > limit ? String(value).slice(0, limit - 1) + "…" : String(value);
                    drawPill(svg, x, y, w, h, text, {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: fitFontSize(text, w - 10, mobile ? 14 : 17)
                    });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 46 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (mobile && host.parentElement) host.parentElement.style.minWidth = "0";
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

function trace({ s, indices }) {
    const show = playback();
    if (indices.length !== s.length || new Set(indices).size !== s.length ||
        indices.some(i => !Number.isInteger(i) || i < 0 || i >= s.length))
        throw Error("Use each destination from 0 to length − 1 once.");
    const out = Array(s.length).fill(" ");
    let i = -1;
    function build() {
        const source = indices.map((_, k) => k === i ? "brass" : k < i ? "teal" : "neutral");
        const dest = out.map((c, k) => k === indices[i] ? "brass" : c === " " ? "neutral" : "emerald");
        return [
            ["Source", [...s], source], ["Send to", indices, source],
            ["Index", indices.map((_, k) => k), dest], ["Output", out.map(c => c === " " ? "·" : c), dest]
        ];
    }
    show("INITIAL", "Reserve one space per letter.", build);
    for (i = 0; i < out.length; ++i) {
        out[indices[i]] = s[i];
        show("PLACE", "Move " + s[i] + " from " + i + " to " + indices[i] + ".", build);
    }
    return show("COMPLETE", "Restored string = " + out.join(""), build, out.join(""));
}

export default {
    id: 1528, title, stageOnly: true,
    subtitle: "Place each letter at its destination index.",
    fields: [
        {"key":"s","type":"text","label":"Letters","placeholder":"codeleet"},
        {"key":"indices","type":"array","label":"Destination indices","placeholder":"4,5,6,7,0,2,1,3"}
    ],
    presets: [
        {"name":"Reorder","input":{"s":"codeleet","indices":[4,5,6,7,0,2,1,3]}},
        {"name":"Fixed","input":{"s":"abc","indices":[0,1,2]}},
        {"name":"Reverse","input":{"s":"abcd","indices":[3,2,1,0]}}
    ],
    randomInput() {
        const indices = Array.from({ length: 7 }, (_, i) => i);
        for (let i = 6; i > 0; --i) {
            const j = roll(i + 1);
            [indices[i], indices[j]] = [indices[j], indices[i]];
        }
        return { s: "atelier", indices };
    },
    code: `class Solution {
public:
    string restoreString(string s, vector<int>& indices) {
        string ret(indices.size(), ' ');

        for (int i = 0; i < ret.size(); ++i)
            ret[indices[i]] = s[i];

        return ret;
    }
};`.split("\n"),
    trace
};
