/* ===== BUDGET.JS ===== */

let budgetChart = null;
let budgetModalInitialized = false;

document.addEventListener('DOMContentLoaded', () => {
  initBudgetPage();
});

function initBudgetPage() {
  updateBudgetStats();
  renderBudgetProgress();
  renderBudgetTable();
  renderBudgetChart();
  if (!budgetModalInitialized) {
    initBudgetModal();
    budgetModalInitialized = true;
  }
}

// ===== STATS =====
function updateBudgetStats() {
  const budgets = BudgetDB.getAll();
  const now = new Date();
  const monthTx = TransactionDB.getByMonth(now.getFullYear(), now.getMonth());
  const expenses = monthTx.filter(t => t.type === 'expense');

  const totalBudget = budgets.reduce((s, b) => s + parseFloat(b.amount), 0);
  const totalSpent = expenses.reduce((s, t) => s + parseFloat(t.amount), 0);
  const remaining = totalBudget - totalSpent;

  const budgetEl = document.getElementById('totalBudget');
  const spentEl = document.getElementById('totalSpent');
  const remainEl = document.getElementById('remainingBudget');

  if (budgetEl) budgetEl.textContent = formatCurrency(totalBudget);
  if (spentEl) spentEl.textContent = formatCurrency(totalSpent);
  if (remainEl) {
    remainEl.textContent = formatCurrency(remaining);
    remainEl.className = `stat-value ${remaining >= 0 ? 'text-success' : 'text-danger'}`;
  }
}

