/* ============================================
   FINTRACK PRO — Main Application Script
   ============================================ */

const API = 'http://localhost:5000/api';
let token = localStorage.getItem('ft_token');
let currentUser = JSON.parse(localStorage.getItem('ft_user') || 'null');
let allTransactions = [];
let currentTxType = 'expense';
let incomeExpenseChart = null;
let savingsChart = null;

const EXPENSE_CATEGORIES = ['🍔 Food', '🚗 Transport', '🏠 Housing', '💡 Utilities', '🎬 Entertainment', '🛍️ Shopping', '💊 Health', '📚 Education', '✈️ Travel', '💼 Business'];
const INCOME_CATEGORIES = ['💰 Salary', '🔧 Freelance', '📈 Investment', '🎁 Gift', '💹 Dividends', '🏦 Interest', '🛒 Sale', '🤝 Bonus'];

/* ===== AUTH ===== */
function switchTab(tab) {
  document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));
  document.querySelector(`[data-tab="${tab}"]`).classList.add('active');
  document.getElementById(tab === 'login' ? 'loginForm' : 'registerForm').classList.add('active');
  clearErrors();
}

function clearErrors() {
  document.querySelectorAll('.auth-error, .auth-success').forEach(el => {
    el.classList.add('hidden');
    el.textContent = '';
  });
}

async function handleLogin(e) {
  e.preventDefault();
  const btn = document.getElementById('loginBtn');
  setLoading(btn, true);
  clearErrors();

  const email = document.getElementById('loginEmail').value;
  const password = document.getElementById('loginPassword').value;

  try {
    const res = await fetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const text = await res.text();
    const data = text ? JSON.parse(text) : {};
    if (!res.ok) throw new Error(data.message || "Something went wrong");
    saveSession(data.token, data.user);
    showToast('Login successful 🎉');
    launchApp();
  } catch (err) {
    showAuthError('loginError', err.message);
  } finally {
    setLoading(btn, false);
  }
}

async function handleRegister(e) {
  e.preventDefault();
  const btn = document.getElementById('registerBtn');
  setLoading(btn, true);
  clearErrors();

  const body = {
    name: document.getElementById('regName').value,
    email: document.getElementById('regEmail').value,
    password: document.getElementById('regPassword').value,
    income: parseFloat(document.getElementById('regIncome').value) || 0,
    savingsGoal: parseFloat(document.getElementById('regSavingsGoal').value) || 0
  };

  try {
    const res = await fetch(`${API}/auth/register`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body)
});

const text = await res.text();        // ✅ SAFE
const data = text ? JSON.parse(text) : {};

if (!res.ok) throw new Error(data.message);

    saveSession(data.token, data.user);
    launchApp();
  } catch (err) {
    showAuthError('registerError', err.message);
  } finally {
    setLoading(btn, false);
  }
}

function saveSession(t, user) {
  token = t;
  currentUser = user;
  localStorage.setItem('ft_token', t);
  localStorage.setItem('ft_user', JSON.stringify(user));
}

function handleLogout() {
  token = null;
  currentUser = null;
  allTransactions = [];
  localStorage.removeItem('ft_token');
  localStorage.removeItem('ft_user');
  destroyCharts();
  document.getElementById('mainApp').classList.add('hidden');
  document.getElementById('authOverlay').classList.remove('hidden');
  showToast('Logged out successfully 👋');
}

/* ===== APP LAUNCH ===== */
async function launchApp() {
  document.getElementById('authOverlay').classList.add('hidden');
  document.getElementById('mainApp').classList.remove('hidden');

  // Set user info
  const name = currentUser?.name || 'User';
  document.getElementById('heroUserName').textContent = name.split(' ')[0];
  document.getElementById('sidebarUserName').textContent = name;
  document.getElementById('userAvatar').textContent = name.charAt(0).toUpperCase();

  // Set date
  document.getElementById('currentDate').textContent = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

  // Set today's date as default for tx
  document.getElementById('txDate').valueAsDate = new Date();

  // Load data
  await Promise.all([loadSummary(), loadTransactions(), loadAnalytics()]);
  updateProfileDisplay();
  buildCategoryChips();
  setupScrollSpy();
}

