import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, TONES, FONT_MONO, drawArrowSegment } from "../site/atelier_svg.js";

const title = "721. Accounts Merge";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, snapshot, result) {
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
                const svg = createAtelierCanvas(width, 420, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, 280);
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 15 : 17
                    });
                }
                draw({ svg, width, mid: width / 2, pill }, state);
                pill(width / 2, 380, width - 32, note, done ? "emerald" : "teal", 44);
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

function draw({ svg, mid, width, pill }, { label, nodes, summary }) {
    const clip = s => s.length > 38 ? s.slice(0, 35) + "…" : s;
    pill(mid, 97, width - 68, clip(label), "indigo");
    const pitch = Math.min(112, (width - 54) / nodes.length);
    nodes.forEach(({ index, parent, active }, i) => {
        const x = mid + (i - (nodes.length - 1) / 2) * pitch;
        pill(x, 158, pitch - 5, "#" + index, active ? "brass" : "neutral");
        drawArrowSegment(svg, [x, 179], [x, 212], TONES.teal.border);
        pill(x, 234, pitch - 5, "#" + parent, index === parent ? "teal" : "emerald");
    });
    pill(mid, 301, width - 66, clip(summary), "teal");
}

function trace({ accounts }) {
    if (typeof accounts === "string") accounts = JSON.parse(accounts);
    if (!Array.isArray(accounts) || accounts.some(a => !Array.isArray(a) || a.length < 2 || a.some(s => typeof s !== "string")))
        throw Error("Enter arrays with a name and at least one email.");
    const owners = new Map(), show = playback();
    accounts.forEach((account, i) => {
        for (const email of account.slice(1)) {
            if (!owners.has(email)) owners.set(email, []);
            owners.get(email).push(i);
        }
    });
    const parent = accounts.map((_, i) => i);
    function find(i) {
        while (parent[i] !== i) i = parent[i];
        return i;
    }
    function snapshot(label, ids = [], summary = "Account → parent") {
        const visible = [...new Set([...ids, ...parent.keys()])].slice(0, 6).sort((a, b) => a - b);
        return { label, summary, nodes: visible.map(index => ({ index, parent: parent[index], active: ids.includes(index) })) };
    }
    const emails = [...owners.keys()].sort();
    show("INDEX", "Start each account in its own set.", () => snapshot(emails.length + " distinct addresses"));
    for (const email of emails) {
        const ids = owners.get(email).sort((a, b) => a - b);
        for (let i = 1; i < ids.length; ++i) {
            const a = find(ids[0]), b = find(ids[i]);
            if (a !== b) parent[Math.max(a, b)] = Math.min(a, b);
            show("UNION", a === b ? "Already connected." : "Link the larger root to the smaller one.",
                () => snapshot(email, [ids[0], ids[i], a, b]));
        }
    }
    const groups = new Map(), result = [];
    for (const email of emails) {
        const root = find(owners.get(email)[0]);
        if (!groups.has(root)) groups.set(root, []);
        groups.get(root).push(email);
        show("COLLECT", "Assign this address to root #" + root,
            () => snapshot(email, [root], accounts[root][0] + " · " + groups.get(root).length + " addresses"));
    }
    for (const root of [...groups.keys()].sort((a, b) => a - b)) {
        const row = [accounts[root][0], ...groups.get(root).sort()];
        result.push(row);
        show("MERGE", "Place the name before the sorted emails.", () => snapshot("Root #" + root, [root], row.join(" · ")));
    }
    return show("COMPLETE", result.length + " merged accounts.", () =>
        snapshot(emails.length + " unique emails", [], result.slice(0, 5).map(a => a[0]).join(" · ")), result);
}

export default {
    id: 721, title, stageOnly: true,
    subtitle: "Index accounts by email and join shared owners under the smaller root.",
    fields: [
        {"key":"accounts","label":"Accounts (JSON)","type":"text","placeholder":"[[\"John\",\"a@x.com\",\"b@x.com\"],[\"John\",\"a@x.com\",\"c@x.com\"],[\"Mary\",\"m@x.com\"]]"}
    ],
    presets: [
        {"name":"Shared address","input":{"accounts":"[[\"John\",\"a@x.com\",\"b@x.com\"],[\"John\",\"a@x.com\",\"c@x.com\"],[\"Mary\",\"m@x.com\"]]"}},
        {"name":"Same name","input":{"accounts":"[[\"Ana\",\"a@x.com\"],[\"Ana\",\"b@x.com\"]]"}},
        {"name":"Bridge","input":{"accounts":"[[\"Li\",\"z@x.com\"],[\"Li\",\"a@x.com\"],[\"Li\",\"a@x.com\",\"z@x.com\"]]"}}
    ],
    randomInput() {
        const email = () => "user" + roll(4) + "@mail.com";
        return { accounts: JSON.stringify(Array.from({ length: 4 }, () => ["Sam", email(), email()])) };
    },
    code: `# define DE 0

class Solution {
public:
    int find(int x, vector<int> &du)
    {
        if (x == du[x])
            return x;

        return find(du[x], du);
    }

    void un(int x, int y, vector<int> &du)
    {
        int rx = find(x, du);
        int ry = find(y, du);

        if ( rx == ry )
            return ;

        if (rx < ry)
            du[ry] = rx;
        else
            du[rx] = ry;
    }

    vector<vector<string>> accountsMerge(vector<vector<string>>& accounts) {
        map<string, vector<int> > email_idx;
        vector<vector<string>> ret;
        int n = accounts.size();

        for (int i = 0; i < n; ++i)
            for (int j = 1; j < accounts[i].size(); ++j)
                email_idx[accounts[i][j]].push_back(i);

        map<int, vector<string>> idx_email;
        vector<int> du(n);

        for (int i = 0; i < n; ++i)
            du[i] = i;

        for (auto &p : email_idx)
        {
            sort(p.second.begin(), p.second.end());

            for (int i = 1; i < p.second.size(); ++i)
                un(p.second[0], p.second[i], du);
        }

        for (auto &p : email_idx)
            idx_email[find(p.second[0], du)].push_back(p.first);

        for (auto &h : idx_email)
        {
            ret.push_back({accounts[h.first][0]});

            sort(h.second.begin(), h.second.end());

            ret.back().insert(ret.back().end(), h.second.begin(), h.second.end());
        }

        return ret;
    }
};`.split("\n"),
    trace
};
