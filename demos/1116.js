import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1116. Print Zero Even Odd";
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
    const permits = [1, 0, 0], names = ["zero", "odd", "even"];
    function rows() {
        const colors = permits.map(p => p ? "brass" : "neutral");
        return [
            ["Worker", names, colors],
            ["Permits", permits, colors],
            ["Printed", output, output.map(v => v ? "teal" : "indigo")]
        ];
    }
    function print(worker, value, next) {
        --permits[worker];
        output.push(value);
        show("WAIT & PRINT", names[worker] + " takes a permit and prints " + value + ".", rows);
        ++permits[next];
        show("POST", "Post to " + names[next] + ".", rows);
    }
    show("INITIALIZE", "Only zero starts with a permit.", rows);
    for (let i = 1; i <= n; ++i) {
        const worker = i % 2 ? 1 : 2;
        print(0, 0, worker);
        print(worker, i, 0);
    }
    return show("COMPLETE", "Printed " + output.length + " numbers.", rows, output.join(""));
}

export default {
    id: 1116, title, stageOnly: true,
    subtitle: "Zero passes a permit to odd or even. Each number worker returns its permit to zero.",
    fields: [
        {"key":"n","type":"number","label":"Last number (1–10)","placeholder":"5"}
    ],
    presets: [
        {"name":"Mixed parity","input":{"n":5}},
        {"name":"One number","input":{"n":1}},
        {"name":"Two digits","input":{"n":10}}
    ],
    randomInput() {
        return { n: 1 + roll(10) };
    },
    code: `class ZeroEvenOdd {
private:
    int n;
    sem_t sem_z, sem_e, sem_o;

public:
    ZeroEvenOdd(int n) {
        this->n = n;
        sem_init(&sem_z, 0, 1);
        sem_init(&sem_e, 0, 0);
        sem_init(&sem_o, 0, 0);
    }

    // printNumber(x) outputs "x", where x is an integer.
    void zero(function<void(int)> printNumber) {
        for (int i = 1; i <= n; ++i)
        {
            sem_wait(&sem_z);

            printNumber(0);

            if (i % 2)
                sem_post(&sem_o);
            else
                sem_post(&sem_e);
        }
    }

    void even(function<void(int)> printNumber) {
        for (int i = 2; i <= n; i += 2)
        {
            sem_wait(&sem_e);
            printNumber(i);
            sem_post(&sem_z);
        }
    }

    void odd(function<void(int)> printNumber) {
        for (int i = 1; i <= n; i += 2)
        {
            sem_wait(&sem_o);
            printNumber(i);
            sem_post(&sem_z);
        }
    }
};`.split("\n"),
    trace
};
