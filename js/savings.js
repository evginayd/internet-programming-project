/* ===== SAVINGS.JS - Savings System ===== */

document.addEventListener('DOMContentLoaded', () => {
  initSavingsPage();
});

function initSavingsPage() {
  updateSavingsStats();
  renderGoals();
  initGoalModal();
  initDepositModal();
  initSubItemModal();
  initDetailModal();
  initDeleteModal();
}

// ===== STATS =====
function updateSavingsStats() {
  const goals = SavingsDB.getAll();
  const active = goals.filter(g => !g.completed);
  const completed = goals.filter(g => g.completed);
  const totalSaved = goals.reduce((s, g) => s + (g.saved || 0), 0);
  const totalTarget = goals.reduce((s, g) => s + parseFloat(g.targetAmount), 0);

  const el = (id, val) => {
    const e = document.getElementById(id);
    if (e) e.textContent = val;
  };

  el('activeGoals', active.length);
  el('totalSaved', formatCurrency(totalSaved));
  el('totalTarget', formatCurrency(totalTarget));
  el('completedGoals', completed.length);
}

// ===== RENDER GOAL CARDS =====
function renderGoals() {
  const grid = document.getElementById('savingsGrid');
  if (!grid) return;

  const goals = SavingsDB.getAll();

  // Sort: active first (by deadline), then completed
  const sorted = [
    ...goals.filter(g => !g.completed).sort((a, b) => {
      if (!a.deadline) return 1;
      if (!b.deadline) return -1;
      return new Date(a.deadline) - new Date(b.deadline);
    }),
    ...goals.filter(g => g.completed)
  ];

  let html = sorted.map(g => renderGoalCard(g)).join('');

  // Add the "+" card at the end
  html += `
    <div class="add-goal-card" id="addGoalCard" onclick="openGoalModal()">
      <div class="add-icon">&#43;</div>
      <p>Create New Goal</p>
    </div>
  `;

  grid.innerHTML = html;
}

