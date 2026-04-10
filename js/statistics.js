/* ===== STATISTICS.JS ===== */

let monthlyCompareChart = null;
let expensePieChart = null;
let dailyTrendChart = null;
let incomePieChart = null;

document.addEventListener('DOMContentLoaded', () => {
  initStatisticsPage();

  const periodSelect = document.getElementById('statsPeriod');
  if (periodSelect) {
    periodSelect.addEventListener('change', initStatisticsPage);
  }
});

function initStatisticsPage() {
  const transactions = getFilteredByPeriod();
  updateStatsSummary(transactions);
  renderMonthlyCompareChart(transactions);
  renderExpensePieChart(transactions);
  renderDailyTrendChart(transactions);
  renderIncomePieChart(transactions);
  renderTopExpenses(transactions);
}

// ===== PERIOD FILTER =====
function getFilteredByPeriod() {
  const period = document.getElementById('statsPeriod')?.value || 'current';
  const now = new Date();
  const allTx = TransactionDB.getAll();

  let startDate, endDate;

  switch (period) {
    case 'current':
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
      break;
    case 'last':
      startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      endDate = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
      break;
    case '3months':
      startDate = new Date(now.getFullYear(), now.getMonth() - 2, 1);
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
      break;
    case '6months':
      startDate = new Date(now.getFullYear(), now.getMonth() - 5, 1);
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
      break;
    case 'year':
      startDate = new Date(now.getFullYear(), 0, 1);
      endDate = new Date(now.getFullYear(), 11, 31, 23, 59, 59);
      break;
    case 'all':
      return allTx;
    default:
      return allTx;
  }

  return allTx.filter(t => {
    const d = new Date(t.date);
    return d >= startDate && d <= endDate;
  });
}

// ===== SUMMARY STATS =====
function updateStatsSummary(transactions) {
  const income = transactions.filter(t => t.type === 'income').reduce((s, t) => s + parseFloat(t.amount), 0);
  const expense = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + parseFloat(t.amount), 0);
  const net = income - expense;

  const incomeEl = document.getElementById('statIncome');
  const expenseEl = document.getElementById('statExpense');
  const netEl = document.getElementById('statNet');
  const countEl = document.getElementById('statCount');

  if (incomeEl) incomeEl.textContent = formatCurrency(income);
  if (expenseEl) expenseEl.textContent = formatCurrency(expense);
  if (netEl) {
    netEl.textContent = formatCurrency(net);
    netEl.className = `stat-value ${net >= 0 ? 'text-success' : 'text-danger'}`;
  }
  if (countEl) countEl.textContent = transactions.length;
}

// ===== MONTHLY COMPARE CHART =====
function renderMonthlyCompareChart(transactions) {
  const canvas = document.getElementById('monthlyCompareChart');
  if (!canvas) return;
  if (monthlyCompareChart) monthlyCompareChart.destroy();

  // Group by month
  const monthData = {};
  transactions.forEach(t => {
    const d = new Date(t.date);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (!monthData[key]) monthData[key] = { income: 0, expense: 0 };
    if (t.type === 'income') monthData[key].income += parseFloat(t.amount);
    else monthData[key].expense += parseFloat(t.amount);
  });

  const sortedKeys = Object.keys(monthData).sort();
  const labels = sortedKeys.map(k => {
    const [y, m] = k.split('-');
    return getMonthShort(parseInt(m) - 1) + ' ' + y;
  });

  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const textColor = isDark ? '#a4b0be' : '#636e72';
  const gridColor = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)';

  monthlyCompareChart = new Chart(canvas, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Income',
          data: sortedKeys.map(k => monthData[k].income),
          borderColor: '#00b894',
          backgroundColor: 'rgba(0, 184, 148, 0.1)',
          fill: true,
          tension: 0.4,
          pointRadius: 4,
          pointBackgroundColor: '#00b894'
        },
        {
          label: 'Expense',
          data: sortedKeys.map(k => monthData[k].expense),
          borderColor: '#e74c3c',
          backgroundColor: 'rgba(231, 76, 60, 0.1)',
          fill: true,
          tension: 0.4,
          pointRadius: 4,
          pointBackgroundColor: '#e74c3c'
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { labels: { color: textColor } } },
      scales: {
        x: { grid: { display: false }, ticks: { color: textColor } },
        y: { grid: { color: gridColor }, ticks: { color: textColor } }
      }
    }
  });
}