/* ===== API HELPERS ===== */
function authHeaders() {
  return { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` };
}

async function apiFetch(url, opts = {}) {
  opts.headers = { ...authHeaders(), ...(opts.headers || {}) };
  const res = await fetch(API + url, opts);
  if (res.status === 401) { handleLogout(); throw new Error('Session expired'); }
  return res;
}

/* ===== SUMMARY ===== */
async function loadSummary() {
  try {
    const res = await apiFetch('/transactions/summary');
    const data = await res.json();
    updateDashboardCards(data);
  } catch (err) {
    console.error('Summary error:', err);
  }
}

function updateDashboardCards({ totalIncome = 0, totalExpense = 0, balance = 0 }) {
  // Hero
  document.getElementById('heroBalance').textContent = fmt(balance);
  document.getElementById('heroIncome').textContent = fmt(totalIncome);
  document.getElementById('heroExpense').textContent = fmt(totalExpense);

  // Dashboard cards
  animateValue('dashBalance', balance);
  animateValue('dashIncome', totalIncome);
  animateValue('dashExpense', totalExpense);

  // Savings
  const savings = Math.max(0, balance);
  const goal = currentUser?.savingsGoal || 0;
  animateValue('dashSavings', savings);
  document.getElementById('savingsGoalVal').textContent = fmt(goal);

  const pct = goal > 0 ? Math.min(100, (savings / goal) * 100) : 0;
  document.getElementById('savingsBarFill').style.width = pct.toFixed(1) + '%';
  document.getElementById('savingsPct').textContent = pct.toFixed(0) + '%';

  // Color balance card dynamically
  const balCard = document.getElementById('cardBalance');
  if (balance < 0) {
    balCard.style.borderColor = 'rgba(255,107,107,0.3)';
  } else {
    balCard.style.borderColor = '';
  }
}

/* ===== TRANSACTIONS ===== */
async function loadTransactions() {
  try {
    const res = await apiFetch('/transactions');
    allTransactions = await res.json();
    renderTransactions(allTransactions);
    renderRecentList(allTransactions.slice(0, 6));
  } catch (err) {
    console.error('Transactions error:', err);
  }
}

function renderTransactions(txs) {
  const list = document.getElementById('txList');
  if (!txs.length) {
    list.innerHTML = '<div class="empty-state">No transactions found. Add your first one! ✨</div>';
    return;
  }
  list.innerHTML = txs.map(tx => txCardHTML(tx)).join('');
}

function txCardHTML(tx, mini = false) {
  const icon = categoryIcon(tx.category);
  const date = new Date(tx.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const sign = tx.type === 'income' ? '+' : '-';

  if (mini) {
    return `
    <div class="tx-item" style="padding:12px 16px;">
      <div class="tx-icon ${tx.type}">${icon}</div>
      <div class="tx-details">
        <div class="tx-category" style="font-size:13px;">${tx.category}</div>
        <div class="tx-meta">${date}</div>
      </div>
      <div class="tx-amount ${tx.type}" style="font-size:14px;">${sign}${fmt(tx.amount)}</div>
    </div>`;
  }

  return `
  <div class="tx-item" data-id="${tx._id}" data-category="${tx.category.toLowerCase()}" data-type="${tx.type}">
    <div class="tx-icon ${tx.type}">${icon}</div>
    <div class="tx-details">
      <div class="tx-category">${tx.category}</div>
      <div class="tx-meta">${tx.note ? tx.note + ' · ' : ''}${date}</div>
    </div>
    <div class="tx-amount ${tx.type}">${sign}${fmt(tx.amount)}</div>
    <button class="tx-delete" onclick="deleteTransaction('${tx._id}')" title="Delete">✕</button>
  </div>`;
}

function renderRecentList(txs) {
  const el = document.getElementById('recentList');
  if (!txs.length) {
    el.innerHTML = '<div class="empty-state" style="padding:20px">No recent activity</div>';
    return;
  }
  el.innerHTML = txs.map(tx => txCardHTML(tx, true)).join('');
}

function filterTransactions() {
  const type = document.getElementById('filterType').value;
  const search = document.getElementById('filterSearch').value.toLowerCase();

  let filtered = allTransactions;
  if (type) filtered = filtered.filter(t => t.type === type);
  if (search) filtered = filtered.filter(t =>
    t.category.toLowerCase().includes(search) ||
    (t.note && t.note.toLowerCase().includes(search))
  );
  renderTransactions(filtered);
}

async function deleteTransaction(id) {
  if (!confirm('Delete this transaction?')) return;
  try {
    const res = await apiFetch(`/transactions/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Delete failed');
    showToast('Transaction deleted ✓');
    await refreshAll();
  } catch (err) {
    showToast('Error: ' + err.message);
  }
}

