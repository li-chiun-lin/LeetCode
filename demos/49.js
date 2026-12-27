export default {
    id: 49,
    title: "49. Group Anagrams",
    subtitle:
        "Sorts each word to produce its canonical anagram `key` and appends the word to `groups[key]`.",
    presets: [
        { name: "Example 1", input: { strs: ["eat", "tea", "tan", "ate", "nat", "bat"] } },
        { name: "Two Groups", input: { strs: ["abc", "bca", "cab", "xyz", "zyx"] } },
        { name: "Empty String", input: { strs: [""] } },
        { name: "Single Word", input: { strs: ["a"] } },
    ],
    fields: [
        { key: "strs", label: "strs (comma-separated words, up to 10)", type: "array", placeholder: "eat, tea, tan, ate, nat, bat" },
    ],
    code: [
        "vector<vector<string>> groupAnagrams(vector<string>& strs) {",
        "    string key;",
        "    map<string, vector<string>> groups;",
        "    for (int i = 0; i < strs.size(); ++i) {",
        "        key = strs[i];",
        "        sort(key.begin(), key.end());",
        "        groups[key].push_back(strs[i]);",
        "    }",
        "    vector<vector<string>> result;",
        "    for (auto entry : groups)",
        "        result.push_back(entry.second);",
        "    return result;",
        "}",
    ],
    trace(input) {
        let raw = Array.isArray(input?.strs) ? input.strs.map((s) => String(s)) : [];
        if (raw.length === 0) raw = [""];
        if (raw.length > 10 || raw.some((s) => s.length > 12)) {
            throw new Error("strs must have 1 to 10 words, each at most 12 characters.");
        }

        const groups = new Map();
        const steps = [];

        function groupsView(activeKey = null) {
            return Array.from(groups.entries()).map(([k, arr]) => ({
                key: k === "" ? '""' : `"${k}"`,
                value: `[${arr.map((w) => (w === "" ? '""' : w)).join(", ")}]`,
                state: k === activeKey ? "active" : "default",
            }));
        }

        for (let i = 0; i < raw.length; i += 1) {
            const word = raw[i];
            const key = [...word].sort().join("");
            if (!groups.has(key)) groups.set(key, []);
            groups.get(key).push(word);

            steps.push({
                title: `\`strs[${i}] = "${word}"\` $\\to$ sorted key \`"${key}"\``,
                note: `Appended \`"${word}"\` to \`groups["${key}"]\` (bucket size \`${groups.get(key).length}\`).`,
                activeLine: 6,
                vars: { i, word: word || '""', key: key || '""', groupCount: groups.size },
                views: [
                    {
                        type: "kv",
                        label: "Grouping Step",
                        items: [
                            { label: "Word", value: word === "" ? '""' : word },
                            { label: "Sorted Key", value: key === "" ? '""' : key, accent: true },
                            { label: "Groups", value: groups.size },
                        ],
                    },
                    {
                        type: "array",
                        label: "strs",
                        items: raw.map((w, idx) => ({
                            value: w === "" ? '""' : w,
                            state: idx === i ? "active" : idx < i ? "found" : "default",
                        })),
                        pointers: [{ index: i, name: "i", position: "top" }],
                    },
                    { type: "map", label: "groups", entries: groupsView(key) },
                ],
            });
        }

        const result = Array.from(groups.values());
        steps.push({
            title: `Return \`${result.length}\` anagram group(s)`,
            note: "Collected all grouped bucket vectors from `groups` into `result`.",
            activeLine: 11,
            vars: { groupCount: result.length },
            views: [
                { type: "kv", label: "Final Result", items: [{ label: "Total Groups", value: result.length, accent: true }] },
                { type: "map", label: "Final groups", entries: groupsView() },
            ],
        });

        return steps;
    },
};
