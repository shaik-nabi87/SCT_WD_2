// ===== STATE =====
let currentValue = '0';
let previousValue = '';
let operator = null;
let resultShown = false;
let memory = 0;
let calcHistory = [];

const THEMES = ['', 'theme-sunset', 'theme-ocean', 'theme-forest'];
let themeIndex = 0;

// ===== DOM ELEMENTS =====
const display = document.getElementById('display');
const expression = document.getElementById('expression');
const buttons = document.querySelectorAll('.btn');
const memoryBadge = document.getElementById('memoryBadge');
const historyList = document.getElementById('historyList');
const historyPanel = document.getElementById('historyPanel');
const sciRow = document.getElementById('sciRow');

const historyToggle = document.getElementById('historyToggle');
const themeToggle = document.getElementById('themeToggle');
const modeToggle = document.getElementById('modeToggle');
const clearHistoryBtn = document.getElementById('clearHistory');

// ===== FORMAT NUMBER =====
function formatNum(numStr) {
  if (numStr === '' || numStr === 'Error') return numStr;
  const num = parseFloat(numStr);
  if (Math.abs(num) >= 1e15 || (Math.abs(num) < 1e-9 && num !== 0)) {
    return num.toExponential(4);
  }
  const [intPart, decPart] = numStr.toString().split('.');
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return decPart !== undefined ? `${formattedInt}.${decPart}` : formattedInt;
}

// ===== UPDATE DISPLAY =====
function updateDisplay() {
  display.textContent = formatNum(currentValue);
  display.classList.remove('error');

  if (operator && previousValue !== '') {
    const opSymbol = { '+': '+', '-': '−', '*': '×', '/': '÷' }[operator];
    expression.textContent = `${formatNum(previousValue)} ${opSymbol}`;
  } else {
    expression.textContent = '\u00A0';
  }

  document.querySelectorAll('.btn.op').forEach(b => b.classList.remove('selected'));
  if (operator) {
    const opBtn = document.querySelector(`.btn.op[data-op="${operator}"]`);
    if (opBtn) opBtn.classList.add('selected');
  }

  memoryBadge.textContent = `M: ${formatNum(memory.toString())}`;
  memoryBadge.classList.toggle('active', memory !== 0);
}

function pulseDisplay() {
  display.classList.remove('pulse');
  void display.offsetWidth;
  display.classList.add('pulse');
}

// ===== INPUT NUMBER =====
function inputNumber(num) {
  if (currentValue === 'Error') currentValue = '0';

  if (resultShown) {
    currentValue = '0';
    previousValue = '';
    operator = null;
    resultShown = false;
  }

  if (num === '.') {
    if (currentValue.includes('.')) return;
    currentValue += '.';
  } else {
    if (currentValue === '0') currentValue = num;
    else {
      if (currentValue.replace(/[-.]/g, '').length >= 15) return;
      currentValue += num;
    }
  }
  pulseDisplay();
  updateDisplay();
}

// ===== OPERATOR =====
function inputOperator(op) {
  if (currentValue === 'Error') return;
  if (operator && previousValue !== '' && !resultShown) calculate();

  previousValue = currentValue;
  operator = op;
  resultShown = false;
  currentValue = '0';
  updateDisplay();
}

// ===== CALCULATE =====
function calculate() {
  if (operator === null || previousValue === '') return;

  const prev = parseFloat(previousValue);
  const curr = parseFloat(currentValue);
  let result;

  switch (operator) {
    case '+': result = prev + curr; break;
    case '-': result = prev - curr; break;
    case '*': result = prev * curr; break;
    case '/':
      if (curr === 0) { showError(); return; }
      result = prev / curr;
      break;
    default: return;
  }

  result = Math.round(result * 1e10) / 1e10;
  if (!isFinite(result)) { showError(); return; }

  const opSymbol = { '+': '+', '-': '−', '*': '×', '/': '÷' }[operator];
  const exprText = `${formatNum(previousValue)} ${opSymbol} ${formatNum(currentValue)}`;

  addToHistory(exprText, formatNum(result.toString()));

  currentValue = result.toString();
  operator = null;
  previousValue = '';
  resultShown = true;
  pulseDisplay();
  updateDisplay();
}

