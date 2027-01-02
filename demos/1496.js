import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1496. Path Crossing";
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
        if (done) rows.push(["Return", [result], ["emerald"]]);
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 158;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(34, ...cells.map(v => String(v).length * 9 + 18));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 44 * Math.max(1, Math.ceil(cells.length / columns)) + 4;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO,
                        fontSize: Math.min(width === 420 ? 13 : 16, (w - 10) / (0.63 * String(value).length))
                    });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 30, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 44 * Math.floor(i / columns), pitch - 5, v, tones[i]));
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

function trace({ path }) {
    if (!/^[NSEW]+$/.test(path)) throw Error("Use only N, S, E and W.");
    const show = playback(), seen = new Set(["0,0"]);
    let x = 0, y = 0, i = -1;
    const build = () => {
        const grid = [];
        for (let b = y + 2; b >= y - 2; b--) {
            const row = [], colors = [];
            for (let a = x - 2; a <= x + 2; a++) {
                const here = a === x && b === y, hit = seen.has(a + "," + b);
                row.push(here ? "◎" : hit ? "●" : "·");
                colors.push(here ? "brass" : hit ? "teal" : "neutral");
            }
            grid.push(["y = " + b, row, colors]);
        }
        return [
            ["Moves", [...path], [...path].map((_, j) => j === i ? "brass" : j < i ? "teal" : "neutral")],
            ...grid, ["At (x,y)", [x + "," + y], ["brass"]], ["Visited", [...seen]]
        ];
    };
    show("ORIGIN", "Start at (0,0). North points up.", build);
    for (i = 0; i < path.length; i++) {
        if (path[i] === "N") y++;
        else if (path[i] === "S") y--;
        else if (path[i] === "E") x++;
        else x--;
        const key = x + "," + y;
        if (seen.has(key)) return show("CROSSING", "Already visited (" + key + ").", build, true);
        seen.add(key);
        show("MOVE", path[i] + " reaches a new position.", build);
    }
    return show("COMPLETE", "Every position was unique.", build, false);
}

export default {
    id: 1496, title, stageOnly: true,
    subtitle: "Mark the origin, then stop as soon as a move returns to a visited coordinate.",
    fields: [
        {"key":"path","type":"text","label":"Path (N, S, E, W)","placeholder":"NESWW"}
    ],
    presets: [
        {"name":"Loop","input":{"path":"NESWW"}},
        {"name":"Open path","input":{"path":"NNESSE"}},
        {"name":"Retrace","input":{"path":"EWW"}}
    ],
    randomInput() {
        return { path: Array.from({ length: 7 }, () => "NSEW"[roll(4)]).join("") };
    },
    code: `class Solution {
public:
    bool isPathCrossing(string path) {
        map<pair<int, int>, bool> hit;
        int x = 0;
        int y = 0;

        hit[make_pair(x, y)] = true;

        for (int i = 0; i < path.size(); ++i)
        {
            if (path[i] == 'N')
                ++ y;
            else if (path[i] == 'S')
                -- y;
            else if (path[i] == 'E')
                ++ x;
            else
                -- x;

            if (hit[make_pair(x, y)])
                return true;

            hit[make_pair(x, y)] = true;
        }

        return false;
    }
};`.split("\n"),
    trace
};
