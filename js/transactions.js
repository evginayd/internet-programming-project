/* ===== TRANSACTIONS.JS ===== */

const ITEMS_PER_PAGE = 10;
let currentPage = 1;

document.addEventListener('DOMContentLoaded', () => {
  initTransactionsPage();
});

function initTransactionsPage() {
  renderTransactions();
  updateTransactionStats();
  initTransactionModal();
  initDeleteModal();
  initFilters();
  initExport();
}

// ===== RENDER TRANSACTIONS WITH PAGINATION =====
function renderTransactions() {
  const tbody = document.getElementById('transactionsList');
  const countEl = document.getElementById('txCount');
  if (!tbody) return;

  const allTransactions = getFilteredTransactions();
  const totalItems = allTransactions.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / ITEMS_PER_PAGE));

  // Keep current page in bounds
  if (currentPage > totalPages) currentPage = totalPages;
  if (currentPage < 1) currentPage = 1;

  if (countEl) countEl.textContent = totalItems;

  if (totalItems === 0) {
    tbody.innerHTML = `
      <tr><td colspan="6">
        <div class="empty-state">
          <div class="empty-icon">&#128176;</div>
          <h4>No transactions found</h4>
          <p>Change your filters or add a new transaction.</p>
        </div>
      </td></tr>`;
    renderPagination(0, 1);
    return;
  }

  // Slice for current page
  const start = (currentPage - 1) * ITEMS_PER_PAGE;
  const pageTransactions = allTransactions.slice(start, start + ITEMS_PER_PAGE);

  tbody.innerHTML = pageTransactions.map(t => `
    <tr>
      <td>${formatDate(t.date)}</td>
      <td>
        <strong>${t.description}</strong>
        ${t.note ? `<br><small class="text-muted">${t.note}</small>` : ''}
      </td>
      <td><span class="badge ${getCategoryBadge(t.category)}">${getCategoryName(t.category)}</span></td>
      <td><span class="badge ${t.type === 'income' ? 'badge-income' : 'badge-expense'}">${t.type === 'income' ? 'Income' : 'Expense'}</span></td>
      <td class="${t.type === 'income' ? 'text-success' : 'text-danger'}">
        ${t.type === 'income' ? '+' : '-'}${formatCurrency(t.amount)}
      </td>
      <td>
        <button class="btn-icon" onclick="editTransaction('${t.id}')" title="Edit">&#9998;</button>
        <button class="btn-icon" onclick="confirmDelete('${t.id}')" title="Delete" style="margin-left:0.25rem;">&#128465;</button>
      </td>
    </tr>
  `).join('');

  renderPagination(totalItems, totalPages);
}

// ===== PAGINATION =====
function renderPagination(totalItems, totalPages) {
  const container = document.getElementById('pagination');
  if (!container) return;

  if (totalItems <= ITEMS_PER_PAGE) {
    container.innerHTML = '';
    return;
  }

  let html = '';

  // Previous button
  html += `<button onclick="goToPage(${currentPage - 1})" ${currentPage === 1 ? 'disabled' : ''}>&laquo;</button>`;

  // Page numbers
  const maxVisible = 5;
  let startPage = Math.max(1, currentPage - Math.floor(maxVisible / 2));
  let endPage = Math.min(totalPages, startPage + maxVisible - 1);
  if (endPage - startPage < maxVisible - 1) {
    startPage = Math.max(1, endPage - maxVisible + 1);
  }

  if (startPage > 1) {
    html += `<button onclick="goToPage(1)">1</button>`;
    if (startPage > 2) html += `<span class="page-info">...</span>`;
  }

  for (let i = startPage; i <= endPage; i++) {
    html += `<button onclick="goToPage(${i})" class="${i === currentPage ? 'active' : ''}">${i}</button>`;
  }

  if (endPage < totalPages) {
    if (endPage < totalPages - 1) html += `<span class="page-info">...</span>`;
    html += `<button onclick="goToPage(${totalPages})">${totalPages}</button>`;
  }

  // Next button
  html += `<button onclick="goToPage(${currentPage + 1})" ${currentPage === totalPages ? 'disabled' : ''}>&raquo;</button>`;

  // Page info
  const start = (currentPage - 1) * ITEMS_PER_PAGE + 1;
  const end = Math.min(currentPage * ITEMS_PER_PAGE, totalItems);
  html += `<span class="page-info">${start}-${end} of ${totalItems}</span>`;

  container.innerHTML = html;
}

function goToPage(page) {
  currentPage = page;
  renderTransactions();
  // Scroll to top of table
  document.querySelector('.table-wrapper')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ===== FILTER LOGIC =====
function getFilteredTransactions() {
  let transactions = TransactionDB.getAll();

  const searchVal = document.getElementById('searchInput')?.value.toLowerCase() || '';
  const typeFilter = document.getElementById('filterType')?.value || 'all';
  const catFilter = document.getElementById('filterCategory')?.value || 'all';
  const sortVal = document.getElementById('sortBy')?.value || 'date-desc';

  // Filter
  if (searchVal) {
    transactions = transactions.filter(t =>
      t.description.toLowerCase().includes(searchVal) ||
      getCategoryName(t.category).toLowerCase().includes(searchVal)
    );
  }

  if (typeFilter !== 'all') {
    transactions = transactions.filter(t => t.type === typeFilter);
  }

  if (catFilter !== 'all') {
    transactions = transactions.filter(t => t.category === catFilter);
  }

  // Sort
  switch (sortVal) {
    case 'date-desc':
      transactions.sort((a, b) => new Date(b.date) - new Date(a.date));
      break;
    case 'date-asc':
      transactions.sort((a, b) => new Date(a.date) - new Date(b.date));
      break;
    case 'amount-desc':
      transactions.sort((a, b) => parseFloat(b.amount) - parseFloat(a.amount));
      break;
    case 'amount-asc':
      transactions.sort((a, b) => parseFloat(a.amount) - parseFloat(b.amount));
      break;
  }

  return transactions;
}

function initFilters() {
  ['searchInput', 'filterType', 'filterCategory', 'sortBy'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener(id === 'searchInput' ? 'input' : 'change', () => {
        currentPage = 1;
        renderTransactions();
        updateTransactionStats();
      });
    }
  });
}

