import { generateSudokuPuzzle } from './sudoku.js';
import { generateNonogram, isNonogramSolved } from './nonogram.js';

const PUZZLE_TYPES = [
  ['Sudoku', 'Classic 9×9 number placement. Freshly generated from today’s seed.', true, 'sudoku'],
  ['Nonogram', 'Paint cells from row and column clues. Now playable as a daily 5×5.', true, 'nonogram'],
  ['Killer Sudoku', 'Sudoku meets arithmetic cages. Planned for the next iteration.', false, 'killer'],
  ['Calcudoku', 'KenKen-style cages with arithmetic targets.', false, 'calcudoku'],
  ['X Sudoku', 'Classic Sudoku plus diagonal constraints.', false, 'x-sudoku'],
  ['Kakuro', 'Crossword energy, but every answer is a sum.', false, 'kakuro'],
  ['Ripple Effect', 'Regions, distances, and tidy logic.', false, 'ripple'],
  ['Crossmath', 'A math-grid warm-up with daily variety.', false, 'crossmath'],
  ['Number Loop', 'Draw one loop using numeric clues.', false, 'number-loop'],
  ['Star Battle', 'Place stars without collisions. Beta slot.', false, 'star-battle']
];

const state = {
  game: 'sudoku',
  difficulty: 'medium',
  puzzle: '',
  solution: '',
  entries: Array(81).fill(''),
  notes: Array.from({ length: 81 }, () => new Set()),
  selected: null,
  mistakes: 0,
  noteMode: false,
  startedAt: Date.now(),
  timerId: null,
  nonogram: null,
  nonogramMarkMode: 'filled',
  nonogramMarks: Array.from({ length: 5 }, () => Array(5).fill('blank'))
};

const $ = (id) => document.getElementById(id);
const todayKey = (date = new Date()) => date.toISOString().slice(0, 10);
const editionNumber = () => Math.floor(Date.now() / 86400000) % 1000;

function pickPuzzle(difficulty = state.difficulty) {
  const generated = generateSudokuPuzzle(`${todayKey()}:${difficulty}`, difficulty);
  state.game = 'sudoku';
  state.difficulty = difficulty;
  state.puzzle = generated.puzzle;
  state.solution = generated.solution;
  state.entries = [...generated.puzzle].map((char) => (char === '0' ? '' : char));
  state.notes = Array.from({ length: 81 }, () => new Set());
  state.selected = null;
  state.mistakes = 0;
  state.startedAt = Date.now();
}

function pickNonogram() {
  state.game = 'nonogram';
  state.difficulty = 'daily';
  state.nonogram = generateNonogram(todayKey());
  state.nonogramMarkMode = 'filled';
  state.nonogramMarks = Array.from({ length: state.nonogram.size }, () => Array(state.nonogram.size).fill('blank'));
  state.mistakes = 0;
  state.startedAt = Date.now();
}

function renderDateLine() {
  const date = new Date();
  $('today').textContent = date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  $('edition').textContent = `No. ${editionNumber()}`;
  $('figEdition').textContent = editionNumber();
}

function renderPreview() {
  const grid = $('previewGrid');
  grid.innerHTML = '';
  [...state.solution].forEach((number, index) => {
    const square = document.createElement('span');
    square.textContent = state.puzzle[index] === '0' ? '' : number;
    grid.append(square);
  });
}

function cellPeers(index) {
  const row = Math.floor(index / 9);
  const col = index % 9;
  const boxRow = Math.floor(row / 3) * 3;
  const boxCol = Math.floor(col / 3) * 3;
  const peers = new Set();
  for (let i = 0; i < 9; i += 1) {
    peers.add(row * 9 + i);
    peers.add(i * 9 + col);
  }
  for (let r = boxRow; r < boxRow + 3; r += 1) {
    for (let c = boxCol; c < boxCol + 3; c += 1) peers.add(r * 9 + c);
  }
  peers.delete(index);
  return peers;
}

