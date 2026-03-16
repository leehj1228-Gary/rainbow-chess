import { useState, useMemo, useCallback } from "react";

const SIZE = 7;
const RAINBOW = ["빨강", "주황", "노랑", "초록", "파랑", "남색", "보라"];
const HEX = {
  빨강: "#EF4444", 주황: "#FB923C", 노랑: "#FBBF24",
  초록: "#34D399", 파랑: "#60A5FA", 남색: "#818CF8", 보라: "#C084FC",
};
const DARK = {
  빨강: "#DC2626", 주황: "#EA580C", 노랑: "#D97706",
  초록: "#059669", 파랑: "#2563EB", 남색: "#4F46E5", 보라: "#9333EA",
};
const EMOJI = {
  빨강: "🔴", 주황: "🟠", 노랑: "🟡",
  초록: "🟢", 파랑: "🔵", 남색: "🟣", 보라: "💜",
};

function emptyBoard() {
  return Array.from({ length: SIZE }, () => Array(SIZE).fill(null));
}
function cloneBoard(b) {
  return b.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

// P1(아래쪽) 진영: row=6, col 1-5 / P2(위쪽) 진영: row=0, col 1-5
function isZone(row, col, ownerPlayer) {
  if (ownerPlayer === 1) return row === 6 && col >= 1 && col <= 5;
  return row === 0 && col >= 1 && col <= 5;
}
function isOpponentZone(row, col, piecePlayer) {
  return isZone(row, col, piecePlayer === 1 ? 2 : 1);
}

function getPiecesFromBoard(board, player) {
  const pieces = [];
  for (let r = 0; r < SIZE; r++)
    for (let c = 0; c < SIZE; c++)
      if (board[r][c]?.player === player)
        pieces.push({ ...board[r][c], row: r, col: c });
  return pieces;
}

function getHighestAlive(board, player) {
  const pieces = getPiecesFromBoard(board, player);
  if (pieces.length === 0) return 0;
  return Math.max(...pieces.map((p) => p.number));
}

function calcValidMoves(board, row, col) {
  const piece = board[row][col];
  if (!piece) return [];
  const maxSteps = piece.number;
  const result = [];
  const visited = new Set();
  const queue = [[row, col, 0]];
  visited.add(`${row},${col}`);
  const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  while (queue.length > 0) {
    const [cr, cc, steps] = queue.shift();
    if (steps >= maxSteps) continue;
    for (const [dr, dc] of dirs) {
      const nr = cr + dr;
      const nc = cc + dc;
      if (nr < 0 || nr >= SIZE || nc < 0 || nc >= SIZE) continue;
      const key = `${nr},${nc}`;
      if (visited.has(key)) continue;
      visited.add(key);
      if (board[nr][nc]) continue;
      result.push([nr, nc]);
      queue.push([nr, nc, steps + 1]);
    }
  }
  return result;
}

function getAdjacent(row, col) {
  return [[-1, 0], [1, 0], [0, -1], [0, 1]]
    .map(([dr, dc]) => [row + dr, col + dc])
    .filter(([r, c]) => r >= 0 && r < SIZE && c >= 0 && c < SIZE);
}

// ============ Styles ============
const styles = {
  container: {
    minHeight: "100vh",
    background: "linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)",
    color: "white",
    fontFamily: "'Segoe UI', sans-serif",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    padding: "16px",
  },
  title: {
    fontSize: "28px",
    fontWeight: "bold",
    background: "linear-gradient(90deg, #EF4444, #FB923C, #FBBF24, #34D399, #60A5FA, #818CF8, #C084FC)",
    WebkitBackgroundClip: "text",
    WebkitTextFillColor: "transparent",
    marginBottom: "8px",
  },
  card: {
    background: "rgba(255,255,255,0.08)",
    borderRadius: "16px",
    padding: "24px",
    backdropFilter: "blur(10px)",
    border: "1px solid rgba(255,255,255,0.12)",
    maxWidth: "560px",
    width: "100%",
  },
  btn: (color = "#6366F1") => ({
    background: color,
    color: "white",
    border: "none",
    borderRadius: "12px",
    padding: "12px 28px",
    fontSize: "16px",
    fontWeight: "bold",
    cursor: "pointer",
    transition: "transform 0.1s",
  }),
  smallBtn: (color = "#6366F1") => ({
    background: color,
    color: "white",
    border: "none",
    borderRadius: "8px",
    padding: "6px 14px",
    fontSize: "14px",
    fontWeight: "bold",
    cursor: "pointer",
  }),
};

// ============ Sub-Components ============

function MenuScreen({ onStart }) {
  return (
    <div style={{ ...styles.card, textAlign: "center" }}>
      <div style={{ fontSize: "64px", marginBottom: "16px" }}>🌈♟️</div>
      <h1 style={styles.title}>레인보우 체스</h1>
      <p style={{ color: "#94a3b8", marginBottom: "8px", lineHeight: 1.6 }}>
        무지개색 말을 움직여 상대의 말을 잡는 전략 게임!
      </p>
      <p style={{ color: "#64748b", fontSize: "14px", marginBottom: "24px", lineHeight: 1.6 }}>
        7개의 말에 숫자를 배분하고, 상대 말의 숫자를 추론하며 대결하세요.
        <br />상대 말 4개를 잡거나, 상대 진영에서 4턴을 버티면 승리!
      </p>
      <button style={styles.btn("#6366F1")} onClick={onStart}>
        게임 시작
      </button>
    </div>
  );
}

function PassScreen({ targetPlayer, onReady }) {
  return (
    <div style={{ ...styles.card, textAlign: "center" }}>
      <div style={{ fontSize: "48px", marginBottom: "16px" }}>🔄</div>
      <h2 style={{ fontSize: "22px", marginBottom: "12px" }}>
        플레이어 {targetPlayer}에게 기기를 넘겨주세요
      </h2>
      <p style={{ color: "#94a3b8", marginBottom: "24px" }}>
        상대방이 보지 않는지 확인 후 버튼을 누르세요
      </p>
      <button style={styles.btn("#6366F1")} onClick={onReady}>
        준비 완료
      </button>
    </div>
  );
}

function NumberAssign({ player, assignments, onChange, onConfirm }) {
  const nums = assignments[player];
  const total = Object.values(nums).reduce((a, b) => a + b, 0);
  const remaining = 15 - total;
  const valid = remaining === 0;

  const adjust = (color, delta) => {
    const cur = nums[color];
    const next = cur + delta;
    if (next < 1 || next > 9) return;
    const newTotal = total + delta;
    if (newTotal > 15) return;
    onChange(player, { ...nums, [color]: next });
  };

  return (
    <div style={styles.card}>
      <h2 style={{ fontSize: "20px", marginBottom: "4px", textAlign: "center" }}>
        플레이어 {player} - 숫자 배분
      </h2>
      <p style={{ color: "#94a3b8", fontSize: "14px", textAlign: "center", marginBottom: "16px" }}>
        각 말에 숫자를 배분하세요 (합계 15, 각 최소 1)
      </p>
      <div style={{
        background: valid ? "rgba(34,197,94,0.15)" : "rgba(251,191,36,0.15)",
        borderRadius: "10px", padding: "10px", textAlign: "center", marginBottom: "16px",
        border: valid ? "1px solid rgba(34,197,94,0.3)" : "1px solid rgba(251,191,36,0.3)",
      }}>
        <span style={{ fontSize: "15px" }}>
          남은 포인트: <strong style={{ fontSize: "20px", color: valid ? "#34D399" : "#FBBF24" }}>{remaining}</strong>
        </span>
      </div>

      {RAINBOW.map((color) => (
        <div key={color} style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          marginBottom: "8px", padding: "8px 12px",
          background: "rgba(255,255,255,0.05)", borderRadius: "10px",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: "80px" }}>
            <div style={{
              width: "28px", height: "28px", borderRadius: "50%",
              background: HEX[color], border: `2px solid ${DARK[color]}`,
            }} />
            <span style={{ fontSize: "15px" }}>{color}</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <button
              style={styles.smallBtn("#475569")}
              onClick={() => adjust(color, -1)}
              disabled={nums[color] <= 1}
            >−</button>
            <span style={{
              fontSize: "22px", fontWeight: "bold", width: "32px", textAlign: "center",
              color: HEX[color],
            }}>{nums[color]}</span>
            <button
              style={styles.smallBtn("#475569")}
              onClick={() => adjust(color, 1)}
              disabled={remaining <= 0 || nums[color] >= 9}
            >+</button>
          </div>
        </div>
      ))}

      <div style={{ textAlign: "center", marginTop: "20px" }}>
        <button
          style={{ ...styles.btn(valid ? "#6366F1" : "#475569"), opacity: valid ? 1 : 0.5 }}
          onClick={onConfirm}
          disabled={!valid}
        >
          확인
        </button>
      </div>
    </div>
  );
}

