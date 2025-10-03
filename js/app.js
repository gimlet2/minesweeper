
const App = (document) => {
  const canvas = document.getElementById('main');
  const ctx = canvas.getContext('2d');

  class GameField {
    constructor(width, height, n, m, margin = 2, mineCount = 10) {
      this.width = width;
      this.height = height;
      this.n = n;
      this.m = m;
      this.margin = margin;
      this.mineCount = mineCount;

      const availableWidth = Math.max(0, width - 2 * margin);
      const availableHeight = Math.max(0, height - 2 * margin);

      this.cellSize = Math.min(availableWidth / n, availableHeight / m);

      const gridWidth = this.n * this.cellSize;
      const gridHeight = this.m * this.cellSize;

      const extraX = availableWidth - gridWidth;
      const extraY = availableHeight - gridHeight;

      this.offsetX = margin + extraX / 2;
      this.offsetY = margin + extraY / 2;

      // Game state
      this.cells = []; // Each cell: { isMine, isRevealed, isFlagged, neighborMines }
      this.gameOver = false;
      this.gameWon = false;
      this.firstClick = true;

      this.initCells();
    }

    initCells() {
      // Initialize empty cells
      for (let row = 0; row < this.m; row++) {
        this.cells[row] = [];
        for (let col = 0; col < this.n; col++) {
          this.cells[row][col] = {
            isMine: false,
            isRevealed: false,
            isFlagged: false,
            neighborMines: 0
          };
        }
      }
    }

    placeMines(excludeRow, excludeCol) {
      let minesPlaced = 0;
      while (minesPlaced < this.mineCount) {
        const row = Math.floor(Math.random() * this.m);
        const col = Math.floor(Math.random() * this.n);

        // Don't place mine on first clicked cell or if already has mine
        if ((row === excludeRow && col === excludeCol) || this.cells[row][col].isMine) {
          continue;
        }

        this.cells[row][col].isMine = true;
        minesPlaced++;
      }

      // Calculate neighbor mine counts
      for (let row = 0; row < this.m; row++) {
        for (let col = 0; col < this.n; col++) {
          if (!this.cells[row][col].isMine) {
            this.cells[row][col].neighborMines = this.countNeighborMines(row, col);
          }
        }
      }
    }

    countNeighborMines(row, col) {
      let count = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const newRow = row + dr;
          const newCol = col + dc;
          if (newRow >= 0 && newRow < this.m && newCol >= 0 && newCol < this.n) {
            if (this.cells[newRow][newCol].isMine) count++;
          }
        }
      }
      return count;
    }

    revealCell(row, col) {
      if (row < 0 || row >= this.m || col < 0 || col >= this.n) return;

      const cell = this.cells[row][col];
      if (cell.isRevealed || cell.isFlagged) return;

      // First click: place mines
      if (this.firstClick) {
        this.placeMines(row, col);
        this.firstClick = false;
      }

      cell.isRevealed = true;

      // Hit a mine - game over
      if (cell.isMine) {
        this.gameOver = true;
        this.revealAllMines();
        return;
      }

      // If no neighbor mines, reveal adjacent cells recursively
      if (cell.neighborMines === 0) {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            this.revealCell(row + dr, col + dc);
          }
        }
      }

      this.checkWin();
    }

    toggleFlag(row, col) {
      if (row < 0 || row >= this.m || col < 0 || col >= this.n) return;

      const cell = this.cells[row][col];
      if (cell.isRevealed || this.gameOver) return;

      cell.isFlagged = !cell.isFlagged;
    }

    revealAllMines() {
      for (let row = 0; row < this.m; row++) {
        for (let col = 0; col < this.n; col++) {
          if (this.cells[row][col].isMine) {
            this.cells[row][col].isRevealed = true;
          }
        }
      }
    }

    checkWin() {
      let revealedCount = 0;
      for (let row = 0; row < this.m; row++) {
        for (let col = 0; col < this.n; col++) {
          if (this.cells[row][col].isRevealed && !this.cells[row][col].isMine) {
            revealedCount++;
          }
        }
      }

      if (revealedCount === this.n * this.m - this.mineCount) {
        this.gameWon = true;
        this.gameOver = true;
      }
    }

    drawGrid(ctx) {
      const x0 = this.offsetX;
      const y0 = this.offsetY;
      const gridWidth = this.n * this.cellSize;
      const gridHeight = this.m * this.cellSize;

      // Draw cells with their states
      for (let row = 0; row < this.m; row++) {
        for (let col = 0; col < this.n; col++) {
          const cell = this.cells[row][col];
          const x = x0 + col * this.cellSize;
          const y = y0 + row * this.cellSize;

          // Cell background
          if (cell.isRevealed) {
            if (cell.isMine) {
              ctx.fillStyle = '#ff4444'; // Red for mine
            } else {
              ctx.fillStyle = '#e0e0e0'; // Light gray for revealed
            }
            ctx.fillRect(x, y, this.cellSize, this.cellSize);

            // Draw number of neighbor mines
            if (!cell.isMine && cell.neighborMines > 0) {
              ctx.fillStyle = this.getNumberColor(cell.neighborMines);
              ctx.font = `bold ${this.cellSize * 0.5}px Arial`;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(
                cell.neighborMines.toString(),
                x + this.cellSize / 2,
                y + this.cellSize / 2
              );
            }

            // Draw mine symbol
            if (cell.isMine) {
              ctx.fillStyle = 'black';
              ctx.beginPath();
              ctx.arc(
                x + this.cellSize / 2,
                y + this.cellSize / 2,
                this.cellSize * 0.25,
                0,
                Math.PI * 2
              );
              ctx.fill();
            }
          } else {
            // Unrevealed cell
            ctx.fillStyle = '#aaaaaa';
            ctx.fillRect(x, y, this.cellSize, this.cellSize);

            // Draw flag
            if (cell.isFlagged) {
              ctx.fillStyle = '#ff6b6b';
              ctx.font = `bold ${this.cellSize * 0.6}px Arial`;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText('🚩', x + this.cellSize / 2, y + this.cellSize / 2);
            }
          }
        }
      }

      // Draw grid lines
      ctx.strokeStyle = 'black';
      ctx.lineWidth = 1;

      // Vertical lines
      for (let i = 0; i <= this.n; i++) {
        const x = x0 + i * this.cellSize;
        ctx.beginPath();
        ctx.moveTo(x, y0);
        ctx.lineTo(x, y0 + gridHeight);
        ctx.stroke();
      }

      // Horizontal lines
      for (let j = 0; j <= this.m; j++) {
        const y = y0 + j * this.cellSize;
        ctx.beginPath();
        ctx.moveTo(x0, y);
        ctx.lineTo(x0 + gridWidth, y);
        ctx.stroke();
      }

      // Draw game status message
      if (this.gameOver) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(0, 0, this.width, this.height);

        ctx.fillStyle = 'white';
        ctx.font = 'bold 48px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        if (this.gameWon) {
          ctx.fillText('YOU WIN! 🎉', this.width / 2, this.height / 2 - 30);
        } else {
          ctx.fillText('GAME OVER! 💥', this.width / 2, this.height / 2 - 30);
        }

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
      if (col < 0 || col >= this.n || row < 0 || row >= this.m) return null;
      return { row, col };
    }

    reset() {
      this.gameOver = false;
      this.gameWon = false;
      this.firstClick = true;
      this.initCells();
    }
  }

  const fillBackground = (color) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  const init = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const gameField = new GameField(
      canvas.width,
      canvas.height,
      30,
      16,
      10,
      99 // Number of mines (adjust as needed)
    );

    const redraw = () => {
      fillBackground('#f0f0f0');
      gameField.drawGrid(ctx);
    };

    redraw();

    // Left click to reveal
    canvas.addEventListener('click', (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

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

    // Right click to flag
    canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();

      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      if (gameField.gameOver) return;

      const cell = gameField.cellFromPoint(x, y);
      if (!cell) return;

      gameField.toggleFlag(cell.row, cell.col);
      redraw();
    });
  };

  return {
    init
  }
}

// Call the function when the page loads
const app = App(document);
window.onload = app.init;
