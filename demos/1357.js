import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1357. Apply Discount Every n Orders";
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
        const [metric, ...rows] = structuredClone(build());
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
                pill(110, 33, 184, metric, "indigo", 28);
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const limit = Math.floor((w - 16) / 5.3);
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

export function trace({ n, discount, products, prices, bills }) {
    const orders = typeof bills === "string" ? JSON.parse(bills) : bills;
    const positive = x => Number.isInteger(x) && x > 0;
    if (!positive(n) || !Number.isInteger(discount) || discount < 0 || discount > 100 ||
        products.length !== prices.length || !products.every(positive) || !prices.every(positive) ||
        !Array.isArray(orders)) throw Error("Check the interval, discount and catalog.");
    const show = playback(), catalog = new Map(), result = [];
    products.forEach((id, i) => catalog.set(id, prices[i]));
    let c = 0, sum = 0, line = "", customer = 0;
    const build = () => ["Customer " + customer,
        ["Cycle", [c + " / " + n, discount + "% off"], ["brass", "indigo"]],
        ["Item", line ? [line] : [], ["teal"]],
        ["Total", [sum.toFixed(2)], ["brass"]],
        ["Last six", result.slice(-6).map(v => v.toFixed(2)), result.slice(-6).map(() => "emerald")]
    ];
    for (const [product, amount] of orders) {
        if (!Array.isArray(product) || !Array.isArray(amount) || product.length !== amount.length ||
            !product.every(id => catalog.has(id)) || !amount.every(positive))
            throw Error("Match each catalog ID with a positive amount.");
        customer++;
        sum = 0;
        for (let i = 0; i < product.length; i++) {
            const price = catalog.get(product[i]);
            sum += price * amount[i];
            line = "#" + product[i] + " · " + price + " × " + amount[i];
            show("SCAN", "Add unit price times quantity.", build);
        }
        const sale = ++c === n;
        if (sale) {
            c = 0;
            sum *= (100 - discount) / 100;
        }
        result.push(sum);
        show(sale ? "DISCOUNT" : "CHECKOUT", sale ? "Apply the discount and reset the counter."
            : "Charge the full subtotal.", build);
    }
    return show("COMPLETE", result.length + " bills processed.", build, result);
}

export default {
    id: 1357, title, stageOnly: true,
    subtitle: "Look up each price and reset the customer counter whenever a discount applies.",
    fields: [
        {key: "n", type: "number", label: "Discount interval"},
        {key: "discount", type: "number", label: "Discount (%)"},
        {key: "products", type: "array", label: "Product IDs"},
        {key: "prices", type: "array", label: "Unit prices"},
        {key: "bills", type: "text", label: "Bills [[product IDs], [amounts]] (JSON)"}
    ],
    presets: [
        {name: "Every second", input: {n: 2, discount: 25, products: [1,2], prices: [10,7], bills: "[[[1],[2]],[[1,2],[1,3]],[[2],[2]]]"}},
        {name: "Every bill", input: {n: 1, discount: 15, products: [5], prices: [9], bills: "[[[5],[1]],[[5],[3]]]"}},
        {name: "Two cycles", input: {n: 2, discount: 50, products: [3,8], prices: [5,12], bills: "[[[8],[1]],[[3],[1]],[[3],[2]],[[8],[3]]]"}}
    ],
    randomInput() {
        const bills = Array.from({ length: 5 }, () => [[1, 2], [1 + roll(4), 1 + roll(4)]]);
        return { n: 1 + roll(4), discount: 5 + roll(45), products: [1, 2],
            prices: [1 + roll(20), 1 + roll(20)], bills: JSON.stringify(bills) };
    },
    code: `class Cashier {
    int n;
    int c;
    int d;
    map<int, int> p;

public:
    Cashier(int n, int discount, vector<int>& products, vector<int>& prices) {
        this->n = n;
        this->c = 0;
        this->d = discount;

        for (int i = 0; i < size(products); ++i)
            p[products[i]] = prices[i];
    }

    double getBill(vector<int> product, vector<int> amount) {
        double sum = 0;

        for (int i = 0; i < size(product); ++i)
            sum += p[product[i]] * amount[i];

        if (++ c == n)
        {
            c = 0;
            sum *= (100 - d) / 100.0;
        }

        return sum;
    }
};`.split("\n"),
    trace
};