function renderGoalCard(goal) {
  const percentage = goal.targetAmount > 0 ? Math.min((goal.saved / goal.targetAmount) * 100, 100) : 0;
  const remaining = Math.max(goal.targetAmount - goal.saved, 0);

  let deadlineText = '';
  if (goal.deadline) {
    const deadlineDate = new Date(goal.deadline);
    const now = new Date();
    const daysLeft = Math.ceil((deadlineDate - now) / (1000 * 60 * 60 * 24));

    if (goal.completed) {
      deadlineText = 'Completed!';
    } else if (daysLeft < 0) {
      deadlineText = "Time's up!";
    } else if (daysLeft === 0) {
      deadlineText = 'Last day!';
    } else {
      deadlineText = `${daysLeft} days left`;
    }
  }

  const color = goal.color || '#6c5ce7';

  // Sub-items preview
  let subItemsHTML = '';
  if (goal.subItems && goal.subItems.length > 0) {
    subItemsHTML = `
      <div class="sub-items">
        <h4>Sub-Items</h4>
        ${goal.subItems.map(si => `
          <div class="sub-item">
            <span class="sub-name">${si.name}</span>
            <span>
              <span class="sub-amount">${formatCurrency(si.amount)}</span>
              <button class="sub-remove" onclick="event.stopPropagation(); removeSubItem('${goal.id}', '${si.id}')" title="Remove">&times;</button>
            </span>
          </div>
        `).join('')}
      </div>
    `;
  }

  return `
    <div class="goal-card ${goal.completed ? 'completed' : ''}">
      ${goal.completed ? '<div class="completed-badge">Completed!</div>' : ''}
      <div class="goal-header">
        <div>
          <div class="goal-icon" style="background: ${color}20; color: ${color};">${goal.icon || '&#9733;'}</div>
          <div class="goal-title">${goal.name}</div>
          ${deadlineText ? `<div class="goal-deadline">${deadlineText} ${goal.deadline ? '&middot; ' + formatDate(goal.deadline) : ''}</div>` : ''}
        </div>
      </div>

      <div class="goal-amount-row">
        <span class="goal-saved" style="color: ${color};">${formatCurrency(goal.saved)}</span>
        <span class="goal-target">/ ${formatCurrency(goal.targetAmount)}</span>
      </div>

      <div class="goal-progress">
        <div class="goal-progress-fill" style="width: ${percentage}%; background: linear-gradient(90deg, ${color}, ${color}99);"></div>
      </div>

      <div class="goal-percentage">
        %${percentage.toFixed(1)} completed &middot; Remaining: ${formatCurrency(remaining)}
      </div>

      ${subItemsHTML}

      <div class="goal-actions">
        ${!goal.completed ? `<button class="btn btn-primary btn-sm" onclick="openDepositModal('${goal.id}')">&#43; Add Money</button>` : ''}
        <button class="btn btn-outline btn-sm" onclick="openSubItemModal('${goal.id}')">&#43; Sub-Item</button>
        <button class="btn btn-outline btn-sm" onclick="openDetailModal('${goal.id}')">Details</button>
        <button class="btn btn-outline btn-sm" onclick="openEditGoal('${goal.id}')">&#9998;</button>
        <button class="btn btn-outline btn-sm" onclick="confirmDeleteGoal('${goal.id}')" style="color:var(--danger);">&#128465;</button>
      </div>
    </div>
  `;
}

// ===== GOAL MODAL WITH INLINE SUB-ITEMS =====
let modalSubItems = []; // Temporary sub-items list for the modal

function initGoalModal() {
  const modal = document.getElementById('goalModal');
  const btnAdd = document.getElementById('btnAddGoal');
  const btnClose = document.getElementById('goalModalClose');
  const btnCancel = document.getElementById('goalModalCancel');
  const form = document.getElementById('goalForm');
  const addSubBtn = document.getElementById('modalAddSubBtn');

  if (!modal || !form) return;

  if (btnAdd) btnAdd.addEventListener('click', () => openGoalModal());

  const closeModal = () => {
    modal.classList.remove('active');
    form.reset();
    document.getElementById('editGoalId').value = '';
    document.getElementById('goalModalTitle').textContent = 'Create New Goal';
    modalSubItems = [];
    renderModalSubItems();
  };

  btnClose.addEventListener('click', closeModal);
  btnCancel.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

  // Add sub-item button
  if (addSubBtn) {
    addSubBtn.addEventListener('click', () => {
      const nameInput = document.getElementById('modalSubName');
      const amountInput = document.getElementById('modalSubAmount');
      const name = nameInput.value.trim();
      const amount = parseFloat(amountInput.value);

      if (!name || !amount || amount <= 0) {
        showToast('Enter item name and amount!', 'error');
        return;
      }

      modalSubItems.push({
        id: Date.now().toString(36) + Math.random().toString(36).substr(2, 3),
        name,
        amount
      });

      nameInput.value = '';
      amountInput.value = '';
      nameInput.focus();
      renderModalSubItems();
      recalcModalTotal();
    });
  }

  // Allow Enter key in sub-item inputs to add
  ['modalSubName', 'modalSubAmount'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          addSubBtn.click();
        }
      });
    }
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const editId = document.getElementById('editGoalId').value;
    const data = {
      name: document.getElementById('goalName').value.trim(),
      icon: document.getElementById('goalIcon').value,
      targetAmount: parseFloat(document.getElementById('goalAmount').value),
      deadline: document.getElementById('goalDeadline').value || null,
      color: document.getElementById('goalColor').value
    };

    if (!data.name || !data.targetAmount || data.targetAmount <= 0) {
      showToast('Please fill in all fields correctly!', 'error');
      return;
    }

    if (editId) {
      // Update existing goal - also update sub-items and recalculate target
      data.subItems = modalSubItems;
      SavingsDB.update(editId, data);
      showToast('Goal updated!', 'success');
    } else {
      // Create new goal with sub-items
      data.subItems = modalSubItems;
      SavingsDB.add(data);
      showToast('New goal created!', 'success');
    }

    closeModal();
    updateSavingsStats();
    renderGoals();
  });
}

function renderModalSubItems() {
  const container = document.getElementById('modalSubItemsList');
  if (!container) return;

  if (modalSubItems.length === 0) {
    container.innerHTML = '';
    return;
  }

  container.innerHTML = modalSubItems.map(si => `
    <div class="modal-sub-item">
      <span class="msi-name">${si.name}</span>
      <span>
        <span class="msi-amount">${formatCurrency(si.amount)}</span>
        <button type="button" class="msi-remove" onclick="removeModalSubItem('${si.id}')">&times;</button>
      </span>
    </div>
  `).join('');
}

function removeModalSubItem(id) {
  modalSubItems = modalSubItems.filter(si => si.id !== id);
  renderModalSubItems();
  recalcModalTotal();
}

function recalcModalTotal() {
  const amountInput = document.getElementById('goalAmount');
  const autoInfo = document.getElementById('autoTotalInfo');

  if (modalSubItems.length > 0) {
    const total = modalSubItems.reduce((s, si) => s + si.amount, 0);
    amountInput.value = total;
    amountInput.readOnly = true;
    amountInput.style.opacity = '0.7';
    if (autoInfo) autoInfo.style.display = 'block';
  } else {
    amountInput.readOnly = false;
    amountInput.style.opacity = '1';
    if (autoInfo) autoInfo.style.display = 'none';
  }
}

function openGoalModal() {
  const modal = document.getElementById('goalModal');
  document.getElementById('editGoalId').value = '';
  document.getElementById('goalModalTitle').textContent = 'Create New Goal';
  document.getElementById('goalForm').reset();
  modalSubItems = [];
  renderModalSubItems();
  recalcModalTotal();
  modal.classList.add('active');
}

function openEditGoal(id) {
  const goal = SavingsDB.getAll().find(g => g.id === id);
  if (!goal) return;

  document.getElementById('editGoalId').value = goal.id;
  document.getElementById('goalModalTitle').textContent = 'Edit Goal';
  document.getElementById('goalName').value = goal.name;
  document.getElementById('goalIcon').value = goal.icon || '&#9733;';
  document.getElementById('goalAmount').value = goal.targetAmount;
  document.getElementById('goalDeadline').value = goal.deadline || '';
  document.getElementById('goalColor').value = goal.color || '#6c5ce7';

  // Load existing sub-items into modal
  modalSubItems = (goal.subItems || []).map(si => ({ ...si }));
  renderModalSubItems();
  recalcModalTotal();

  document.getElementById('goalModal').classList.add('active');
}

// ===== DEPOSIT MODAL =====
function initDepositModal() {
  const modal = document.getElementById('depositModal');
  const btnClose = document.getElementById('depositModalClose');
  const btnCancel = document.getElementById('depositModalCancel');
  const form = document.getElementById('depositForm');

  if (!modal || !form) return;

  const closeModal = () => {
    modal.classList.remove('active');
    form.reset();
  };

  btnClose.addEventListener('click', closeModal);
  btnCancel.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const goalId = document.getElementById('depositGoalId').value;
    const amount = parseFloat(document.getElementById('depositAmount').value);
    const note = document.getElementById('depositNote').value.trim();

    if (!amount || amount <= 0) {
      showToast('Please enter a valid amount!', 'error');
      return;
    }

    // Check if deposit would exceed the target
    const currentGoal = SavingsDB.getAll().find(g => g.id === goalId);
    if (currentGoal) {
      const remaining = currentGoal.targetAmount - (currentGoal.saved || 0);
      if (remaining <= 0) {
        showToast('This goal is already completed!', 'error');
        return;
      }
      if (amount > remaining) {
        showToast(`Maximum you can add is ${formatCurrency(remaining)}!`, 'error');
        return;
      }
    }

    const goal = SavingsDB.addDeposit(goalId, amount, note);

    if (goal && goal.completed) {
      showToast(`Congratulations! You've reached your "${goal.name}" goal!`, 'success');
      triggerCelebration();
    } else {
      showToast(`${formatCurrency(amount)} added!`, 'success');
    }

    closeModal();
    updateSavingsStats();
    renderGoals();
  });
}

