import {
    PALETTE as P, TONES, FONT_MONO, svgEl, fitFontSize, drawPill, drawCard,
    drawArrowhead, createAtelierCanvas, drawAtelierHeader,
} from "../site/atelier_svg.js";

const W = 920;

function frame(title, note, vars, state, badgeText, badgeTone = "brass") {
    return {
        title, note, vars,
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

function paint({ list, links, curr, prev, split, order, k, done }, { svg, label, tile, pill, arc, metrics }) {
    const n = list.length, dx = Math.min(115, 820 / Math.max(n, 1));
    const x = j => 460 + (j - (n - 1) / 2) * dx;
    const w = dx - 16;
    drawCard(svg, 32, 58, 856, 227);
    if (!n) label(460, 166, "head → NULL", 410, P.textMuted);
    list.forEach((v, i) => {
        const tone = i === curr ? "brass" : i === split ? "indigo" : i === prev ? "teal" : "neutral";
        tile(x(i), 161, w, 48, v, tone);
        label(x(i), 198, `#${i}`, dx - 2, P.textMuted, 12);
        if (i === curr || i === split || i === prev) pill(x(i), 226, 48, i === curr ? "curr" : i === split ? "cut" : "prev", tone);
        const j = links[i];
        if (j < 0) label(x(i), 258, "NULL", dx - 3, P.textMuted, 12);
        else if (Math.abs(j - i) === 1) {
            const d = Math.sign(j - i) * (w / 2 + 1);
            arc(x(i) + d, 161, x(j) - d, 161, 0, j < i ? P.tealBright : P.brassBright);
        } else {
            arc(x(i), 135, x(j), 135, -110, P.emerald);
        }
    });
    if (order.length) {
        label(460, 308, "Traversal from head", 350, P.tealBright, 14);
        order.forEach((id, j) => {
            tile(x(j), 351, w, 41, list[id], done ? "emerald" : "teal");
            if (j) arc(x(j - 1) + w / 2 + 1, 351, x(j) - w / 2 - 1, 351, 0, P.tealBright);
            label(x(j), 390, `#${id}`, dx - 3, P.textMuted, 12);
        });
    }
    metrics(order.length ? 445 : 328, [["length", n], ["k", k, "brass"], ["split node", split < 0 ? "–" : `#${split}`, "indigo"]]);
}

export default {
    stageOnly: true,
    id: 61,
    title: "61. Rotate List — Three-Reversal Trace",
    subtitle:
        "Counts `length`, reduces `k %= length`, reverses the whole list, splits at `splitNode`, and reverses both halves in $O(n)$ time and $O(1)$ space.",
    presets: [
        { name: "Example 1", input: { list: [1, 2, 3, 4, 5], k: 2 } },
        { name: "Example 2 (k > n)", input: { list: [0, 1, 2], k: 4 } },
        { name: "Full Cycle", input: { list: [1, 2, 3], k: 3 } },
        { name: "Single Node", input: { list: [7], k: 5 } },
        { name: "Empty List", input: { list: [], k: 2 } },
    ],
    fields: [
        {
            key: "list",
            label: "list nodes (comma-separated integers)",
            type: "array",
            placeholder: "1, 2, 3, 4, 5",
        },
        {
            key: "k",
            label: "k (non-negative integer)",
            type: "number",
            min: 0,
            placeholder: "2",
        },
    ],
    code: [
        "ListNode* rotateRight(ListNode* head, int k) {",
        "    if (!head || !head->next)",
        "        return head;",
        "    int length = countNodes(head);",
        "    k %= length;",
        "    if (k == 0)",
        "        return head;",
        "    ListNode* reversedHead = reverseList(head);",
        "    ListNode* splitNode = reversedHead;",
        "    while (--k)",
        "        splitNode = splitNode->next;",
        "    ListNode* rightPart = reverseList(splitNode->next);",
        "    splitNode->next = NULL;",
        "    ListNode* leftPart = reverseList(reversedHead);",
        "    reversedHead->next = rightPart;",
        "    return leftPart;",
        "}",
    ],
    trace(input) {
        const list = input?.list ?? [];
        const kInput = input?.k;

        if (!Array.isArray(list) || list.length > 16) {
            throw new Error("list must contain between 0 and 16 integers.");
        }
        if (!list.every((x) => Number.isInteger(x))) {
            throw new Error("All list node values must be integers.");
        }
        if (!Number.isInteger(kInput) || kInput < 0) {
            throw new Error("k must be a non-negative integer.");
        }
        const steps = [];
        const links = list.map((_, i) => i + 1 < list.length ? i + 1 : -1);
        let k = kInput, split = -1;
        function emit(title, note, badge, curr = -1, prev = -1, head = -1) {
            const order = [];
            for (let i = head; i >= 0; i = links[i]) order.push(i);
            const done = badge === "RETURN";
            const vars = { k, curr, prev, split, links: links.join(", "), traversal: order.map(i => list[i]).join(", ") };
            steps.push(frame(title, note, vars, { height: order.length ? 581 : 464, list, links: [...links], curr, prev, split, order, k, done },
                badge, done ? "emerald" : "brass"));
            if (done) Object.assign(steps.at(-1), { result: order.map(i => list[i]), computationComplete: true, playbackTruncated: false });
        }
        if (list.length < 2) {
            emit("Return the original head", "An empty or single-node list needs no rotation.", "RETURN", -1, -1, list.length - 1);
            return steps;
        }
        let length = 0;
        for (let node = 0; node >= 0; node = links[node]) ++length;
        emit(`Count ${length} nodes`, "The top row keeps each node at its original address. Arrows show current links.", "COUNT", -1, -1, 0);
        k %= length;
        if (!k) {
            emit("Return the original head", "Whole turns leave every link unchanged.", "RETURN", -1, -1, 0);
            return steps;
        }
        emit(`Rotate by ${kInput} mod ${length} = ${k}`, "Reverse the list, then restore each part separately.", "REDUCE");
        function reverse(curr, part) {
            let prev = -1;
            while (curr >= 0) {
                const next = links[curr];
                links[curr] = prev;
                emit(`Reverse ${part} · node #${curr}`, `Point to ${prev < 0 ? "NULL" : "#" + prev}. Continue at ${next < 0 ? "NULL" : "#" + next}.`, "REWIRE", curr, prev);
                prev = curr;
                curr = next;
            }
            return prev;
        }
        const reversedHead = reverse(0, "the list");
        split = reversedHead;
        emit("Start at the reversed head", "The cut marker must reach the last node of the rotating prefix.", "SPLIT", -1, -1, reversedHead);
        while (--k) {
            split = links[split];
            emit(`Advance to node #${split}`, "Follow the reversed links one at a time.", "SPLIT");
        }
        const right = reverse(links[split], "the suffix");
        links[split] = -1;
        emit("Detach the prefix", "Set the split node’s next pointer to NULL before reversing the prefix.", "DETACH");
        const left = reverse(reversedHead, "the prefix");
        links[reversedHead] = right;
        emit(`Connect #${reversedHead} to #${right}`, "The old reversed head now ends the left part. Link it to the right part.", "JOIN", -1, -1, left);
        emit(`Return node #${left}`, "Read the lower row from the new head. Node identities are preserved.", "RETURN", -1, -1, left);
        return steps;
    },
};
