import {
    PALETTE as P, TONES, FONT_MONO, svgEl, fitFontSize, drawPill, drawCard,
    createAtelierCanvas, drawAtelierHeader,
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

                function metrics(y, entries) {
                    const stride = 864 / entries.length;
                    entries.forEach(([name, value, tone = "teal"], i) => {
                        const x = 28 + (i + 0.5) * stride;
                        drawCard(svg, x - stride / 2 + 4, y - 31, stride - 8, 62);
                        label(x, y - 13, name, stride - 24, P.textMuted, 12);
                        label(x, y + 11, value, stride - 24, TONES[tone].fg, 19);
                    });
                }

                paint(state, { svg, label, tile, pill, metrics });
                drawCard(svg, 32, H - 91, 856, 73, TONES[badgeTone].border, 1.2);
                label(460, H - 68, title, 818, TONES[badgeTone].fg, 18);
                label(460, H - 41, note, 818, P.text, 15);
                host.appendChild(svg);
            },
        }],
    };
}

function paint({ n, queens, masks, row, col, reason, total, checks, side, done }, { svg, label, tile, pill, metrics }) {
    const cell = side / n;
    const cx = j => 255 + (j - (n - 1) / 2) * cell;
    const cy = i => 100 + (i + 0.5) * cell;
    const hot = col >= 0 && row < n;
    drawCard(svg, 32, 58, 436, side + 58);
    for (let i = 0; i < n; ++i) {
        label(cx(i), 81, i, 35, P.textMuted, 13);
        label(cx(0) - cell / 2 - 16, cy(i), i, 25, P.textMuted, 13);
        for (let j = 0; j < n; ++j) {
            const queen = queens[i] === j;
            const focus = hot && row === i && col === j;
            const ray = hot && ((!reason || reason === "Column") && j === col ||
                i <= row && ((!reason || reason === "Diagonal") && i - j === row - col ||
                    (!reason || reason === "Anti-diagonal") && i + j === row + col));
            const tone = focus || (queen && ray && reason) ? reason ? "crimson" : "brass" : queen ? "emerald" : ray ? "indigo" : null;
            const ink = tone ? TONES[tone] : null;
            const x = cx(j), y = cy(i);
            drawCard(svg, x - cell / 2 + 1, y - cell / 2 + 1, cell - 2, cell - 2,
                ink?.border ?? P.border, 1, ink?.fill ?? ((i + j) % 2 ? P.cardInner : P.border), 4);
            if (queen) {
                const g = svgEl("g", { transform: `translate(${x} ${y}) scale(${Math.min(1.6, cell / 48)})`, fill: ink.fg });
                g.appendChild(svgEl("path", { d: "M-14 -8 L-6 0 L0 -12 L6 0 L14 -8 L10 8 H-10 Z M-11 11 H11 V14 H-11 Z" }));
                for (const a of [-14, 0, 14]) g.appendChild(svgEl("circle", { cx: a, cy: a ? -10 : -14, r: 2.4 }));
                svg.appendChild(g);
            } else if (focus) label(x, y, reason ? "×" : "·", cell - 8, ink.fg, 25);
        }
    }
    const names = ["Column", "Anti-diagonal", "Diagonal"];
    const slots = [col, row + col, row - col + n];
    const stride = (side + 66) / 3;
    names.forEach((name, k) => {
        const y = 58 + k * stride;
        drawCard(svg, 482, y, 406, stride - 8);
        const tone = reason === name ? "crimson" : masks ? "teal" : "indigo";
        pill(685, y + 23, 216, masks ? name + " mask" : name + " scan", tone);
        if (masks) {
            const width = k ? n * 2 : n;
            const dx = Math.min(36, 378 / width);
            for (let j = 0; j < width; ++j) {
                const set = (masks[k] >> j) & 1;
                tile(685 + (j - (width - 1) / 2) * dx, y + (stride + 27) / 2, dx - 3, 27, set,
                    hot && j === slots[k] ? reason === name ? "crimson" : "brass" : set ? "teal" : "neutral", 13);
            }
        } else {
            const directions = ["Scan all rows", "Up and right", "Up and left"];
            label(685, y + (stride + 25) / 2, reason === name ? "Queen blocks this line" : directions[k], 360, TONES[tone].fg, 16);
        }
    });
    metrics(side + 159, [["row", done ? "–" : row, "brass"], ["column", hot ? col : "–", "indigo"], ["trials", checks], ["solutions", total, "emerald"]]);
}

