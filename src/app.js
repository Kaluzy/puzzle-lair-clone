const SUDOKU_BANK = {
  easy: [
    {
      puzzle: '530070000600195000098000060800060003400803001700020006060000280000419005000080079',
      solution: '534678912672195348198342567859761423426853791713924856961537284287419635345286179'
    }
  ],
  medium: [
    {
      puzzle: '000260701680070090190004500820100040004602900050003028009300074040050036703018000',
      solution: '435269781682571493197834562826195347374682915951743628519326874248957136763418259'
    },
    {
      puzzle: '300200000000107000706030500070009080900020004010800050009040301000702000000008006',
      solution: '351286497492157638786934512275469183938521764614873259829645371163792845547318926'
    }
  ],
  hard: [
    {
      puzzle: '000000907000420180000705026100904000050000040000507009920108000034059000507000000',
      solution: '462831957795426183381795426173984265659312748248567319926178534834259671517643892'
    }
  ]
};

const PUZZLE_TYPES = [
  ['Sudoku', 'Classic 9×9 number placement. No repeats in rows, columns, or boxes.', true],
  ['Killer Sudoku', 'Sudoku meets arithmetic cages. Planned for the next iteration.', false],
  ['Calcudoku', 'KenKen-style cages with arithmetic targets.', false],
  ['X Sudoku', 'Classic Sudoku plus diagonal constraints.', false],
  ['Kakuro', 'Crossword energy, but every answer is a sum.', false],
  ['Ripple Effect', 'Regions, distances, and tidy logic.', false],
  ['Crossmath', 'A math-grid warm-up with daily variety.', false],
  ['Nonogram', 'Paint cells from row and column clues.', false],
  ['Number Loop', 'Draw one loop using numeric clues.', false],
  ['Star Battle', 'Place stars without collisions. Beta slot.', false]
];

const state = {
  difficulty: 'medium',
  puzzle: '',
  solution: '',
  entries: Array(81).fill(''),
  notes: Array.from({ length: 81 }, () => new Set()),
  selected: null,
  mistakes: 0,
  noteMode: false,
  startedAt: Date.now(),
  timerId: null
};

const $ = (id) => document.getElementById(id);
const dayNumber = () => Math.floor((Date.now() - Date.UTC(new Date().getFullYear(), 0, 0)) / 86400000);
const editionNumber = () => Math.floor(Date.now() / 86400000) % 1000;

function pickPuzzle(difficulty = state.difficulty) {
  const bank = SUDOKU_BANK[difficulty];
  const pick = bank[dayNumber() % bank.length];
  state.difficulty = difficulty;
  state.puzzle = pick.puzzle;
  state.solution = pick.solution;
  state.entries = [...pick.puzzle].map((char) => (char === '0' ? '' : char));
  state.notes = Array.from({ length: 81 }, () => new Set());
  state.selected = null;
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
  [...state.solution].forEach((number) => {
    const square = document.createElement('span');
    square.textContent = number;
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
  const board = $('sudokuBoard');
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
  updateStats();
}

function updateStats() {
  $('mistakes').textContent = `${state.mistakes} mistake${state.mistakes === 1 ? '' : 's'}`;
  $('completion').textContent = `${state.entries.filter(Boolean).length} / 81`;
  $('difficultyLabel').textContent = `${state.difficulty[0].toUpperCase()}${state.difficulty.slice(1)} · deterministic daily puzzle`;
}

function renderPad() {
  const pad = $('numberPad');
  pad.innerHTML = '';
  for (let n = 1; n <= 9; n += 1) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = n;
    button.addEventListener('click', () => placeNumber(String(n)));
    pad.append(button);
  }
}

function placeNumber(number) {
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

function eraseSelected() {
  if (state.selected === null) return setMessage('Pick a square first.');
  if (state.puzzle[state.selected] !== '0') return setMessage('That clue is locked.');
  state.entries[state.selected] = '';
  state.notes[state.selected].clear();
  renderBoard();
  setMessage('Cleared.');
}

function checkPuzzle() {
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
  solves.push({ difficulty: state.difficulty, seconds, mistakes: state.mistakes, at: new Date().toISOString() });
  solves.sort((a, b) => a.seconds - b.seconds || a.mistakes - b.mistakes);
  localStorage.setItem('puzzleLairSolves', JSON.stringify(solves.slice(0, 10)));
}

function renderLeaderboard() {
  const list = $('leaderboardList');
  const solves = JSON.parse(localStorage.getItem('puzzleLairSolves') || '[]');
  list.innerHTML = '';
  if (!solves.length) {
    const item = document.createElement('li');
    item.textContent = 'No solves yet — finish today’s Sudoku to set the pace.';
    list.append(item);
    return;
  }
  solves.forEach((solve) => {
    const item = document.createElement('li');
    item.textContent = `${formatTime(solve.seconds)} · ${solve.difficulty} · ${solve.mistakes} mistakes`;
    list.append(item);
  });
}

function renderCards() {
  const cards = $('cards');
  cards.innerHTML = '';
  PUZZLE_TYPES.forEach(([name, description, playable]) => {
    const card = document.createElement('article');
    card.className = `paperCard card${playable ? ' featured' : ''}`;
    card.innerHTML = `<h3>${name}</h3><p>${description}</p>`;
    const buttons = document.createElement('div');
    buttons.className = 'difficulty';
    ['easy', 'medium', 'hard'].forEach((difficulty) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = playable ? `Start ${difficulty}` : `${difficulty} soon`;
      button.disabled = !playable;
      button.addEventListener('click', () => loadDifficulty(difficulty));
      buttons.append(button);
    });
    card.append(buttons);
    cards.append(card);
  });
}

function loadDifficulty(difficulty) {
  pickPuzzle(difficulty);
  renderPreview();
  renderBoard();
  startTimer();
  setMessage(`Loaded ${difficulty} Sudoku.`);
  location.hash = '#play';
}

function bindEvents() {
  $('featuredButton').addEventListener('click', () => { location.hash = '#play'; });
  $('erase').addEventListener('click', eraseSelected);
  $('checkPuzzle').addEventListener('click', checkPuzzle);
  $('newPuzzle').addEventListener('click', () => loadDifficulty('medium'));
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

export { SUDOKU_BANK, cellPeers, formatTime };
