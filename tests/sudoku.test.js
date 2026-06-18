import test from 'node:test';
import assert from 'node:assert/strict';
import { cellPeers, formatTime } from '../src/app.js';
import { DIFFICULTY_CLUES, generateSudokuPuzzle, isValidSudokuSolution } from '../src/sudoku.js';
import { clueLine, generateNonogram, isNonogramSolved, nonogramClues } from '../src/nonogram.js';

function assertPuzzleMatchesSolution({ puzzle, solution }, difficulty) {
  assert.equal(puzzle.length, 81);
  assert.equal(solution.length, 81);
  assert.match(puzzle, /^[0-9]{81}$/);
  assert.match(solution, /^[1-9]{81}$/);
  assert.equal(isValidSudokuSolution(solution), true);
  assert.equal([...puzzle].filter((char) => char !== '0').length, DIFFICULTY_CLUES[difficulty]);
  [...puzzle].forEach((char, index) => {
    if (char !== '0') assert.equal(char, solution[index]);
  });
}

test('generated Sudoku is deterministic per seed and difficulty', () => {
  const first = generateSudokuPuzzle('2026-06-18:medium', 'medium');
  const second = generateSudokuPuzzle('2026-06-18:medium', 'medium');
  assert.deepEqual(first, second);
  assertPuzzleMatchesSolution(first, 'medium');
});

test('generated Sudoku varies by date and respects difficulty clue counts', () => {
  for (const difficulty of ['easy', 'medium', 'hard']) {
    assertPuzzleMatchesSolution(generateSudokuPuzzle(`2026-06-18:${difficulty}`, difficulty), difficulty);
  }
  assert.notEqual(
    generateSudokuPuzzle('2026-06-18:medium', 'medium').puzzle,
    generateSudokuPuzzle('2026-06-19:medium', 'medium').puzzle
  );
});

test('cellPeers covers row, column, and box without including selected cell', () => {
  const peers = cellPeers(40);
  assert.equal(peers.size, 20);
  assert.equal(peers.has(40), false);
  assert.equal(peers.has(36), true);
  assert.equal(peers.has(4), true);
  assert.equal(peers.has(30), true);
});

test('formatTime renders mm:ss', () => {
  assert.equal(formatTime(0), '00:00');
  assert.equal(formatTime(65), '01:05');
});

test('Nonogram clues and solution checking work', () => {
  assert.deepEqual(clueLine([true, true, false, true, false]), [2, 1]);
  assert.deepEqual(clueLine([false, false, false]), [0]);

  const puzzle = generateNonogram('2026-06-18');
  assert.equal(puzzle.size, 5);
  assert.deepEqual(nonogramClues(puzzle.grid), puzzle.clues);

  const solvedMarks = puzzle.grid.map((row) => row.map((filled) => (filled ? 'filled' : 'crossed')));
  assert.equal(isNonogramSolved(puzzle.grid, solvedMarks), true);
  solvedMarks[0][0] = puzzle.grid[0][0] ? 'blank' : 'filled';
  assert.equal(isNonogramSolved(puzzle.grid, solvedMarks), false);
});