function countQueens(n, useMasks) {
    const steps = [], queens = Array(n).fill(-1);
    const side = Math.min(384, Math.max(210, n * 72));
    let checks = 0, total = 0, capped = false;
    function emit(row, col, masks, title, note, badge, reason = "") {
        const done = badge === "RETURN";
        if (!done && steps.length >= MAX_TRACE_STEPS) {
            capped = true;
            return;
        }
        const vars = { row, col, checks, total, queens: queens.join(", ") };
        if (masks) [vars.colMask, vars.antiMask, vars.diagMask] = masks;
        steps.push(frame(title, note, vars, { height: side + 295, n, queens: [...queens], masks, row, col, reason, total, checks, side, done },
            badge, reason ? "crimson" : done || badge === "COUNT" ? "emerald" : "brass"));
    }
    function solution(masks) {
        ++total;
        emit(n, -1, masks, `Solution ${total}`, "Every row has a queen. Return one to the parent call.", "COUNT");
        return 1;
    }
    function boardSearch() {
        const board = Array.from({ length: n }, () => Array(n).fill(false));
        function conflict(row, col) {
            for (let r = 0; r < n; ++r) if (board[r][col]) return "Column";
            for (let r = row, c = col; r >= 0 && c >= 0; --r, --c) if (board[r][c]) return "Diagonal";
            for (let r = row, c = col; r >= 0 && c < n; --r, ++c) if (board[r][c]) return "Anti-diagonal";
            return "";
        }
        function dfs(row) {
            if (row === n) return solution(null);
            let count = 0;
            for (let col = 0; col < n; ++col) {
                ++checks;
                const reason = conflict(row, col);
                if (reason) {
                    emit(row, col, null, `${reason} conflict`, "The marked square is attacked. Continue to the next column.", "SKIP", reason);
                    continue;
                }
                board[row][col] = true;
                queens[row] = col;
                emit(row, col, null, `Place at (${row}, ${col})`, "The column and both upward diagonals are clear. Search the next row.", "PLACE");
                count += dfs(row + 1);
                board[row][col] = false;
                queens[row] = -1;
                emit(row, col, null, "Remove this queen", "The branch is complete. Clear the square and try the next column.", "UNDO");
            }
            return count;
        }
        return dfs(0);
    }
    function maskSearch(cols, anti, diag, row) {
        const masks = [cols, anti, diag];
        if (row === n) return solution(masks);
        let count = 0;
        for (let col = 0; col < n; ++col) {
            ++checks;
            const a = 1 << col, b = 1 << (row + col), c = 1 << (row - col + n);
            const reason = cols & a ? "Column" : anti & b ? "Anti-diagonal" : diag & c ? "Diagonal" : "";
            if (reason) {
                emit(row, col, masks, `${reason} bit already set`, "The highlighted bit blocks this placement. Try the next column.", "SKIP", reason);
                continue;
            }
            queens[row] = col;
            emit(row, col, [cols | a, anti | b, diag | c], `Place at (${row}, ${col})`,
                `Set bits ${col}, ${row + col} and ${row - col + n}. Pass the new masks to the next row.`, "PLACE");
            count += maskSearch(cols | a, anti | b, diag | c, row + 1);
            queens[row] = -1;
            emit(row, col, masks, "Restore the parent masks", "The child returned. The caller retains its original three masks.", "UNDO");
        }
        return count;
    }
    const empty = useMasks ? [0, 0, 0] : null;
    emit(0, -1, empty, "Start with an empty board", useMasks ? "Bit zero is on the left. A set bit reserves a column or diagonal." :
        "Try columns from left to right. Check the column, upper left and upper right.", "START");
    const result = useMasks ? maskSearch(0, 0, 0, 0) : boardSearch();
    emit(0, -1, empty, `Return ${result} solution${result === 1 ? "" : "s"}`, capped ? `Playback shows the first ${MAX_TRACE_STEPS} moves. All ${checks} trials contributed to the final count.` :
        "All root branches returned. The board is clear again.", "RETURN");
    Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: capped });
    return steps;
}

