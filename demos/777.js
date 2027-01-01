import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "777. Swap Adjacent in LR String";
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
        const rows = build();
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
                    if (!cells.length) pill(left + 34, y, 60, "∅");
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

function trace({ start, end }) {
    const n = start.length, show = playback();
    if (end.length !== n || /[^LRX]/.test(start + end)) throw Error("Use equal lengths and only L, R or X.");
    let i = 0, j = 0;
    function lane(label, str, pos) {
        const offset = Math.max(0, Math.min(pos - 4, n - 9));
        const cells = [...str.slice(offset, offset + 9)];
        return [label + " " + pos, cells, cells.map((_, k) =>
            k + offset === pos ? "brass" : k + offset < pos ? "teal" : "neutral")];
    }
    const rows = () => [lane("Start", start, i), lane("End", end, j)];
    function skipStart() {
        show("SKIP", "Advance the start pointer past X.", rows);
        i++;
    }
    function skipEnd() {
        show("SKIP", "Advance the end pointer past X.", rows);
        j++;
    }
    show("ALIGN", "Gold marks the two scan positions.", rows);
    while (i < n && j < n) {
        if (start[i] === "X") skipStart();
        else if (end[j] === "X") skipEnd();
        else {
            if (start[i] !== end[j]) return show("REJECT", "Piece order differs · false", rows, false);
            if (start[i] === "L" && i < j) return show("REJECT", "L cannot move right · false", rows, false);
            if (start[i] === "R" && i > j) return show("REJECT", "R cannot move left · false", rows, false);
            show("MATCH", start[i] + " can travel from " + i + " to " + j + ".", rows);
            i++;
            j++;
        }
    }
    while (start[i] === "X") skipStart();
    while (end[j] === "X") skipEnd();
    const ok = i === n && j === n;
    return show("COMPLETE", ok ? "All pieces matched · true" : "Unmatched piece · false", rows, ok);
}

export default {
    id: 777, title, stageOnly: true,
    subtitle: "Skip X independently and check the order and direction of each matching piece.",
    fields: [
        { key: "start", type: "text", label: "Start", placeholder: "RXXLRXRXL" },
        { key: "end", type: "text", label: "End", placeholder: "XRLXXRRLX" }
    ],
    presets: [
        { name: "Legal moves", input: {"start":"RXXLRXRXL","end":"XRLXXRRLX"} },
        { name: "Wrong direction", input: {"start":"LX","end":"XL"} },
        { name: "Changed order", input: {"start":"RL","end":"LR"} },
        { name: "Extra piece", input: {"start":"XX","end":"XR"} }
    ],
    randomInput() {
        const start = Array.from({ length: 8 }, () => "LRXX"[roll(4)]).join("");
        return { start, end: roll(2) ? start.replace(/XL/g, "LX").replace(/RX/g, "XR") : start.split("").reverse().join("") };
    },
    code: `class Solution {
public:
    bool canTransform(string start, string end) {
        int n = start.size();
        int i = 0;
        int j = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        while (i < n && j < n)
        {
            if (start[i] == 'X')
                ++ i;
            else if (end[j] == 'X')
                ++ j;
            else
            {
                if (start[i] != end[j])
                    return false;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                if (start[i] == 'L' && i < j)
                    return false;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                if (start[i] == 'R' && i > j)
                    return false;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                ++ i;
                ++ j;
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        while (i < n && start[i] == 'X')
            ++ i;
\x20\x20\x20\x20\x20\x20\x20\x20
        while (j < n && end[j] == 'X')
            ++ j;
\x20\x20\x20\x20\x20\x20\x20\x20
        return i == n && j == n;
    }
};`.split("\n"),
    trace
};