// ===== EXPENSE PIE CHART =====
function renderExpensePieChart(transactions) {
  const canvas = document.getElementById('expensePieChart');
  if (!canvas) return;
  if (expensePieChart) expensePieChart.destroy();

  const expenses = transactions.filter(t => t.type === 'expense');
  const categoryTotals = {};
  expenses.forEach(t => {
    categoryTotals[t.category] = (categoryTotals[t.category] || 0) + parseFloat(t.amount);
  });

  const sorted = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]);

  if (sorted.length === 0) {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    return;
  }

  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const textColor = isDark ? '#a4b0be' : '#636e72';

  expensePieChart = new Chart(canvas, {
    type: 'pie',
    data: {
      labels: sorted.map(([key]) => getCategoryName(key)),
      datasets: [{
        data: sorted.map(([, val]) => val),
        backgroundColor: CHART_COLORS.slice(0, sorted.length),
        borderWidth: 2,
        borderColor: isDark ? '#16213e' : '#ffffff'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'right', labels: { color: textColor, padding: 10, usePointStyle: true } }
      }
    }
  });
}

// ===== DAILY TREND CHART =====
function renderDailyTrendChart(transactions) {
  const canvas = document.getElementById('dailyTrendChart');
  if (!canvas) return;
  if (dailyTrendChart) dailyTrendChart.destroy();

  const expenses = transactions.filter(t => t.type === 'expense');
  const dailyData = {};
  expenses.forEach(t => {
    dailyData[t.date] = (dailyData[t.date] || 0) + parseFloat(t.amount);
  });

  const sortedDays = Object.keys(dailyData).sort();

  if (sortedDays.length === 0) {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    return;
  }

  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const textColor = isDark ? '#a4b0be' : '#636e72';
  const gridColor = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)';

  dailyTrendChart = new Chart(canvas, {
    type: 'bar',
    data: {
      labels: sortedDays.map(d => {
        const dt = new Date(d);
        return `${dt.getDate()} ${getMonthShort(dt.getMonth())}`;
      }),
      datasets: [{
        label: 'Daily Spending',
        data: sortedDays.map(d => dailyData[d]),
        backgroundColor: 'rgba(108, 92, 231, 0.6)',
        borderRadius: 4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { labels: { color: textColor } } },
      scales: {
        x: { grid: { display: false }, ticks: { color: textColor } },
        y: { grid: { color: gridColor }, ticks: { color: textColor } }
      }
    }
  });
}

// ===== INCOME PIE CHART =====
function renderIncomePieChart(transactions) {
  const canvas = document.getElementById('incomePieChart');
  if (!canvas) return;
  if (incomePieChart) incomePieChart.destroy();

  const incomes = transactions.filter(t => t.type === 'income');
  const categoryTotals = {};
  incomes.forEach(t => {
    categoryTotals[t.category] = (categoryTotals[t.category] || 0) + parseFloat(t.amount);
  });

  const sorted = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]);

  if (sorted.length === 0) {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    return;
  }

  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const textColor = isDark ? '#a4b0be' : '#636e72';

  incomePieChart = new Chart(canvas, {
    type: 'doughnut',
    data: {
      labels: sorted.map(([key]) => getCategoryName(key)),
      datasets: [{
        data: sorted.map(([, val]) => val),
        backgroundColor: ['#00b894', '#0984e3', '#6c5ce7', '#fdcb6e', '#e74c3c'],
        borderWidth: 2,
        borderColor: isDark ? '#16213e' : '#ffffff'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'right', labels: { color: textColor, padding: 10, usePointStyle: true } }
      }
    }
  });
}

// ===== TOP EXPENSES TABLE =====
function renderTopExpenses(transactions) {
  const tbody = document.getElementById('topExpenses');
  if (!tbody) return;

  const expenses = transactions
    .filter(t => t.type === 'expense')
    .sort((a, b) => parseFloat(b.amount) - parseFloat(a.amount))
    .slice(0, 10);

  if (expenses.length === 0) {
    tbody.innerHTML = `
      <tr><td colspan="5">
        <div class="empty-state">
          <div class="empty-icon">&#128202;</div>
          <h4>No data yet</h4>
          <p>Statistics will appear here as you add transactions.</p>
        </div>
      </td></tr>`;
    return;
  }

  tbody.innerHTML = expenses.map((t, i) => `
    <tr>
      <td><strong>${i + 1}</strong></td>
      <td>${t.description}</td>
      <td><span class="badge ${getCategoryBadge(t.category)}">${getCategoryName(t.category)}</span></td>
      <td>${formatDate(t.date)}</td>
      <td class="text-danger">-${formatCurrency(t.amount)}</td>
    </tr>
  `).join('');
}