/* ===== ADD TRANSACTION ===== */
function setTxType(type) {
  currentTxType = type;
  document.getElementById('btnExpense').classList.toggle('active', type === 'expense');
  document.getElementById('btnIncome').classList.toggle('active', type === 'income');
  buildCategoryChips();
  document.getElementById('txCategory').value = '';
}

function buildCategoryChips() {
  const cats = currentTxType === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
  const wrap = document.getElementById('categoryChips');
  wrap.innerHTML = cats.map(c => `<span class="chip" onclick="selectChip(this, '${c}')">${c}</span>`).join('');
}

function selectChip(el, val) {
  document.querySelectorAll('.chip').forEach(c => c.classList.remove('selected'));
  el.classList.add('selected');
  document.getElementById('txCategory').value = val;
}

async function handleAddTransaction(e) {
  e.preventDefault();
  const btn = document.getElementById('addTxBtn');
  setLoading(btn, true);
  hideMsg('txError'); hideMsg('txSuccess');

  const amount = parseFloat(document.getElementById('txAmount').value);
  const category = document.getElementById('txCategory').value.trim();
  const note = document.getElementById('txNote').value.trim();
  const date = document.getElementById('txDate').value;

  if (!amount || amount <= 0) {
    showMsg('txError', 'Please enter a valid amount');
    setLoading(btn, false);
    return;
  }
  if (!category) {
    showMsg('txError', 'Please select or type a category');
    setLoading(btn, false);
    return;
  }

  try {
    const res = await apiFetch('/transactions/add', {
      method: 'POST',
      body: JSON.stringify({ amount, category, type: currentTxType, note, date })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message);

    showMsg('txSuccess', `Transaction added successfully! ✓`);
    document.getElementById('txForm').reset();
    document.getElementById('txDate').valueAsDate = new Date();
    document.querySelectorAll('.chip').forEach(c => c.classList.remove('selected'));
    buildCategoryChips();

    showToast(`${currentTxType === 'income' ? '↑ Income' : '↓ Expense'} of ${fmt(amount)} added!`);
    await refreshAll();
  } catch (err) {
    showMsg('txError', err.message);
  } finally {
    setLoading(btn, false);
  }
}

async function refreshAll() {
  await Promise.all([loadSummary(), loadTransactions(), loadAnalytics()]);
}

/* ===== ANALYTICS ===== */
async function loadAnalytics() {
  try {
    const res = await apiFetch('/transactions/analytics');
    const data = await res.json();
    renderCharts(data);
    renderCategoryBreakdown(data.categoryBreakdown);
    renderInsights(data);
  } catch (err) {
    console.error('Analytics error:', err);
  }
}

function destroyCharts() {
  if (incomeExpenseChart) { incomeExpenseChart.destroy(); incomeExpenseChart = null; }
  if (savingsChart) { savingsChart.destroy(); savingsChart = null; }
}

function renderCharts({ labels, incomeData, expenseData, savingsData }) {
  if (!labels || !labels.length) {
    document.getElementById('incomeExpenseChart').parentElement.innerHTML = '<div class="empty-state">Add transactions to see analytics</div>';
    document.getElementById('savingsChart')?.parentElement?.innerHTML && null;
    return;
  }

  // Chart defaults
  Chart.defaults.color = '#8B8C9E';
  Chart.defaults.borderColor = 'rgba(255,255,255,0.05)';
  Chart.defaults.font.family = "'DM Sans', sans-serif";

  // Destroy existing
  destroyCharts();

  const ctx1 = document.getElementById('incomeExpenseChart').getContext('2d');
  const tealGrad = ctx1.createLinearGradient(0, 0, 0, 300);
  tealGrad.addColorStop(0, 'rgba(78,205,196,0.35)');
  tealGrad.addColorStop(1, 'rgba(78,205,196,0)');

  const coralGrad = ctx1.createLinearGradient(0, 0, 0, 300);
  coralGrad.addColorStop(0, 'rgba(255,107,107,0.35)');
  coralGrad.addColorStop(1, 'rgba(255,107,107,0)');

  incomeExpenseChart = new Chart(ctx1, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Income',
          data: incomeData,
          borderColor: '#4ECDC4',
          backgroundColor: tealGrad,
          tension: 0.4,
          fill: true,
          pointBackgroundColor: '#4ECDC4',
          pointRadius: 5,
          pointHoverRadius: 8,
          borderWidth: 2.5
        },
        {
          label: 'Expenses',
          data: expenseData,
          borderColor: '#FF6B6B',
          backgroundColor: coralGrad,
          tension: 0.4,
          fill: true,
          pointBackgroundColor: '#FF6B6B',
          pointRadius: 5,
          pointHoverRadius: 8,
          borderWidth: 2.5
        }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: 'rgba(13,14,20,0.95)',
          borderColor: 'rgba(255,255,255,0.1)',
          borderWidth: 1,
          padding: 14,
          titleFont: { family: 'Syne', size: 13, weight: '600' },
          bodyFont: { family: 'DM Sans', size: 13 },
          callbacks: {
            label: ctx => ` ${ctx.dataset.label}: $${ctx.parsed.y.toLocaleString('en-US', { minimumFractionDigits: 2 })}`
          }
        }
      },
      scales: {
        x: { grid: { display: false }, border: { display: false }, ticks: { padding: 8 } },
        y: {
          grid: { color: 'rgba(255,255,255,0.04)' },
          border: { display: false, dash: [4,4] },
          ticks: {
            padding: 8,
            callback: v => '$' + v.toLocaleString()
          }
        }
      },
      animation: { duration: 1000, easing: 'easeOutQuart' }
    }
  });

  // Savings chart
  const ctx2 = document.getElementById('savingsChart');
  if (!ctx2) return;
  const lavGrad = ctx2.getContext('2d').createLinearGradient(0, 0, 0, 240);
  lavGrad.addColorStop(0, 'rgba(197,137,232,0.4)');
  lavGrad.addColorStop(1, 'rgba(197,137,232,0)');

  savingsChart = new Chart(ctx2, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Savings',
        data: savingsData,
        borderColor: '#C589E8',
        backgroundColor: lavGrad,
        tension: 0.4,
        fill: true,
        pointBackgroundColor: '#C589E8',
        pointRadius: 4,
        pointHoverRadius: 7,
        borderWidth: 2.5
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: 'rgba(13,14,20,0.95)',
          borderColor: 'rgba(255,255,255,0.1)',
          borderWidth: 1,
          padding: 14,
          callbacks: {
            label: ctx => ` Savings: $${ctx.parsed.y.toLocaleString('en-US', { minimumFractionDigits: 2 })}`
          }
        }
      },
      scales: {
        x: { grid: { display: false }, border: { display: false } },
        y: {
          grid: { color: 'rgba(255,255,255,0.04)' },
          border: { display: false },
          ticks: { callback: v => '$' + v.toLocaleString() }
        }
      },
      animation: { duration: 1200, easing: 'easeOutQuart' }
    }
  });
}

