/* ===== SETTINGS.JS ===== */

document.addEventListener('DOMContentLoaded', () => {
  initSettingsPage();
});

function initSettingsPage() {
  loadCurrentSettings();
  initDarkModeToggle();
  initCurrencySelect();
  initProfileForm();
  initDataManagement();
  updateStorageInfo();
}

// ===== LOAD SETTINGS =====
function loadCurrentSettings() {
  const settings = Settings.get();

  const darkToggle = document.getElementById('darkModeToggle');
  if (darkToggle) darkToggle.checked = settings.darkMode;

  const currencySelect = document.getElementById('currencySelect');
  if (currencySelect) currencySelect.value = settings.currency;

  const userName = document.getElementById('userName');
  if (userName) userName.value = settings.userName || '';

  const monthlyGoal = document.getElementById('monthlyGoal');
  if (monthlyGoal) monthlyGoal.value = settings.monthlyGoal || '';
}

// ===== DARK MODE =====
function initDarkModeToggle() {
  const toggle = document.getElementById('darkModeToggle');
  if (!toggle) return;

  toggle.addEventListener('change', () => {
    Settings.update({ darkMode: toggle.checked });
    applyTheme();
    showToast(toggle.checked ? 'Dark theme enabled.' : 'Light theme enabled.', 'success');
  });
}

// ===== CURRENCY =====
function initCurrencySelect() {
  const select = document.getElementById('currencySelect');
  if (!select) return;

  select.addEventListener('change', () => {
    Settings.update({ currency: select.value });
    showToast(`Currency set to ${select.value}.`, 'success');
  });
}

// ===== PROFILE FORM =====
function initProfileForm() {
  const form = document.getElementById('profileForm');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const userName = document.getElementById('userName').value.trim();
    const monthlyGoal = parseFloat(document.getElementById('monthlyGoal').value) || 0;

    Settings.update({ userName, monthlyGoal });
    showToast('Profile settings saved!', 'success');
  });
}

// ===== DATA MANAGEMENT =====
function initDataManagement() {
  // Export
  const btnExport = document.getElementById('btnExportData');
  if (btnExport) {
    btnExport.addEventListener('click', () => {
      const data = {
        transactions: TransactionDB.getAll(),
        budgets: BudgetDB.getAll(),
        settings: Settings.get(),
        exportDate: new Date().toISOString(),
        version: '1.0'
      };

      const json = JSON.stringify(data, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `financetracker_backup_${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);

      showToast('Data exported successfully!', 'success');
    });
  }

  // Import
  const btnImport = document.getElementById('btnImportData');
  const importFile = document.getElementById('importFile');
  if (btnImport && importFile) {
    btnImport.addEventListener('click', () => importFile.click());

    importFile.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const data = JSON.parse(event.target.result);

          if (data.transactions) Storage.set('transactions', data.transactions);
          if (data.budgets) Storage.set('budgets', data.budgets);
          if (data.settings) Storage.set('settings', data.settings);

          showToast('Data imported successfully! Refreshing page...', 'success');
          setTimeout(() => location.reload(), 1500);
        } catch {
          showToast('Invalid file format!', 'error');
        }
      };
      reader.readAsText(file);
      importFile.value = '';
    });
  }

  // Load Sample Data
  const btnSample = document.getElementById('btnLoadSample');
  if (btnSample) {
    btnSample.addEventListener('click', () => {
      loadSampleData();
      showToast('Sample data loaded! Refreshing page...', 'success');
      setTimeout(() => location.reload(), 1500);
    });
  }

  // Clear All Data
  const btnClear = document.getElementById('btnClearData');
  const clearModal = document.getElementById('clearModal');
  const clearCancelBtn = document.getElementById('clearCancelBtn');
  const clearConfirmBtn = document.getElementById('clearConfirmBtn');

  if (btnClear && clearModal) {
    btnClear.addEventListener('click', () => clearModal.classList.add('active'));

    clearCancelBtn.addEventListener('click', () => clearModal.classList.remove('active'));
    clearModal.addEventListener('click', (e) => {
      if (e.target === clearModal) clearModal.classList.remove('active');
    });

    clearConfirmBtn.addEventListener('click', () => {
      Storage.clearAll();
      clearModal.classList.remove('active');
      showToast('All data deleted! Refreshing page...', 'info');
      setTimeout(() => location.reload(), 1500);
    });
  }
}

// ===== STORAGE INFO =====
function updateStorageInfo() {
  const el = document.getElementById('storageInfo');
  if (!el) return;

  const size = Storage.getSize();
  let sizeStr;
  if (size < 1024) sizeStr = size + ' B';
  else if (size < 1048576) sizeStr = (size / 1024).toFixed(1) + ' KB';
  else sizeStr = (size / 1048576).toFixed(1) + ' MB';

  const txCount = TransactionDB.getAll().length;
  const budgetCount = BudgetDB.getAll().length;

  el.textContent = `${sizeStr} used | ${txCount} transactions, ${budgetCount} budget goals`;
}