function renderBoard() {
  if (state.game === 'nonogram') return renderNonogramBoard();
  $('gameTitle').textContent = 'Daily Sudoku';
  const board = $('sudokuBoard');
  board.className = 'sudokuBoard';
  board.setAttribute('aria-label', 'Sudoku board');
  board.innerHTML = '';
  const peers = state.selected === null ? new Set() : cellPeers(state.selected);

  state.entries.forEach((value, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'cell';
    button.setAttribute('role', 'gridcell');
    button.setAttribute('aria-label', `Row ${Math.floor(index / 9) + 1}, column ${(index % 9) + 1}${value ? `, ${value}` : ', blank'}`);
    if (state.puzzle[index] !== '0') button.classList.add('given');
    if (state.selected === index) button.classList.add('selected');
    if (peers.has(index)) button.classList.add('peer');
    if (value && state.puzzle[index] === '0') button.classList.add(value === state.solution[index] ? 'good' : 'bad');

    if (value) {
      button.textContent = value;
    } else if (state.notes[index].size) {
      const notes = document.createElement('div');
      notes.className = 'notes';
      for (let n = 1; n <= 9; n += 1) {
        const span = document.createElement('span');
        span.textContent = state.notes[index].has(String(n)) ? n : '';
        notes.append(span);
      }
      button.append(notes);
    }

    button.addEventListener('click', () => {
      state.selected = index;
      renderBoard();
    });
    board.append(button);
  });
  renderSudokuPad();
  updateStats();
}

function renderNonogramBoard() {
  $('gameTitle').textContent = 'Daily Nonogram';
  const board = $('sudokuBoard');
  board.className = 'nonogramBoard';
  board.setAttribute('aria-label', 'Nonogram board');
  board.innerHTML = '';
  const { size, clues } = state.nonogram;

  board.style.setProperty('--nonogram-size', size + 1);
  board.append(document.createElement('span'));
  clues.cols.forEach((clue) => {
    const header = document.createElement('div');
    header.className = 'nonogramClue colClue';
    header.textContent = clue.join('\n');
    board.append(header);
  });

  for (let row = 0; row < size; row += 1) {
    const rowClue = document.createElement('div');
    rowClue.className = 'nonogramClue rowClue';
    rowClue.textContent = clues.rows[row].join(' ');
    board.append(rowClue);
    for (let col = 0; col < size; col += 1) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `nonogramCell ${state.nonogramMarks[row][col]}`;
      button.setAttribute('aria-label', `Row ${row + 1}, column ${col + 1}, ${state.nonogramMarks[row][col]}`);
      button.textContent = state.nonogramMarks[row][col] === 'crossed' ? '×' : '';
      button.addEventListener('click', () => toggleNonogramCell(row, col));
      button.addEventListener('contextmenu', (event) => {
        event.preventDefault();
        markNonogramCell(row, col, 'crossed');
      });
      board.append(button);
    }
  }
  renderNonogramControls();
  updateStats();
}

function updateStats() {
  $('mistakes').textContent = `${state.mistakes} mistake${state.mistakes === 1 ? '' : 's'}`;
  if (state.game === 'nonogram') {
    const filled = state.nonogramMarks.flat().filter((mark) => mark === 'filled').length;
    const totalFilled = state.nonogram.grid.flat().filter(Boolean).length;
    $('completion').textContent = `${filled} / ${totalFilled}`;
    $('difficultyLabel').textContent = '5×5 · deterministic daily Nonogram';
    return;
  }
  $('completion').textContent = `${state.entries.filter(Boolean).length} / 81`;
  $('difficultyLabel').textContent = `${state.difficulty[0].toUpperCase()}${state.difficulty.slice(1)} · generated daily Sudoku`;
}

function renderPad() {
  if (state.game === 'nonogram') renderNonogramControls();
  else renderSudokuPad();
}

function renderSudokuPad() {
  const pad = $('numberPad');
  pad.className = 'numberPad';
  pad.innerHTML = '';
  for (let n = 1; n <= 9; n += 1) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = n;
    button.addEventListener('click', () => placeNumber(String(n)));
    pad.append(button);
  }
  $('noteMode').hidden = false;
  $('erase').hidden = false;
  $('newPuzzle').textContent = 'New medium';
}

