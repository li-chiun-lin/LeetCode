/**
 * Algorithm-family taxonomy mapping display topic tags from site/problems.json
 * into ordered groups for topic <optgroup> labels and family-based browsing.
 */
export const ALGORITHM_FAMILIES = [
    {
        id: "dp",
        label: "Dynamic Programming",
        tags: [
            "Dynamic Programming",
            "Memoization",
            "Knapsack Problem",
            "0-1 Knapsack",
            "Complete Knapsack",
            "Multiple Knapsack",
            "Mixed Knapsack",
            "DP on Trees",
            "Longest Common Subsequence",
            "Longest Increasing Subsequence",
        ],
    },
    {
        id: "arrays-windows",
        label: "Arrays, Windows & Linear Scans",
        tags: [
            "Array",
            "Matrix",
            "Two Pointers",
            "Sliding Window",
            "Prefix Sum",
            "Sweep Line",
            "Counting",
            "Simulation",
            "Boyer–Moore Majority Vote Algorithm",
        ],
    },
    {
        id: "search-backtracking",
        label: "Search, Backtracking & Recursion",
        tags: [
            "Binary Search",
            "Ternary Search",
            "Depth-First Search",
            "Breadth-First Search",
            "0-1 BFS",
            "Bidirectional Search",
            "A* Search",
            "Heuristic Search",
            "Backtracking",
            "Recursion",
            "Divide and Conquer",
            "Meet in the Middle",
            "Brute-Force Search",
            "Algorithm X",
            "Dancing Links",
            "Enumeration",
        ],
    },
    {
        id: "trees-ranges",
        label: "Trees & Range Queries",
        tags: [
            "Tree",
            "Binary Tree",
            "Binary Search Tree",
            "Trie",
            "Segment Tree",
            "Binary Indexed Tree",
            "Cartesian Tree",
            "Sparse Table",
            "Range Minimum/Maximum Query",
            "Sqrt Decomposition",
            "Binary Lifting",
            "Lowest Common Ancestor",
            "Li Chao Tree",
            "Persistent Data Structure",
            "K-D Tree",
            "Treap",
        ],
    },
    {
        id: "graphs-flow",
        label: "Graphs & Network Flow",
        tags: [
            "Graph Theory",
            "Directed Acyclic Graph",
            "Topological Sort",
            "Union-Find",
            "Shortest Path",
            "Dijkstra's Algorithm",
            "Bellman–Ford Algorithm",
            "Floyd–Warshall Algorithm",
            "K Shortest Path",
            "Minimum Spanning Tree",
            "Kruskal's Algorithm",
            "Prim's Algorithm",
            "Borůvka's Algorithm",
            "Strongly Connected Component",
            "Tarjan's SCC Algorithm",
            "Kosaraju's Algorithm",
            "Biconnected Component",
            "Articulation Point",
            "Bridge (Graph)",
            "Bipartite Graph",
            "Graph Coloring",
            "Eulerian Graph",
            "Semi-Eulerian Graph",
            "Eulerian Path",
            "Eulerian Circuit",
            "Hamiltonian Path",
            "Planar Graph",
            "Flow Network",
            "Maximum Flow",
            "Minimum Cut",
            "Minimum-Cost Flow",
            "Dinic's Algorithm",
            "Edmonds–Karp Algorithm",
            "Push-Relabel Algorithm",
            "MPM Algorithm",
            "Successive Shortest Path Algorithm",
            "Matching (Graph)",
            "Maximum Matching",
            "Perfect Matching",
            "Hungarian Algorithm",
        ],
    },
    {
        id: "strings",
        label: "Strings & Pattern Matching",
        tags: [
            "String",
            "String Matching",
            "Knuth–Morris–Pratt Algorithm",
            "Boyer–Moore String-Search Algorithm",
            "Z Algorithm",
            "Rolling Hash",
            "Hash Function",
            "Manacher",
            "Suffix Array",
            "Suffix Automaton",
            "Suffix Tree",
            "Palindromic Tree",
            "Aho–Corasick Algorithm",
            "Lyndon Factorization",
            "Lexicographically Minimal String Rotation",
            "Bracket Sequences",
        ],
    },
    {
        id: "sorting-heaps",
        label: "Sorting, Selection & Heaps",
        tags: [
            "Sorting",
            "Sort",
            "Merge Sort",
            "Quicksort",
            "Quickselect",
            "Bubble Sort",
            "Bucket Sort",
            "Counting Sort",
            "Radix Sort",
            "Timsort",
            "Tournament Sort",
            "Heap (Priority Queue)",
            "Ordered Set",
        ],
    },
    {
        id: "linear-design",
        label: "Linear Structures & Design",
        tags: [
            "Linked List",
            "Doubly-Linked List",
            "Floyd's Cycle Finding Algorithm",
            "Stack",
            "Monotonic Stack",
            "Queue",
            "Monotonic Queue",
            "Hash Table",
            "Design",
            "Data Stream",
            "Iterator",
        ],
    },
    {
        id: "greedy-games",
        label: "Greedy, Game Theory & Randomized",
        tags: [
            "Greedy",
            "Game Theory",
            "Minimax",
            "Nim Game",
            "Impartial Game",
            "Sprague–Grundy Theorem",
            "Zero-Sum Game",
            "Brainteaser",
            "Randomized",
            "Rejection Sampling",
            "Reservoir Sampling",
            "Probability and Statistics",
        ],
    },
    {
        id: "math-geometry",
        label: "Math, Bits & Geometry",
        tags: [
            "Math",
            "Number Theory",
            "Combinatorics",
            "Inclusion-Exclusion Principle",
            "Pigeonhole Principle",
            "Euclidean Algorithm",
            "Extended Euclidean Algorithm",
            "Greatest Common Divisor",
            "Least Common Multiple",
            "Bézout's Lemma",
            "Primality Test",
            "Prime Factorization",
            "Prime Number Sieve",
            "Sieve Theory",
            "Fermat's Little Theorem",
            "Euler's Theorem",
            "Euler's Totient Function",
            "Linear Algebra",
            "Newton's Method",
            "Geometry",
            "Convex Hull",
            "Polygons",
            "Triangulation",
            "Bit Manipulation",
            "Bitmask",
        ],
    },
    {
        id: "specialized",
        label: "Specialized & Misc",
        tags: [
            "Concurrency",
            "Interactive",
            "Algorithms",
        ],
    },
];

export const FALLBACK_FAMILY = ALGORITHM_FAMILIES[ALGORITHM_FAMILIES.length - 1];

const TAG_TO_FAMILY = new Map();
for (const family of ALGORITHM_FAMILIES) {
    for (const tag of family.tags) {
        TAG_TO_FAMILY.set(tag, family);
    }
}

/**
 * Return the algorithm family object for a display tag name.
 * @param {string} tag
 * @returns {{ id: string, label: string, tags: string[] }}
 */
export function getFamilyForTag(tag) {
    return TAG_TO_FAMILY.get(tag) || FALLBACK_FAMILY;
}

/**
 * Return all distinct algorithm families matching a problem's tags,
 * preserving the canonical order defined in ALGORITHM_FAMILIES.
 * @param {string[]|undefined} tags
 * @returns {Array<{ id: string, label: string, tags: string[] }>}
 */
export function getFamiliesForTags(tags) {
    if (!Array.isArray(tags) || tags.length === 0) {
        return [FALLBACK_FAMILY];
    }
    const matchedIds = new Set();
    for (const tag of tags) {
        matchedIds.add(getFamilyForTag(tag).id);
    }
    return ALGORITHM_FAMILIES.filter((family) => matchedIds.has(family.id));
}
