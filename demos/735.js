import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "735. Asteroid Collision";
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
                const height = 158 + rows.length * 66;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                const left = width === 420 ? 122 : 186;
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

function trace({ asteroids }) {
    if (!asteroids.every(a => Number.isInteger(a) && a && Math.abs(a) <= 1000))
        throw Error("Use nonzero signed sizes up to 1000.");
    const show = playback(), stack = [];
    let i = 0;
    const frame = () => [
        ["Incoming", asteroids.slice(i, i + 5), ["brass"]],
        ["Stack " + stack.length, stack.slice(-5), stack.slice(-5).map(a => a > 0 ? "teal" : "indigo")],
        ["Top", [stack.at(-1) ?? "∅"], ["teal"]]
    ];
    while (i < asteroids.length) {
        const a = asteroids[i];
        show("APPROACH", a > 0 ? "Moving right. Push onto the stack." : "Moving left. Check for impact.", frame);
        if (a > 0) stack.push(a);
        else {
            while (stack.at(-1) > 0 && stack.at(-1) < -a) {
                const lost = stack.pop();
                show("IMPACT", a + " destroys " + lost + " and continues.", frame);
            }
            if (stack.at(-1) === -a) {
                stack.pop();
                show("TIE", "Equal sizes destroy both asteroids.", frame);
            } else if (stack.at(-1) > 0) {
                show("BLOCKED", stack.at(-1) + " destroys " + a + ".", frame);
            } else stack.push(a);
        }
        ++i;
    }
    return show("COMPLETE", stack.length + " survivors in original order", frame, stack);
}

export default {
    id: 735, title, stageOnly: true,
    subtitle: "Compare each left-moving asteroid with the rightmost survivor.",
    fields: [
        {"key":"asteroids","type":"array","label":"Signed sizes","placeholder":"5,10,-5"}
    ],
    presets: [
        {"name":"Blocked","input":{"asteroids":[5,10,-5]}},
        {"name":"Equal sizes","input":{"asteroids":[8,-8]}},
        {"name":"Chain reaction","input":{"asteroids":[-2,5,3,1,-6,4]}}
    ],
    randomInput() {
        return { asteroids: Array.from({ length: 8 }, () => (roll(2) ? 1 : -1) * (1 + roll(9))) };
    },
    code: `class Solution {
public:
    vector<int> asteroidCollision(vector<int>& asteroids) {
        vector<int> ret;
\x20\x20\x20\x20\x20\x20\x20\x20
        // scan from left to right
        for (int a : asteroids)
        {
            // if it is going toward right, good, we take it.
            if (a > 0)
            {
                ret.push_back(a);
            }
            // if it is going toward left, oops, prepare for impact
            else
            {
                // for those smaller asteroids that are going toward right,
                // they explode.
                while (ret.size() && ret.back() > 0 && ret.back() < -a)
                    ret.pop_back();
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                // if there is a asteroid going toward right which happens to have the same size,
                // they both explode.
                if (ret.size() && ret.back() > 0 && ret.back() == -a)
                {
                    ret.pop_back();
                }
                // if there is a asteroid going toward right that is bigger,
                // it will survive and the left going asteroid explode
                else if (ret.size() && ret.back() > 0)
                {
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                }
                // if there is no more right going asteroid, we accept the left going asteroid.
                else
                {
                    ret.push_back(a);
                }
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace
};
