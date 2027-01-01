import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1276. Number of Burgers with No Waste of Ingredients";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, paint, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const height = 385;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, height - 138);
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                    });
                }
                paint(pill, width, svg);
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal", 42);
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

function trace({ tomatoSlices: a, cheeseSlices: b }) {
    if (![a, b].every(v => Number.isInteger(v) && v >= 0 && v <= 1e7))
        throw Error("Use whole slice counts from 0 to 10000000.");
    const show = playback();
    function frame(pairs, burgers) {
        return (pill, width) => {
            pill(112, 33, 178, "Ingredients", "indigo", 28);
            pill(width * .28, 105, width * .4, "Tomato " + a, "crimson");
            pill(width * .72, 105, width * .4, "Cheese " + b, "brass");
            pill(width / 2, 161, width - 74, pairs === undefined ? a + " mod 2 = " + a % 2 : a + " ÷ 2 = " + pairs + " pairs", "indigo");
            if (pairs !== undefined) {
                const fits = b <= pairs && pairs <= 2 * b;
                pill(width / 2, 214, width - 74, "Allowed pairs · " + b + " to " + 2 * b, fits ? "teal" : "crimson");
            }
            if (burgers?.length) {
                pill(width * .28, 270, width * .4, "Jumbo " + burgers[0], "emerald");
                pill(width * .72, 270, width * .4, "Small " + burgers[1], "teal");
            } else if (burgers) pill(width / 2, 270, width - 74, "No combination · []", "crimson");
        };
    }
    show("PARITY", "Both recipes use an even number of tomatoes.", frame());
    if (a % 2) return show("COMPLETE", "One tomato slice has no partner.", frame(undefined, []), []);
    const a2 = a / 2, b2 = 2 * b;
    show("BOUNDS", "Each burger needs one or two tomato pairs.", frame(a2));
    if (a2 < b || b2 < a2) return show("COMPLETE", "The pair count falls outside the range.", frame(a2, []), []);
    const result = [a2 - b, b2 - a2];
    return show("COMPLETE", "Each extra pair upgrades one small burger.", frame(a2, result), result);
}

export default {
    id: 1276, title, stageOnly: true,
    subtitle: "Pair the tomatoes and check whether each cheese slice can take one or two pairs.",
    fields: [
        {"key":"tomatoSlices","type":"number","label":"Tomato slices","placeholder":"16"},
        {"key":"cheeseSlices","type":"number","label":"Cheese slices","placeholder":"7"}
    ],
    presets: [
        {"name":"Mixed order","input":{"tomatoSlices":16,"cheeseSlices":7}},
        {"name":"Odd tomato count","input":{"tomatoSlices":17,"cheeseSlices":4}},
        {"name":"Too few tomatoes","input":{"tomatoSlices":4,"cheeseSlices":3}},
        {"name":"Empty kitchen","input":{"tomatoSlices":0,"cheeseSlices":0}}
    ],
    randomInput() {
        const cheeseSlices = roll(12);
        return { tomatoSlices: 2 * (cheeseSlices + roll(cheeseSlices + 3)) + (roll(5) === 0 ? 1 : 0), cheeseSlices };
    },
    code: `class Solution {
public:
    vector<int> numOfBurgers(int a, int b) {
        if (a % 2)
            return {};

        int a2 = a / 2;
        int b2 = b * 2;

        if (a2 < b || b2 < a2)
            return {};

        return {a2 - b, b2 - a2};
    }
};`.split("\n"),
    trace
};