// ===== PROGRESS BARS =====
function renderBudgetProgress() {
  const container = document.getElementById('budgetProgressList');
  if (!container) return;

  const budgets = BudgetDB.getAll();

  if (budgets.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">&#127919;</div>
        <h4>No budget goals yet</h4>
        <p>Add category-based budget goals to control your spending!</p>
      </div>`;
    return;
  }

  const now = new Date();
  const monthExpenses = TransactionDB.getByMonth(now.getFullYear(), now.getMonth())
    .filter(t => t.type === 'expense');

  const categorySpent = {};
  monthExpenses.forEach(t => {
    categorySpent[t.category] = (categorySpent[t.category] || 0) + parseFloat(t.amount);
  });

  container.innerHTML = budgets.map(b => {
    const spent = categorySpent[b.category] || 0;
    const percentage = Math.min((spent / b.amount) * 100, 100);
    const overBudget = spent > b.amount;

    let fillClass = 'good';
    if (percentage > 90) fillClass = 'over-budget';
    else if (percentage > 70) fillClass = 'warning';

    return `
      <div class="progress-bar-wrapper">
        <div class="progress-header">
          <span class="category-name">${getCategoryName(b.category)}</span>
          <span class="progress-values">
            ${formatCurrency(spent)} / ${formatCurrency(b.amount)}
            ${overBudget ? '<span class="text-danger"> (Over!)</span>' : ''}
          </span>
        </div>
        <div class="progress-track">
          <div class="progress-fill ${fillClass}" style="width: ${percentage}%"></div>
        </div>
      </div>
    `;
  }).join('');
}

// ===== BUDGET TABLE =====
function renderBudgetTable() {
  const tbody = document.getElementById('budgetTableBody');
  if (!tbody) return;

  const budgets = BudgetDB.getAll();

  if (budgets.length === 0) {
    tbody.innerHTML = `
      <tr><td colspan="6">
        <div class="empty-state">
          <div class="empty-icon">&#127919;</div>
          <h4>No budget goals yet</h4>
          <p>Use the button above to add a budget.</p>
        </div>
      </td></tr>`;
    return;
  }

  const now = new Date();
  const monthExpenses = TransactionDB.getByMonth(now.getFullYear(), now.getMonth())
    .filter(t => t.type === 'expense');

  const categorySpent = {};
  monthExpenses.forEach(t => {
    categorySpent[t.category] = (categorySpent[t.category] || 0) + parseFloat(t.amount);
  });

  tbody.innerHTML = budgets.map(b => {
    const spent = categorySpent[b.category] || 0;
    const remaining = b.amount - spent;
    const percentage = (spent / b.amount) * 100;

    let statusBadge;
    if (percentage > 100) statusBadge = '<span class="badge badge-expense">Over</span>';
    else if (percentage > 80) statusBadge = '<span class="badge" style="background:rgba(253,203,110,0.3);color:#e17055;">Warning</span>';
    else statusBadge = '<span class="badge badge-income">Normal</span>';

    return `
      <tr>
        <td><span class="badge ${getCategoryBadge(b.category)}">${getCategoryName(b.category)}</span></td>
        <td>${formatCurrency(b.amount)}</td>
        <td>${formatCurrency(spent)}</td>
        <td class="${remaining >= 0 ? 'text-success' : 'text-danger'}">${formatCurrency(remaining)}</td>
        <td>${statusBadge}</td>
        <td>
          <button class="btn-icon" onclick="editBudget('${b.id}')" title="Duzenle">&#9998;</button>
          <button class="btn-icon" onclick="deleteBudget('${b.id}')" title="Sil" style="margin-left:0.25rem;">&#128465;</button>
        </td>
      </tr>
    `;
  }).join('');
}

// ===== BUDGET CHART =====
function renderBudgetChart() {
  const canvas = document.getElementById('budgetChart');
  if (!canvas) return;

  const budgets = BudgetDB.getAll();

  if (budgetChart) budgetChart.destroy();

  if (budgets.length === 0) return;

  const now = new Date();
  const monthExpenses = TransactionDB.getByMonth(now.getFullYear(), now.getMonth())
    .filter(t => t.type === 'expense');

  const categorySpent = {};
  monthExpenses.forEach(t => {
    categorySpent[t.category] = (categorySpent[t.category] || 0) + parseFloat(t.amount);
  });

  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const textColor = isDark ? '#a4b0be' : '#636e72';

  budgetChart = new Chart(canvas, {
    type: 'bar',
    data: {
      labels: budgets.map(b => getCategoryName(b.category)),
      datasets: [
        {
          label: 'Budget',
          data: budgets.map(b => b.amount),
          backgroundColor: 'rgba(108, 92, 231, 0.5)',
          borderRadius: 6
        },
        {
          label: 'Spent',
          data: budgets.map(b => categorySpent[b.category] || 0),
          backgroundColor: budgets.map(b => {
            const spent = categorySpent[b.category] || 0;
            return spent > b.amount ? 'rgba(231, 76, 60, 0.7)' : 'rgba(0, 184, 148, 0.7)';
          }),
          borderRadius: 6
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: 'y',
      plugins: {
        legend: { labels: { color: textColor } }
      },
      scales: {
        x: { grid: { color: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)' }, ticks: { color: textColor } },
        y: { grid: { display: false }, ticks: { color: textColor } }
      }
    }
  });
}

// ===== BUDGET MODAL =====
function initBudgetModal() {
  const btnOpen = document.getElementById('btnAddBudget');
  const modal = document.getElementById('budgetModal');
  const btnClose = document.getElementById('modalClose');
  const btnCancel = document.getElementById('modalCancel');
  const form = document.getElementById('budgetForm');

  if (!btnOpen || !modal || !form) return;

  btnOpen.addEventListener('click', () => {
    document.getElementById('editBudgetId').value = '';
    document.getElementById('budgetModalTitle').textContent = 'Add Budget';
    form.reset();
    modal.classList.add('active');
  });

  const closeModal = () => {
    modal.classList.remove('active');
    form.reset();
    document.getElementById('editBudgetId').value = '';
  };

  btnClose.addEventListener('click', closeModal);
  btnCancel.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const editId = document.getElementById('editBudgetId').value;
    const category = document.getElementById('budgetCategory').value;
    const amount = parseFloat(document.getElementById('budgetAmount').value);

    if (!amount || amount <= 0) {
      showToast('Please enter a valid amount!', 'error');
      return;
    }

    if (editId) {
      BudgetDB.update(editId, { category, amount });
      showToast('Budget updated!', 'success');
    } else {
      BudgetDB.add({ category, amount });
      showToast('Budget goal added!', 'success');
    }

    closeModal();
    initBudgetPage();
  });
}

function editBudget(id) {
  const budget = BudgetDB.getAll().find(b => b.id === id);
  if (!budget) return;

  document.getElementById('editBudgetId').value = budget.id;
  document.getElementById('budgetModalTitle').textContent = 'Edit Budget';
  document.getElementById('budgetCategory').value = budget.category;
  document.getElementById('budgetAmount').value = budget.amount;
  document.getElementById('budgetModal').classList.add('active');
}

function deleteBudget(id) {
  BudgetDB.delete(id);
  showToast('Budget goal deleted.', 'info');
  initBudgetPage();
}