function PlacementPhase({ player, board, assignments, placedColors, onPlace, onConfirm }) {
  const [selectedColor, setSelectedColor] = useState(null);
  const unplaced = RAINBOW.filter((c) => !placedColors.includes(c));
  const allPlaced = unplaced.length === 0;

  const placementRows = player === 1 ? [5, 6] : [0, 1];

  const handleCellClick = (r, c) => {
    if (!selectedColor) return;
    if (!placementRows.includes(r)) return;
    if (board[r][c]) return;
    onPlace(selectedColor, r, c);
    setSelectedColor(null);
  };

  return (
    <div style={styles.card}>
      <h2 style={{ fontSize: "20px", marginBottom: "4px", textAlign: "center" }}>
        플레이어 {player} - 말 배치
      </h2>
      <p style={{ color: "#94a3b8", fontSize: "13px", textAlign: "center", marginBottom: "12px" }}>
        {player === 1 ? "아래쪽" : "위쪽"} 2줄에 말을 배치하세요
      </p>

      {/* Color selector */}
      <div style={{
        display: "flex", flexWrap: "wrap", gap: "6px",
        justifyContent: "center", marginBottom: "12px",
      }}>
        {unplaced.map((color) => (
          <button
            key={color}
            onClick={() => setSelectedColor(color)}
            style={{
              width: "40px", height: "40px", borderRadius: "50%",
              background: HEX[color],
              border: selectedColor === color ? "3px solid white" : `3px solid ${DARK[color]}`,
              cursor: "pointer",
              transform: selectedColor === color ? "scale(1.15)" : "scale(1)",
              transition: "all 0.15s",
              boxShadow: selectedColor === color ? `0 0 12px ${HEX[color]}` : "none",
            }}
            title={`${color} (${assignments[player][color]})`}
          />
        ))}
      </div>

      {selectedColor && (
        <p style={{ textAlign: "center", fontSize: "13px", color: HEX[selectedColor], marginBottom: "8px" }}>
          {selectedColor} (숫자: {assignments[player][selectedColor]}) 을 배치할 칸을 선택하세요
        </p>
      )}

      {/* Board */}
      <BoardView
        board={board}
        highlightCells={selectedColor ? placementRows.flatMap((r) =>
          Array.from({ length: SIZE }, (_, c) => (!board[r][c] ? [r, c] : null)).filter(Boolean)
        ) : []}
        onCellClick={handleCellClick}
        showNumbers={player}
        zoneHighlight={true}
      />

      {allPlaced && (
        <div style={{ textAlign: "center", marginTop: "16px" }}>
          <button style={styles.btn("#6366F1")} onClick={onConfirm}>
            배치 완료
          </button>
        </div>
      )}
    </div>
  );
}

