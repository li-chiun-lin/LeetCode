import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1206. Design Skiplist";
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

function node(val, right = null, down = null) {
    return { val, right, down };
}

export function trace({ ops }) {
    const show = playback(), result = [];
    let head = node(0), levels = 1;
    function rows(call, target, current) {
        const bands = [["Call", [call], ["brass"]]];
        let level = levels;
        for (let h = head; h; h = h.down, level--) {
            if (level > 6 && level !== levels && level !== current) continue;
            const values = [];
            let p = h.right;
            while (p && values.length < 8) {
                values.push(p.val);
                p = p.right;
            }
            if (p) values.push("…");
            bands.push(["L" + level + (level === current ? " →" : ""), values,
                values.map(v => v === target ? "brass" : level === current ? "teal" : "neutral")]);
        }
        bands.push([result.length > 6 ? "Last 6" : "Returns", result.slice(-6).map(String)]);
        return bands;
    }
    for (const raw of ops.split(";")) {
        const call = raw.trim();
        if (!call) continue;
        const match = /^(add|search|erase)\s*\(\s*(\d+)\s*\)$/.exec(call);
        if (!match) throw Error("Use add(v), search(v) or erase(v).");
        const op = match[1], x = Number(match[2]), points = [];
        let found = false, level = levels;
        for (let p = head; p; p = p.down, level--) {
            while (p.right && p.right.val < x) p = p.right;
            const hit = p.right?.val === x;
            show("SCAN", "Level " + level + " · next link " + (hit ? "matches" : "has no match"),
                () => rows(call, x, level));
            if (op === "add") points.push(p);
            else if (hit) {
                found = true;
                if (op === "search") break;
                p.right = p.right.right;
            }
        }
        if (op === "add") {
            let down = null, up = true;
            while (up && points.length) {
                const q = points.pop();
                q.right = node(x, q.right, down);
                down = q.right;
                up = roll(2) === 1;
                show("INSERT", up ? "Coin flip promotes the new node." : "Coin flip ends the tower.",
                    () => rows(call, x, levels - points.length));
            }
            if (up) {
                head = node(0, node(x, null, down), head);
                levels++;
            }
        }
        result.push(op === "add" ? null : found);
        show(op.toUpperCase(), call + " → " + result.at(-1), () => rows(call, x));
    }
    return show("COMPLETE", result.length + " operations processed.", () => rows("Finished"), result);
}

export default {
    id: 1206, title, stageOnly: true,
    subtitle: "Follow right and down links. Insert from the bottom up and erase one match per level.",
    fields: [
        {"key":"ops","type":"text","label":"Commands separated by semicolons","placeholder":"add(1); add(3); add(2); search(2); search(4)"}
    ],
    presets: [
        {"name":"Search","input":{"ops":"add(1); add(3); add(2); search(2); search(4)"}},
        {"name":"Duplicates","input":{"ops":"add(5); add(5); erase(5); search(5); erase(5); search(5)"}},
        {"name":"Empty list","input":{"ops":"erase(0); add(0); search(0); erase(0)"}}
    ],
    randomInput() {
        const x = roll(10);
        return { ops: `add(${x}); add(${roll(10)}); search(${x}); erase(${x}); search(${roll(10)})` };
    },
    code: `class Skiplist {
    struct node
    {
        node* right;
        node* down;
        int val;

        node(node* r, node* d, int v) : right(r), down(d), val(v) {}
    };

    node* head;

public:
    Skiplist() {
        head = new node(NULL, NULL, 0);
    }

    bool search(int target) {
        node* p = head;

        while (p)
        {
            while (p->right && p->right->val < target)
                p = p->right;

            if (p->right == NULL || p->right->val > target)
                p = p->down;
            else
                return true;
        }

        return false;
    }

    void add(int num) {
        vector<node*> insert_point;
        node* p = head;

        while (p)
        {
            while (p->right && p->right->val < num)
                p = p->right;

            insert_point.push_back(p);
            p = p->down;
        }

        node* next_down = NULL;
        bool insert_up = true;

        while (insert_up && insert_point.size())
        {
            node* q = insert_point.back();
            insert_point.pop_back();

            q->right = new node(q->right, next_down, num);
            next_down = q->right;

            insert_up = rand() % 2;
        }

        if (insert_up)
            head = new node(new node(NULL, next_down, num), head, 0);
    }

    bool erase(int num) {
        node* p = head;
        bool visited = false;

        while (p)
        {
            while (p->right && p->right->val < num)
                p = p->right;

            if (p->right == NULL || p->right->val > num)
                p = p->down;
            else
            {
                visited = true;
                node* q = p->right;
                p->right = p->right->right;
                p = p->down;

                delete q;
            }
        }

        return visited;
    }
};`.split("\n"),
    trace
};
