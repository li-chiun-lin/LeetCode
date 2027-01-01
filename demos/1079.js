import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1079. Letter Tile Possibilities";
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

export function trace({ tiles }) {
    const show = playback(), freq = new Map();
    for (const c of tiles) freq.set(c, (freq.get(c) ?? 0) + 1);
    const build = (path, count, active) => [
        ["Prefix", [...path], [...path].map(() => "brass")],
        ["Tiles", [...freq].map(([c, n]) => `${c} × ${n}`), [...freq.keys()].map(c => c === active ? "teal" : "neutral")],
        ["Subtotal", [count], ["emerald"]]
    ];
    function dfs(path) {
        let count = 0;
        for (const [c, f] of freq) {
            if (!f) continue;
            ++count;
            freq.set(c, f - 1);
            show("CHOOSE", `Count ${path + c} once before extending it.`, () => build(path + c, count, c));
            const more = dfs(path + c);
            count += more;
            freq.set(c, f);
            show("RESTORE", `Add ${more} extensions and put ${c} back.`, () => build(path, count, c));
        }
        return count;
    }
    const result = dfs("");
    return show("COMPLETE", `${result} distinct non-empty sequences.`, () => build("", result), result);
}

export default {
    id: 1079, title, stageOnly: true,
    subtitle: "Choose each available letter once per depth. Count its prefix, recurse, then restore the tile.",
    fields: [
        {"key":"tiles","type":"text","label":"Uppercase tiles","placeholder":"AAB"}
    ],
    presets: [
        {"name":"Two alike","input":{"tiles":"AAB"}},
        {"name":"Distinct","input":{"tiles":"ABC"}},
        {"name":"One letter","input":{"tiles":"AAAA"}}
    ],
    randomInput() {
        return { tiles: Array.from({ length: 2 + roll(5) }, () => "ABCD"[roll(4)]).join("") };
    },
    code: `class Solution {
    int dfs(unordered_map<char, int>& freq)
    {
        int count = 0;

        for (auto& [c, f] : freq)
        {
            if (f > 0)
            {
                // Case 1: Exclude current character
                ++count;

                // Case 2: Include current character
                --f;
                count += dfs(freq);

                // Backtrack
                ++f;
            }
        }
        return count;
    }

public:
    int numTilePossibilities(string tiles)
    {
        unordered_map<char, int> freq;
        for (char c : tiles)
            ++freq[c];

        return dfs(freq);
    }
};`.split("\n"),
    trace
};
