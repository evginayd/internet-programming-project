/* ===== DASHBOARD.JS ===== */

let overviewChart = null;
let categoryChart = null;

document.addEventListener('DOMContentLoaded', () => {
  initDashboard();
  initQuickAddModal();
});

function initDashboard() {
  updateStats();
  renderRecentTransactions();
  renderOverviewChart();
  renderCategoryChart();

  // Chart period change
  const chartPeriod = document.getElementById('chartPeriod');
  if (chartPeriod) {
    chartPeriod.addEventListener('change', renderOverviewChart);
  }
}

// ===== UPDATE STAT CARDS =====
function updateStats() {
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const allTx = TransactionDB.getAll();
  const monthTx = TransactionDB.getByMonth(currentYear, currentMonth);

  // Previous month for comparison
  const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
  const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;
  const prevMonthTx = TransactionDB.getByMonth(prevYear, prevMonth);

  // Current month totals
  const monthIncome = monthTx.filter(t => t.type === 'income').reduce((s, t) => s + parseFloat(t.amount), 0);
  const monthExpense = monthTx.filter(t => t.type === 'expense').reduce((s, t) => s + parseFloat(t.amount), 0);

  // Previous month totals
  const prevIncome = prevMonthTx.filter(t => t.type === 'income').reduce((s, t) => s + parseFloat(t.amount), 0);
  const prevExpense = prevMonthTx.filter(t => t.type === 'expense').reduce((s, t) => s + parseFloat(t.amount), 0);

  // Total balance (all time)
  const totalIncome = allTx.filter(t => t.type === 'income').reduce((s, t) => s + parseFloat(t.amount), 0);
  const totalExpense = allTx.filter(t => t.type === 'expense').reduce((s, t) => s + parseFloat(t.amount), 0);
  const totalBalance = totalIncome - totalExpense;

  // Savings rate
  const savingsRate = monthIncome > 0 ? ((monthIncome - monthExpense) / monthIncome * 100) : 0;

  // Update DOM
  document.getElementById('totalBalance').textContent = formatCurrency(totalBalance);
  document.getElementById('monthIncome').textContent = formatCurrency(monthIncome);
  document.getElementById('monthExpense').textContent = formatCurrency(monthExpense);
  document.getElementById('savingsRate').textContent = `%${savingsRate.toFixed(1)}`;

  // Change indicators
  const incomeChange = prevIncome > 0 ? ((monthIncome - prevIncome) / prevIncome * 100) : 0;
  const expenseChange = prevExpense > 0 ? ((monthExpense - prevExpense) / prevExpense * 100) : 0;

  const incomeEl = document.getElementById('incomeChange');
  const expenseEl = document.getElementById('expenseChange');

  if (incomeEl) {
    incomeEl.textContent = incomeChange >= 0 ? `+%${incomeChange.toFixed(1)} vs last month` : `%${incomeChange.toFixed(1)} vs last month`;
    incomeEl.className = `stat-change ${incomeChange >= 0 ? 'positive' : 'negative'}`;
  }

  if (expenseEl) {
    expenseEl.textContent = expenseChange >= 0 ? `+%${expenseChange.toFixed(1)} vs last month` : `%${expenseChange.toFixed(1)} vs last month`;
    expenseEl.className = `stat-change ${expenseChange <= 0 ? 'positive' : 'negative'}`;
  }
}

// ===== RECENT TRANSACTIONS =====
function renderRecentTransactions() {
  const tbody = document.getElementById('recentTransactions');
  if (!tbody) return;

  const transactions = TransactionDB.getAll()
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 5);

  if (transactions.length === 0) {
    tbody.innerHTML = `
      <tr><td colspan="4">
        <div class="empty-state">
          <div class="empty-icon">&#128176;</div>
          <h4>No transactions yet</h4>
          <p>Start by adding your first transaction!</p>
        </div>
      </td></tr>`;
    return;
  }

  tbody.innerHTML = transactions.map(t => `
    <tr>
      <td>${formatDate(t.date)}</td>
      <td>${t.description}</td>
      <td><span class="badge ${getCategoryBadge(t.category)}">${getCategoryName(t.category)}</span></td>
      <td class="${t.type === 'income' ? 'text-success' : 'text-danger'}">
        ${t.type === 'income' ? '+' : '-'}${formatCurrency(t.amount)}
      </td>
    </tr>
  `).join('');
}