// ===== SCIENTIFIC FUNCTIONS =====
function applyScientific(action) {
  if (currentValue === 'Error') return;
  const val = parseFloat(currentValue);
  let result;
  let exprText = '';

  switch (action) {
    case 'sin': result = Math.sin(toRad(val)); exprText = `sin(${val})`; break;
    case 'cos': result = Math.cos(toRad(val)); exprText = `cos(${val})`; break;
    case 'tan': result = Math.tan(toRad(val)); exprText = `tan(${val})`; break;
    case 'sqrt':
      if (val < 0) { showError(); return; }
      result = Math.sqrt(val); exprText = `√(${val})`; break;
    case 'square': result = val * val; exprText = `${val}²`; break;
    case 'log':
      if (val <= 0) { showError(); return; }
      result = Math.log10(val); exprText = `log(${val})`; break;
    case 'ln':
      if (val <= 0) { showError(); return; }
      result = Math.log(val); exprText = `ln(${val})`; break;
    case 'pi':
      currentValue = Math.PI.toString();
      pulseDisplay(); updateDisplay();
      return;
    case 'factorial':
      if (val < 0 || val !== Math.floor(val) || val > 170) { showError(); return; }
      result = factorial(val); exprText = `${val}!`; break;
    case 'pow':
      previousValue = currentValue;
      operator = '^';
      resultShown = false;
      currentValue = '0';
      updateDisplay();
      return;
  }

  result = Math.round(result * 1e10) / 1e10;
  if (!isFinite(result)) { showError(); return; }

  addToHistory(exprText, formatNum(result.toString()));
  currentValue = result.toString();
  resultShown = true;
  pulseDisplay();
  updateDisplay();
}

