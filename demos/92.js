import {
    PALETTE as P, TONES, FONT_MONO, svgEl, fitFontSize, drawPill, drawCard,
    drawArrowhead, createAtelierCanvas, drawAtelierHeader,
} from "../site/atelier_svg.js";

const W = 920;

function frame(activeLine, title, note, vars, state, badgeText, badgeTone = "brass") {
    return {
        activeLine, title, note, vars,
        views: [{
            type: "custom", frameless: true,
            render(host) {
                const H = state.height;
                const ariaLabel = [title, note, ...Object.entries(vars).map(([k, v]) => `${k} = ${v}`)].join(". ");
                const svg = createAtelierCanvas(W, H, ariaLabel);
                const badgeIcon = badgeTone === "emerald" ? "check" : badgeTone === "crimson" ? "cross" : "right";
                drawAtelierHeader(svg, { title: "", subtitle: "", badgeText, badgeTone, badgeIcon, width: W });

                function label(x, y, value, width, color = P.text, size = 16) {
                    const str = String(value);
                    const font = fitFontSize(str, width, size, 10);
                    svg.appendChild(svgEl("text", {
                        x, y, fill: color, "font-size": font, "font-family": FONT_MONO,
                        "font-weight": 600, "text-anchor": "middle", "dominant-baseline": "central",
                        ...(str.length * font * 0.64 > width ? { textLength: width, lengthAdjust: "spacingAndGlyphs" } : {}),
                    }, str));
                }

                function tile(x, y, w, h, value, tone = "neutral", size = 19) {
                    const ink = TONES[tone];
                    drawCard(svg, x - w / 2, y - h / 2, w, h, ink.border, 1.3, ink.fill, 6);
                    label(x, y, value, w - 6, ink.fg, size);
                }

                function pill(x, y, w, value, tone = "brass") {
                    drawPill(svg, x, y, w, 23, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: 12 });
                }

                function arc(x, y, end, bottom, bend, color = P.brassBright) {
                    const mid = [(x + end) / 2, (y + bottom) / 2 + bend];
                    svg.appendChild(svgEl("path", {
                        d: `M ${x} ${y} Q ${mid.join(" ")} ${end} ${bottom}`,
                        stroke: color, "stroke-width": 2, fill: "none",
                    }));
                    drawArrowhead(svg, mid, [end, bottom], color, 7, 4);
                }

                function metrics(y, entries) {
                    const stride = 864 / entries.length;
                    entries.forEach(([name, value, tone = "teal"], i) => {
                        const x = 28 + (i + 0.5) * stride;
                        drawCard(svg, x - stride / 2 + 4, y - 31, stride - 8, 62);
                        label(x, y - 13, name, stride - 24, P.textMuted, 12);
                        label(x, y + 11, value, stride - 24, TONES[tone].fg, 19);
                    });
                }

                paint(state, { svg, label, tile, pill, arc, metrics });
                drawCard(svg, 32, H - 91, 856, 73, TONES[badgeTone].border, 1.2);
                label(460, H - 68, title, 818, TONES[badgeTone].fg, 18);
                label(460, H - 41, note, 818, P.text, 15);
                host.appendChild(svg);
            },
        }],
    };
}

function paint({ values, links, left, right, pointers, changed, done }, { svg, label, tile, pill, arc, metrics }) {
    const dx = Math.min(101, 818 / (values.length + 2));
    const x = i => 460 + (i - (values.length + 1) / 2) * dx;
    drawCard(svg, 32, 58, 856, 202);
    [-1, ...values, "NULL"].forEach((value, i) => {
        const tone = i === changed ? "brass" : !i ? "indigo" : i >= left && i <= right ? "teal" : "neutral";
        tile(x(i), 151, dx - 18, 44, value, tone);
        if (!i) pill(x(i), 84, 63, "dummy", "indigo");
        const j = links[i];
        if (j != null) {
            if (j === i + 1 && i !== changed) arc(x(i) + dx / 2 - 9, 151, x(j) - dx / 2 + 8, 151, 0, P.textSubtle);
            else {
                const lower = i === left && j > right;
                const y = lower ? 175 : 127;
                arc(x(i), y, x(j), y, lower ? 88 : -78, i === changed ? P.brassBright : P.teal);
            }
        }
        const names = Object.keys(pointers).filter(k => pointers[k] === i);
        if (names.length) pill(x(i), 236, dx - 2, names.length > 1 ? names.map(k => ({ prevLeft: "PL", leftNode: "L", rightNode: "R", prev: "P", next: "N", curr: "C" })[k]).join("/") : names[0], tone === "neutral" ? "brass" : tone);
        else label(x(i), 236, "#" + i, dx, P.textMuted, 13);
    });
    metrics(302, Object.entries(pointers).map(([key, id]) => [key, id > values.length ? "NULL" : id ? "#" + id : "dummy"]));
    if (done) {
        drawCard(svg, 32, 345, 856, 62);
        let id = links[0];
        for (let j = 1; j <= values.length; j++, id = links[id])
            tile(x(j), 376, dx - 8, 38, values[id - 1], "emerald");
    }
}

