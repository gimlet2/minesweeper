const App = (document) => {
  const canvas = document.getElementById('main');
  const ctx = canvas.getContext('2d');

  class GameField {
    constructor(width, height, cols, rows, margin = 2, mineCount = 10) {
      this.width = width;
      this.height = height;
      this.cols = cols;
      this.rows = rows;
      this.margin = margin;
      this.mineCount = mineCount;

      // Calculate cell size and offsets
      const availableWidth = Math.max(0, width - 2 * margin);
      const availableHeight = Math.max(0, height - 2 * margin);
      this.cellSize = Math.min(availableWidth / cols, availableHeight / rows);
      this.offsetX = margin + (availableWidth - cols * this.cellSize) / 2;
      this.offsetY = margin + (availableHeight - rows * this.cellSize) / 2;

      this.reset();
    }

    reset() {
      // Create cells
      this.cells = Array.from({ length: this.rows }, () =>
        Array.from({ length: this.cols }, () => ({
          isMine: false,
          isRevealed: false,
          isFlagged: false,
          neighborMines: 0
        }))
      );
      this.gameOver = false;
      this.gameWon = false;
      this.firstClick = true;
    }

    placeMines(excludeRow, excludeCol) {
      let placed = 0;
      while (placed < this.mineCount) {
        const r = Math.floor(Math.random() * this.rows);
        const c = Math.floor(Math.random() * this.cols);
        if ((r === excludeRow && c === excludeCol) || this.cells[r][c].isMine) continue;
        this.cells[r][c].isMine = true;
        placed++;
      }
      // Calculate neighbor mine counts
      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          this.cells[r][c].neighborMines = this.cells[r][c].isMine ? 0 : this.countNeighborMines(r, c);
        }
      }
    }

    countNeighborMines(row, col) {
      let count = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = row + dr, nc = col + dc;
          if (nr >= 0 && nr < this.rows && nc >= 0 && nc < this.cols && this.cells[nr][nc].isMine) count++;
        }
      }
      return count;
    }

    revealCell(row, col) {
      if (
        row < 0 || row >= this.rows ||
        col < 0 || col >= this.cols ||
        this.cells[row][col].isRevealed ||
        this.cells[row][col].isFlagged
      ) return;

      if (this.firstClick) {
        this.placeMines(row, col);
        this.firstClick = false;
      }

      const cell = this.cells[row][col];
      cell.isRevealed = true;

      if (cell.isMine) {
        this.gameOver = true;
        this.revealAllMines();
        return;
      }

      if (!cell.neighborMines) {
        for (let dr = -1; dr <= 1; dr++)
          for (let dc = -1; dc <= 1; dc++)
            if (dr || dc) this.revealCell(row + dr, col + dc);
      }
      this.checkWin();
    }

    toggleFlag(row, col) {
      if (
        row < 0 || row >= this.rows ||
        col < 0 || col >= this.cols ||
        this.cells[row][col].isRevealed || this.gameOver
      ) return;
      this.cells[row][col].isFlagged = !this.cells[row][col].isFlagged;
    }

    revealAllMines() {
      this.cells.forEach(row =>
        row.forEach(cell => {
          if (cell.isMine) cell.isRevealed = true;
        })
      );
    }

    checkWin() {
      let revealed = 0;
      for (let r = 0; r < this.rows; r++)
        for (let c = 0; c < this.cols; c++)
          if (this.cells[r][c].isRevealed && !this.cells[r][c].isMine) revealed++;
      if (revealed === this.rows * this.cols - this.mineCount) {
        this.gameOver = this.gameWon = true;
      }
    }

    drawGrid(ctx) {
      const x0 = this.offsetX, y0 = this.offsetY;
      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          const x = x0 + c * this.cellSize, y = y0 + r * this.cellSize;
          const cell = this.cells[r][c];
          // Cell background
          ctx.fillStyle = cell.isRevealed
            ? cell.isMine ? '#ff4444' : '#e0e0e0'
            : '#aaaaaa';
          ctx.fillRect(x, y, this.cellSize, this.cellSize);

          if (cell.isRevealed) {
            if (cell.isMine) {
              ctx.fillStyle = 'black';
              ctx.beginPath();
              ctx.arc(x + this.cellSize / 2, y + this.cellSize / 2, this.cellSize * 0.25, 0, Math.PI * 2);
              ctx.fill();
            } else if (cell.neighborMines) {
              ctx.fillStyle = this.getNumberColor(cell.neighborMines);
              ctx.font = `bold ${this.cellSize * 0.5}px Arial`;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(cell.neighborMines, x + this.cellSize / 2, y + this.cellSize / 2);
            }
          } else if (cell.isFlagged) {
            ctx.fillStyle = '#ff6b6b';
            ctx.font = `bold ${this.cellSize * 0.6}px Arial`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('🚩', x + this.cellSize / 2, y + this.cellSize / 2);
          }
        }
      }

      // Grid lines
      ctx.strokeStyle = 'black';
      ctx.lineWidth = 1;
      for (let i = 0; i <= this.cols; i++) {
        const x = x0 + i * this.cellSize;
        ctx.beginPath();
        ctx.moveTo(x, y0);
        ctx.lineTo(x, y0 + this.rows * this.cellSize);
        ctx.stroke();
      }
      for (let j = 0; j <= this.rows; j++) {
        const y = y0 + j * this.cellSize;
        ctx.beginPath();
        ctx.moveTo(x0, y);
        ctx.lineTo(x0 + this.cols * this.cellSize, y);
        ctx.stroke();
      }

      // Game status
      if (this.gameOver) {
        ctx.fillStyle = 'rgba(0,0,0,0.7)';
        ctx.fillRect(0, 0, this.width, this.height);
        ctx.fillStyle = 'white';
        ctx.font = 'bold 48px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          this.gameWon ? 'YOU WIN! 🎉' : 'GAME OVER! 💥',
          this.width / 2, this.height / 2 - 30
        );
        ctx.font = '24px Arial';
        ctx.fillText('Click to restart', this.width / 2, this.height / 2 + 30);
      }
    }

    getNumberColor(num) {
      const colors = ['', '#0000ff', '#008000', '#ff0000', '#000080', '#800000', '#008080', '#000000', '#808080'];
      return colors[num] || '#000000';
    }

    cellFromPoint(x, y) {
      const col = Math.floor((x - this.offsetX) / this.cellSize);
      const row = Math.floor((y - this.offsetY) / this.cellSize);
      return (col < 0 || col >= this.cols || row < 0 || row >= this.rows) ? null : { row, col };
    }
  }

  // Fill background
  const fillBackground = (color) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  };

  const init = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const gameField = new GameField(canvas.width, canvas.height, 30, 16, 10, 99);

    const redraw = () => {
      fillBackground('#f0f0f0');
      gameField.drawGrid(ctx);
    };

    redraw();

    canvas.addEventListener('click', (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left, y = e.clientY - rect.top;
      if (gameField.gameOver) {
        gameField.reset();
        redraw();
        return;
      }
      const cell = gameField.cellFromPoint(x, y);
      if (!cell) return;
      gameField.revealCell(cell.row, cell.col);
      redraw();
    });

    canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left, y = e.clientY - rect.top;
      if (gameField.gameOver) return;
      const cell = gameField.cellFromPoint(x, y);
      if (!cell) return;
      gameField.toggleFlag(cell.row, cell.col);
      redraw();
    });
  };

  return { init };
};

const app = App(document);
window.onload = app.init;
