import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1117. Building H2O";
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
                    const size = Math.max(38, ...cells.map(v => String(v).length * 10 + 22));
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

export function trace({ water }) {
    if (!/^[HO]{3,18}$/.test(water) || water.split("O").length - 1 !== water.length / 3)
        throw Error("Use two H per O for one to six molecules.");
    const show = playback(), waiting = { H: 0, O: 0 };
    let pairing = false, left = { H: 2, O: 1 }, output = "", i = 0;
    function rows() {
        return [
            ["Arrivals", [...water], [...water].map((_, j) => j === i ? "brass" : j < i ? "teal" : "neutral")],
            ["Waiting", ["H × " + waiting.H, "O × " + waiting.O], ["teal", "indigo"]],
            ["Slots", ["H × " + left.H, "O × " + left.O], pairing ? ["brass", "brass"] : []],
            ["Bonds", output.match(/.{1,3}/g) ?? [], Array(Math.floor(output.length / 3)).fill("emerald")]
        ];
    }
    for (; i < water.length; ++i) {
        let atom = water[i];
        ++waiting[atom];
        show("ARRIVE", atom + " joins the queue and checks the barrier.", rows);
        if (waiting.H < 2 || waiting.O < 1) continue;
        // The last arrival starts the group. Schedule notified hydrogen first.
        do {
            pairing = true;
            --left[atom];
            --waiting[atom];
            if (!left.H && !left.O) {
                left = { H: 2, O: 1 };
                pairing = false;
            }
            output += atom;
            show(pairing ? "RELEASE" : "RESET", "Release " + atom +
                (pairing ? " and wake eligible partners." : " to finish the molecule."), rows);
            atom = left.H ? "H" : "O";
        } while (pairing);
    }
    return show("COMPLETE", output.length / 3 + " water groups bonded.", rows, output);
}

export default {
    id: 1117, title, stageOnly: true,
    subtitle: "Wait for two hydrogen threads and one oxygen thread. Reset the barrier after all three releases.",
    fields: [
        {"key":"water","type":"text","label":"Thread arrivals (H and O)","placeholder":"OHH"}
    ],
    presets: [
        {"name":"Oxygen first","input":{"water":"OHH"}},
        {"name":"Hydrogen queue","input":{"water":"HHHHOO"}},
        {"name":"Mixed arrivals","input":{"water":"HOHOOHHHH"}}
    ],
    randomInput() {
        const atoms = [..."HHO".repeat(1 + roll(6))];
        for (let i = atoms.length - 1; i > 0; --i) {
            const j = roll(i + 1);
            [atoms[i], atoms[j]] = [atoms[j], atoms[i]];
        }
        return { water: atoms.join("") };
    },
    code: `class H2O {
    int h, left_h;
    int o, left_o;
    mutex m;
    condition_variable var_h, var_o;
    bool pairing;

    void reset()
    {
        left_h = 2;
        left_o = 1;
        pairing = false;
    }

public:
    H2O() {
        h = 0;
        o = 0;
        reset();
    }

    void hydrogen(function<void()> releaseHydrogen) {
        unique_lock<mutex> lock(m);
        ++ h;
        var_h.wait(lock, [&]()
        {
            return pairing ? left_h > 0 : (o >= 1 && h >= 2);
        });

        pairing = true;
        -- left_h;
        -- h;

        if (left_h)
            var_h.notify_one();

        if (left_o)
            var_o.notify_one();

        if (left_h == 0 && left_o == 0)
            reset();

        // releaseHydrogen() outputs "H". Do not change or remove this line.
        releaseHydrogen();
    }

    void oxygen(function<void()> releaseOxygen) {
        unique_lock<mutex> lock(m);
        ++ o;
        var_o.wait(lock, [&]()
        {
            return pairing ? left_o > 0 : (h >= 2 && o >= 1);
        });

        pairing = true;
        -- left_o;
        -- o;

        if (left_h == 1)
            var_h.notify_one();
        else if (left_h == 2)
            var_h.notify_all();

        if (left_h == 0 && left_o == 0)
            reset();
        // releaseOxygen() outputs "O". Do not change or remove this line.
        releaseOxygen();
    }
};`.split("\n"),
    trace
};