function renderNonogramControls() {
  const pad = $('numberPad');
  pad.className = 'nonogramTools';
  pad.innerHTML = '';
  const help = document.createElement('p');
  help.textContent = 'Choose Fill or Cross, then tap cells. Fill every painted square from the clues; crossed blanks are optional.';
  pad.append(help);
  ['filled', 'crossed'].forEach((mode) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = mode === state.nonogramMarkMode ? 'activeTool' : '';
    button.textContent = mode === 'filled' ? 'Fill squares' : 'Cross blanks';
    button.addEventListener('click', () => {
      state.nonogramMarkMode = mode;
      renderNonogramControls();
    });
    pad.append(button);
  });
  $('noteMode').hidden = true;
  $('erase').hidden = true;
  $('newPuzzle').textContent = 'New Nonogram';
}

function placeNumber(number) {
  if (state.game !== 'sudoku') return;
  if (state.selected === null) return setMessage('Pick a square first.');
  if (state.puzzle[state.selected] !== '0') return setMessage('That clue is locked.');

  if (state.noteMode) {
    const notes = state.notes[state.selected];
    notes.has(number) ? notes.delete(number) : notes.add(number);
    renderBoard();
    return setMessage(`Toggled note ${number}.`);
  }

  state.entries[state.selected] = number;
  state.notes[state.selected].clear();
  if (number !== state.solution[state.selected]) {
    state.mistakes += 1;
    setMessage('Not that one. Keep going.');
  } else {
    setMessage('Nice.');
  }
  renderBoard();
  maybeComplete();
}

function toggleNonogramCell(row, col) {
  const current = state.nonogramMarks[row][col];
  markNonogramCell(row, col, current === state.nonogramMarkMode ? 'blank' : state.nonogramMarkMode);
}

function markNonogramCell(row, col, mark) {
  state.nonogramMarks[row][col] = mark;
  renderBoard();
  if (isNonogramSolved(state.nonogram.grid, state.nonogramMarks)) finishPuzzle();
}

function eraseSelected() {
  if (state.game !== 'sudoku') return;
  if (state.selected === null) return setMessage('Pick a square first.');
  if (state.puzzle[state.selected] !== '0') return setMessage('That clue is locked.');
  state.entries[state.selected] = '';
  state.notes[state.selected].clear();
  renderBoard();
  setMessage('Cleared.');
}

function checkPuzzle() {
  if (state.game === 'nonogram') {
    const wrongFill = state.nonogramMarks.some((row, rowIndex) => row.some((mark, colIndex) => mark === 'filled' && !state.nonogram.grid[rowIndex][colIndex]));
    if (wrongFill) return setMessage('At least one painted square should be blank.');
    if (isNonogramSolved(state.nonogram.grid, state.nonogramMarks)) return finishPuzzle();
    return setMessage('No bad painted squares so far. Keep decoding the clues.');
  }
  const wrong = state.entries.some((value, index) => value && value !== state.solution[index]);
  const blanks = state.entries.filter(Boolean).length !== 81;
  if (wrong) return setMessage('There are still mistakes on the board.');
  if (blanks) return setMessage('Everything filled so far is correct.');
  return finishPuzzle();
}

function maybeComplete() {
  if (state.entries.join('') === state.solution) finishPuzzle();
}

function finishPuzzle() {
  const seconds = Math.max(1, Math.floor((Date.now() - state.startedAt) / 1000));
  saveSolve(seconds);
  renderLeaderboard();
  setMessage(`Solved in ${formatTime(seconds)} with ${state.mistakes} mistake${state.mistakes === 1 ? '' : 's'}.`);
}

function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
  const seconds = (totalSeconds % 60).toString().padStart(2, '0');
  return `${minutes}:${seconds}`;
}

function startTimer() {
  clearInterval(state.timerId);
  state.timerId = setInterval(() => {
    $('timer').textContent = formatTime(Math.floor((Date.now() - state.startedAt) / 1000));
  }, 1000);
}

function setMessage(message) {
  $('message').textContent = message;
}