// ===== STATS =====
function updateTransactionStats() {
  const transactions = getFilteredTransactions();

  const totalIncome = transactions.filter(t => t.type === 'income').reduce((s, t) => s + parseFloat(t.amount), 0);
  const totalExpense = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + parseFloat(t.amount), 0);
  const net = totalIncome - totalExpense;

  const incomeEl = document.getElementById('totalIncome');
  const expenseEl = document.getElementById('totalExpense');
  const balanceEl = document.getElementById('netBalance');

  if (incomeEl) incomeEl.textContent = formatCurrency(totalIncome);
  if (expenseEl) expenseEl.textContent = formatCurrency(totalExpense);
  if (balanceEl) {
    balanceEl.textContent = formatCurrency(net);
    balanceEl.className = `stat-value ${net >= 0 ? 'text-success' : 'text-danger'}`;
  }
}

// ===== TRANSACTION MODAL =====
function initTransactionModal() {
  const btnOpen = document.getElementById('btnAddTransaction');
  const modal = document.getElementById('transactionModal');
  const btnClose = document.getElementById('modalClose');
  const btnCancel = document.getElementById('modalCancel');
  const form = document.getElementById('transactionForm');

  if (!btnOpen || !modal || !form) return;

  btnOpen.addEventListener('click', () => openTransactionModal());

  const closeModal = () => {
    modal.classList.remove('active');
    form.reset();
    document.getElementById('editId').value = '';
    document.getElementById('modalTitle').textContent = 'Add New Transaction';
    document.getElementById('txDate').value = new Date().toISOString().split('T')[0];
  };

  btnClose.addEventListener('click', closeModal);
  btnCancel.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const editId = document.getElementById('editId').value;
    const data = {
      type: document.getElementById('txType').value,
      amount: parseFloat(document.getElementById('txAmount').value),
      description: document.getElementById('txDescription').value.trim(),
      category: document.getElementById('txCategory').value,
      date: document.getElementById('txDate').value,
      note: document.getElementById('txNote')?.value.trim() || ''
    };

    if (!data.description || !data.amount || data.amount <= 0) {
      showToast('Please fill in all fields correctly!', 'error');
      return;
    }

    if (editId) {
      TransactionDB.update(editId, data);
      showToast('Transaction updated successfully!', 'success');
    } else {
      TransactionDB.add(data);
      showToast('Transaction added successfully!', 'success');
    }

    closeModal();
    renderTransactions();
    updateTransactionStats();
  });
}

function openTransactionModal(id = null) {
  const modal = document.getElementById('transactionModal');
  const dateInput = document.getElementById('txDate');

  if (id) {
    const tx = TransactionDB.getAll().find(t => t.id === id);
    if (!tx) return;

    document.getElementById('editId').value = tx.id;
    document.getElementById('modalTitle').textContent = 'Edit Transaction';
    document.getElementById('txType').value = tx.type;
    document.getElementById('txAmount').value = tx.amount;
    document.getElementById('txDescription').value = tx.description;
    document.getElementById('txCategory').value = tx.category;
    document.getElementById('txDate').value = tx.date;
    if (document.getElementById('txNote')) {
      document.getElementById('txNote').value = tx.note || '';
    }
  } else {
    if (dateInput) dateInput.value = new Date().toISOString().split('T')[0];
  }

  modal.classList.add('active');
}

function editTransaction(id) {
  openTransactionModal(id);
}

// ===== DELETE MODAL =====
function initDeleteModal() {
  const modal = document.getElementById('deleteModal');
  const cancelBtn = document.getElementById('deleteCancelBtn');
  const confirmBtn = document.getElementById('deleteConfirmBtn');

  if (!modal || !cancelBtn || !confirmBtn) return;

  cancelBtn.addEventListener('click', () => modal.classList.remove('active'));
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.remove('active');
  });

  confirmBtn.addEventListener('click', () => {
    const id = document.getElementById('deleteId').value;
    if (id) {
      TransactionDB.delete(id);
      showToast('Transaction deleted.', 'info');
      modal.classList.remove('active');
      renderTransactions();
      updateTransactionStats();
    }
  });
}

function confirmDelete(id) {
  document.getElementById('deleteId').value = id;
  document.getElementById('deleteModal').classList.add('active');
}

// ===== EXPORT =====
function initExport() {
  const btn = document.getElementById('btnExport');
  if (!btn) return;

  btn.addEventListener('click', () => {
    const transactions = getFilteredTransactions();
    if (transactions.length === 0) {
      showToast('No transactions to export.', 'error');
      return;
    }

    let csv = 'Date,Description,Category,Type,Amount\n';
    transactions.forEach(t => {
      csv += `${t.date},"${t.description}",${getCategoryName(t.category)},${t.type === 'income' ? 'Income' : 'Expense'},${t.amount}\n`;
    });

    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transactions_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);

    showToast('Transactions exported as CSV!', 'success');
  });
}
