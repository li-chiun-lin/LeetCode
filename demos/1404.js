import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1404. Number of Steps to Reduce a Number in Binary Representation to One";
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
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 26));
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

function trace({ s }) {
    if (!/^1[01]*$/.test(s)) throw Error("Enter binary digits starting with 1.");
    const show = playback(), bits = [...s].reverse().map(Number);
    let i = 0, j = -1, carry = 0, count = 0;
    const build = () => [
        ["Low first", bits, bits.map((_, k) => k === j ? "brass" : k === i ? "teal" : k < i ? "neutral" : "indigo")],
        ["Index i", [i], ["teal"]],
        ["Carry", [carry], ["brass"]],
        ["Steps", [count], ["emerald"]]
    ];
    show("REVERSE", "The lowest bit is now on the left.", build);
    while (i < bits.length - 1) {
        const odd = bits[i];
        if (odd) {
            carry = 1;
            for (j = i + 1; j < bits.length && carry; j++) {
                const d = bits[j] + carry;
                carry = Math.floor(d / 2);
                bits[j] = d % 2;
                show("CARRY", "Write " + bits[j] + " at index " + j + ". Carry " + carry + ".", build);
            }
            if (carry) {
                bits.push(1);
                carry = 0;
                show("EXTEND", "Append a new high bit.", build);
            }
            j = -1;
            count += 2;
        } else count++;
        i++;
        show(odd ? "ODD" : "EVEN", odd ? "Add one and divide by two. +2 steps." : "Divide by two. +1 step.", build);
    }
    return show("COMPLETE", "Only the high bit remains. Steps = " + count, build, count);
}

export default {
    id: 1404, title, stageOnly: true,
    subtitle: "Read reversed bits from left to right and propagate each carry.",
    fields: [
        {"key":"s","type":"text","label":"Binary string","placeholder":"1101"}
    ],
    presets: [
        {"name":"Mixed bits","input":{"s":"1101"}},
        {"name":"Overflow","input":{"s":"1111"}},
        {"name":"Already one","input":{"s":"1"}},
        {"name":"Even only","input":{"s":"1000"}}
    ],
    randomInput() {
        return { s: (1 + roll(255)).toString(2) };
    },
    code: `class Solution {
public:
    int numSteps(string s) {
        int cnt = 0;

        // revers it so that we can handle the carry easier.
        reverse(begin(s), end(s));

        int i = 0;

        while (i < s.size() - 1)
        {
            // is even? good, use rule 1.
            if (s[i] == '0')
            {
                ++ cnt;
            }
            // is odd? a little more complicated task must be done.
            else
            {
                // add one
                int c = 1;

                // pass on the carry
                for (int j = i + 1; j < s.size() && c; ++j)
                {
                    // this three lines are kind of ugly...
                    int d = s[j] - '0' + c;
                    c = d / 2;
                    s[j] = (d % 2) + '0';
                }

                // the ultimate unhandled carry
                if (c)
                    s.push_back('1');

                // count 2 because we performed rule 1 and rule 2
                cnt += 2;
            }

            ++ i;
        }

        return cnt;
    }
};`.split("\n"),
    trace
};