function saveSolve(seconds) {
  const solves = JSON.parse(localStorage.getItem('puzzleLairSolves') || '[]');
  solves.push({ game: state.game, difficulty: state.difficulty, seconds, mistakes: state.mistakes, at: new Date().toISOString() });
  solves.sort((a, b) => a.seconds - b.seconds || a.mistakes - b.mistakes);
  localStorage.setItem('puzzleLairSolves', JSON.stringify(solves.slice(0, 10)));
}

function renderLeaderboard() {
  const list = $('leaderboardList');
  const solves = JSON.parse(localStorage.getItem('puzzleLairSolves') || '[]');
  list.innerHTML = '';
  if (!solves.length) {
    const item = document.createElement('li');
    item.textContent = 'No solves yet — finish today’s Sudoku or Nonogram to set the pace.';
    list.append(item);
    return;
  }
  solves.forEach((solve) => {
    const item = document.createElement('li');
    item.textContent = `${formatTime(solve.seconds)} · ${solve.game || 'sudoku'} · ${solve.difficulty} · ${solve.mistakes} mistakes`;
    list.append(item);
  });
}

function renderCards() {
  const cards = $('cards');
  cards.innerHTML = '';
  PUZZLE_TYPES.forEach(([name, description, playable, key]) => {
    const card = document.createElement('article');
    card.className = `paperCard card${playable ? ' featured' : ''}`;
    card.innerHTML = `<h3>${name}</h3><p>${description}</p>`;
    const buttons = document.createElement('div');
    buttons.className = 'difficulty';
    if (key === 'sudoku') {
      ['easy', 'medium', 'hard'].forEach((difficulty) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = `Start ${difficulty}`;
        button.addEventListener('click', () => loadDifficulty(difficulty));
        buttons.append(button);
      });
    } else {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = playable ? 'Start daily' : 'daily soon';
      button.disabled = !playable;
      if (playable) button.addEventListener('click', loadNonogram);
      buttons.append(button);
    }
    card.append(buttons);
    cards.append(card);
  });
}

function loadDifficulty(difficulty) {
  pickPuzzle(difficulty);
  renderPreview();
  renderBoard();
  startTimer();
  setMessage(`Loaded ${difficulty} generated Sudoku.`);
  location.hash = '#play';
}

function loadNonogram() {
  pickNonogram();
  renderBoard();
  startTimer();
  setMessage('Loaded today’s Nonogram. Tap cells to paint the picture.');
  location.hash = '#play';
}

function bindEvents() {
  $('featuredButton').addEventListener('click', () => { location.hash = '#play'; });
  $('erase').addEventListener('click', eraseSelected);
  $('checkPuzzle').addEventListener('click', checkPuzzle);
  $('newPuzzle').addEventListener('click', () => (state.game === 'nonogram' ? loadNonogram() : loadDifficulty('medium')));
  $('noteMode').addEventListener('click', () => {
    state.noteMode = !state.noteMode;
    $('noteMode').textContent = `Notes: ${state.noteMode ? 'on' : 'off'}`;
  });
  $('themeToggle').addEventListener('click', () => {
    document.documentElement.classList.toggle('dark');
    localStorage.setItem('puzzleLairTheme', document.documentElement.classList.contains('dark') ? 'dark' : 'light');
  });
  $('signupForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    localStorage.setItem('puzzleLairProfile', JSON.stringify(Object.fromEntries(data.entries())));
    $('signupMessage').textContent = 'Saved locally. Add Supabase later for real accounts.';
  });
  document.addEventListener('keydown', (event) => {
    if (/^[1-9]$/.test(event.key)) placeNumber(event.key);
    if (event.key === 'Backspace' || event.key === 'Delete') eraseSelected();
  });
}

function boot() {
  if (localStorage.getItem('puzzleLairTheme') === 'dark') document.documentElement.classList.add('dark');
  pickPuzzle('medium');
  renderDateLine();
  renderPreview();
  renderPad();
  renderBoard();
  renderCards();
  renderLeaderboard();
  bindEvents();
  startTimer();
}

if (typeof window !== 'undefined') boot();

export { cellPeers, formatTime, generateSudokuPuzzle, generateNonogram, state };