function renderCategoryBreakdown(catMap) {
  const el = document.getElementById('categoryBreakdown');
  const entries = Object.entries(catMap).sort((a, b) => b[1] - a[1]);
  if (!entries.length) {
    el.innerHTML = '<div class="empty-state" style="padding:20px">No expense data</div>';
    return;
  }
  const max = entries[0][1];
  el.innerHTML = entries.slice(0, 6).map(([name, amount]) => `
    <div class="cat-row">
      <div class="cat-header">
        <span class="cat-name">${name}</span>
        <span class="cat-amount">${fmt(amount)}</span>
      </div>
      <div class="cat-bar-track">
        <div class="cat-bar-fill" style="width:${((amount / max) * 100).toFixed(1)}%"></div>
      </div>
    </div>
  `).join('');
}

function renderInsights(data) {
  const el = document.getElementById('insightsList');
  const insights = [];
  const { incomeData, expenseData, savingsData, labels } = data;

  if (!labels || !labels.length) {
    el.innerHTML = '<div class="empty-state">Add transactions to see insights</div>';
    return;
  }

  const totalInc = incomeData.reduce((a, b) => a + b, 0);
  const totalExp = expenseData.reduce((a, b) => a + b, 0);
  const latestSavings = savingsData[savingsData.length - 1] || 0;
  const goal = currentUser?.savingsGoal || 0;
  const ratio = totalInc > 0 ? ((totalExp / totalInc) * 100).toFixed(0) : 0;

  insights.push({ icon: '📊', text: `You've spent ${ratio}% of your total income.` });

  if (latestSavings > 0) {
    insights.push({ icon: '💰', text: `You've saved ${fmt(latestSavings)} in total — great work!` });
  }

  if (goal > 0 && latestSavings < goal) {
    insights.push({ icon: '🎯', text: `You need ${fmt(goal - latestSavings)} more to hit your savings goal.` });
  } else if (goal > 0 && latestSavings >= goal) {
    insights.push({ icon: '🎉', text: `Congratulations! You've reached your savings goal!` });
  }

  if (expenseData.length >= 2) {
    const last = expenseData[expenseData.length - 1];
    const prev = expenseData[expenseData.length - 2];
    if (last > prev) {
      insights.push({ icon: '⚠️', text: `Expenses increased by ${fmt(last - prev)} last month. Watch your spending!` });
    } else if (last < prev) {
      insights.push({ icon: '✅', text: `Great! You reduced expenses by ${fmt(prev - last)} last month.` });
    }
  }

  if (!insights.length) {
    el.innerHTML = '<div class="empty-state">Keep adding transactions for insights!</div>';
    return;
  }

  el.innerHTML = insights.map(i => `
    <div class="insight-item">
      <span class="insight-icon">${i.icon}</span>
      <span class="insight-text">${i.text}</span>
    </div>
  `).join('');
}

