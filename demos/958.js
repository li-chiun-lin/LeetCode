import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "958. Check Completeness of a Binary Tree";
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
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 170;
                const space = width - left - 26;
                let bottom = 76;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(34, ...cells.map(v => 20 + String(v).length * 9));
                    const count = Math.min(cells.length, Math.max(1, Math.floor(space / size)));
                    const top = bottom;
                    bottom += Math.ceil(cells.length / count) * 44 + 8;
                    return { label, cells, colors, count, top };
                });
                const svg = createAtelierCanvas(width, bottom + 72, note);
                const tone = done ? result === false ? "crimson" : "emerald" : "brass";
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: tone });
                drawCard(svg, 16, 64, width - 32, bottom - 62);
                const pill = (x, y, w, value, color = "neutral") =>
                    drawPill(svg, x, y, w, 32, value, { ...TONES[color], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                for (const { label, cells, colors, count, top } of bands) {
                    pill((left + 22) / 2, top + 20, left - 30, label, "indigo");
                    const pitch = space / count;
                    cells.forEach((v, i) => pill(left + (i % count + 0.5) * pitch,
                        top + 20 + 44 * Math.floor(i / count), pitch - 4, v, colors[i]));
                }
                drawPill(svg, width / 2, bottom + 36, width - 32, 42, note,
                    { ...TONES[done ? tone : "teal"], fontSize: width === 420 ? 14 : 17 });
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement?.style) host.parentElement.style.minWidth = "0";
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

function parseTree(text) {
    const values = typeof text === "string" ? JSON.parse(text) : text;
    if (!Array.isArray(values)) throw Error("Enter a level-order JSON array.");
    const node = val => val == null ? null : { val };
    const root = node(values[0]), queue = root ? [root] : [];
    let index = 1;
    for (const parent of queue) {
        for (const side of ["left", "right"]) {
            const child = node(values[index++]);
            parent[side] = child;
            if (child) queue.push(child);
        }
    }
    return root;
}

function trace(input) {
    const root = parseTree(input.root), show = playback();
    const queue = root ? [root] : [];
    let head = 0, incomplete = false, level = 0, node = root;
    const build = () => [
        ["Queue", queue.slice(head, head + 8).map(x => x.val), ["brass"]],
        ["Parent", [node?.val ?? "∅"], ["brass"]],
        ["Children", ["L " + (node?.left?.val ?? "∅"), "R " + (node?.right?.val ?? "∅")],
            [node?.left ? "teal" : "neutral", node?.right ? "teal" : "neutral"]],
        ["Gap seen", [String(incomplete)], [incomplete ? "crimson" : "teal"]]
    ];
    while (head < queue.length) {
        const end = queue.length;
        ++level;
        while (head < end) {
            node = queue[head];
            if (!node.left && node.right)
                return show("RETURN FALSE", "A right child has no left sibling.", build, false);
            if (node.left && incomplete)
                return show("RETURN FALSE", "A child appears after an empty slot.", build, false);
            if (!node.right) incomplete = true;
            show("LEVEL " + level, incomplete ? "Every remaining parent must be a leaf." : "Both children join the queue.", build);
            if (node.left) queue.push(node.left);
            if (node.right) queue.push(node.right);
            ++head;
        }
    }
    return show("RETURN TRUE", "No child follows an empty slot.", build, true);
}

export default {
    id: 958, title, stageOnly: true,
    subtitle: "Scan by level and track the first missing right child.",
    fields: [
        {"key":"root","type":"text","label":"Level order (JSON)","placeholder":"[1,2,3,4,5,6]"}
    ],
    presets: [
        {"name":"Full left edge","input":{"root":"[1,2,3,4,5,6]"}},
        {"name":"Late child","input":{"root":"[1,2,3,4,null,6]"}},
        {"name":"Right only","input":{"root":"[1,null,2]"}}
    ],
    randomInput() {
        return { root: JSON.stringify([1,2,3,4,roll(2) ? 5 : null,6]) };
    },
    code: String.raw`class Solution {
public:
    bool isCompleteTree(TreeNode* root) {
        queue<TreeNode*> que;
        int size = 0;
        bool incomplete = false;

        que.push(root);

        while (size = que.size())
        {
            while (size --)
            {
                auto u = que.front();
                que.pop();

                if (! u->left && u->right)
                    return false;

                if (u->left && incomplete)
                    return false;

                if (! u->right)
                    incomplete = true;

                if (u->left)
                    que.push(u->left);

                if (u->right)
                    que.push(u->right);

                #if 0
                if (! u->left && ! u->right)
                {
                    incomplete = true;
                }
                else if (u->left && u->right)
                {
                    if (incomplete)
                        return false;

                    que.push(u->left);
                    que.push(u->right);
                }
                else if (u->left)
                {
                    if (incomplete)
                        return false;

                    incomplete = true;
                    que.push(u->left);
                }
                else if (u->right)
                {
                    return false;
                }
                else
                {

                }
                # endif
            }
        }

        return true;
    }
};`.split("\n"),
    trace
};