function toRad(deg) { return deg * (Math.PI / 180); }
function factorial(n) {
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

// Handle xʸ operator (power) - extend calculate for '^'
const originalCalculate = calculate;
function calculateWithPower() {
  if (operator === '^') {
    const prev = parseFloat(previousValue);
    const curr = parseFloat(currentValue);
    let result = Math.pow(prev, curr);
    result = Math.round(result * 1e10) / 1e10;
    if (!isFinite(result)) { showError(); return; }
    const exprText = `${formatNum(previousValue)} ^ ${formatNum(currentValue)}`;
    addToHistory(exprText, formatNum(result.toString()));
    currentValue = result.toString();
    operator = null;
    previousValue = '';
    resultShown = true;
    pulseDisplay();
    updateDisplay();
    return;
  }
  originalCalculate();
}

// ===== ERROR =====
function showError() {
  currentValue = 'Error';
  previousValue = '';
  operator = null;
  resultShown = true;
  display.textContent = 'Error';
  display.classList.add('error');
  setTimeout(() => { if (currentValue === 'Error') clearAll(); }, 1200);
}

// ===== CLEAR / DELETE / PERCENT / NEGATE =====
function clearAll() {
  currentValue = '0';
  previousValue = '';
  operator = null;
  resultShown = false;
  updateDisplay();
}

function deleteLast() {
  if (currentValue === 'Error' || resultShown) { clearAll(); return; }
  if (currentValue.length === 1 || (currentValue.length === 2 && currentValue.startsWith('-'))) {
    currentValue = '0';
  } else {
    currentValue = currentValue.slice(0, -1);
  }
  updateDisplay();
}

function percent() {
  if (currentValue === 'Error') return;
  currentValue = (parseFloat(currentValue) / 100).toString();
  pulseDisplay();
  updateDisplay();
}

function negate() {
  if (currentValue === 'Error' || currentValue === '0') return;
  currentValue = currentValue.startsWith('-') ? currentValue.slice(1) : '-' + currentValue;
  pulseDisplay();
  updateDisplay();
}

// ===== MEMORY =====
function handleMemory(action) {
  const val = parseFloat(currentValue) || 0;
  switch (action) {
    case 'mc': memory = 0; break;
    case 'mr':
      currentValue = memory.toString();
      resultShown = false;
      pulseDisplay();
      break;
    case 'm+': memory += val; break;
    case 'm-': memory -= val; break;
  }
  updateDisplay();
}

// ===== HISTORY =====
function addToHistory(expr, result) {
  calcHistory.unshift({ expr, result });
  if (calcHistory.length > 30) calcHistory.pop();
  renderHistory();
}

function renderHistory() {
  if (calcHistory.length === 0) {
    historyList.innerHTML = '<p class="history-empty">No calculations yet</p>';
    return;
  }
  historyList.innerHTML = '';
  calcHistory.forEach(item => {
    const div = document.createElement('div');
    div.className = 'history-item';
    div.innerHTML = `<div class="history-expr">${item.expr} =</div><div class="history-result">${item.result}</div>`;
    div.addEventListener('click', () => {
      currentValue = item.result.replace(/,/g, '');
      resultShown = true;
      pulseDisplay();
      updateDisplay();
    });
    historyList.appendChild(div);
  });
}

clearHistoryBtn.addEventListener('click', () => {
  calcHistory = [];
  renderHistory();
});

// ===== TOGGLES =====
historyToggle.addEventListener('click', () => {
  historyPanel.classList.toggle('open');
  historyToggle.classList.toggle('active');
});

themeToggle.addEventListener('click', () => {
  document.body.classList.remove(...THEMES.filter(t => t));
  themeIndex = (themeIndex + 1) % THEMES.length;
  if (THEMES[themeIndex]) document.body.classList.add(THEMES[themeIndex]);
});

modeToggle.addEventListener('click', () => {
  sciRow.classList.toggle('open');
  modeToggle.classList.toggle('active');
});

// ===== BUTTON CLICKS =====
buttons.forEach(btn => {
  btn.addEventListener('click', () => {
    const num = btn.dataset.num;
    const op = btn.dataset.op;
    const action = btn.dataset.action;

    if (num !== undefined) inputNumber(num);
    else if (op !== undefined) inputOperator(op);
    else if (action === 'equals') calculateWithPower();
    else if (action === 'clear') clearAll();
    else if (action === 'delete') deleteLast();
    else if (action === 'percent') percent();
    else if (action === 'negate') negate();
    else if (['sin','cos','tan','sqrt','square','pow','log','ln','pi','factorial'].includes(action)) {
      applyScientific(action);
    }
  });
});

document.querySelectorAll('.mem-btn').forEach(btn => {
  btn.addEventListener('click', () => handleMemory(btn.dataset.mem));
});

// ===== KEYBOARD SUPPORT =====
document.addEventListener('keydown', (e) => {
  const key = e.key;
  if (/^[0-9]$/.test(key)) inputNumber(key);
  else if (key === '.') inputNumber('.');
  else if (['+', '-', '*', '/'].includes(key)) inputOperator(key);
  else if (key === 'Enter' || key === '=') { e.preventDefault(); calculateWithPower(); }
  else if (key === 'Backspace') deleteLast();
  else if (key === 'Escape') clearAll();
  else if (key === '%') percent();
});

// ===== PARTICLE BACKGROUND =====
const canvas = document.getElementById('particles');
const ctx = canvas.getContext('2d');
let particles = [];

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

function getParticleColor() {
  const style = getComputedStyle(document.body);
  return style.getPropertyValue('--particle-color').trim() || '124, 92, 255';
}

class Particle {
  constructor() {
    this.reset();
    this.y = Math.random() * canvas.height;
  }
  reset() {
    this.x = Math.random() * canvas.width;
    this.y = canvas.height + 10;
    this.size = Math.random() * 2.5 + 0.5;
    this.speedY = Math.random() * 0.6 + 0.15;
    this.speedX = (Math.random() - 0.5) * 0.3;
    this.opacity = Math.random() * 0.5 + 0.1;
  }
  update() {
    this.y -= this.speedY;
    this.x += this.speedX;
    if (this.y < -10) this.reset();
  }
  draw() {
    const color = getParticleColor();
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${color}, ${this.opacity})`;
    ctx.fill();
  }
}

for (let i = 0; i < 60; i++) particles.push(new Particle());

function animateParticles() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  particles.forEach(p => { p.update(); p.draw(); });
  requestAnimationFrame(animateParticles);
}
animateParticles();

// ===== INIT =====
updateDisplay();
renderHistory();
