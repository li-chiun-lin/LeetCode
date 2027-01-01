import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "794. Valid Tic-Tac-Toe State";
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
        const state = build();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const height = 420;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, height - 138);
                const pill = (x, y, w, value, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                plot(svg, width, state, pill);
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal", 44);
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

function plot(svg, width, { cells, x, o, line, wins }, pill) {
    const center = width / 2;
    pill(center - 70, 96, 120, "X × " + x, "teal");
    pill(center + 70, 96, 120, "O × " + o, "indigo");
    [...cells].forEach((c, i) => {
        const cx = center + (i % 3 - 1) * 68, cy = 160 + Math.floor(i / 3) * 68;
        const tone = wins.includes(i) ? TONES.emerald : line.includes(i) ? TONES.brass : TONES.neutral;
        drawCard(svg, cx - 30, cy - 30, 60, 60, tone.border, 2, tone.fill);
        svg.appendChild(svgEl("text", { x: cx, y: cy + 11, "text-anchor": "middle",
            "font-family": FONT_MONO, "font-size": 34, fill: c === "X" ? TONES.teal.fg : TONES.indigo.fg }, c));
    });
}

function trace({ board }) {
    const rows = typeof board === "string" ? JSON.parse(board) : board;
    if (!Array.isArray(rows) || rows.length !== 3 || !rows.every(r => typeof r === "string" && /^[ XO]{3}$/.test(r)))
        throw Error("Use three rows of three X, O or space characters.");
    const cells = rows.join(""), show = playback();
    let x = 0, o = 0, line = [];
    const wins = [];
    const frame = () => ({ cells, x, o, line, wins: wins.slice() });
    for (const c of cells) {
        if (c === "O") o++;
        else if (c === "X") x++;
    }
    show("COUNT", "X must have as many marks as O or one more.", frame);
    if (o > x || Math.abs(o - x) > 1) return show("INVALID", "The turn counts are impossible.", frame, false);
    function win(c) {
        for (line of [[0,1,2], [3,4,5], [6,7,8], [0,3,6], [1,4,7], [2,5,8], [0,4,8], [2,4,6]]) {
            const count = line.filter(i => cells[i] === c).length;
            if (count === 3) wins.push(...line);
            show("CHECK " + c, count + " of 3 squares contain " + c + ".", frame);
            if (count === 3) return true;
        }
        return false;
    }
    const winO = win("O"), winX = win("X");
    line = [];
    const valid = o === x ? !winX : !winO;
    return show(valid ? "VALID" : "INVALID", (o === x ? "X" : "O") +
        (valid ? " has no earlier win." : " won before the last move."), frame, valid);
}

export default {
    id: 794, title, stageOnly: true,
    subtitle: "Count turns, then check whether the player who moved earlier already won.",
    fields: [
        {"key":"board","type":"text","label":"Board (JSON)","placeholder":"[\"XOX\",\"OXO\",\"XOX\"]"}
    ],
    presets: [
        {"name":"Draw","input":{"board":"[\"XOX\",\"XOO\",\"OXX\"]"}},
        {"name":"Both win","input":{"board":"[\"XXX\",\"OOO\",\"   \"]"}},
        {"name":"O starts","input":{"board":"[\"O  \",\"   \",\"   \"]"}},
        {"name":"Open center","input":{"board":"[\"XOX\",\"O O\",\"XOX\"]"}}
    ],
    randomInput() {
        return { board: JSON.stringify(Array.from({ length: 3 }, () =>
            Array.from({ length: 3 }, () => " XO"[roll(3)]).join(""))) };
    },
    code: `class Solution {
    bool win(vector<string>& board, char c)
    {
        // check row
        for (int i = 0; i < 3; ++i)
        {
            int cnt = 0;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            for (int j = 0; j < 3; ++j)
                if (board[i][j] == c)
                    ++ cnt;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (cnt == 3)
                return true;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        // check column
        for (int j = 0; j < 3; ++j)
        {
            int cnt = 0;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            for (int i = 0; i < 3; ++i)
                if (board[i][j] == c)
                    ++ cnt;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (cnt == 3)
                return true;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        // check diagnal
        int cnt = 0;
        for (int i = 0; i < 3; ++i)
            if (board[i][i] == c)
                ++ cnt;
\x20\x20\x20\x20\x20\x20\x20\x20
        if (cnt == 3)
            return true;
\x20\x20\x20\x20\x20\x20\x20\x20
        // check anti-diagnal
        cnt = 0;
        for (int i = 0; i < 3; ++i)
            if (board[i][2 - i] == c)
                ++ cnt;
\x20\x20\x20\x20\x20\x20\x20\x20
        if (cnt == 3)
            return true;
\x20\x20\x20\x20\x20\x20\x20\x20
        return false;
    }
\x20\x20\x20\x20
public:
    bool validTicTacToe(vector<string>& board) {
        // the first player places 'X'
        int cntX = 0;
        int cntO = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (auto &row : board)
            for (char c : row)
            {
                if (c == 'O')
                    ++ cntO;
                else if (c == 'X')
                    ++ cntX;
            }
\x20\x20\x20\x20\x20\x20\x20\x20
        // the second player should not place more pieces than the first player
        // the first player can at most place one more piece than the second player
        if (cntO > cntX || abs(cntO - cntX) > 1)
            return false;
\x20\x20\x20\x20\x20\x20\x20\x20
        // check whether either player has aleady won
        bool winO = win(board, 'O');
        bool winX = win(board, 'X');
\x20\x20\x20\x20\x20\x20\x20\x20
        // if it in the same round and the second player place the last pieces
        // then the first player should not already won
        if (cntO == cntX)
            return ! winX;
        // if it in a new round and the first player place the last pieces
        // the the second player should not won already won
        else
            return ! winO;
    }
};`.split("\n"),
    trace
};
