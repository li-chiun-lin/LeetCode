import {
    PALETTE as P, TONES, FONT_MONO, svgEl, fitFontSize, drawPill, drawCard,
    drawArrowSegment, drawArrowhead, createAtelierCanvas, drawAtelierHeader,
} from "../site/atelier_svg.js";

const W = 920;

function frame(title, note, vars, state, badgeText, badgeTone = "brass") {
    return {
        title, note, vars,
        views: [{
            type: "custom", frameless: true,
            render(host) {
                const H = 507;
                const ariaLabel = [title, note, ...Object.entries(vars).map(([k, v]) => k + ": " + v)].join(". ");
                const svg = createAtelierCanvas(W, H, ariaLabel);
                const badgeIcon = badgeTone === "emerald" ? "check" : badgeTone === "crimson" ? "cross" : "right";
                drawAtelierHeader(svg, { title: "", subtitle: "", badgeText, badgeTone, badgeIcon, width: W });

                function label(x, y, value, width, color = P.text, size = 16) {
                    const str = String(value);
                    const shown = str.length > 99 ? str.slice(0, 96) + "…" : str;
                    const font = fitFontSize(shown, width, size, 9);
                    svg.appendChild(svgEl("text", {
                        x, y, fill: color, "font-size": font, "font-family": FONT_MONO,
                        "font-weight": 600, "text-anchor": "middle", "dominant-baseline": "central",
                        ...(shown.length * font * 0.63 > width ? { textLength: width, lengthAdjust: "spacingAndGlyphs" } : {}),
                    }, shown));
                }

                function tile(x, y, w, h, value, tone = "neutral", size = 18) {
                    const ink = TONES[tone];
                    drawCard(svg, x - w / 2, y - h / 2, w, h, ink.border, 1.4, ink.fill, 7);
                    label(x, y, value, w - 8, ink.fg, size);
                }

                function pill(x, y, w, value, tone = "brass") {
                    drawPill(svg, x, y, w, 23, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: 12 });
                }

                function arc(x, y, end, bottom, bend, color = P.brassBright) {
                    const mid = [(x + end) / 2, (y + bottom) / 2 + bend];
                    const dest = [end, bottom];
                    svg.appendChild(svgEl("path", {
                        d: "M " + x + " " + y + " Q " + mid.join(" ") + " " + dest.join(" "),
                        stroke: color, "stroke-width": 2, fill: "none",
                    }));
                    drawArrowhead(svg, mid, dest, color, 7, 4);
                }

                function metrics(y, entries) {
                    const stride = 864 / entries.length;
                    entries.forEach(([name, value, tone = "teal"], i) => {
                        const x = 28 + (i + 0.5) * stride;
                        drawCard(svg, x - stride / 2 + 4, y - 33, stride - 8, 66);
                        label(x, y - 14, name, stride - 24, P.textMuted, 12);
                        label(x, y + 11, value, stride - 28, TONES[tone].fg, 20);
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

function validateKGroupInput(input) {
    const list = input?.list;
    const k = input?.k;
    if (!Array.isArray(list) || list.length < 1 || list.length > 12 || !list.every((x) => Number.isInteger(x))) {
        throw new Error("list must contain 1 to 12 integers.");
    }
    if (!Number.isInteger(k) || k < 1 || k > list.length) {
        throw new Error(`k must be an integer between 1 and ${list.length}.`);
    }
    return { list, k };
}

// Keep node IDs stable even while a link is detached or temporarily forms a cycle.
function paint({ list, links, focus, stack, caption, fields, order }, { svg, label, tile, pill, arc, metrics }) {
    const dx = Math.min(117, 840 / (list.length + 1));
    const x = j => 460 + (j - list.length / 2) * dx;
    const half = (dx - 23) / 2;
    drawCard(svg, 32, 55, 856, 202);
    label(460, 75, "NODE IDENTITY   /   NEXT LINKS", 770, P.textMuted, 13);
    list.forEach((value, j) => {
        const tone = focus === j ? "brass" : "indigo";
        tile(x(j), 151, 2 * half, 38, value, tone);
        label(x(j), 184, "#" + j, dx - 8, P.textMuted, 12);
        const to = links[j], color = focus === j ? P.brassBright : P.teal;
        if (to === j + 1) drawArrowSegment(svg, [x(j) + half, 151], [x(to) - half - 2, 151], color);
        else if (to > j) arc(x(j), 129, x(to), 129, -66, color);
        else arc(x(j), 197, x(to), 197, 60, color);
    });
    tile(x(list.length), 151, 2 * half, 38, "∅", "neutral");
    label(460, 239, caption, 810, P.tealBright, 14);
    if (order) {
        label(460, 293, order.length ? order.map(i => list[i]).join(" → ") : "∅", 832, P.emerald, 19);
    } else {
        pill(115, 294, 155, stack.name, "indigo");
        const gap = Math.min(95, 670 / Math.max(1, stack.ids.length));
        if (!stack.ids.length) label(232, 294, "∅", 60);
        stack.ids.forEach((id, j) => tile(205 + gap * (j + 0.5), 294, gap - 6, 34,
            "#" + id, j === stack.ids.length - 1 ? "brass" : "neutral", 15));
    }
    metrics(362, fields);
}

function recorder(list, steps) {
    const end = list.length;
    const links = list.map((_, i) => i + 1);
    const ref = j => j === end ? "∅" : j === -1 ? "dummy" : "#" + j;
    function show(title, note, focus, name, ids, pointers, order = null) {
        const fields = Object.entries(pointers).map(([key, value]) => [key, value, "teal"]);
        const vars = { ...pointers, [name]: ids.map(ref).join(" → ") || "∅" };
        if (order) vars.result = "[" + order.map(i => list[i]).join(", ") + "]";
        const caption = order ? "Returned traversal" : focus === end ? "End of chain" : ref(focus) + ".next → " + ref(links[focus]);
        const state = { list, links: links.slice(), focus, stack: { name, ids: ids.slice() }, caption, fields, order };
        steps.push(frame(title, note, vars, state, order ? "RETURN" : name.toUpperCase(), order ? "emerald" : "brass"));
    }
    function finish(head) {
        const order = [];
        for (let j = head; j !== end; j = links[j]) {
            if (order.includes(j)) throw new Error("Cycle in returned list.");
            order.push(j);
        }
        show("Return " + ref(head), "Follow next links from the returned head. Node values stay fixed.", head,
            "Traversal", order, { head: ref(head), length: order.length }, order);
        Object.assign(steps.at(-1), { result: order.map(i => list[i]), computationComplete: true, playbackTruncated: false });
    }
    return { end, links, ref, show, finish };
}

const approach1 = {
    stageOnly: true,
    name: "Approach 1: Iterative In-Place Reversal",
    subtitle:
        "Uses sentinel `dummy(0, head)` and `groupPrev` to locate `kth`, reverse `[groupPrev->next .. kth]` in-place, and advance in $O(1)$ space.",
    code: [
        "if (!head || k <= 1) return head;",
        "ListNode dummy(0, head);",
        "ListNode* groupPrev = &dummy;",
        "while (true) {",
        "    ListNode* kth = groupPrev;",
        "    for (int i = 0; i < k && kth; ++i) kth = kth->next;",
        "    if (!kth) break;",
        "    ListNode* groupNext = kth->next;",
        "    ListNode* prev = groupNext, *curr = groupPrev->next;",
        "    while (curr != groupNext) {",
        "        ListNode* nextNode = curr->next;",
        "        curr->next = prev;",
        "        prev = curr;",
        "        curr = nextNode;",
        "    }",
        "    ListNode* oldHead = groupPrev->next;",
        "    groupPrev->next = kth;",
        "    groupPrev = oldHead;",
        "}",
        "return dummy.next;",
    ],
    trace(input) {
        const { list, k } = validateKGroupInput(input);
        const steps = [];
        const { end, links, ref, show, finish } = recorder(list.slice(), steps);
        if (k <= 1) {
            finish(0);
            return steps;
        }
        let first = 0, groupPrev = -1;
        while (true) {
            let kth = groupPrev;
            const group = [];
            for (let i = 0; i < k && kth !== end; ++i) {
                kth = kth === -1 ? first : links[kth];
                if (kth !== end) group.push(kth);
                show("Probe " + (i + 1) + " of " + k, "Walk from groupPrev. Reverse only a complete group.", kth,
                    "Group", group, { groupPrev: ref(groupPrev), kth: ref(kth), k });
            }
            if (kth === end) {
                show("End the scan", "There are fewer than k nodes left. Preserve the remaining links.", end,
                    "Group", group, { groupPrev: ref(groupPrev), remaining: group.length, k });
                break;
            }
            const groupNext = links[kth];
            let prev = groupNext, curr = groupPrev === -1 ? first : links[groupPrev];
            while (curr !== groupNext) {
                const nextNode = links[curr];
                links[curr] = prev;
                show("Redirect " + ref(curr) + " to " + ref(prev), "Save nextNode first, then advance prev to curr and curr to nextNode.", curr,
                    "Group", group, { curr: ref(curr), prev: ref(prev), nextNode: ref(nextNode), groupNext: ref(groupNext) });
                prev = curr;
                curr = nextNode;
            }
            const oldHead = groupPrev === -1 ? first : links[groupPrev];
            if (groupPrev === -1) first = kth;
            else links[groupPrev] = kth;
            show("Reconnect the group", "Link " + ref(groupPrev) + " to " + ref(kth) + ". The old head becomes the next groupPrev.",
                groupPrev === -1 ? kth : groupPrev, "Group", group, { "dummy.next": ref(first), groupPrev: ref(groupPrev), oldHead: ref(oldHead) });
            groupPrev = oldHead;
        }
        finish(first);
        return steps;
    },
};

const approach2 = {
    stageOnly: true,
    name: "Approach 2: Stack + Recursion",
    subtitle:
        "Pushes $k$ nodes onto `nodeStack`, pops to relink them in reverse from `groupHead`, and recurses on the remaining list.",
    code: [
        "ListNode* reverseKGroup(ListNode* head, int k) {",
        "    if (!head || !head->next) return head;",
        "    stack<ListNode*> nodeStack;",
        "    ListNode *curr = head;",
        "    for (int i = 0; i < k && curr; ++i) {",
        "        nodeStack.push(curr);",
        "        curr = curr->next;",
        "    }",
        "    if (nodeStack.size() != k) return head;",
        "    ListNode *groupHead = nodeStack.top();",
        "    nodeStack.pop();",
        "    ListNode* tail = groupHead;",
        "    while (nodeStack.size()) {",
        "        tail->next = nodeStack.top();",
        "        nodeStack.pop();",
        "        tail = tail->next;",
        "    }",
        "    tail->next = reverseKGroup(curr, k);",
        "    return groupHead;",
        "}",
    ],
    trace(input) {
        const { list, k } = validateKGroupInput(input);
        const steps = [];
        const { end, links, ref, show, finish } = recorder(list.slice(), steps);
        function reverse(head, depth) {
            const stack = [];
            if (head === end || links[head] === end) {
                show("Base case", "Return the empty or single-node suffix unchanged.", head, "Node stack", stack, { head: ref(head), depth });
                return head;
            }
            let curr = head;
            for (let i = 0; i < k && curr !== end; ++i) {
                stack.push(curr);
                curr = links[curr];
                show("Push " + ref(stack.at(-1)), "Advance curr past the saved node. The stack top is on the right.", stack.at(-1),
                    "Node stack", stack, { head: ref(head), curr: ref(curr), k, depth });
            }
            if (stack.length !== k) {
                show("Incomplete group", "Discard the local stack and return the original suffix.", head,
                    "Node stack", stack, { head: ref(head), size: stack.length, k, depth });
                return head;
            }
            const groupHead = stack.pop();
            let tail = groupHead;
            show("Pop the new head", "Start the reversed chain at the last node in the group.", tail,
                "Node stack", stack, { groupHead: ref(groupHead), tail: ref(tail), depth });
            while (stack.length) {
                const from = tail;
                links[tail] = stack.pop();
                tail = links[tail];
                show("Link " + ref(from) + " to " + ref(tail), "The new tail still has its old link until the next assignment.", from,
                    "Node stack", stack, { groupHead: ref(groupHead), tail: ref(tail), depth });
            }
            show("Recurse from " + ref(curr), "Wait for the suffix head before replacing the tail link.", tail,
                "Node stack", stack, { groupHead: ref(groupHead), tail: ref(tail), curr: ref(curr), depth });
            links[tail] = reverse(curr, depth + 1);
            show("Connect the returned suffix", "Set tail.next to " + ref(links[tail]) + " and return " + ref(groupHead) + ".", tail,
                "Node stack", stack, { groupHead: ref(groupHead), tail: ref(tail), depth });
            return groupHead;
        }
        finish(reverse(0, 1));
        return steps;
    },
};

export default {
    stageOnly: true,
    id: 25,
    title: "25. Reverse Nodes in k-Group",
    presets: [
        { name: "k = 2", input: { list: [1, 2, 3, 4, 5], k: 2 } },
        { name: "k = 3", input: { list: [1, 2, 3, 4, 5], k: 3 } },
        { name: "Exact Multiple", input: { list: [1, 2, 3, 4, 5, 6], k: 3 } },
        { name: "k = 1", input: { list: [1, 2, 3], k: 1 } },
    ],
    fields: [
        { key: "list", label: "list nodes (integers)", type: "array", placeholder: "1, 2, 3, 4, 5" },
        { key: "k", label: "k (group size >= 1)", type: "number", min: 1, placeholder: "2" },
    ],
    approaches: [approach1, approach2],
};
