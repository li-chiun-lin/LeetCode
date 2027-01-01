import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1195. Fizz Buzz Multithreaded";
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
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = [], size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22))]) => {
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
    if (!Number.isInteger(n) || n < 1 || n > 20) throw Error("Choose n from 1 to 20.");
    const show = playback(), out = [];
    const workers = ["fizz", "buzz", "fizzbuzz", "number"];
    const checks = [
        i => i % 3 === 0 && i % 5 !== 0,
        i => i % 3 !== 0 && i % 5 === 0,
        i => i % 3 === 0 && i % 5 === 0,
        i => i % 3 !== 0 && i % 5 !== 0
    ];
    let i = 1;
    function rows(active) {
        const colors = workers.map((_, j) => j === active ? "brass" : "neutral");
        return [
            ["Counter", [i, "n = " + n], ["teal"]],
            ["Worker", workers, colors, 68],
            ["Lock", workers.map((_, j) => i > n ? "exit" : j === active ? "print" : "wait"), colors, 68],
            ["Output", out.slice(), out.map((_, j) => j === out.length - 1 ? "emerald" : "neutral"), 68]
        ];
    }
    while (i <= n) {
        const active = checks.findIndex(check => check(i));
        show("LOCK", workers[active] + " can print at i = " + i, () => rows(active));
        out.push(active === 3 ? String(i) : workers[active]);
        i++;
        show("NOTIFY ALL", "Advance the counter, unlock and wake all workers.", () => rows());
    }
    return show("COMPLETE", "The counter passed n. All workers exit.", () => rows(), out);
}

export default {
    id: 1195, title, stageOnly: true,
    subtitle: "Only the worker whose predicate matches the shared counter may print.",
    fields: [
        {"key":"n","type":"number","label":"Limit (1–20)","placeholder":"15"}
    ],
    presets: [
        {"name":"All workers","input":{"n":15}},
        {"name":"Numbers only","input":{"n":2}},
        {"name":"Full run","input":{"n":20}}
    ],
    randomInput() {
        return { n: 1 + roll(20) };
    },
    code: `class FizzBuzz {
private:
    int n;
    int i;
    mutex m;
    condition_variable v;

public:
    FizzBuzz(int n) {
        this->n = n;
        i = 1;
    }

    void run(function<bool(int)> check, function<void(int)> print)
    {
        while (true)
        {
            unique_lock<mutex> lock(m);
            v.wait(lock, [&]{ return i > n || check(i); });

            if (i > n)
                break;

            print(i ++);

            lock.unlock();
            v.notify_all();
        }
    }

    // printFizz() outputs "fizz".
    void fizz(function<void()> printFizz) {
        run([](int i) { return i % 3 == 0 && i % 5 != 0; },
            [&](int i) { printFizz(); });
    }

    // printBuzz() outputs "buzz".
    void buzz(function<void()> printBuzz) {
        run([](int i) { return i % 3 != 0 && i % 5 == 0; },
            [&](int i) { printBuzz(); });
    }

    // printFizzBuzz() outputs "fizzbuzz".
    void fizzbuzz(function<void()> printFizzBuzz) {
        run([](int i) { return i % 3 == 0 && i % 5 == 0; },
            [&](int i) { printFizzBuzz(); });
    }

    // printNumber(x) outputs "x", where x is an integer.
    void number(function<void(int)> printNumber) {
        run([](int i) { return i % 3 != 0 && i % 5 != 0; },
            printNumber);
    }
};`.split("\n"),
    trace
};