function validateInput(input) {
    const values = input?.values;
    if (!Array.isArray(values) || values.length < 1 || values.length > 10) {
        throw new Error("values must contain 1 to 10 integers.");
    }
    if (!values.every((v) => Number.isInteger(v))) {
        throw new Error("values must contain only integers.");
    }
    const left = input?.left;
    const right = input?.right;
    if (!Number.isInteger(left) || !Number.isInteger(right)) {
        throw new Error("left and right must be integers.");
    }
    if (left < 1 || right > values.length || left > right) {
        throw new Error(`Must satisfy 1 <= left <= right <= ${values.length}.`);
    }
    return { values: [...values], left, right };
}

export default {
    stageOnly: true,
    id: "92",
    title: "Reverse Linked List II",
    subtitle:
        "Anchors `prevLeft`, `leftNode`, `rightNode`, and `afterRight` with a `dummy` sentinel, then reverses `[left, right]` in place using `prev`, `curr`, `next`.",
    presets: [
        { name: "Reverse [2, 4]", input: { values: [1, 2, 3, 4, 5], left: 2, right: 4 } },
        { name: "Reverse full list", input: { values: [1, 2, 3, 4, 5], left: 1, right: 5 } },
        { name: "Single node [1, 1]", input: { values: [5], left: 1, right: 1 } },
        { name: "Reverse prefix [1, 3]", input: { values: [10, 20, 30, 40], left: 1, right: 3 } },
    ],
    fields: [
        { key: "values", label: "List values", type: "array", placeholder: "1, 2, 3, 4, 5" },
        { key: "left", label: "left (1-indexed)", type: "number", min: 1, max: 10 },
        { key: "right", label: "right (1-indexed)", type: "number", min: 1, max: 10 },
    ],
    code: [
        "ListNode* reverseBetween(ListNode* head, int left, int right) {",
        "    ListNode *dummy = new ListNode(-1, head);",
        "    ListNode *leftNode = dummy, *rightNode = dummy;",
        "    ListNode *prevLeft = dummy, *afterRight = NULL;",
        "    int i = 0;",
        "    while (i < left) {",
        "        prevLeft = leftNode;",
        "        leftNode = leftNode->next;",
        "        rightNode = rightNode->next;",
        "        ++i;",
        "    }",
        "    while (i < right) {",
        "        rightNode = rightNode->next;",
        "        ++i;",
        "    }",
        "    afterRight = rightNode->next;",
        "    ListNode *prev = afterRight, *curr = leftNode, *next = NULL;",
        "    while (curr != afterRight) {",
        "        next = curr->next;",
        "        curr->next = prev;",
        "        prev = curr;",
        "        curr = next;",
        "    }",
        "    prevLeft->next = rightNode;",
        "    return dummy->next;",
        "}",
    ],
    trace(input) {
        const { values, left, right } = validateInput(input);
        const steps = [];

        // Keep physical positions fixed. The extra slot is the null terminator.
        const links = Array.from({ length: values.length + 1 }, (_, i) => i + 1);
        let leftNode = 0, rightNode = 0, prevLeft = 0, i = 0;
        function emit(line, title, note, badge, pointers, changed = -1, done = false) {
            steps.push(frame(line, title, note, { left, right, i, ...pointers },
                { values, left, right, pointers, links: [...links], changed, done, height: done ? 510 : 436 },
                badge, done ? "emerald" : "brass"));
        }
        const seek = () => ({ prevLeft, leftNode, rightNode });
        emit(4, "Anchor the search at dummy", "Node numbers stay fixed while the arrows show each next pointer.", "ANCHOR", seek());
        while (i < left) {
            prevLeft = leftNode;
            leftNode = links[leftNode];
            rightNode = links[rightNode];
            ++i;
            emit(9, "Advance both boundaries to #" + i, "Keep prevLeft one node behind leftNode.", "SEEK LEFT", seek());
        }
        while (i < right) {
            rightNode = links[rightNode];
            ++i;
            emit(13, "Extend rightNode to #" + i, "Hold the left boundary and its predecessor in place.", "SEEK RIGHT", seek());
        }
        const afterRight = links[rightNode];
        let prev = afterRight, curr = leftNode;
        emit(16, "Seed prev with afterRight", "The first reversed link will lead directly to the untouched suffix.", "STITCH TAIL", { prevLeft, curr, prev });
        while (curr !== afterRight) {
            const next = links[curr];
            links[curr] = prev;
            emit(19, "Redirect #" + curr + " to " + (prev > values.length ? "NULL" : "#" + prev),
                "Save next before replacing curr.next. Then advance prev to curr and curr to next.", "REVERSE", { prev, curr, next }, curr);
            prev = curr;
            curr = next;
        }
        links[prevLeft] = rightNode;
        emit(23, "Connect prevLeft to rightNode", "Follow dummy.next to read the new list in the lower row.", "RECONNECTED",
            { prevLeft, rightNode, afterRight }, prevLeft, true);
        const result = [];
        for (let node = links[0]; node <= values.length; node = links[node]) result.push(values[node - 1]);
        Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