function openDepositModal(goalId) {
  const goal = SavingsDB.getAll().find(g => g.id === goalId);
  if (goal && goal.completed) {
    showToast('This goal is already completed!', 'info');
    return;
  }

  document.getElementById('depositGoalId').value = goalId;
  document.getElementById('depositForm').reset();
  document.getElementById('depositGoalId').value = goalId;

  // Set max amount and show remaining info
  const remaining = goal ? (goal.targetAmount - (goal.saved || 0)) : 0;
  const amountInput = document.getElementById('depositAmount');
  amountInput.max = remaining;
  amountInput.placeholder = `Max: ${remaining.toFixed(2)}`;

  document.getElementById('depositModal').classList.add('active');
}

// ===== SUB-ITEM MODAL =====
function initSubItemModal() {
  const modal = document.getElementById('subItemModal');
  const btnClose = document.getElementById('subItemModalClose');
  const btnCancel = document.getElementById('subItemModalCancel');
  const form = document.getElementById('subItemForm');

  if (!modal || !form) return;

  const closeModal = () => {
    modal.classList.remove('active');
    form.reset();
  };

  btnClose.addEventListener('click', closeModal);
  btnCancel.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const goalId = document.getElementById('subItemGoalId').value;
    const name = document.getElementById('subItemName').value.trim();
    const amount = parseFloat(document.getElementById('subItemAmount').value);

    if (!name || !amount || amount <= 0) {
      showToast('Please fill in all fields!', 'error');
      return;
    }

    SavingsDB.addSubItem(goalId, { name, amount });
    showToast(`"${name}" sub-item added!`, 'success');

    closeModal();
    updateSavingsStats();
    renderGoals();
  });
}