function BoardView({
  board, highlightCells = [], selectedCell = null, onCellClick,
  showNumbers = null, zoneHighlight = false, currentPlayer = null,
  zoneTurns = {},
}) {
  const cellSize = 58;

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
      {/* Column labels */}
      <div style={{ display: "flex", marginLeft: "24px" }}>
        {Array.from({ length: SIZE }, (_, i) => (
          <div key={i} style={{
            width: cellSize, textAlign: "center",
            fontSize: "12px", color: "#64748b",
          }}>{String.fromCharCode(65 + i)}</div>
        ))}
      </div>

      {Array.from({ length: SIZE }, (_, r) => (
        <div key={r} style={{ display: "flex", alignItems: "center" }}>
          <div style={{ width: "24px", fontSize: "12px", color: "#64748b", textAlign: "center" }}>
            {r + 1}
          </div>
          {Array.from({ length: SIZE }, (_, c) => {
            const piece = board[r][c];
            const isHighlight = highlightCells.some(([hr, hc]) => hr === r && hc === c);
            const isSelected = selectedCell && selectedCell[0] === r && selectedCell[1] === c;
            const isP1Zone = isZone(r, c, 1);
            const isP2Zone = isZone(r, c, 2);
            const zoneKey = piece ? `${piece.player}-${piece.color}` : null;
            const zt = zoneKey ? (zoneTurns[zoneKey] || 0) : 0;

            let bg = (r + c) % 2 === 0 ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.02)";
            if (zoneHighlight && isP1Zone) bg = "rgba(59,130,246,0.12)";
            if (zoneHighlight && isP2Zone) bg = "rgba(239,68,68,0.12)";
            if (isHighlight) bg = "rgba(34,197,94,0.25)";
            if (isSelected) bg = "rgba(251,191,36,0.3)";

            return (
              <div
                key={c}
                onClick={() => onCellClick && onCellClick(r, c)}
                style={{
                  width: cellSize, height: cellSize,
                  background: bg,
                  border: isSelected
                    ? "2px solid #FBBF24"
                    : isHighlight
                    ? "2px solid rgba(34,197,94,0.5)"
                    : "1px solid rgba(255,255,255,0.08)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  cursor: onCellClick ? "pointer" : "default",
                  position: "relative",
                  transition: "background 0.15s",
                }}
              >
                {piece && (
                  <div style={{
                    width: 40, height: 40, borderRadius: "50%",
                    background: `radial-gradient(circle at 35% 35%, ${HEX[piece.color]}, ${DARK[piece.color]})`,
                    border: `3px solid ${piece.player === 1 ? "rgba(59,130,246,0.6)" : "rgba(239,68,68,0.6)"}`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    boxShadow: `0 2px 8px ${HEX[piece.color]}44`,
                    position: "relative",
                  }}>
                    {showNumbers === piece.player && (
                      <span style={{
                        fontSize: "16px", fontWeight: "bold",
                        color: "white", textShadow: "0 1px 3px rgba(0,0,0,0.6)",
                      }}>{piece.number}</span>
                    )}
                    {/* Player indicator */}
                    <div style={{
                      position: "absolute", bottom: -4, right: -4,
                      width: 14, height: 14, borderRadius: "50%",
                      background: piece.player === 1 ? "#3B82F6" : "#EF4444",
                      border: "2px solid #1e1b4b",
                      fontSize: "8px", display: "flex", alignItems: "center", justifyContent: "center",
                    }}>
                      {piece.player}
                    </div>
                  </div>
                )}
                {/* Zone turn indicator */}
                {zt > 0 && (
                  <div style={{
                    position: "absolute", top: 2, right: 2,
                    background: "#FBBF24", color: "#000", borderRadius: "4px",
                    fontSize: "10px", fontWeight: "bold", padding: "1px 4px",
                  }}>{zt}/4</div>
                )}
                {/* Zone marker */}
                {zoneHighlight && (isP1Zone || isP2Zone) && !piece && (
                  <div style={{
                    fontSize: "10px", color: isP1Zone ? "rgba(59,130,246,0.4)" : "rgba(239,68,68,0.4)",
                  }}>{isP1Zone ? "P1" : "P2"}</div>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function BattleScreen({ results, onContinue }) {
  return (
    <div style={styles.card}>
      <h2 style={{ fontSize: "20px", textAlign: "center", marginBottom: "16px" }}>⚔️ 대결 결과</h2>
      {results.map((r, i) => (
        <div key={i} style={{
          background: "rgba(255,255,255,0.05)", borderRadius: "12px",
          padding: "14px", marginBottom: "10px",
          border: "1px solid rgba(255,255,255,0.1)",
        }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "16px" }}>
            <div style={{ textAlign: "center" }}>
              <div style={{
                width: 44, height: 44, borderRadius: "50%", margin: "0 auto 4px",
                background: `radial-gradient(circle at 35% 35%, ${HEX[r.attColor]}, ${DARK[r.attColor]})`,
                border: `3px solid ${r.attPlayer === 1 ? "#3B82F6" : "#EF4444"}`,
                display: "flex", alignItems: "center", justifyContent: "center",
                opacity: r.attLost ? 0.3 : 1,
              }}>
                <span style={{ color: "white", fontWeight: "bold", fontSize: "18px" }}>{r.attNum}</span>
              </div>
              <span style={{ fontSize: "12px", color: "#94a3b8" }}>P{r.attPlayer} {r.attColor}</span>
            </div>
            <div style={{ fontSize: "24px" }}>⚔️</div>
            <div style={{ textAlign: "center" }}>
              <div style={{
                width: 44, height: 44, borderRadius: "50%", margin: "0 auto 4px",
                background: `radial-gradient(circle at 35% 35%, ${HEX[r.defColor]}, ${DARK[r.defColor]})`,
                border: `3px solid ${r.defPlayer === 1 ? "#3B82F6" : "#EF4444"}`,
                display: "flex", alignItems: "center", justifyContent: "center",
                opacity: r.defLost ? 0.3 : 1,
              }}>
                <span style={{ color: "white", fontWeight: "bold", fontSize: "18px" }}>{r.defNum}</span>
              </div>
              <span style={{ fontSize: "12px", color: "#94a3b8" }}>P{r.defPlayer} {r.defColor}</span>
            </div>
          </div>
          <div style={{ textAlign: "center", marginTop: "8px", fontSize: "14px" }}>
            {r.special && <div style={{ color: "#FBBF24", fontSize: "12px" }}>{r.special}</div>}
            {r.draw ? (
              <span style={{ color: "#94a3b8" }}>무승부 - 둘 다 생존</span>
            ) : r.attLost && r.defLost ? (
              <span style={{ color: "#F87171" }}>둘 다 제거됨</span>
            ) : r.attLost ? (
              <span style={{ color: HEX[r.defColor] }}>P{r.defPlayer} {r.defColor} 승리!</span>
            ) : (
              <span style={{ color: HEX[r.attColor] }}>P{r.attPlayer} {r.attColor} 승리!</span>
            )}
          </div>
        </div>
      ))}
      <div style={{ textAlign: "center", marginTop: "16px" }}>
        <button style={styles.btn("#6366F1")} onClick={onContinue}>계속</button>
      </div>
    </div>
  );
}

function GameOverScreen({ winner, reason, onRestart }) {
  return (
    <div style={{ ...styles.card, textAlign: "center" }}>
      <div style={{ fontSize: "64px", marginBottom: "12px" }}>🏆</div>
      <h2 style={{ fontSize: "26px", marginBottom: "8px" }}>
        플레이어 {winner} 승리!
      </h2>
      <p style={{ color: "#94a3b8", marginBottom: "24px" }}>{reason}</p>
      <button style={styles.btn("#6366F1")} onClick={onRestart}>
        다시 하기
      </button>
    </div>
  );
}

// ============ Main Component ============
export default function RainbowChess() {
  const [phase, setPhase] = useState("menu");
  const [board, setBoard] = useState(emptyBoard);
  const [assignments, setAssignments] = useState({
    1: Object.fromEntries(RAINBOW.map((c) => [c, 1])),
    2: Object.fromEntries(RAINBOW.map((c) => [c, 1])),
  });
  const [placedColors, setPlacedColors] = useState({ 1: [], 2: [] });
  const [currentPlayer, setCurrentPlayer] = useState(1);
  const [selected, setSelected] = useState(null);
  const [validMoves, setValidMoves] = useState([]);
  const [captures, setCaptures] = useState({ 1: 0, 2: 0 });
  const [zoneTurns, setZoneTurns] = useState({});
  const [battleResults, setBattleResults] = useState([]);
  const [winner, setWinner] = useState(null);
  const [winReason, setWinReason] = useState("");
  const [firstPlayer, setFirstPlayer] = useState(1);
  const [turnCount, setTurnCount] = useState(0);
  const [showMyNumbers, setShowMyNumbers] = useState(false);

  // ---- Reset ----
  const resetGame = () => {
    setPhase("menu");
    setBoard(emptyBoard());
    setAssignments({
      1: Object.fromEntries(RAINBOW.map((c) => [c, 1])),
      2: Object.fromEntries(RAINBOW.map((c) => [c, 1])),
    });
    setPlacedColors({ 1: [], 2: [] });
    setCurrentPlayer(1);
    setSelected(null);
    setValidMoves([]);
    setCaptures({ 1: 0, 2: 0 });
    setZoneTurns({});
    setBattleResults([]);
    setWinner(null);
    setWinReason("");
    setTurnCount(0);
    setShowMyNumbers(false);
  };

  // ---- Number assignment ----
  const handleAssignChange = (player, nums) => {
    setAssignments((prev) => ({ ...prev, [player]: nums }));
  };

  // ---- Placement ----
  const handlePlace = (color, row, col) => {
    const player = phase === "place1" ? 1 : 2;
    const newBoard = cloneBoard(board);
    newBoard[row][col] = {
      player,
      color,
      number: assignments[player][color],
    };
    setBoard(newBoard);
    setPlacedColors((prev) => ({
      ...prev,
      [player]: [...prev[player], color],
    }));
  };

  // ---- Movement & Combat ----
  const handleCellClick = useCallback(
    (r, c) => {
      if (phase !== "play") return;

      const piece = board[r][c];

      // If no piece selected, select own piece
      if (!selected) {
        if (piece && piece.player === currentPlayer) {
          const moves = calcValidMoves(board, r, c);
          if (moves.length > 0) {
            setSelected([r, c]);
            setValidMoves(moves);
          }
        }
        return;
      }

      // If clicking the same piece, deselect
      if (selected[0] === r && selected[1] === c) {
        setSelected(null);
        setValidMoves([]);
        return;
      }

      // If clicking another own piece, switch selection
      if (piece && piece.player === currentPlayer) {
        const moves = calcValidMoves(board, r, c);
        if (moves.length > 0) {
          setSelected([r, c]);
          setValidMoves(moves);
        }
        return;
      }

      // If clicking a valid move target
      const isValidTarget = validMoves.some(([mr, mc]) => mr === r && mc === c);
      if (!isValidTarget) return;

      // Execute move
      const newBoard = cloneBoard(board);
      const movingPiece = { ...newBoard[selected[0]][selected[1]] };
      newBoard[selected[0]][selected[1]] = null;
      newBoard[r][c] = movingPiece;

      // Check adjacent for battles
      const adjacent = getAdjacent(r, c);
      const opponents = adjacent
        .filter(([ar, ac]) => newBoard[ar][ac] && newBoard[ar][ac].player !== currentPlayer)
        .map(([ar, ac]) => ({ row: ar, col: ac, ...newBoard[ar][ac] }));

      if (opponents.length > 0) {
        // Resolve battles
        const results = [];
        let attackerLost = false;
        const opponentsToRemove = [];
        const opponentPlayer = currentPlayer === 1 ? 2 : 1;

        // Get highest alive for both sides (from the NEW board state before removals)
        const highestOpp = getHighestAlive(newBoard, opponentPlayer);
        const highestMine = getHighestAlive(newBoard, currentPlayer);

        for (const opp of opponents) {
          let attWins = movingPiece.number > opp.number;
          let defWins = opp.number > movingPiece.number;
          let draw = movingPiece.number === opp.number;
          let special = null;

          // Special: 1 beats opponent's highest
          if (movingPiece.number === 1 && opp.number === highestOpp) {
            attWins = true;
            defWins = false;
            draw = false;
            special = "숫자 1 특수 능력! 상대 최고 숫자를 이김!";
          } else if (opp.number === 1 && movingPiece.number === highestMine) {
            attWins = false;
            defWins = true;
            draw = false;
            special = "숫자 1 특수 능력! 상대 최고 숫자를 이김!";
          }

          results.push({
            attPlayer: currentPlayer,
            attColor: movingPiece.color,
            attNum: movingPiece.number,
            attLost: defWins,
            defPlayer: opponentPlayer,
            defColor: opp.color,
            defNum: opp.number,
            defLost: attWins,
            draw,
            special,
          });

          if (defWins) attackerLost = true;
          if (attWins) opponentsToRemove.push([opp.row, opp.col]);
        }

        // Apply removals
        let newCaptures = { ...captures };
        for (const [or, oc] of opponentsToRemove) {
          // Remove zone tracking for removed piece
          const removedPiece = newBoard[or][oc];
          if (removedPiece) {
            const zKey = `${removedPiece.player}-${removedPiece.color}`;
            setZoneTurns((prev) => {
              const next = { ...prev };
              delete next[zKey];
              return next;
            });
          }
          newBoard[or][oc] = null;
          newCaptures[currentPlayer] = (newCaptures[currentPlayer] || 0) + 1;
        }
        if (attackerLost) {
          const zKey = `${movingPiece.player}-${movingPiece.color}`;
          setZoneTurns((prev) => {
            const next = { ...prev };
            delete next[zKey];
            return next;
          });
          newBoard[r][c] = null;
          newCaptures[opponentPlayer] = (newCaptures[opponentPlayer] || 0) + 1;
        }

        setBoard(newBoard);
        setCaptures(newCaptures);
        setBattleResults(results);
        setSelected(null);
        setValidMoves([]);

        // Check capture win
        if (newCaptures[1] >= 4) {
          setWinner(1);
          setWinReason("상대 말 4개를 잡았습니다!");
          setPhase("battle"); // Show battle first, then gameover
          return;
        }
        if (newCaptures[2] >= 4) {
          setWinner(2);
          setWinReason("상대 말 4개를 잡았습니다!");
          setPhase("battle");
          return;
        }

        setPhase("battle");
      } else {
        // No battle - just move
        setBoard(newBoard);
        setSelected(null);
        setValidMoves([]);
        endTurn(newBoard);
      }
    },
    [phase, board, selected, validMoves, currentPlayer, captures]
  );

  const endTurn = useCallback(
    (currentBoard) => {
      const opponentPlayer = currentPlayer === 1 ? 2 : 1;

      // Update zone turns: for each piece of the OPPONENT currently in the current player's zone
      // (meaning those are the opponent's pieces invading)
      // Actually: track pieces of CURRENT player in OPPONENT's zone
      setZoneTurns((prev) => {
        const next = { ...prev };
        // For each piece on the board that belongs to any player, if it's in the opponent's zone, increment
        for (let r = 0; r < SIZE; r++) {
          for (let c = 0; c < SIZE; c++) {
            const p = currentBoard[r][c];
            if (!p) continue;
            const zKey = `${p.player}-${p.color}`;
            if (isOpponentZone(r, c, p.player)) {
              // Only increment at the end of the OPPONENT's turn (gives opponent a chance to remove)
              if (p.player !== currentPlayer) {
                // Current player just moved; the opponent's pieces in current player's zone survive
                next[zKey] = (next[zKey] || 0) + 1;
              }
            } else {
              // Not in zone, reset
              if (next[zKey]) delete next[zKey];
            }
          }
        }

        // Check zone win
        for (const [key, count] of Object.entries(next)) {
          if (count >= 4) {
            const winP = parseInt(key.split("-")[0]);
            setTimeout(() => {
              setWinner(winP);
              setWinReason("상대 진영에서 4턴을 버텼습니다!");
              setPhase("gameover");
            }, 100);
          }
        }

        return next;
      });

      setTurnCount((t) => t + 1);
      setCurrentPlayer(opponentPlayer);
      setShowMyNumbers(false);
      setPhase("turnPass");
    },
    [currentPlayer]
  );

  const handleBattleContinue = () => {
    if (winner) {
      setPhase("gameover");
      return;
    }
    endTurn(board);
  };

  // ---- Check if current player can move ----
  const canCurrentPlayerMove = useMemo(() => {
    if (phase !== "play") return true;
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (board[r][c]?.player === currentPlayer) {
          if (calcValidMoves(board, r, c).length > 0) return true;
        }
      }
    }
    return false;
  }, [board, currentPlayer, phase]);

  // Auto-skip if can't move
  const handleSkipTurn = () => {
    endTurn(board);
  };

  // ============ Phase Router ============
  if (phase === "menu") {
    return (
      <div style={styles.container}>
        <MenuScreen onStart={() => setPhase("assign1")} />
      </div>
    );
  }

  if (phase === "assign1") {
    return (
      <div style={styles.container}>
        <NumberAssign
          player={1}
          assignments={assignments}
          onChange={handleAssignChange}
          onConfirm={() => setPhase("pass1")}
        />
      </div>
    );
  }

  if (phase === "pass1") {
    return (
      <div style={styles.container}>
        <PassScreen targetPlayer={2} onReady={() => setPhase("assign2")} />
      </div>
    );
  }

  if (phase === "assign2") {
    return (
      <div style={styles.container}>
        <NumberAssign
          player={2}
          assignments={assignments}
          onChange={handleAssignChange}
          onConfirm={() => setPhase("pass2")}
        />
      </div>
    );
  }

  if (phase === "pass2") {
    return (
      <div style={styles.container}>
        <PassScreen targetPlayer={1} onReady={() => setPhase("place1")} />
      </div>
    );
  }

  if (phase === "place1") {
    return (
      <div style={styles.container}>
        <PlacementPhase
          player={1}
          board={board}
          assignments={assignments}
          placedColors={placedColors[1]}
          onPlace={handlePlace}
          onConfirm={() => setPhase("pass3")}
        />
      </div>
    );
  }

  if (phase === "pass3") {
    return (
      <div style={styles.container}>
        <PassScreen targetPlayer={2} onReady={() => setPhase("place2")} />
      </div>
    );
  }

  if (phase === "place2") {
    return (
      <div style={styles.container}>
        <PlacementPhase
          player={2}
          board={board}
          assignments={assignments}
          placedColors={placedColors[2]}
          onPlace={handlePlace}
          onConfirm={() => {
            // Determine first player randomly
            const fp = Math.random() < 0.5 ? 1 : 2;
            setFirstPlayer(fp);
            setCurrentPlayer(fp);
            setPhase("turnPass");
          }}
        />
      </div>
    );
  }

  if (phase === "turnPass") {
    return (
      <div style={styles.container}>
        <div style={{ ...styles.card, textAlign: "center" }}>
          <div style={{ fontSize: "48px", marginBottom: "12px" }}>
            {currentPlayer === 1 ? "🔵" : "🔴"}
          </div>
          <h2 style={{ fontSize: "22px", marginBottom: "8px" }}>
            플레이어 {currentPlayer}의 차례
          </h2>
          <p style={{ color: "#94a3b8", marginBottom: "8px", fontSize: "14px" }}>
            턴 {turnCount + 1} | P1 잡은 수: {captures[1]} | P2 잡은 수: {captures[2]}
          </p>
          <p style={{ color: "#64748b", fontSize: "13px", marginBottom: "20px" }}>
            상대방이 보지 않는지 확인 후 시작하세요
          </p>
          <button style={styles.btn("#6366F1")} onClick={() => { setPhase("play"); setShowMyNumbers(false); }}>
            시작
          </button>
        </div>
      </div>
    );
  }

  if (phase === "battle") {
    return (
      <div style={styles.container}>
        <BattleScreen results={battleResults} onContinue={handleBattleContinue} />
      </div>
    );
  }

  if (phase === "gameover") {
    return (
      <div style={styles.container}>
        <GameOverScreen winner={winner} reason={winReason} onRestart={resetGame} />
      </div>
    );
  }

  // ---- Main Play Phase ----
  if (phase === "play") {
    return (
      <div style={styles.container}>
        <div style={styles.card}>
          {/* Header */}
          <div style={{
            display: "flex", justifyContent: "space-between", alignItems: "center",
            marginBottom: "12px",
          }}>
            <div>
              <span style={{
                fontSize: "16px", fontWeight: "bold",
                color: currentPlayer === 1 ? "#60A5FA" : "#F87171",
              }}>
                {currentPlayer === 1 ? "🔵" : "🔴"} 플레이어 {currentPlayer}
              </span>
              <span style={{ color: "#64748b", fontSize: "13px", marginLeft: "8px" }}>
                턴 {turnCount + 1}
              </span>
            </div>
            <div style={{ display: "flex", gap: "8px" }}>
              <button
                style={styles.smallBtn(showMyNumbers ? "#059669" : "#475569")}
                onClick={() => setShowMyNumbers(!showMyNumbers)}
              >
                {showMyNumbers ? "숫자 숨기기" : "내 숫자 보기"}
              </button>
            </div>
          </div>

          {/* Score */}
          <div style={{
            display: "flex", justifyContent: "center", gap: "24px",
            marginBottom: "12px", fontSize: "14px",
          }}>
            <span style={{ color: "#60A5FA" }}>🔵 P1 잡은 수: {captures[1]}/4</span>
            <span style={{ color: "#F87171" }}>🔴 P2 잡은 수: {captures[2]}/4</span>
          </div>

          {/* Instructions */}
          <p style={{
            textAlign: "center", fontSize: "13px", color: "#94a3b8",
            marginBottom: "10px",
          }}>
            {!selected
              ? "이동할 말을 선택하세요"
              : "이동할 위치를 선택하세요 (말 다시 클릭: 취소)"}
          </p>

          {/* Board */}
          <BoardView
            board={board}
            highlightCells={validMoves}
            selectedCell={selected}
            onCellClick={handleCellClick}
            showNumbers={showMyNumbers ? currentPlayer : null}
            zoneHighlight={true}
            currentPlayer={currentPlayer}
            zoneTurns={zoneTurns}
          />

          {/* Can't move */}
          {!canCurrentPlayerMove && (
            <div style={{ textAlign: "center", marginTop: "16px" }}>
              <p style={{ color: "#F87171", marginBottom: "8px" }}>이동 가능한 말이 없습니다!</p>
              <button style={styles.btn("#EF4444")} onClick={handleSkipTurn}>
                턴 넘기기
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return null;
}