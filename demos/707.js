import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, TONES, FONT_MONO, drawArrowSegment } from "../site/atelier_svg.js";

const title = "707. Design Linked List";
const roll = n => Math.floor(Math.random() * n);

function playback(snapshot) {
    const steps = [];
    let truncated = false;
    return function show(phase, note, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const state = snapshot();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const mid = width / 2;
                const svg = createAtelierCanvas(width, 440, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 66, width - 32, 294);
                const pill = (x, y, w, value, tone = "neutral", h = 34) =>
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 15 : 17
                    });
                draw({ svg, width, mid, pill }, state);
                pill(mid, 400, width - 32, note, done ? "emerald" : "teal", 44);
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

function draw({ svg, width, mid, pill }, { cells, start, size, index, reply }) {
    pill(mid, 106, 320, "Size " + size + "  ·  iterator " + (index === size ? "end" : index), "indigo");
    const pitch = Math.min(136, (width - 46) / Math.max(1, cells.length));
    if (!size) pill(mid, 212, 180, "Empty list");
    cells.forEach((value, i) => {
        const x = mid + (i - (cells.length - 1) / 2) * pitch;
        const pos = i + start, tone = pos === index ? "brass" : "neutral";
        pill(x, 164, pitch - 26, pos, tone, 26);
        pill(x, 218, pitch - 26, value, tone, 46);
        if (i) {
            const cx = x - pitch / 2;
            drawArrowSegment(svg, [cx - 11, 212], [cx + 11, 212], TONES.teal.fg);
            drawArrowSegment(svg, [cx + 11, 224], [cx - 11, 224], TONES.indigo.fg);
        }
        if (pos === 0 || pos === size - 1)
            pill(x, 267, pitch - 12, size === 1 ? "Head / tail" : pos ? "Tail" : "Head", "teal", 28);
    });
    pill(mid, 320, 300, reply, "indigo");
}

function trace({ ops }) {
    const end = {}, result = [];
    end.next = end.prev = end;
    let size = 0, index = 0, it = end, reply = "Awaiting operation";
    const show = playback(() => {
        let node = it, start = index;
        while (start > 0 && (index - start < 2 || size - start < 5)) {
            node = node.prev;
            --start;
        }
        const cells = [];
        for (; node !== end && cells.length < 5; node = node.next) cells.push(node.value);
        return { cells, start, size, index, reply };
    });
    function insert(value) {
        const node = { value, prev: it.prev, next: it };
        it.prev.next = node;
        it.prev = node;
        it = node;
        ++size;
    }
    show("CREATE", "Start with an empty list.");
    for (const op of ops.split(";").map(s => s.trim()).filter(Boolean)) {
        const match = /^(get|addAtHead|addAtTail|addAtIndex|deleteAtIndex)\(\s*(\d+)\s*(?:,\s*(\d+)\s*)?\)$/.exec(op);
        if (!match || (match[1] === "addAtIndex") !== !!match[3]) throw Error("Check operation syntax.");
        const name = match[1], arg = Number(match[2]);
        let answer = null;
        it = end.next;
        index = 0;
        if (name === "addAtHead") insert(arg);
        else if (name === "addAtTail" || (name === "addAtIndex" && arg === size)) {
            it = end;
            index = size;
            insert(name === "addAtTail" ? arg : Number(match[3]));
        } else {
            let remaining = arg;
            reply = "Target index " + arg;
            while (it !== end && --remaining >= 0) {
                show("ADVANCE", "Follow next from index " + index);
                it = it.next;
                ++index;
            }
            if (name === "get") answer = remaining < 0 ? it.value : -1;
            else if (remaining < 0) {
                show("LOCATE", "Iterator reached index " + index);
                if (name === "addAtIndex") insert(Number(match[3]));
                else {
                    it.prev.next = it.next;
                    it.next.prev = it.prev;
                    it = it.next;
                    --size;
                }
            }
        }
        result.push(answer);
        reply = "Return " + answer;
        show(name, op.replace(/\s/g, "") + " → " + answer);
    }
    return show("COMPLETE", result.length + " operations processed.", result);
}

export default {
    id: 707, title, stageOnly: true,
    subtitle: "Walk from the head to an index, then read, insert before the iterator, or unlink its node.",
    fields: [
        {"key":"ops","type":"text","label":"Operations separated by semicolons","placeholder":"addAtHead(1); addAtTail(3); addAtIndex(1,2); get(1); deleteAtIndex(1); get(1)"}
    ],
    presets: [
        {"name":"Middle node","input":{"ops":"addAtHead(1); addAtTail(3); addAtIndex(1,2); get(1); deleteAtIndex(1); get(1)"}},
        {"name":"Append by index","input":{"ops":"addAtIndex(0,4); addAtIndex(1,5); get(1)"}},
        {"name":"Out of range","input":{"ops":"get(0); addAtTail(8); addAtIndex(2,5); deleteAtIndex(1); get(0)"}}
    ],
    randomInput() {
        const a = roll(20), b = roll(20);
        return { ops: `addAtHead(${a}); addAtTail(${b}); addAtIndex(1,${roll(20)}); get(1); deleteAtIndex(${roll(3)}); get(1)` };
    },
    code: `class MyLinkedList {
    list<int> head;
\x20\x20\x20\x20
public:
    MyLinkedList() {
\x20\x20\x20\x20\x20\x20\x20\x20
    }
\x20\x20\x20\x20
    int get(int index) {
        std::list<int>::iterator it = head.begin();
\x20\x20\x20\x20\x20\x20\x20\x20
        while (it != head.end() && -- index >= 0)
            ++ it;
\x20\x20\x20\x20\x20\x20\x20\x20
        return index < 0 ? *it : -1;
    }
\x20\x20\x20\x20
    void addAtHead(int val) {
        head.push_front(val);
    }
\x20\x20\x20\x20
    void addAtTail(int val) {
        head.push_back(val);
    }
\x20\x20\x20\x20
    void addAtIndex(int index, int val) {
        if (index == head.size())
        {
            addAtTail(val);
            return ;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        std::list<int>::iterator it = head.begin();
\x20\x20\x20\x20\x20\x20\x20\x20
        while (it != head.end() && -- index >= 0)
            ++ it;
\x20\x20\x20\x20\x20\x20\x20\x20
        if (index < 0)
            head.insert(it, val);
    }
\x20\x20\x20\x20
    void deleteAtIndex(int index) {
        std::list<int>::iterator it = head.begin();
\x20\x20\x20\x20\x20\x20\x20\x20
        while (it != head.end() && -- index >= 0)
            ++ it;
\x20\x20\x20\x20\x20\x20\x20\x20
        if (index < 0)
            head.erase(it);
    }
};`.split("\n"),
    trace
};
