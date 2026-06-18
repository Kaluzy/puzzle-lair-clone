import { hashSeed, mulberry32, shuffled } from './sudoku.js';

const NONOGRAM_SIZE = 5;

const MOTIFS = [
  [
    '00100',
    '01110',
    '11111',
    '01010',
    '11011'
  ],
  [
    '10001',
    '11011',
    '01110',
    '11011',
    '10001'
  ],
  [
    '11100',
    '10110',
    '11111',
    '01101',
    '00111'
  ],
  [
    '01110',
    '10001',
    '10101',
    '10001',
    '01110'
  ]
];

function rowsToGrid(rows) {
  return rows.map((row) => [...row].map((cell) => cell === '1'));
}

function transpose(grid) {
  return grid[0].map((_, col) => grid.map((row) => row[col]));
}

function flipHorizontal(grid) {
  return grid.map((row) => [...row].reverse());
}

function flipVertical(grid) {
  return [...grid].reverse();
}

function clueLine(line) {
  const clues = [];
  let run = 0;
  for (const filled of line) {
    if (filled) run += 1;
    else if (run) {
      clues.push(run);
      run = 0;
    }
  }
  if (run) clues.push(run);
  return clues.length ? clues : [0];
}

function nonogramClues(grid) {
  return {
    rows: grid.map(clueLine),
    cols: transpose(grid).map(clueLine)
  };
}

function generateNonogram(seedInput) {
  const random = mulberry32(hashSeed(`nonogram:${seedInput}`));
  let grid = rowsToGrid(MOTIFS[Math.floor(random() * MOTIFS.length)]);
  if (random() > 0.5) grid = flipHorizontal(grid);
  if (random() > 0.5) grid = flipVertical(grid);
  if (random() > 0.5) grid = transpose(grid);

  const rowOrder = shuffled([0, 1, 2, 3, 4], random);
  const colOrder = shuffled([0, 1, 2, 3, 4], random);
  grid = rowOrder.map((row) => colOrder.map((col) => grid[row][col]));

  return { size: NONOGRAM_SIZE, grid, clues: nonogramClues(grid), seed: String(seedInput) };
}

function isNonogramSolved(grid, marks) {
  return grid.every((row, rowIndex) => row.every((filled, colIndex) => {
    const mark = marks[rowIndex][colIndex];
    return filled ? mark === 'filled' : mark !== 'filled';
  }));
}

export { NONOGRAM_SIZE, clueLine, generateNonogram, isNonogramSolved, nonogramClues };
