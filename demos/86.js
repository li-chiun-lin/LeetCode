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

                paint(state, { svg, label, tile, pill, arc });
                drawCard(svg, 32, H - 91, 856, 73, TONES[badgeTone].border, 1.2);
                label(460, H - 68, title, 818, TONES[badgeTone].fg, 18);
                label(460, H - 41, note, 818, P.text, 15);
                host.appendChild(svg);
            },
        }],
    };
}

function paint({ values, x, less, greater, index, joined, closed }, { svg, tile, pill, label, arc }) {
    const dx = Math.min(86, 728 / (values.length + 2));
    const pos = i => 147 + dx * (i + 0.5);
    function chain(y, name, ids, tone, tail, active, link) {
        drawCard(svg, 32, y - 54, 856, 106);
        pill(92, y, 92, name, tone);
        ids.forEach((id, j) => {
            const cx = pos(j);
            const color = id === -1 ? "indigo" : id === index ? "brass"
                : name === "input" ? (id < index ? "neutral" : "teal")
                : joined && j > less.length ? "teal" : tone;
            if (j && j !== link) {
                const a = pos(j - 1) + (dx - 14) / 2;
                arc(a, y, a + 13, y, 0, P.textSubtle);
            }
            if (j === link) arc(pos(j - 1), y - 18, cx, y - 18, -48);
            tile(cx, y, dx - 14, 34, id === -1 ? "−1" : values[id], color);
            if (name === "input" && j === active) pill(cx, y + 34, Math.min(dx, 58), "head");
            else if (name === "input") label(cx, y + 34, "#" + j, dx, P.textMuted, 12);
            if (id === -1) pill(cx, y + 34, Math.min(dx, 55), "dummy", "indigo");
            if (j === active && name !== "input") pill(Math.min(838, cx), y + 34, Math.min(dx, 82), dx < 75 ? "tail" : tail, tone);
        });
        if (!ids.length || closed && name === "≥ x" || joined && name === "return")
            label(pos(ids.length), y, "NULL", dx - 2, P.textMuted, 12);
    }
    chain(112, "input", values.map((_, i) => i), "brass", "head", index);
    if (joined) {
        chain(230, "return", [-1, ...less, ...greater], "emerald", "tail", -1, greater.length ? less.length + 1 : -1);
    } else {
        chain(230, "< x", [-1, ...less], "emerald", "lessTail", less.length || -1, less.includes(index) ? less.length : -1);
        chain(348, "≥ x", [-1, ...greater], "teal", "greaterTail", greater.length || -1, greater.includes(index) ? greater.length : -1);
    }
    const y = joined ? 310 : 426;
    pill(165, y, 228, 'x = ' + x);
    pill(460, y, 262, 'lessTail → ' + (less.length ? '#' + less.at(-1) : 'dummy'), "emerald");
    pill(755, y, 262, 'greaterTail → ' + (greater.length ? '#' + greater.at(-1) : 'dummy'), "teal");
}

export default {
    stageOnly: true,
    id: 86,
    title: "86. Partition List",
    subtitle:
        "Routes nodes `< x` onto `lessHead` and nodes `>= x` onto `greaterHead`, preserving relative order before splicing both chains.",
    presets: [
        { name: "Example 1", input: { head: [1, 4, 3, 2, 5, 2], x: 3 } },
        { name: "Example 2", input: { head: [2, 1], x: 2 } },
        { name: "All Less", input: { head: [1, 2, 0], x: 5 } },
        { name: "All Greater", input: { head: [5, 6, 7], x: 3 } },
    ],
    fields: [
        { key: "head", label: "head (ints, 0 to 16)", type: "array", placeholder: "1, 4, 3, 2, 5, 2" },
        { key: "x", label: "x (partition threshold)", type: "number", placeholder: "3" },
    ],
    code: [
        "ListNode* partition(ListNode* head, int x) {",
        "    ListNode* lessHead = new ListNode(-1);",
        "    ListNode* greaterHead = new ListNode(-1);",
        "    ListNode* lessTail = lessHead;",
        "    ListNode* greaterTail = greaterHead;",
        "    while (head) {",
        "        if (head->val < x) {",
        "            lessTail->next = head;",
        "            lessTail = lessTail->next;",
        "        } else {",
        "            greaterTail->next = head;",
        "            greaterTail = greaterTail->next;",
        "        }",
        "        head = head->next;",
        "    }",
        "    greaterTail->next = NULL;",
        "    lessTail->next = greaterHead->next;",
        "    return lessHead->next;",
        "}",
    ],
    trace(input) {
        const values = input?.head;
        const x = input?.x;
        if (!Array.isArray(values) || values.length > 16 || !values.every((v) => Number.isInteger(v))) {
            throw new Error("head must contain 0 to 16 integers.");
        }
        if (!Number.isInteger(x)) {
            throw new Error("x must be an integer.");
        }

        const steps = [];
        const less = [];
        const greater = [];

        function emit(line, index, title, note, badge, closed = false, joined = false) {
            steps.push(frame(line, title, note, { x, index, lessLen: less.length, greaterLen: greater.length },
                { values, x, index, less: [...less], greater: [...greater], joined, closed, height: joined ? 426 : 542 },
                badge, joined ? "emerald" : "brass"));
        }
        emit(4, values.length ? 0 : -1, "Start both tails at their dummy nodes",
            "Append in input order. Equal values belong on the greater chain.", "INITIALIZE");
        values.forEach((v, i) => {
            const small = v < x;
            (small ? less : greater).push(i);
            emit(small ? 8 : 11, i, v + (small ? " < " : " ≥ ") + x,
                "Link node #" + i + " after " + (small ? "lessTail" : "greaterTail") + " and advance that tail.", "APPEND");
        });
        emit(15, values.length, "Set greaterTail.next to NULL", "Cut the old outgoing link before joining the chains to prevent a cycle.", "TERMINATE", true);
        emit(17, values.length, "Join lessTail to greaterHead.next",
            "Return lessHead.next with " + values.length + " nodes in stable partition order.", "SPLICED", true, true);
        Object.assign(steps.at(-1), { result: [...less, ...greater].map(i => values[i]), computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
