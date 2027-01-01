import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, TONES, FONT_MONO, svgEl } from "../site/atelier_svg.js";

const title = "622. Design Circular Queue";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(phase, note, snapshot) {
        if (steps.length >= 100 && phase !== "COMPLETE") {
            truncated = true;
            return;
        }
        const state = snapshot();
        steps.push({ title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const w = mobile ? 420 : 920;
                const svg = createAtelierCanvas(w, 490, note);
                drawAtelierHeader(svg, { title, width: w, badgeText: phase,
                    badgeTone: phase === "COMPLETE" ? "emerald" : "brass" });
                function pill(x, y, width, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, width, h, String(value), {
                        ...TONES[tone], fontSize: mobile ? 15 : 17, fontFamily: FONT_MONO
                    });
                }
                drawCard(svg, 16, 65, w - 32, 490 - 143);
                draw({ svg, w, pill }, state);
                pill(w / 2, 490 - 41, w - 32, note, "teal", 44);
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }] });
    }
    function finish(result, note, snapshot) {
        show("COMPLETE", note, snapshot);
        Object.assign(steps.at(-1), { result, computationComplete: true });
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
    return { show, finish };
}

function draw({ svg, w, pill }, { ring, cells, front, rear, count, k, output }) {
    const mid = w / 2;
    if (ring) {
        svg.appendChild(svgEl("circle", { cx: mid, cy: 221, r: 118,
            fill: "none", stroke: TONES.indigo.border, "stroke-width": 3 }));
        cells.forEach(({ index, value }, i) => {
            const angle = 2 * Math.PI * i / cells.length;
            const x = mid + 118 * Math.sin(angle), y = 221 - 118 * Math.cos(angle);
            pill(x, y, 70, index + "·" + value, index === front ? "brass" : index === rear ? "teal" : "neutral");
        });
        pill(mid, 198, 146, "Front " + front, "brass");
        pill(mid, 244, 146, "Next " + rear, "teal");
        if (k + 1 > cells.length) pill(mid, 288, 112, "8 shown");
    } else {
        pill(mid, 134, 230, count > cells.length ? "First 8 items" : "Front → Back", "indigo");
        const pitch = Math.min(100, (w - 54) / cells.length);
        cells.forEach(({ value }, i) => pill(mid + (i - (cells.length - 1) / 2) * pitch,
            218, pitch - 5, value, i === 0 ? "brass" : i === count - 1 ? "teal" : "neutral", 56));
    }
    pill(mid, 389, w - 68, "Size " + count + " / " + k + "   ·   " + output, "indigo");
}

function trace({ k, ops }, ring) {
    if (!Number.isInteger(k) || k < 1) throw Error("Capacity must be positive.");
    const { show, finish } = playback();
    const size = k + 1;
    const queue = ring ? Array(size).fill(0) : [];
    const result = [];
    let front = 0, rear = 0;
    const empty = () => ring ? front === rear : !queue.length;
    const full = () => ring ? (rear + 1) % size === front : queue.length === k;
    function snapshot() {
        const count = ring ? (rear - front + size) % size : queue.length;
        const cells = Array.from({ length: Math.min(8, ring ? size : k) }, (_, i) => {
            const index = ring && size > 8 ? (front + i) % size : i;
            const occupied = ring ? (index - front + size) % size < count : i < count;
            return { index, value: occupied ? queue[index] : "·" };
        });
        return { ring, cells, front, rear, count, k, output: result.slice(-3).join(" ") };
    }
    show("CREATE", ring ? "Reserve one extra slot." : "Set the capacity to " + k + ".", snapshot);
    for (const op of ops.split(";").map(s => s.trim()).filter(Boolean)) {
        const match = /^(enQueue|deQueue|Front|Rear|isEmpty|isFull)\(\s*(-?\d+)?\s*\)$/.exec(op);
        if (!match || (match[1] === "enQueue") !== !!match[2]) throw Error("Check operation syntax.");
        const [, name, arg] = match;
        let answer;
        switch (name) {
            case "enQueue":
                answer = !full();
                if (answer && ring) {
                    queue[rear] = Number(arg);
                    rear = (rear + 1) % size;
                } else if (answer) queue.push(Number(arg));
                break;
            case "deQueue":
                answer = !empty();
                if (answer && ring) front = (front + 1) % size;
                else if (answer) queue.shift();
                break;
            case "Front": answer = empty() ? -1 : queue[front]; break;
            case "Rear": answer = empty() ? -1 : ring ? queue[(rear + size - 1) % size] : queue.at(-1); break;
            case "isEmpty": answer = empty(); break;
            case "isFull": answer = full(); break;
        }
        result.push(answer);
        show(name, op + " → " + answer, snapshot);
    }
    return finish(result, result.length + " operations processed.", snapshot);
}

