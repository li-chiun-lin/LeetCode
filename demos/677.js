import { TONES, FONT_MONO, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, drawArrowSegment, PALETTE } from "../site/atelier_svg.js";

const title = "677. Map Sum Pairs";
const roll = n => Math.floor(Math.random() * n);

function paint(phase, note, {path, val, children, replies}) {
    const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
    const mid = width / 2;
    const svg = createAtelierCanvas(width, 432, note);
    const done = phase === "COMPLETE";
    drawAtelierHeader(svg, {width, title, badgeText: phase, badgeTone: done ? "emerald" : "brass"});
    drawCard(svg, 16, 66, width - 32, 286);
    const pill = (x, y, w, value, tone = "neutral", h = 34) =>
        drawPill(svg, x, y, w, h, String(value), {...TONES[tone], fontFamily: FONT_MONO, fontSize: 17});

    const label = path.length > 14 ? "…" + path.slice(-13) : path || "root";
    pill(mid, 102, 300, label + "  =  " + val, "brass");
    const pitch = (width-52) / Math.max(1,children.length);
    children.forEach(([ch,value], i) => {
        const x = mid + (i - (children.length-1)/2)*pitch;
        drawArrowSegment(svg, [mid,123], [x,202], PALETTE.indigo);
        pill(x, 227, Math.min(140,pitch-4), ch+"="+value, "indigo");
    });
    if (!children.length) pill(mid, 208, 178, "No children");
    pill(mid, 308, 352, replies.length ? replies.join(" · ") : "Awaiting operation", "teal");
    pill(mid, 390, width - 32, note, done ? "emerald" : "teal", 48);
    return svg;
}

export default {
    id: 677,
    title,
    subtitle: "Store values at key endpoints. Walk the prefix and sum its subtree by depth-first search.",
    stageOnly: true,
    fields: [
        {"key":"ops","label":"Operations separated by semicolons","type":"text","placeholder":"insert(apple,3); sum(ap); insert(app,2); sum(ap)"}
    ],
    presets: [
        {"name":"Shared prefix","input":{"ops":"insert(apple,3); sum(ap); insert(app,2); sum(ap)"}},
        {"name":"Overwrite","input":{"ops":"insert(a,7); insert(a,1); sum(a)"}},
        {"name":"Missing branch","input":{"ops":"sum(b); insert(cat,4); sum(car)"}},
        {"name":"Fork","input":{"ops":"insert(car,2); insert(cat,6); sum(ca)"}}
    ],
    randomInput() {
        const k = "ab"[roll(2)] + "at";
        return {ops: `insert(${k},${1+roll(9)}); sum(${k[0]}); insert(${k},${1+roll(9)}); sum(${k})`};
    },
    code: `class MapSum {
    struct trie
    {
        int val;
        struct trie* next[26];
    };
\x20\x20\x20\x20
    trie* root;
\x20\x20\x20\x20
public:
    MapSum() {
        root = new trie();
    }
\x20\x20\x20\x20
    void insert(string key, int val) {
        trie* obj = root;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (char c : key)
        {
            int i = c - 'a';
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (! obj->next[i])
                obj->next[i] = new trie();
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            obj = obj->next[i];
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        obj->val = val;
    }
\x20\x20\x20\x20
    int dfs(trie* obj)
    {
        if (! obj)
            return 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        int sum = obj->val;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < 26; ++i)
            sum += dfs(obj->next[i]);
\x20\x20\x20\x20\x20\x20\x20\x20
        return sum;
    }
\x20\x20\x20\x20
    int sum(string prefix) {
        trie* obj = root;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (char c : prefix)
        {
            int i = c - 'a';
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (! obj->next[i])
                return 0;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            obj = obj->next[i];
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return dfs(obj);
    }
};`.split("\n"),
    trace({ops}) {
        const steps = [];
        let truncated = false;
        function show(phase, note, state) {
            if (steps.length >= 120 && phase !== "COMPLETE") {
                truncated = true;
                return;
            }
            const snapshot = structuredClone(state);
            steps.push({title: phase, note, views: [{
                type: "custom", frameless: true,
                render(host) {
                    host.appendChild(paint(phase, note, snapshot));
                    queueMicrotask(() => {
                        if (host.parentElement) host.parentElement.style.minWidth = "0";
                    });
                }
            }]});
        }

        const make = () => ({val:0, next:Array(26).fill(null)});
        const root = make(), result = [];
        function frame(phase, note, node, path, edge) {
            const children = [];
            node.next.forEach((child, i) => {
                if (child) children.push([String.fromCharCode(97+i), child.val]);
            });
            const start = Math.max(0, children.findIndex(([ch]) => ch === edge) - 4);
            show(phase, note, {path, val:node.val, children:children.slice(start,start+5),
                replies:result.slice(-3).map(String)});
        }
        function dfs(node, path) {
            if (!node) return 0;
            let sum = node.val;
            for (let i = 0; i < 26; ++i)
                sum += dfs(node.next[i], path + String.fromCharCode(97+i));
            frame("DFS", "Subtree sum = " + sum, node, path);
            return sum;
        }
        frame("ROOT", "Start with an empty trie.", root, "");
        for (const op of ops.split(";").map(s => s.trim()).filter(Boolean)) {
            const match = /^(insert|sum)\(\s*([a-z]+)\s*(?:,\s*(-?\d+)\s*)?\)$/.exec(op);
            if (!match || (match[1] === "insert") !== (match[3] !== undefined))
                throw Error("Use insert(key,3) or sum(prefix).");
            const [,kind,key,value] = match;
            let node = root, path = "";
            for (const c of key) {
                const i = c.charCodeAt(0) - 97;
                if (!node.next[i]) {
                    if (kind === "sum") break;
                    node.next[i] = make();
                }
                frame("FOLLOW", "Follow edge " + c, node, path, c);
                node = node.next[i];
                path += c;
            }
            if (kind === "insert") {
                node.val = Number(value);
                result.push(null);
                frame("WRITE", "Set endpoint to " + value, node, path);
            } else {
                const sum = path === key ? dfs(node,path) : 0;
                result.push(sum);
                frame("SUM", path === key ? "Return " + sum : "Missing edge · return 0", node, path);
            }
        }
        frame("COMPLETE", result.length + " operations processed", root, "");
        Object.assign(steps.at(-1), {result, computationComplete: true});
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
};