const MAX_TRACE_STEPS = 120;

const approach1 = {
    stageOnly: true,
    name: "Approach 1: Board Backtracking",
    subtitle:
        "Scans `board` via `hasConflict(board, row, col)` along the column and both upward diagonals, counting placements with `count += dfs(board, row + 1)`.",
    code: [
        "bool hasConflict(vector<vector<bool>> &board, int row, int col) {",
        "    for (int r = 0; r < board.size(); ++r)",
        "        if (board[r][col]) return true;",
        "    for (int r = row, c = col; r >= 0 && c >= 0; --r, --c)",
        "        if (board[r][c]) return true;",
        "    for (int r = row, c = col; r >= 0 && c < board.size(); --r, ++c)",
        "        if (board[r][c]) return true;",
        "    return false;",
        "}",
        "int dfs(vector<vector<bool>> &board, int row) {",
        "    if (row == board.size()) return 1;",
        "    int count = 0;",
        "    for (int col = 0; col < board[row].size(); ++col) {",
        "        if (hasConflict(board, row, col)) continue;",
        "        board[row][col] = true;",
        "        count += dfs(board, row + 1);",
        "        board[row][col] = false;",
        "    }",
        "    return count;",
        "}",
    ],
    trace(input) {
        const n = input?.n;
        if (!Number.isInteger(n) || n < 1 || n > 8) {
            throw new Error("n must be an integer between 1 and 8.");
        }
        return countQueens(n, false);
    },
};

const approach2 = {
    stageOnly: true,
    name: "Approach 2: Bitmask Backtracking",
    subtitle:
        "Tracks occupied lines in $O(1)$ using `colMask`, `antiMask` (bit `row + col`), and `diagMask` (bit `row - col + n`) passed by value.",
    code: [
        "int dfs(int n, int colMask, int antiMask, int diagMask, int row) {",
        "    if (row == n) return 1;",
        "    int count = 0;",
        "    for (int col = 0; col < n; ++col) {",
        "        int colBit = 1 << col;",
        "        int antiBit = 1 << (row + col);",
        "        int diagBit = 1 << (row - col + n);",
        "        if (colMask & colBit) continue;",
        "        if (antiMask & antiBit) continue;",
        "        if (diagMask & diagBit) continue;",
        "        count += dfs(n, colMask | colBit, antiMask | antiBit, diagMask | diagBit, row + 1);",
        "    }",
        "    return count;",
        "}",
    ],
    trace(input) {
        const n = input?.n;
        if (!Number.isInteger(n) || n < 1 || n > 8) {
            throw new Error("n must be an integer between 1 and 8.");
        }
        return countQueens(n, true);
    },
};

export default {
    stageOnly: true,
    id: 52,
    title: "52. N-Queens II — Counting Solutions",
    presets: [
        { name: "n = 4 (2 solutions)", input: { n: 4 } },
        { name: "n = 1 (1 solution)", input: { n: 1 } },
        { name: "n = 3 (0 solutions)", input: { n: 3 } },
        { name: "n = 5 (10 solutions)", input: { n: 5 } },
    ],
    fields: [
        {
            key: "n",
            label: "n (board size, 1–8)",
            type: "number",
            placeholder: "4",
            min: 1,
            max: 8,
        },
    ],
    approaches: [approach1, approach2],
};