export default {
    id: 622, title, stageOnly: true,
    subtitle: "Compare a capacity-limited queue with a circular array that reserves one slot.",
    fields: [
        {"key":"k","type":"number","label":"Capacity","placeholder":"2"},
        {"key":"ops","type":"text","label":"Operations separated by ;","placeholder":"enQueue(1); enQueue(2); Rear(); isFull(); deQueue(); enQueue(3); Rear(); Front()"}
    ],
    presets: [
        {"name":"Wrap around","input":{"k":2,"ops":"enQueue(1); enQueue(2); Rear(); isFull(); deQueue(); enQueue(3); Rear(); Front()"}},
        {"name":"Capacity one","input":{"k":1,"ops":"enQueue(7); enQueue(8); Front(); deQueue(); isEmpty()"}},
        {"name":"Underflow","input":{"k":3,"ops":"Front(); Rear(); deQueue(); isEmpty()"}}
    ],
    randomInput() {
        const choices = ["deQueue()", "Rear()", "Front()", "isEmpty()", "isFull()"];
        return { k: 1 + roll(5), ops: Array.from({ length: 12 }, () =>
            roll(3) ? "enQueue(" + roll(100) + ")" : choices[roll(5)]).join("; ") };
    },
    approaches: [{
        name: "C++ · Bounded FIFO",
        subtitle: "Push and pop a queue with a fixed capacity.",
        code: `class MyCircularQueue {
    queue<int> que;
    int size;
public:
    MyCircularQueue(int k) {
        size = k;
    }
\x20\x20\x20\x20
    bool enQueue(int value) {
        if (que.size() == size)
            return false;
\x20\x20\x20\x20\x20\x20\x20\x20
        que.push(value);
        return true;
    }
\x20\x20\x20\x20
    bool deQueue() {
        if (que.empty())
            return false;
\x20\x20\x20\x20\x20\x20\x20\x20
        que.pop();
        return true;
    }
\x20\x20\x20\x20
    int Front() {
        if (que.empty())
            return -1;
        return que.front();
    }
\x20\x20\x20\x20
    int Rear() {
        if (que.empty())
            return -1;
        return que.back();
    }
\x20\x20\x20\x20
    bool isEmpty() {
        return que.empty();
    }
\x20\x20\x20\x20
    bool isFull() {
        return que.size() == size;
    }
};`.split("\n"),
        trace: input => trace(input, false)
    }, {
        name: "C · Circular array",
        subtitle: "Keep one spare slot to distinguish full from empty.",
        code: `typedef struct {
    int size;
    int front;
    int rear;
    int *queue;
} MyCircularQueue;


MyCircularQueue* myCircularQueueCreate(int k) {
    MyCircularQueue* this = calloc(1, sizeof(MyCircularQueue));
    this->size = k + 1;
    this->queue = calloc(this->size, sizeof(int));
\x20\x20\x20\x20
    return this;
}

bool myCircularQueueIsEmpty(MyCircularQueue* obj) {
    return obj->front == obj->rear;
}

bool myCircularQueueIsFull(MyCircularQueue* obj) {
    return (obj->rear + 1) % obj->size == obj->front;
}

bool myCircularQueueEnQueue(MyCircularQueue* obj, int value) {
    if (myCircularQueueIsFull(obj))
        return false;
\x20\x20\x20\x20
    obj->queue[obj->rear] = value;
    obj->rear = (obj->rear + 1) % obj->size;
\x20\x20\x20\x20
    return true;
}

bool myCircularQueueDeQueue(MyCircularQueue* obj) {
    if (myCircularQueueIsEmpty(obj))
        return false;
\x20\x20\x20\x20
    obj->front = (obj->front + 1) % obj->size;
\x20\x20\x20\x20
    return true;
}

int myCircularQueueFront(MyCircularQueue* obj) {
    return myCircularQueueIsEmpty(obj) ? -1 : obj->queue[obj->front];
}

int myCircularQueueRear(MyCircularQueue* obj) {
    return myCircularQueueIsEmpty(obj) ? -1 : obj->queue[(obj->rear + obj->size - 1) % obj->size];
}

void myCircularQueueFree(MyCircularQueue* obj) {
    free(obj->queue);
    free(obj);
}`.split("\n"),
        trace: input => trace(input, true)
    }]
};
