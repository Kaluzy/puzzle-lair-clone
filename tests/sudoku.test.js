import test from 'node:test';
import assert from 'node:assert/strict';
import { SUDOKU_BANK, cellPeers, formatTime } from '../src/app.js';

function isValidSolution(solution) {
  const digits = '123456789';
  const sorted = (chars) => [...chars].sort().join('');
  for (let r = 0; r < 9; r += 1) {
    if (sorted(solution.slice(r * 9, r * 9 + 9)) !== digits) return false;
  }
  for (let c = 0; c < 9; c += 1) {
    let col = '';
    for (let r = 0; r < 9; r += 1) col += solution[r * 9 + c];
    if (sorted(col) !== digits) return false;
  }
  for (let br = 0; br < 3; br += 1) {
    for (let bc = 0; bc < 3; bc += 1) {
      let box = '';
      for (let r = br * 3; r < br * 3 + 3; r += 1) {
        for (let c = bc * 3; c < bc * 3 + 3; c += 1) box += solution[r * 9 + c];
      }
      if (sorted(box) !== digits) return false;
    }
  }
  return true;
}

test('all bundled Sudoku solutions are valid and match clues', () => {
  for (const puzzles of Object.values(SUDOKU_BANK)) {
    for (const { puzzle, solution } of puzzles) {
      assert.equal(puzzle.length, 81);
      assert.equal(solution.length, 81);
      assert.match(puzzle, /^[0-9]{81}$/);
      assert.match(solution, /^[1-9]{81}$/);
      assert.equal(isValidSolution(solution), true);
      [...puzzle].forEach((char, index) => {
        if (char !== '0') assert.equal(char, solution[index]);
      });
    }
  }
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
