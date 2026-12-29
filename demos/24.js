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

export default {
    stageOnly: true,
    id: 24,
    title: "24. Swap Nodes in Pairs",
    subtitle:
        "Recursively swaps adjacent pairs by saving `nextHead = head->next`, linking `head->next = swapPairs(nextHead->next)`, then `nextHead->next = head`.",
    presets: [
        { name: "Example 1", input: { list: [1, 2, 3, 4] } },
        { name: "Odd Length", input: { list: [1, 2, 3, 4, 5] } },
        { name: "Single Node", input: { list: [1] } },
        { name: "Empty", input: { list: [] } },
    ],
    fields: [
        { key: "list", label: "list nodes (integers, 0 to 12)", type: "array", placeholder: "1, 2, 3, 4" },
    ],
    code: [
        "ListNode* swapPairs(ListNode* head) {",
        "    if (!head || !head->next)",
        "        return head;",
        "    ListNode* nextHead = head->next;",
        "    head->next = swapPairs(nextHead->next);",
        "    nextHead->next = head;",
        "    return nextHead;",
        "}",
    ],
    trace(input) {
        const list = input?.list;
        if (!Array.isArray(list) || list.length > 12 || !list.every((x) => Number.isInteger(x))) {
            throw new Error("list must contain 0 to 12 integers.");
        }
        const steps = [];
        const { end, links, ref, show, finish } = recorder(list.slice(), steps);
        const calls = [];
        function swap(head) {
            if (head === end || links[head] === end) {
                show("Base case", "Fewer than two nodes remain. Return this suffix unchanged.", head,
                    "Call stack", calls, { head: ref(head), depth: calls.length });
                return head;
            }
            const nextHead = links[head];
            calls.push(head);
            const state = { head: ref(head), nextHead: ref(nextHead), depth: calls.length };
            show("Save the second node", "Recurse from " + ref(links[nextHead]) + " before changing either link.", head, "Call stack", calls, state);
            links[head] = swap(links[nextHead]);
            show("Attach the returned suffix", "The first node now points to " + ref(links[head]) + ".", head, "Call stack", calls, state);
            links[nextHead] = head;
            show("Reverse the pair", "Link the second node to the first. Return " + ref(nextHead) + " to the caller.", nextHead, "Call stack", calls, state);
            calls.pop();
            return nextHead;
        }
        finish(swap(0));
        return steps;
    },
};