/* ===== USER PROFILE ===== */
function updateProfileDisplay() {
  if (!currentUser) return;
  document.getElementById('profileIncome').textContent = fmt(currentUser.income || 0);
  document.getElementById('profileGoal').textContent = fmt(currentUser.savingsGoal || 0);
  document.getElementById('editIncome').value = currentUser.income || '';
  document.getElementById('editGoal').value = currentUser.savingsGoal || '';
}

function toggleEditProfile() {
  const display = document.getElementById('profileDisplay');
  const form = document.getElementById('editProfileForm');
  display.classList.toggle('hidden');
  form.classList.toggle('hidden');
}

async function updateProfile(e) {
  e.preventDefault();
  const income = parseFloat(document.getElementById('editIncome').value) || 0;
  const savingsGoal = parseFloat(document.getElementById('editGoal').value) || 0;

  try {
    const res = await apiFetch('/user/profile', {
      method: 'PUT',
      body: JSON.stringify({ income, savingsGoal })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message);

    currentUser = { ...currentUser, income: data.income, savingsGoal: data.savingsGoal };
    localStorage.setItem('ft_user', JSON.stringify(currentUser));

    updateProfileDisplay();
    toggleEditProfile();
    showToast('Profile updated ✓');
    await loadSummary();
  } catch (err) {
    showToast('Error: ' + err.message);
  }
}

/* ===== SCROLL SPY ===== */
function setupScrollSpy() {
  const sections = document.querySelectorAll('.section');
  const navItems = document.querySelectorAll('.nav-item');

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        navItems.forEach(n => n.classList.remove('active'));
        const id = entry.target.id;
        const active = document.querySelector(`.nav-item[data-section="${id}"]`);
        if (active) active.classList.add('active');
      }
    });
  }, { threshold: 0.4 });

  sections.forEach(s => observer.observe(s));
}

