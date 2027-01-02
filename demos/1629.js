import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1629. Slowest Key";
const roll = n => Math.floor(Math.random() * n);

function playback(caption) {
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
                const left = width === 420 ? 110 : 154;
                const space = width - left - 24;
                let top = 74;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(35, ...cells.map(v => 16 + String(v).length * 9));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 20;
                    top += 40 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 118, 33, 198, 28, caption, { ...TONES.indigo, fontSize: 14 });
                drawCard(svg, 14, 66, width - 28, top - 60);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 18) / 2, y, left - 26, 28, label, { ...TONES.indigo, fontSize: 13 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => {
                        const tone = typeof colors === "string" ? colors : colors[i];
                        drawPill(svg, left + (i % cols + 0.5) * pitch, y + 40 * Math.floor(i / cols),
                            pitch - 4, 32, String(v), { ...(TONES[tone] ?? TONES.neutral), fontFamily: FONT_MONO,
                                fontSize: Math.min(15, (pitch - 12) / (0.62 * String(v).length || 1)) });
                    });
                }
                drawPill(svg, width / 2, top + 40, width - 28, 40, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: Math.min(width === 420 ? 14 : 17, (width - 56) / (note.length * 0.62))
                });
                host.appendChild(svg);
                if (width === 420 && host.parentElement?.style) host.parentElement.style.minWidth = "0";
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

function trace({ releaseTimes, keysPressed }) {
    if (!keysPressed || releaseTimes.length !== keysPressed.length ||
        releaseTimes.some((t, i) => t <= (releaseTimes[i - 1] ?? 0))) throw Error("Enter one increasing release time per key.");
    const show = playback("Press durations");
    const keys = [...keysPressed], durations = keys.map(() => "·");
    let key = 0, dur = releaseTimes[0], i = 0;
    function build() {
        const colors = keys.map((_, k) => k === key ? "emerald" : k === i ? "brass" : "neutral");
        return [["Key", keys, colors], ["Release", releaseTimes, colors], ["Duration", durations, colors],
            ["Leader", [keys[key], dur], "emerald"]];
    }
    durations[0] = dur;
    show("FIRST", "The first press starts at zero.", build);
    for (i = 1; i < keys.length; i++) {
        const diff = releaseTimes[i] - releaseTimes[i - 1];
        durations[i] = diff;
        const tie = diff === dur;
        if (diff > dur || (tie && keys[i] > keys[key])) {
            key = i;
            dur = diff;
        }
        show(tie ? "TIE" : "COMPARE", tie ? "The larger letter wins the tie." :
            releaseTimes[i] + " − " + releaseTimes[i - 1] + " = " + diff, build);
    }
    return show("COMPLETE", keys[key] + " wins with duration " + dur + ".", build, keys[key]);
}

export default {
    id: 1629, title, stageOnly: true,
    subtitle: "Measure each press separately. The larger letter wins a duration tie.",
    fields: [
        {"key":"releaseTimes","type":"array","label":"Release times","placeholder":"9,29,49,50"},
        {"key":"keysPressed","type":"text","label":"Keys pressed","placeholder":"cbcd"}
    ],
    presets: [
        {"name":"Repeated key","input":{"releaseTimes":[9,29,49,50],"keysPressed":"cbcd"}},
        {"name":"Equal durations","input":{"releaseTimes":[4,8,12],"keysPressed":"azb"}},
        {"name":"First wins","input":{"releaseTimes":[10,11,14],"keysPressed":"abc"}}
    ],
    randomInput() {
        let time = 0;
        return { releaseTimes: Array.from({ length: 6 }, () => time += 1 + roll(6)),
            keysPressed: Array.from({ length: 6 }, () => "abcxyz"[roll(6)]).join("") };
    },
    code: `class Solution {
public:
    char slowestKey(vector<int>& releaseTimes, string keysPressed) {
        int key = 0;
        int dur = releaseTimes[key];
        int diff = 0;

        for (int i = 1; i < releaseTimes.size(); ++i)
        {
            diff = releaseTimes[i] - releaseTimes[i - 1];

            if (dur < diff || (dur == diff && keysPressed[key] < keysPressed[i]))
            {
                key = i;
                dur = diff;
            }
        }

        return keysPressed[key];
    }
};`.split("\n"),
    trace
};
