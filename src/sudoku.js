const BASE_SOLUTION = '123456789456789123789123456234567891567891234891234567345678912678912345912345678';

const DIFFICULTY_CLUES = {
  easy: 40,
  medium: 34,
  hard: 28
};

function hashSeed(input) {
  let hash = 2166136261;
  for (const char of String(input)) {
    hash ^= char.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed) {
  let value = seed >>> 0;
  return () => {
    value += 0x6d2b79f5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled(values, random) {
  const copy = [...values];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function shuffledSudokuGroups(random) {
  const groups = shuffled([0, 1, 2], random);
  return groups.flatMap((group) => shuffled([0, 1, 2], random).map((offset) => group * 3 + offset));
}

function generateSudokuSolution(seedInput) {
  const random = mulberry32(hashSeed(`solution:${seedInput}`));
  const rows = shuffledSudokuGroups(random);
  const cols = shuffledSudokuGroups(random);
  const digits = shuffled(['1', '2', '3', '4', '5', '6', '7', '8', '9'], random);
  const digitMap = Object.fromEntries(['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit, index) => [digit, digits[index]]));

  let solution = '';
  for (const row of rows) {
    for (const col of cols) {
      solution += digitMap[BASE_SOLUTION[row * 9 + col]];
    }
  }
  return solution;
}

function generateSudokuPuzzle(seedInput, difficulty = 'medium') {
  const clueTarget = DIFFICULTY_CLUES[difficulty] ?? DIFFICULTY_CLUES.medium;
  const solution = generateSudokuSolution(seedInput);
  const random = mulberry32(hashSeed(`holes:${difficulty}:${seedInput}`));
  const positions = shuffled(Array.from({ length: 81 }, (_, index) => index), random);
  const puzzle = [...solution];
  for (const index of positions.slice(0, 81 - clueTarget)) puzzle[index] = '0';
  return { puzzle: puzzle.join(''), solution, seed: String(seedInput), clueTarget };
}

function isValidSudokuSolution(solution) {
  const digits = '123456789';
  const sorted = (chars) => [...chars].sort().join('');
  if (!/^[1-9]{81}$/.test(solution)) return false;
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

export { DIFFICULTY_CLUES, generateSudokuPuzzle, generateSudokuSolution, hashSeed, isValidSudokuSolution, mulberry32, shuffled };
