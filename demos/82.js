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

function paint({ values, links, status, head, next, order, depth, height }, { svg, label, tile, pill, arc, metrics }) {
    const dx = Math.min(101, 808 / Math.max(1, values.length)), w = dx - 17;
    const x = (j, n = values.length) => 460 + (j - (n - 1) / 2) * dx;
    drawCard(svg, 32, 58, 856, 206);
    if (!values.length) label(460, 158, "head → NULL", 300);
    values.forEach((v, i) => {
        const tone = status[i] || (i === head ? "brass" : i === next ? "indigo" : "neutral");
        tile(x(i), 142, w, 46, v, tone);
        label(x(i), 185, `#${i}`, dx, P.textMuted, 12);
        if (i === head || i === next) pill(x(i), 226, 52, i === head ? "head" : "next", i === head ? "brass" : "indigo");
        const j = links[i];
        if (status[i] === "crimson") return;
        if (j < 0) label(x(i), 93, "NULL", dx, P.textMuted, 12);
        else if (j === i + 1) arc(x(i) + w / 2 + 1, 142, x(j) - w / 2 - 1, 142, 0, P.indigo);
        else arc(x(i), 116, x(j), 116, -87, P.tealBright);
    });
    pill(460, 294, 225, "Returned chain", "teal");
    if (!order.length) label(460, 339, "NULL", 200, P.textMuted);
    order.forEach((id, j) => {
        const cx = x(j, order.length);
        tile(cx, 343, w, 39, values[id], "emerald");
        label(cx, 380, `#${id}`, dx, P.textMuted, 12);
        if (j) arc(cx - dx + w / 2 + 1, 343, cx - w / 2 - 1, 343, 0, P.tealBright);
    });
    metrics(height - 136, [["depth", depth], ["original nodes", values.length, "indigo"], ["returned", order.length, "emerald"]]);
}

export default {
    stageOnly: true,
    id: 82,
    title: "82. Remove Duplicates from Sorted List II",
    subtitle:
        "Recursively skips every consecutive duplicate run using `nextNode`, returning only strictly unique nodes via `dedupedTail`.",
    presets: [
        { name: "Example 1", input: { head: [1, 2, 3, 3, 4, 4, 5] } },
        { name: "Leading Duplicates", input: { head: [1, 1, 1, 2, 3] } },
        { name: "All Duplicates", input: { head: [2, 2, 2] } },
        { name: "No Duplicates", input: { head: [1, 2, 3, 4] } },
    ],
    fields: [
        { key: "head", label: "head (sorted ints, 0 to 14)", type: "array", placeholder: "1, 2, 3, 3, 4, 4, 5" },
    ],
    code: [
        "ListNode* deleteDuplicates(ListNode* head) {",
        "    if (!head || !head->next)",
        "        return head;",
        "    ListNode* nextNode = head->next;",
        "    while (nextNode && head->val == nextNode->val)",
        "        nextNode = nextNode->next;",
        "    ListNode* dedupedTail = deleteDuplicates(nextNode);",
        "    if (nextNode != head->next)",
        "        return dedupedTail;",
        "    head->next = dedupedTail;",
        "    return head;",
        "}",
    ],
    trace(input) {
        const values = input?.head;
        if (!Array.isArray(values) || values.length > 14 || !values.every((v) => Number.isInteger(v))) {
            throw new Error("head must contain 0 to 14 integers.");
        }
        for (let i = 1; i < values.length; i += 1) {
            if (values[i] < values[i - 1]) {
                throw new Error("head must be sorted in non-decreasing order.");
            }
        }

        const steps = [];
        const links = values.map((_, i) => i + 1 < values.length ? i + 1 : -1);
        const status = values.map(() => "");
        function emit(head, next, tail, depth, title, note, badge) {
            const order = [];
            for (let i = tail; i >= 0; i = links[i]) order.push(i);
            const vars = { head, next, depth, tail, indices: order.join(", "), result: order.map(i => values[i]).join(", ") };
            steps.push(frame(title, note, vars, { height: 558, values, links: [...links], status: [...status], head, next, order, depth },
                badge, badge === "DROP" ? "crimson" : badge === "KEEP" || badge === "RETURN" ? "emerald" : "brass"));
            if (badge === "RETURN") Object.assign(steps.at(-1), { result: order.map(i => values[i]), computationComplete: true, playbackTruncated: false });
        }
        function solve(head, depth) {
            if (head < 0 || links[head] < 0) {
                if (head >= 0) status[head] = "emerald";
                emit(head, -1, head, depth, "Return the base case", "An empty or single-node chain has no duplicates.", "BASE");
                return head;
            }
            let next = links[head];
            while (next >= 0 && values[head] === values[next]) next = links[next];
            emit(head, next, -1, depth, `Scan the run at #${head}`, "Advance past all equal values. Recurse from the next distinct node.", "DESCEND");
            const tail = solve(next, depth + 1);
            if (next !== links[head]) {
                for (let i = head; i !== next; i = links[i]) status[i] = "crimson";
                emit(head, next, tail, depth, "Discard the entire duplicate run", "The scan passed more than one node. Return only the deduplicated tail.", "DROP");
                return tail;
            }
            links[head] = tail;
            status[head] = "emerald";
            emit(head, -1, head, depth, `Keep node #${head}`, "Point this node at the returned tail and pass its address to the caller.", "KEEP");
            return head;
        }
        const result = solve(values.length ? 0 : -1, 0);
        emit(-1, -1, result, 0, result < 0 ? "Return NULL" : `Return node #${result}`, "Read the green chain in link order. The labels preserve original node identities.", "RETURN");
        return steps;
    },
};
