import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1352. Product of the Last K Numbers";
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
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22));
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

function trace({ ops }) {
    const show = playback(), result = [];
    let products = [1], size = 0, divisor = -1, call = "";
    function build() {
        const first = Math.max(0, products.length - 8);
        const tail = products.slice(first);
        return [
            ["Call", [call], ["indigo"]],
            [first ? "Last 8" : "Prefixes", tail, tail.map((_, i) => first + i === divisor ? "brass"
                : i === tail.length - 1 ? "teal" : "neutral")],
            [result.length > 8 ? "Last 8" : "Returns", result.slice(-8).map(v => v ?? "null")]
        ];
    }
    for (const raw of ops.split(";")) {
        if (!raw.trim()) continue;
        call = raw.trim();
        const match = /^(add|getProduct)\(\s*(\d+)\s*\)$/.exec(call);
        if (!match) throw Error("Use add(v) or getProduct(k).");
        const v = Number(match[2]);
        divisor = -1;
        if (match[1] === "add") {
            if (v > 100) throw Error("Add a value from 0 to 100.");
            size++;
            if (v === 0) products = [1];
            else products.push(products.at(-1) * v);
            result.push(null);
            show(v ? "APPEND" : "RESET", v ? "Multiply the last prefix by " + v + "." : "Zero resets the prefixes to [1].", build);
        } else {
            if (v < 1 || v > size) throw Error("Choose k between 1 and the number of additions.");
            divisor = products.length - 1 - v;
            const value = v < products.length ? products.at(-1) / products[divisor] : 0;
            result.push(value);
            show("PRODUCT", divisor < 0 ? "The suffix contains a zero." :
                products.at(-1) + " ÷ " + products[divisor] + " = " + value, build);
        }
    }
    return show("COMPLETE", result.length + " operations processed.", build, result);
}

export default {
    id: 1352, title, stageOnly: true,
    subtitle: "Store prefix products since the last zero. Divide two prefixes for each suffix query.",
    fields: [
        {"key":"ops","type":"text","label":"Commands separated by semicolons","placeholder":"add(3); add(0); add(2); add(5); add(4); getProduct(2); getProduct(4)"}
    ],
    presets: [
        {"name":"Across zero","input":{"ops":"add(3); add(0); add(2); add(5); add(4); getProduct(2); getProduct(4)"}},
        {"name":"Whole stream","input":{"ops":"add(3); add(7); getProduct(2)"}},
        {"name":"Reset","input":{"ops":"add(0); getProduct(1); add(8); getProduct(1)"}}
    ],
    randomInput() {
        const calls = Array.from({ length: 6 }, () => "add(" + roll(6) + ")");
        return { ops: [...calls, "getProduct(" + (1 + roll(6)) + ")", "getProduct(2)"].join("; ") };
    },
    code: `class ProductOfNumbers {
    vector<int> products; // Stores prefix products

public:
    // Constructor initializes the products list with 1
    // to handle multiplication identity
    ProductOfNumbers() : products{1} {}

    // Adds a new number to the sequence
    void add(int num)
    {
        if (num == 0)
        {
            // If zero is added, reset the product list to only contain 1
            // This effectively clears all previous values because
            // any product involving zero becomes zero.
            products = {1};
        }
        else
        {
            // Store the cumulative product of elements in the list
            // The last element in \`products\` always holds the total product
            // up to that point.
            products.push_back(products.back() * num);
        }
    }

    // Returns the product of the last k elements
    int getProduct(int k)
    {
        // If there are fewer than k elements (meaning a zero was encountered), return 0
        return k < products.size() ? products.back() / products[products.size() - 1 - k] : 0;
    }
};`.split("\n"),
    trace
};
