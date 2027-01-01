import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "1138. Alphabet Board Path";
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
        const { rows, scene } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 356;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                plot(svg, width, scene);
                drawCard(svg, 16, 342, width - 32, top - 334);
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

const alphabet = "abcdefghijklmnopqrstuvwxyz";

function plot(svg, width, { path, goal }) {
    const point = i => [width / 2 + (i % 5 - 2) * 58, 80 + Math.floor(i / 5) * 45];
    svg.appendChild(svgEl("polyline", { points: path.map(i => point(i).join(",")).join(" "),
        fill: "none", stroke: TONES.teal.border, "stroke-width": 3 }));
    [...alphabet].forEach((ch, i) => {
        const tone = i === path.at(-1) ? "emerald" : ch === goal ? "brass" : path.includes(i) ? "teal" : "neutral";
        drawPill(svg, ...point(i), 40, 32, ch, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: 17 });
    });
}

export function trace({ target }) {
    if (!/^[a-z]*$/.test(target)) throw Error("Enter lowercase letters only.");
    const show = playback(), pos = new Map();
    for (let i = 0; i < 26; i++) pos.set(alphabet[i], [Math.floor(i / 5), i % 5]);
    let r = 0, c = 0, result = "", written = "", path = [0];
    const build = goal => ({
        scene: { path, goal }, rows: [
            ["Written", [written.slice(-22) || "—"], ["emerald"]],
            [result.length > 26 ? "Last 26" : "Path", [result.slice(-26) || "—"], ["teal"]]
        ]
    });
    for (const ch of target) {
        const [row, col] = pos.get(ch);
        const horizontal = (c > col ? "L" : "R").repeat(Math.abs(c - col));
        const vertical = (r > row ? "U" : "D").repeat(Math.abs(r - row));
        path = [r * 5 + c];
        for (const move of ch === "z" ? horizontal + vertical : vertical + horizontal) {
            result += move;
            path.push(path.at(-1) + { L: -1, R: 1, U: -5, D: 5 }[move]);
            show("MOVE", move + " · heading for " + ch, () => build(ch));
        }
        result += "!";
        written += ch;
        r = row;
        c = col;
        show("SELECT", "Select " + ch + " at (" + r + ", " + c + ").", () => build(ch));
    }
    return show("COMPLETE", "Selected " + target.length + " letters in " + (result.length - target.length) + " moves.",
        () => build(), result);
}

export default {
    id: 1138, title, stageOnly: true,
    subtitle: "Move vertically first except when approaching z. Select each destination with !.",
    fields: [
        { key: "target", type: "text", label: "Lowercase target", placeholder: "leet" }
    ],
    presets: [
        { name: "Repeated letter", input: { target: "leet" } },
        { name: "Visit z", input: { target: "yzy" } },
        { name: "Stay on z", input: { target: "zza" } },
        { name: "Corners", input: { target: "code" } }
    ],
    randomInput() {
        return { target: Array.from({ length: 5 }, () => alphabet[roll(26)]).join("") };
    },
    code: `class Solution {
public:
    string alphabetBoardPath(string target) {
        map<char, pair<int, int>> pos;

        // from char to position
        for (int i = 0; i < 26; ++i)
            pos['a' + i] = {i / 5, i % 5};

        int r = 0;
        int c = 0;
        string ret = "";

        for (char ch : target)
        {
            auto p = pos[ch];

            // special case: go left or right first to avoid off the board
            if (ch == 'z')
            {
                ret += c > p.second
                    ? string(c - p.second, 'L')
                    : string(p.second - c, 'R');

                ret += r > p.first
                    ? string(r - p.first, 'U')
                    : string(p.first - r, 'D');
            }
            else
            {
                ret += r > p.first
                    ? string(r - p.first, 'U')
                    : string(p.first - r, 'D');

                ret += c > p.second
                    ? string(c - p.second, 'L')
                    : string(p.second - c, 'R');
            }

            ret += '!';

            r = p.first;
            c = p.second;
        }

        return ret;
    }
};`.split("\n"),
    trace
};
