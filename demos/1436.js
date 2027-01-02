import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1436. Destination City";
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

function trace({ paths }) {
    if (typeof paths === "string") paths = JSON.parse(paths);
    if (!Array.isArray(paths) || paths.some(p => !Array.isArray(p) || p.length !== 2 ||
        p.some(c => typeof c !== "string"))) throw Error("Enter pairs of city names.");
    const show = playback(), from = new Set(), to = new Set();
    let current = "";
    function build() {
        const row = (label, cities) => {
            const names = [...cities].sort();
            return [label, names, names.map(c => c === current ? "brass" : "neutral")];
        };
        return [row("Origins", from), row("Arrivals", to), ["Checking", [current || "—"], ["teal"]]];
    }
    for (const [a, b] of paths) {
        from.add(a);
        to.add(b);
        show("RECORD", a + " → " + b, build);
    }
    for (current of [...to].sort()) {
        if (!from.has(current)) return show("COMPLETE", current + " has no outgoing path.", build, current);
        show("CONTINUE", current + " also has a departure.", build);
    }
    return show("COMPLETE", "No destination found.", build, "");
}

export default {
    id: 1436, title, stageOnly: true,
    subtitle: "Record origins and arrivals. Scan arrivals alphabetically for a city with no outgoing path.",
    fields: [
        {"key":"paths","type":"text","label":"Directed city pairs (JSON)","placeholder":"[[\"Paris\",\"Rome\"],[\"London\",\"Paris\"],[\"Rome\",\"Tokyo\"]]"}
    ],
    presets: [
        {"name":"Out of order","input":{"paths":"[[\"Paris\",\"Rome\"],[\"London\",\"Paris\"],[\"Rome\",\"Tokyo\"]]"}},
        {"name":"One flight","input":{"paths":"[[\"New York\",\"Lima\"]]"}},
        {"name":"First alphabetically","input":{"paths":"[[\"B\",\"C\"],[\"C\",\"A\"]]"}}
    ],
    randomInput() {
        const cities = ["Oslo", "Kyoto", "Lima", "Cairo", "Bern"];
        for (let i = cities.length - 1; i > 0; --i) {
            const j = roll(i + 1);
            [cities[i], cities[j]] = [cities[j], cities[i]];
        }
        const paths = cities.slice(1).map((end, i) => [cities[i], end]);
        return { paths: JSON.stringify(paths) };
    },
    code: `class Solution {
public:
    string destCity(vector<vector<string>>& paths) {
        map<string, bool> to;
        map<string, bool> from;

        for (auto &p : paths)
        {
            from[p[0]] = true;
            to[p[1]] = true;
        }

        for (auto &c : to)
        {
            if (! from[c.first])
                return c.first;
        }

        return "";
    }
};`.split("\n"),
    trace
};
