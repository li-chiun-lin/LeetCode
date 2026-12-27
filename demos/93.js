function validateInput(input) {
    const s = String(input?.s ?? "").trim();
    if (!/^[0-9]*$/.test(s)) {
        throw new Error("s must contain only digits (0-9).");
    }
    if (s.length > 16) {
        throw new Error("s must be at most 16 digits long for this visualization.");
    }
    return s;
}

export default {
    id: "93",
    title: "Restore IP Addresses",
    subtitle:
        "Enumerates all $3^4 = 81$ segment-length tuples `(a, b, c, d)` in $[1, 3]$, checking range $[0, 255]$ and no leading zeros via length comparison.",
    presets: [
        { name: "25525511135", input: { s: "25525511135" } },
        { name: "0000", input: { s: "0000" } },
        { name: "101023", input: { s: "101023" } },
        { name: "123 (too short)", input: { s: "123" } },
    ],
    fields: [{ key: "s", label: "s (digits)", type: "text", placeholder: "e.g. 25525511135" }],
    code: [
        "vector<string> restoreIpAddresses(string s) {",
        "    vector<string> result;",
        "    string candidate;",
        "    for (int a = 1; a <= 3; a++)",
        "    for (int b = 1; b <= 3; b++)",
        "    for (int c = 1; c <= 3; c++)",
        "    for (int d = 1; d <= 3; d++)",
        "        if (a + b + c + d == s.length()) {",
        "            int seg1 = stoi(s.substr(0, a));",
        "            int seg2 = stoi(s.substr(a, b));",
        "            int seg3 = stoi(s.substr(a + b, c));",
        "            int seg4 = stoi(s.substr(a + b + c, d));",
        "            if (seg1 <= 255 && seg2 <= 255 && seg3 <= 255 && seg4 <= 255) {",
        "                candidate = to_string(seg1) + \".\" + to_string(seg2) + \".\" +",
        "                            to_string(seg3) + \".\" + to_string(seg4);",
        "                if (candidate.length() == s.length() + 3)",
        "                    result.push_back(candidate);",
        "            }",
        "        }",
        "    return result;",
        "}",
    ],
    trace(input) {
        const s = validateInput(input);
        const n = s.length;
        const result = [];
        const steps = [];
        const MAX_TRACE_STEPS = 120;
        let matchingLengths = 0;

        const MAX_TREE_NODES = 42;
        let treeNodeCount = 1;
        let treeCapped = false;
        let nextNodeId = 1;

        const rootNode = {
            id: 0,
            val: "IP",
            sublabel: `len=${n}`,
            edgeLabel: "",
            state: "default",
            edgeState: "default",
            branchMap: new Map(),
            children: [],
        };

        function segReason(raw, num) {
            if (num > 255) return ">255";
            if (String(num).length !== raw.length) return "lead 0";
            return "";
        }

        function insertTuplePath(lens, parts, nums, noLeadingZeros, candidate) {
            const labels = ["a", "b", "c", "d"];
            let cur = rootNode;
            const pathIds = new Set([rootNode.id]);
            for (let level = 0; level < 4; level += 1) {
                const segLen = lens[level];
                const raw = parts[level];
                const num = nums[level];
                const reason = segReason(raw, num);
                const invalid = reason !== "";
                const isLeaf = level === 3;
                let child = cur.branchMap.get(segLen);
                if (!child) {
                    if (treeNodeCount >= MAX_TREE_NODES) {
                        treeCapped = true;
                        return { pathIds, leafId: null };
                    }
                    child = {
                        id: nextNodeId++,
                        val: isLeaf && noLeadingZeros ? candidate : raw,
                        sublabel: invalid
                            ? reason
                            : isLeaf
                                ? (noLeadingZeros ? "valid" : "invalid")
                                : "",
                        edgeLabel: `${labels[level]}=${segLen}`,
                        state: invalid ? "removed" : (isLeaf ? (noLeadingZeros ? "found" : "removed") : "default"),
                        edgeState: invalid ? "removed" : (isLeaf && !noLeadingZeros ? "removed" : "default"),
                        branchMap: new Map(),
                        children: [],
                    };
                    cur.branchMap.set(segLen, child);
                    cur.children.push(child);
                    treeNodeCount += 1;
                }
                pathIds.add(child.id);
                cur = child;
            }
            return { pathIds, leafId: cur.id };
        }

        function snapshotTree(activePathIds = new Set(), currentId = null, currentState = null) {
            function clone(node, isRoot) {
                const onPath = activePathIds.has(node.id);
                const isCurrent = node.id === currentId;
                let state = node.state;
                if (isCurrent) {
                    state = currentState || state;
                } else if (onPath && node.state === "default") {
                    state = "highlight";
                }
                const edgeState = isRoot
                    ? "default"
                    : node.edgeState === "removed"
                        ? "removed"
                        : onPath
                            ? "active"
                            : node.edgeState;
                const out = {
                    val: node.val,
                    state,
                    children: node.children.map((ch) => clone(ch, false)),
                };
                if (node.sublabel) out.sublabel = node.sublabel;
                if (!isRoot && node.edgeLabel) out.edgeLabel = node.edgeLabel;
                if (!isRoot && edgeState !== "default") out.edgeState = edgeState;
                if (isCurrent) out.pointers = [{ name: "cur" }];
                return out;
            }
            const label = treeCapped
                ? `Decision Tree (first ${MAX_TREE_NODES} nodes shown)`
                : "Decision Tree";
            return {
                type: "tree",
                mode: "nary",
                label,
                root: clone(rootNode, true),
            };
        }

        function resultQueue() {
            return result.map((ip, idx) => ({
                value: ip,
                state: idx === result.length - 1 ? "found" : "default",
            }));
        }

        function segArray(parts, states) {
            return {
                type: "array",
                label: "Segments (raw slices)",
                items: parts.map((p, idx) => ({ value: p, state: states[idx] })),
            };
        }

        steps.push({
            title: `Start scanning $3^4 = 81$ length tuples for \`s\` (length \`${n}\`)`,
            note: `Only tuples \`(a, b, c, d)\` with \`a + b + c + d == ${n}\` are parsed into integers.`,
            activeLine: 1,
            vars: { n, checkedTuples: 0, found: 0 },
            views: [
                {
                    type: "kv",
                    label: "Scan State",
                    items: [
                        { label: "s", value: `"${s}"` },
                        { label: "length", value: n },
                        { label: "Valid IPs", value: 0, accent: true },
                    ],
                },
                snapshotTree(new Set([rootNode.id]), rootNode.id, "active"),
                {
                    type: "array",
                    label: "s (digits)",
                    items: s ? s.split("").map((ch) => ({ value: ch, state: "default" })) : [{ value: "(empty)", state: "muted" }],
                },
                { type: "queue", label: "result", emptyText: "None yet", items: [] },
            ],
        });

        for (let a = 1; a <= 3; a += 1) {
            for (let b = 1; b <= 3; b += 1) {
                for (let c = 1; c <= 3; c += 1) {
                    for (let d = 1; d <= 3; d += 1) {
                        if (a + b + c + d !== n) continue;
                        matchingLengths += 1;

                        const raw1 = s.slice(0, a);
                        const raw2 = s.slice(a, a + b);
                        const raw3 = s.slice(a + b, a + b + c);
                        const raw4 = s.slice(a + b + c, n);

                        const seg1 = Number.parseInt(raw1, 10);
                        const seg2 = Number.parseInt(raw2, 10);
                        const seg3 = Number.parseInt(raw3, 10);
                        const seg4 = Number.parseInt(raw4, 10);

                        const inRange = seg1 <= 255 && seg2 <= 255 && seg3 <= 255 && seg4 <= 255;
                        const candidate = `${seg1}.${seg2}.${seg3}.${seg4}`;
                        const noLeadingZeros = inRange && candidate.length === n + 3;

                        if (noLeadingZeros) {
                            result.push(candidate);
                        }

                        const parts = [raw1, raw2, raw3, raw4];
                        const nums = [seg1, seg2, seg3, seg4];
                        const { pathIds, leafId } = insertTuplePath([a, b, c, d], parts, nums, noLeadingZeros, candidate);

                        if (steps.length < MAX_TRACE_STEPS) {
                            const states = parts.map((raw, idx) => {
                                if (nums[idx] > 255) return "removed";
                                if (String(nums[idx]).length !== raw.length) return "removed";
                                return noLeadingZeros ? "found" : "highlight";
                            });

                            let status = "VALID";
                            let activeLine = 16;
                            let note = `All segments $\\le 255$ and \`"${candidate}".length() == ${n + 3}\` — append to \`result\`.`;
                            if (!inRange) {
                                status = "OUT OF RANGE";
                                activeLine = 12;
                                note = `At least one segment exceeds \`255\` (\`${nums.join(", ")}\`).`;
                            } else if (!noLeadingZeros) {
                                status = "LEADING ZERO";
                                activeLine = 15;
                                note = `Rebuilt \`"${candidate}"\` has length \`${candidate.length}\` $\\neq ${n + 3}$ (leading zero stripped).`;
                            }

                            steps.push({
                                title: `Tuple \`(${a},${b},${c},${d})\`: \`"${parts.join(".")}"\` — ${status}`,
                                note,
                                activeLine,
                                vars: { a, b, c, d, seg1, seg2, seg3, seg4, status },
                                views: [
                                    {
                                        type: "kv",
                                        label: "Tuple Evaluation",
                                        items: [
                                            { label: "(a,b,c,d)", value: `(${a}, ${b}, ${c}, ${d})` },
                                            { label: "candidate", value: inRange ? candidate : "—" },
                                            { label: "Status", value: status, accent: true },
                                        ],
                                    },
                                    snapshotTree(pathIds, leafId, noLeadingZeros ? "found" : "removed"),
                                    segArray(parts, states),
                                    { type: "queue", label: "result", emptyText: "None yet", items: resultQueue() },
                                ],
                            });
                        }
                    }
                }
            }
        }

        steps.push({
            title: `Done — Found \`${result.length}\` valid IP address(es)`,
            note: `Checked \`${matchingLengths}\` length tuple(s) summing to \`${n}\` out of $81$ total.`,
            activeLine: 19,
            vars: { matchingLengths, found: result.length },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "Matching Tuples", value: matchingLengths },
                        { label: "Valid IPs", value: result.length, accent: true },
                    ],
                },
                snapshotTree(new Set(), null, null),
                { type: "queue", label: "result", emptyText: "[] (none valid)", items: resultQueue() },
            ],
        });

        return steps;
    },
};