function openSubItemModal(goalId) {
  document.getElementById('subItemGoalId').value = goalId;
  document.getElementById('subItemForm').reset();
  document.getElementById('subItemGoalId').value = goalId;
  document.getElementById('subItemModal').classList.add('active');
}

function removeSubItem(goalId, subItemId) {
  SavingsDB.removeSubItem(goalId, subItemId);
  showToast('Sub-item removed.', 'info');
  updateSavingsStats();
  renderGoals();
}

// ===== DETAIL MODAL =====
function initDetailModal() {
  const modal = document.getElementById('detailModal');
  const btnClose = document.getElementById('detailModalClose');

  if (!modal) return;

  btnClose.addEventListener('click', () => modal.classList.remove('active'));
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.classList.remove('active'); });
}

function openDetailModal(goalId) {
  const goal = SavingsDB.getAll().find(g => g.id === goalId);
  if (!goal) return;

  const percentage = goal.targetAmount > 0 ? Math.min((goal.saved / goal.targetAmount) * 100, 100) : 0;
  const remaining = Math.max(goal.targetAmount - goal.saved, 0);

  // Monthly estimate
  let monthlyEstimate = '';
  if (goal.deadline && !goal.completed && remaining > 0) {
    const now = new Date();
    const deadline = new Date(goal.deadline);
    const monthsLeft = Math.max(1, Math.ceil((deadline - now) / (1000 * 60 * 60 * 24 * 30)));
    const monthlyNeeded = remaining / monthsLeft;
    monthlyEstimate = `<p style="margin-top:0.75rem; padding:0.75rem; background:var(--bg-input); border-radius:var(--radius-sm); font-size:0.85rem;">
      You need to save <strong>${formatCurrency(monthlyNeeded)}</strong> per month to reach your goal.
    </p>`;
  }

  // Sub-items
  let subItemsHTML = '';
  if (goal.subItems && goal.subItems.length > 0) {
    subItemsHTML = `
      <div style="margin-top:1rem;">
        <h4 style="font-size:0.85rem; color:var(--text-secondary); margin-bottom:0.5rem;">Sub-Items</h4>
        ${goal.subItems.map(si => `
          <div class="sub-item">
            <span class="sub-name">${si.name}</span>
            <span class="sub-amount">${formatCurrency(si.amount)}</span>
          </div>
        `).join('')}
      </div>
    `;
  }

  // Deposits
  let depositsHTML = '';
  if (goal.deposits && goal.deposits.length > 0) {
    const sortedDeposits = [...goal.deposits].sort((a, b) => new Date(b.date) - new Date(a.date));
    depositsHTML = `
      <div style="margin-top:1rem;">
        <h4 style="font-size:0.85rem; color:var(--text-secondary); margin-bottom:0.5rem;">Savings History</h4>
        <div class="deposit-list">
          ${sortedDeposits.map(d => `
            <div class="deposit-entry">
              <div>
                <span class="deposit-amount">+${formatCurrency(d.amount)}</span>
                ${d.note ? `<span style="margin-left:0.5rem; font-size:0.8rem; color:var(--text-muted);">${d.note}</span>` : ''}
              </div>
              <span class="deposit-date">${formatDate(d.date)}</span>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  document.getElementById('detailTitle').textContent = `${goal.icon || ''} ${goal.name}`;
  document.getElementById('detailContent').innerHTML = `
    <div class="goal-amount-row">
      <span class="goal-saved" style="color: ${goal.color || 'var(--primary)'}; font-size:1.5rem;">${formatCurrency(goal.saved)}</span>
      <span class="goal-target" style="font-size:1rem;">/ ${formatCurrency(goal.targetAmount)}</span>
    </div>
    <div class="goal-progress" style="margin:0.75rem 0;">
      <div class="goal-progress-fill" style="width: ${percentage}%; background: linear-gradient(90deg, ${goal.color || '#6c5ce7'}, ${goal.color || '#6c5ce7'}99);"></div>
    </div>
    <div style="display:flex; justify-content:space-between; font-size:0.85rem; color:var(--text-secondary);">
      <span>%${percentage.toFixed(1)} completed</span>
      <span>Remaining: ${formatCurrency(remaining)}</span>
    </div>
    ${goal.deadline ? `<p style="margin-top:0.5rem; font-size:0.85rem; color:var(--text-secondary);">Target Date: ${formatDate(goal.deadline)}</p>` : ''}
    ${monthlyEstimate}
    ${subItemsHTML}
    ${depositsHTML}
  `;

  document.getElementById('detailModal').classList.add('active');
}

// ===== DELETE =====
function initDeleteModal() {
  const modal = document.getElementById('deleteGoalModal');
  const cancelBtn = document.getElementById('deleteGoalCancel');
  const confirmBtn = document.getElementById('deleteGoalConfirm');

  if (!modal) return;

  cancelBtn.addEventListener('click', () => modal.classList.remove('active'));
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.classList.remove('active'); });

  confirmBtn.addEventListener('click', () => {
    const id = document.getElementById('deleteGoalId').value;
    if (id) {
      SavingsDB.delete(id);
      showToast('Goal deleted.', 'info');
      modal.classList.remove('active');
      updateSavingsStats();
      renderGoals();
    }
  });
}

function confirmDeleteGoal(id) {
  document.getElementById('deleteGoalId').value = id;
  document.getElementById('deleteGoalModal').classList.add('active');
}

// ===== CELEBRATION EFFECT =====
function triggerCelebration() {
  const overlay = document.getElementById('celebrationOverlay');
  if (!overlay) return;

  overlay.classList.add('active');
  overlay.innerHTML = '';

  const colors = ['#6c5ce7', '#00b894', '#e74c3c', '#fdcb6e', '#0984e3', '#fd79a8', '#55efc4', '#ff7675'];

  for (let i = 0; i < 80; i++) {
    const confetti = document.createElement('div');
    confetti.className = 'confetti';
    confetti.style.left = Math.random() * 100 + '%';
    confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
    confetti.style.animationDelay = Math.random() * 2 + 's';
    confetti.style.animationDuration = (2 + Math.random() * 2) + 's';
    confetti.style.width = (6 + Math.random() * 8) + 'px';
    confetti.style.height = (6 + Math.random() * 8) + 'px';
    overlay.appendChild(confetti);
  }

  setTimeout(() => {
    overlay.classList.remove('active');
    overlay.innerHTML = '';
  }, 4000);
}