function scrollToSection(id) {
  document.getElementById(id).scrollIntoView({ behavior: 'smooth' });
  if (window.innerWidth <= 900) closeSidebar();
}

/* ===== SIDEBAR MOBILE ===== */
function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}
function closeSidebar() {
  document.getElementById('sidebar').classList.remove('open');
}

// Smooth scroll for sidebar links
document.addEventListener('click', e => {
  const navItem = e.target.closest('.nav-item');
  if (navItem) {
    e.preventDefault();
    const section = navItem.dataset.section;
    scrollToSection(section);
  }
});

/* ===== UTILITIES ===== */
function fmt(n) {
  return '$' + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function animateValue(id, target) {
  const el = document.getElementById(id);
  if (!el) return;
  const start = 0;
  const duration = 800;
  const startTime = performance.now();
  const isNeg = target < 0;
  const absTarget = Math.abs(target);

  function update(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const val = start + (absTarget - start) * eased;
    el.textContent = (isNeg ? '-' : '') + '$' + val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (progress < 1) requestAnimationFrame(update);
  }
  requestAnimationFrame(update);
}

function categoryIcon(cat) {
  if (!cat) return '💳';
  const c = cat.toLowerCase();
  if (c.includes('food') || c.includes('eat') || c.includes('restaurant')) return '🍔';
  if (c.includes('transport') || c.includes('car') || c.includes('uber') || c.includes('taxi')) return '🚗';
  if (c.includes('housing') || c.includes('rent') || c.includes('home')) return '🏠';
  if (c.includes('util') || c.includes('electric') || c.includes('water') || c.includes('internet')) return '💡';
  if (c.includes('entertain') || c.includes('movie') || c.includes('netflix')) return '🎬';
  if (c.includes('shop') || c.includes('cloth') || c.includes('fashion')) return '🛍️';
  if (c.includes('health') || c.includes('medical') || c.includes('doctor') || c.includes('pharma')) return '💊';
  if (c.includes('edu') || c.includes('school') || c.includes('course')) return '📚';
  if (c.includes('travel') || c.includes('flight') || c.includes('hotel')) return '✈️';
  if (c.includes('salary') || c.includes('wage')) return '💰';
  if (c.includes('freelance') || c.includes('contract')) return '🔧';
  if (c.includes('invest') || c.includes('stock')) return '📈';
  if (c.includes('bonus')) return '🤝';
  if (c.includes('gift')) return '🎁';
  if (c.includes('business')) return '💼';
  if (c.includes('saving')) return '🏦';
  return '💳';
}

function setLoading(btn, isLoading) {
  const text = btn.querySelector('.btn-text');
  const loader = btn.querySelector('.btn-loader');
  if (text) text.style.opacity = isLoading ? '0' : '1';
  if (loader) loader.classList.toggle('hidden', !isLoading);
  btn.disabled = isLoading;
}

function showAuthError(id, msg) {
  const el = document.getElementById(id);
  el.textContent = '⚠ ' + msg;
  el.classList.remove('hidden');
}

function showMsg(id, msg) {
  const el = document.getElementById(id);
  if (el) { el.textContent = msg; el.classList.remove('hidden'); }
}

function hideMsg(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add('hidden');
}

let toastTimer;
function showToast(msg) {
  const toast = document.getElementById('toast');
  document.getElementById('toastMsg').textContent = msg;
  toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.add('hidden'), 3500);
}

/* ===== INIT ===== */
window.addEventListener('DOMContentLoaded', () => {
  // Check existing session
  if (token && currentUser) {
    // Verify token is still valid
    fetch(`${API}/user/profile`, { headers: { Authorization: `Bearer ${token}` } })
      .then(res => {
        if (res.ok) return res.json();
        throw new Error('Invalid');
      })
      .then(user => {
        currentUser = { ...currentUser, income: user.income, savingsGoal: user.savingsGoal };
        localStorage.setItem('ft_user', JSON.stringify(currentUser));
        launchApp();
      })
      .catch(() => {
        localStorage.removeItem('ft_token');
        localStorage.removeItem('ft_user');
        token = null;
        currentUser = null;
      });
  }
});