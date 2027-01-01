import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1115. Print FooBar Alternately";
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

export function trace({ n }) {
    if (!Number.isInteger(n) || n < 1 || n > 10) throw Error("Use an integer from 1 to 10.");
    const show = playback(), output = [];
    let fooTurn = true;
    function rows() {
        const colors = fooTurn ? ["brass", "neutral"] : ["neutral", "brass"];
        return [
            ["Worker", ["foo", "bar"], colors],
            ["Guard", [String(fooTurn), String(!fooTurn)], colors],
            ["Printed", output, output.map(v => v === "foo" ? "teal" : "indigo")]
        ];
    }
    show("INITIALIZE", "foo_turn starts true. Only foo can proceed.", rows);
    while (output.length < 2 * n) {
        const worker = fooTurn ? "foo" : "bar";
        output.push(worker);
        show("PRINT", worker + " holds the mutex and prints.", rows);
        fooTurn = !fooTurn;
        show("NOTIFY ONE", "Set foo_turn to " + fooTurn + " and notify the other worker.", rows);
    }
    return show("COMPLETE", n + " pairs printed in order.", rows, output.join(""));
}

export default {
    id: 1115, title, stageOnly: true,
    subtitle: "Each worker waits under the mutex, prints once, flips foo_turn and notifies its partner.",
    fields: [
        {"key":"n","type":"number","label":"Pairs (1–10)","placeholder":"3"}
    ],
    presets: [
        {"name":"Three pairs","input":{"n":3}},
        {"name":"Single pair","input":{"n":1}},
        {"name":"Five pairs","input":{"n":5}}
    ],
    randomInput() {
        return { n: 1 + roll(10) };
    },
    code: `class FooBar {
private:
    int n;
    mutex mut;
    condition_variable var;
    bool foo_turn = true;

public:
    FooBar(int n) {
        this->n = n;
    }

    void foo(function<void()> printFoo) {
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; i++) {
            unique_lock<mutex> lock(mut);
            var.wait(lock, [this]{return foo_turn;});
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            printFoo();

            foo_turn = false;
            var.notify_one();
        }
    }

    void bar(function<void()> printBar) {
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; i++) {
            unique_lock<mutex> lock(mut);
            var.wait(lock, [this]{return !foo_turn;});

            printBar();

            foo_turn = true;
            var.notify_one();
        }
    }
};`.split("\n"),
    trace
};
