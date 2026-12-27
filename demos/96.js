export default {
    id: "96",
    title: "Unique Binary Search Trees",
    subtitle:
        "Top-down memoized Catalan recurrence computing `dp[n] = sum(countTrees(i) * countTrees(n - 1 - i))` over all left subtree sizes `i`.",
    presets: [
        { name: "n = 3 (5 BSTs)", input: { n: 3 } },
        { name: "n = 4 (14 BSTs)", input: { n: 4 } },
        { name: "n = 5 (42 BSTs)", input: { n: 5 } },
        { name: "n = 1 (1 BST)", input: { n: 1 } },
    ],
    fields: [{ key: "n", label: "n (1 to 12)", type: "number", min: 1, max: 12 }],
    code: [
        "int countTrees(int n, vector<int> &dp) {",
        "    if (n < 2)",
        "        return 1;",
        "    if (dp[n])",
        "        return dp[n];",
        "    for (int i = 0; i < n; ++i)",
        "        dp[n] += countTrees(i, dp) * countTrees(n - 1 - i, dp);",
        "    return dp[n];",
        "}",
        "int numTrees(int n) {",
        "    vector<int> dp(n + 1, 0);",
        "    return countTrees(n, dp);",
        "}",
    ],
    trace(input) {
        const target = input?.n;
        if (!Number.isInteger(target) || target < 1 || target > 12) {
            throw new Error("n must be an integer between 1 and 12.");
        }

        const dp = new Array(target + 1).fill(0);
        const stack = [];
        const steps = [];
        const MAX_TRACE_STEPS = 120;

        function dpView(activeIdx = -1, deps = [], done = false) {
            const pointers = [];
            if (activeIdx >= 0 && activeIdx < dp.length) {
                pointers.push({ index: activeIdx, name: "n", position: "top" });
            }
            return {
                type: "array",
                label: "dp[0..target] (cached Catalan counts)",
                items: dp.map((val, idx) => ({
                    value: idx < 2 ? `${val || 1}*` : val === 0 ? "—" : val,
                    state:
                        done && idx === target
                            ? "found"
                            : idx === activeIdx
                              ? "active"
                              : deps.includes(idx)
                                ? "highlight"
                                : val > 0
                                  ? "found"
                                  : "default",
                })),
                pointers,
            };
        }

        function record(title, note, activeLine, activeIdx, deps, vars, treeView = null) {
            if (steps.length >= MAX_TRACE_STEPS) return;
            const views = [
                {
                    type: "kv",
                    label: "Recurrence State",
                    items: [
                        { label: "n", value: activeIdx },
                        { label: "dp[n]", value: activeIdx < 2 ? 1 : dp[activeIdx], accent: true },
                        { label: "Stack Depth", value: stack.length },
                    ],
                },
                dpView(activeIdx, deps),
            ];
            if (treeView) views.push(treeView);
            views.push({
                type: "queue",
                label: "Call Stack",
                frontLabel: "bottom",
                backLabel: "top",
                emptyText: "(empty)",
                items: stack.map((f, idx) => ({
                    value: f,
                    state: idx === stack.length - 1 ? "active" : "highlight",
                })),
            });
            steps.push({ title, note, activeLine, vars, views });
        }

        function countTrees(n) {
            stack.push(`count(${n})`);
            if (n < 2) {
                const baseTree = {
                    type: "tree",
                    mode: "binary",
                    label: `Base Case (n = ${n})`,
                    emptyText: "∅ (1 empty shape)",
                    root: n === 1 ? { val: "1", state: "found", sublabel: "1 shape" } : null,
                };
                record(`Base case \`countTrees(${n}) = 1\``, "An empty or 1-node tree has exactly $1$ shape.", 2, n, [], {
                    n,
                    returned: 1,
                }, baseTree);
                stack.pop();
                return 1;
            }
            if (dp[n]) {
                const memoTree = {
                    type: "tree",
                    mode: "binary",
                    label: `Cached Subproblem (n = ${n})`,
                    root: { val: `n=${n}`, state: "found", sublabel: `${dp[n]} shapes` },
                };
                record(
                    `Memo hit: \`dp[${n}] = ${dp[n]}\``,
                    `Already computed count for \`n = ${n}\`, return cached value immediately.`,
                    4,
                    n,
                    [n],
                    { n, cached: dp[n] },
                    memoTree
                );
                stack.pop();
                return dp[n];
            }

            for (let i = 0; i < n; i += 1) {
                const leftCount = countTrees(i);
                const rightCount = countTrees(n - 1 - i);
                dp[n] += leftCount * rightCount;
                const splitTree = {
                    type: "tree",
                    mode: "binary",
                    label: `Root Split: ${i} left, ${n - 1 - i} right`,
                    root: {
                        val: `r=${i + 1}`,
                        state: "active",
                        sublabel: `+${leftCount * rightCount} shapes`,
                        leftEdgeState: "highlight",
                        rightEdgeState: "highlight",
                        left: {
                            val: `L (${i})`,
                            state: i < 2 ? "found" : "highlight",
                            sublabel: `${leftCount} ${leftCount === 1 ? "shape" : "shapes"}`,
                        },
                        right: {
                            val: `R (${n - 1 - i})`,
                            state: n - 1 - i < 2 ? "found" : "highlight",
                            sublabel: `${rightCount} ${rightCount === 1 ? "shape" : "shapes"}`,
                        },
                    },
                };
                record(
                    `\`n = ${n}\`, split \`i = ${i}\`: \`+${leftCount} * ${rightCount}\` $\\to$ \`dp[${n}] = ${dp[n]}\``,
                    `Left size \`${i}\` (${leftCount} shapes) $\\times$ right size \`${n - 1 - i}\` (${rightCount} shapes).`,
                    6,
                    n,
                    [i, n - 1 - i],
                    { n, i, leftSize: i, rightSize: n - 1 - i, leftCount, rightCount, [`dp[${n}]`]: dp[n] },
                    splitTree
                );
            }

            stack.pop();
            return dp[n];
        }

        const answer = countTrees(target);

        steps.push({
            title: `Done — \`numTrees(${target}) = ${answer}\``,
            note: `Catalan number $C_{${target}} = ${answer}$ unique binary search tree(s). (* Base cases \`n < 2\` return \`1\` directly without storing in \`dp\`.)`,
            activeLine: 11,
            vars: { n: target, answer },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "n", value: target },
                        { label: "Unique BSTs", value: answer, accent: true },
                    ],
                },
                dpView(target, [], true),
                {
                    type: "tree",
                    mode: "binary",
                    label: `Total Unique BSTs for n = ${target}`,
                    root: {
                        val: `n=${target}`,
                        state: "found",
                        sublabel: `${answer} ${answer === 1 ? "shape" : "shapes"}`,
                    },
                },
            ],
        });

        return steps;
    },
};