// ===== OVERVIEW CHART =====
function renderOverviewChart() {
  const canvas = document.getElementById('overviewChart');
  if (!canvas) return;

  const periodSelect = document.getElementById('chartPeriod');
  const months = parseInt(periodSelect?.value || '6');

  const now = new Date();
  const labels = [];
  const incomeData = [];
  const expenseData = [];

  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    labels.push(getMonthShort(d.getMonth()) + ' ' + d.getFullYear());

    const monthTx = TransactionDB.getByMonth(d.getFullYear(), d.getMonth());
    incomeData.push(monthTx.filter(t => t.type === 'income').reduce((s, t) => s + parseFloat(t.amount), 0));
    expenseData.push(monthTx.filter(t => t.type === 'expense').reduce((s, t) => s + parseFloat(t.amount), 0));
  }

  if (overviewChart) overviewChart.destroy();

  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const gridColor = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)';
  const textColor = isDark ? '#a4b0be' : '#636e72';

  overviewChart = new Chart(canvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Income',
          data: incomeData,
          backgroundColor: 'rgba(0, 184, 148, 0.7)',
          borderRadius: 6
        },
        {
          label: 'Expense',
          data: expenseData,
          backgroundColor: 'rgba(231, 76, 60, 0.7)',
          borderRadius: 6
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: textColor } }
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: textColor } },
        y: { grid: { color: gridColor }, ticks: { color: textColor } }
      }
    }
  });
}

// ===== CATEGORY CHART =====
function renderCategoryChart() {
  const canvas = document.getElementById('categoryChart');
  if (!canvas) return;

  const now = new Date();
  const monthTx = TransactionDB.getByMonth(now.getFullYear(), now.getMonth());
  const expenses = monthTx.filter(t => t.type === 'expense');

  const categoryTotals = {};
  expenses.forEach(t => {
    categoryTotals[t.category] = (categoryTotals[t.category] || 0) + parseFloat(t.amount);
  });

  const sortedCategories = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]);

  if (categoryChart) categoryChart.destroy();

  if (sortedCategories.length === 0) {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    return;
  }

  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const textColor = isDark ? '#a4b0be' : '#636e72';

  categoryChart = new Chart(canvas, {
    type: 'doughnut',
    data: {
      labels: sortedCategories.map(([key]) => getCategoryName(key)),
      datasets: [{
        data: sortedCategories.map(([, val]) => val),
        backgroundColor: CHART_COLORS.slice(0, sortedCategories.length),
        borderWidth: 2,
        borderColor: isDark ? '#16213e' : '#ffffff'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: { color: textColor, padding: 12, usePointStyle: true }
        }
      }
    }
  });
}

// ===== QUICK ADD MODAL =====
function initQuickAddModal() {
  const btnOpen = document.getElementById('btnQuickAdd');
  const modal = document.getElementById('quickAddModal');
  const btnClose = document.getElementById('modalClose');
  const btnCancel = document.getElementById('modalCancel');
  const form = document.getElementById('quickAddForm');

  if (!btnOpen || !modal) return;

  // Set default date
  const dateInput = document.getElementById('txDate');
  if (dateInput) dateInput.value = new Date().toISOString().split('T')[0];

  btnOpen.addEventListener('click', () => modal.classList.add('active'));

  const closeModal = () => {
    modal.classList.remove('active');
    form.reset();
    if (dateInput) dateInput.value = new Date().toISOString().split('T')[0];
  };

  btnClose.addEventListener('click', closeModal);
  btnCancel.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const type = document.getElementById('txType').value;
    const amount = parseFloat(document.getElementById('txAmount').value);
    const description = document.getElementById('txDescription').value.trim();
    const category = document.getElementById('txCategory').value;
    const date = document.getElementById('txDate').value;

    if (!description || !amount || amount <= 0) {
      showToast('Please fill in all fields correctly!', 'error');
      return;
    }

    TransactionDB.add({ type, amount, description, category, date });
    showToast('Transaction added successfully!', 'success');
    closeModal();
    initDashboard();
  });
}
