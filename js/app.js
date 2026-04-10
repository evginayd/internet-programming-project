/* ===== APP.JS - Shared Utilities & Core Logic ===== */

// ===== CATEGORY CONFIG =====
const CATEGORIES = {
  salary: { name: 'Salary', badge: 'badge-salary' },
  food: { name: 'Food', badge: 'badge-food' },
  transport: { name: 'Transport', badge: 'badge-transport' },
  entertainment: { name: 'Entertainment', badge: 'badge-entertainment' },
  bills: { name: 'Bills', badge: 'badge-bills' },
  shopping: { name: 'Shopping', badge: 'badge-shopping' },
  health: { name: 'Health', badge: 'badge-health' },
  education: { name: 'Education', badge: 'badge-education' },
  other: { name: 'Other', badge: 'badge-other' }
};

const CHART_COLORS = [
  '#6c5ce7', '#00b894', '#e74c3c', '#fdcb6e',
  '#0984e3', '#a29bfe', '#ff7675', '#55efc4',
  '#fab1a0'
];

// ===== LOCAL STORAGE =====
const Storage = {
  get(key, fallback = null) {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : fallback;
    } catch {
      return fallback;
    }
  },

  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.error('localStorage write error:', e);
    }
  },

  remove(key) {
    localStorage.removeItem(key);
  },

  clearAll() {
    localStorage.clear();
  },

  getSize() {
    let total = 0;
    for (let key in localStorage) {
      if (localStorage.hasOwnProperty(key)) {
        total += localStorage[key].length * 2; // UTF-16
      }
    }
    return total;
  }
};

// ===== TRANSACTIONS CRUD =====
const TransactionDB = {
  getAll() {
    return Storage.get('transactions', []);
  },

  add(transaction) {
    const transactions = this.getAll();
    transaction.id = Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
    transaction.createdAt = new Date().toISOString();
    transactions.push(transaction);
    Storage.set('transactions', transactions);
    return transaction;
  },

  update(id, data) {
    const transactions = this.getAll();
    const index = transactions.findIndex(t => t.id === id);
    if (index !== -1) {
      transactions[index] = { ...transactions[index], ...data };
      Storage.set('transactions', transactions);
      return transactions[index];
    }
    return null;
  },

  delete(id) {
    const transactions = this.getAll().filter(t => t.id !== id);
    Storage.set('transactions', transactions);
  },

  getByMonth(year, month) {
    return this.getAll().filter(t => {
      const d = new Date(t.date);
      return d.getFullYear() === year && d.getMonth() === month;
    });
  },

  getByDateRange(startDate, endDate) {
    return this.getAll().filter(t => {
      const d = new Date(t.date);
      return d >= startDate && d <= endDate;
    });
  }
};

// ===== BUDGET CRUD =====
const BudgetDB = {
  getAll() {
    return Storage.get('budgets', []);
  },

  add(budget) {
    const budgets = this.getAll();
    const existing = budgets.findIndex(b => b.category === budget.category);
    if (existing !== -1) {
      budgets[existing].amount = budget.amount;
    } else {
      budget.id = Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
      budgets.push(budget);
    }
    Storage.set('budgets', budgets);
    return budget;
  },

  update(id, data) {
    const budgets = this.getAll();
    const index = budgets.findIndex(b => b.id === id);
    if (index !== -1) {
      budgets[index] = { ...budgets[index], ...data };
      Storage.set('budgets', budgets);
      return budgets[index];
    }
    return null;
  },

  delete(id) {
    const budgets = this.getAll().filter(b => b.id !== id);
    Storage.set('budgets', budgets);
  }
};

// ===== SAVINGS (KUMBARA) CRUD =====
const SavingsDB = {
  getAll() {
    return Storage.get('savings', []);
  },

  add(goal) {
    const goals = this.getAll();
    goal.id = Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
    goal.createdAt = new Date().toISOString();
    goal.saved = 0;
    goal.deposits = [];
    goal.subItems = goal.subItems || [];
    goal.completed = false;
    goals.push(goal);
    Storage.set('savings', goals);
    return goal;
  },

  update(id, data) {
    const goals = this.getAll();
    const index = goals.findIndex(g => g.id === id);
    if (index !== -1) {
      goals[index] = { ...goals[index], ...data };
      // Recalculate target from sub-items if they exist
      if (goals[index].subItems && goals[index].subItems.length > 0) {
        const subTotal = goals[index].subItems.reduce((s, si) => s + parseFloat(si.amount), 0);
        goals[index].targetAmount = subTotal;
      }
      Storage.set('savings', goals);
      return goals[index];
    }
    return null;
  },

  addDeposit(id, amount, note) {
    const goals = this.getAll();
    const index = goals.findIndex(g => g.id === id);
    if (index !== -1) {
      const parsedAmount = parseFloat(amount);
      const deposit = {
        id: Date.now().toString(36),
        amount: parsedAmount,
        note: note || '',
        date: new Date().toISOString()
      };
      goals[index].deposits.push(deposit);
      goals[index].saved = goals[index].deposits.reduce((s, d) => s + d.amount, 0);
      if (goals[index].saved >= goals[index].targetAmount) {
        goals[index].completed = true;
      }
      Storage.set('savings', goals);

      // Also record as a transaction for tracking in Transactions & Statistics
      TransactionDB.add({
        type: 'expense',
        amount: parsedAmount,
        description: `Savings: ${goals[index].name}${note ? ' - ' + note : ''}`,
        category: 'other',
        date: new Date().toISOString().split('T')[0]
      });

      return goals[index];
    }
    return null;
  },

  addSubItem(goalId, subItem) {
    const goals = this.getAll();
    const index = goals.findIndex(g => g.id === goalId);
    if (index !== -1) {
      subItem.id = Date.now().toString(36) + Math.random().toString(36).substr(2, 3);
      goals[index].subItems.push(subItem);
      // Recalculate target from sub-items if they exist
      const subTotal = goals[index].subItems.reduce((s, si) => s + parseFloat(si.amount), 0);
      if (subTotal > 0) goals[index].targetAmount = subTotal;
      Storage.set('savings', goals);
      return goals[index];
    }
    return null;
  },

  removeSubItem(goalId, subItemId) {
    const goals = this.getAll();
    const index = goals.findIndex(g => g.id === goalId);
    if (index !== -1) {
      goals[index].subItems = goals[index].subItems.filter(si => si.id !== subItemId);
      const subTotal = goals[index].subItems.reduce((s, si) => s + parseFloat(si.amount), 0);
      if (subTotal > 0) goals[index].targetAmount = subTotal;
      Storage.set('savings', goals);
      return goals[index];
    }
    return null;
  },

  delete(id) {
    const goals = this.getAll().filter(g => g.id !== id);
    Storage.set('savings', goals);
  }
};

// ===== SETTINGS =====
const Settings = {
  get() {
    return Storage.get('settings', {
      darkMode: false,
      currency: 'TL',
      userName: '',
      monthlyGoal: 0
    });
  },

  update(data) {
    const settings = { ...this.get(), ...data };
    Storage.set('settings', settings);
    return settings;
  }
};

// ===== FORMATTING =====
function formatCurrency(amount) {
  const settings = Settings.get();
  const symbols = { TL: 'TL', USD: '$', EUR: '€', GBP: '£' };
  const symbol = symbols[settings.currency] || 'TL';
  const num = parseFloat(amount).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return symbol === 'TL' ? `${num} TL` : `${symbol}${num}`;
}

function formatDate(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
}

function getCategoryName(key) {
  return CATEGORIES[key]?.name || key;
}

function getCategoryBadge(key) {
  return CATEGORIES[key]?.badge || 'badge-other';
}

// ===== TOAST NOTIFICATIONS =====
function showToast(message, type = 'success') {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;

  const icons = { success: '&#10003;', error: '&#10007;', info: '&#8505;' };
  toast.innerHTML = `<span>${icons[type] || icons.info}</span><span>${message}</span>`;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.animation = 'toastOut 0.3s ease forwards';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// ===== THEME =====
function applyTheme() {
  const settings = Settings.get();
  if (settings.darkMode) {
    document.documentElement.setAttribute('data-theme', 'dark');
  } else {
    document.documentElement.removeAttribute('data-theme');
  }
}

// ===== SIDEBAR TOGGLE (Mobile) =====
function initSidebar() {
  const menuToggle = document.getElementById('menuToggle');
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebarOverlay');

  if (menuToggle && sidebar && overlay) {
    menuToggle.addEventListener('click', () => {
      sidebar.classList.toggle('open');
      overlay.classList.toggle('active');
    });

    overlay.addEventListener('click', () => {
      sidebar.classList.remove('open');
      overlay.classList.remove('active');
    });
  }
}

// ===== GREETING =====
function setGreeting() {
  const el = document.getElementById('greeting');
  if (!el) return;

  const hour = new Date().getHours();
  const settings = Settings.get();
  const name = settings.userName || '';

  let greet;
  if (hour < 12) greet = 'Good morning';
  else if (hour < 18) greet = 'Good afternoon';
  else greet = 'Good evening';

  el.textContent = name ? `${greet}, ${name}!` : `${greet}!`;
}

// ===== SAMPLE DATA =====
function loadSampleData() {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();

  const sampleTransactions = [
    { type: 'income', amount: 25000, description: 'Salary', category: 'salary', date: `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-01` },
    { type: 'income', amount: 3000, description: 'Freelance project', category: 'other', date: `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-05` },
    { type: 'expense', amount: 4500, description: 'Rent payment', category: 'bills', date: `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-01` },
    { type: 'expense', amount: 1200, description: 'Grocery shopping', category: 'food', date: `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-03` },
    { type: 'expense', amount: 800, description: 'Electricity bill', category: 'bills', date: `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-05` },
    { type: 'expense', amount: 350, description: 'Fuel', category: 'transport', date: `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-06` },
    { type: 'expense', amount: 600, description: 'Restaurant', category: 'food', date: `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-07` },
    { type: 'expense', amount: 250, description: 'Cinema and entertainment', category: 'entertainment', date: `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-08` },
    { type: 'expense', amount: 1500, description: 'Clothing shopping', category: 'shopping', date: `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-10` },
    { type: 'expense', amount: 400, description: 'Pharmacy', category: 'health', date: `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-02` },
    { type: 'expense', amount: 750, description: 'Online course', category: 'education', date: `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-04` },
    { type: 'expense', amount: 200, description: 'Public transport card', category: 'transport', date: `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-01` },
  ];

  // Add previous month data
  const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
  const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;
  const prevMonthStr = String(prevMonth + 1).padStart(2, '0');

  sampleTransactions.push(
    { type: 'income', amount: 25000, description: 'Salary', category: 'salary', date: `${prevYear}-${prevMonthStr}-01` },
    { type: 'expense', amount: 4500, description: 'Rent payment', category: 'bills', date: `${prevYear}-${prevMonthStr}-01` },
    { type: 'expense', amount: 950, description: 'Grocery shopping', category: 'food', date: `${prevYear}-${prevMonthStr}-05` },
    { type: 'expense', amount: 500, description: 'Gas bill', category: 'bills', date: `${prevYear}-${prevMonthStr}-07` },
    { type: 'expense', amount: 300, description: 'Fuel', category: 'transport', date: `${prevYear}-${prevMonthStr}-10` },
    { type: 'expense', amount: 180, description: 'Book', category: 'education', date: `${prevYear}-${prevMonthStr}-12` },
    { type: 'expense', amount: 1200, description: 'Clothing', category: 'shopping', date: `${prevYear}-${prevMonthStr}-15` },
    { type: 'income', amount: 2000, description: 'Side job', category: 'other', date: `${prevYear}-${prevMonthStr}-20` }
  );

  // Add 4 more months of historical data for better chart visualization
  for (let i = 2; i <= 5; i++) {
    const mIdx = currentMonth - i < 0 ? currentMonth - i + 12 : currentMonth - i;
    const mYear = currentMonth - i < 0 ? currentYear - 1 : currentYear;
    const mStr = String(mIdx + 1).padStart(2, '0');
    const variance = Math.random() * 0.2 - 0.1; // +/- 10% variation

    sampleTransactions.push(
      { type: 'income', amount: Math.round(25000 * (1 + variance)), description: 'Salary', category: 'salary', date: `${mYear}-${mStr}-01` },
      { type: 'income', amount: Math.round(1500 + Math.random() * 2000), description: 'Freelance project', category: 'other', date: `${mYear}-${mStr}-15` },
      { type: 'expense', amount: 4500, description: 'Rent payment', category: 'bills', date: `${mYear}-${mStr}-01` },
      { type: 'expense', amount: Math.round(800 + Math.random() * 600), description: 'Grocery shopping', category: 'food', date: `${mYear}-${mStr}-04` },
      { type: 'expense', amount: Math.round(400 + Math.random() * 500), description: 'Electricity bill', category: 'bills', date: `${mYear}-${mStr}-06` },
      { type: 'expense', amount: Math.round(200 + Math.random() * 300), description: 'Fuel', category: 'transport', date: `${mYear}-${mStr}-08` },
      { type: 'expense', amount: Math.round(300 + Math.random() * 800), description: 'Shopping', category: 'shopping', date: `${mYear}-${mStr}-12` },
      { type: 'expense', amount: Math.round(100 + Math.random() * 300), description: 'Entertainment', category: 'entertainment', date: `${mYear}-${mStr}-18` }
    );
  }

  // Clear existing and add sample
  Storage.set('transactions', []);
  sampleTransactions.forEach(t => TransactionDB.add(t));

  // Sample budgets
  const sampleBudgets = [
    { category: 'food', amount: 2000 },
    { category: 'transport', amount: 600 },
    { category: 'entertainment', amount: 500 },
    { category: 'bills', amount: 6000 },
    { category: 'shopping', amount: 2000 },
    { category: 'health', amount: 500 },
    { category: 'education', amount: 1000 }
  ];

  Storage.set('budgets', []);
  sampleBudgets.forEach(b => BudgetDB.add(b));

  // Sample settings
  Settings.update({ userName: '', monthlyGoal: 5000 });

  // Sample savings goals
  Storage.set('savings', []);

  // 1. Summer Vacation - Antalya
  const vacationGoal = SavingsDB.add({
    name: 'Summer Vacation - Antalya',
    targetAmount: 17000,
    icon: 'plane',
    color: '#0984e3',
    subItems: [
      { id: 'sub1a', name: 'Flight Ticket', amount: 4000 },
      { id: 'sub1b', name: 'Hotel (5 nights)', amount: 7500 },
      { id: 'sub1c', name: 'Car Rental', amount: 2500 },
      { id: 'sub1d', name: 'Food & Activities', amount: 3000 }
    ]
  });
  SavingsDB.addDeposit(vacationGoal.id, 3000, 'March savings');
  SavingsDB.addDeposit(vacationGoal.id, 2500, 'April savings');

  // 2. Concert Ticket
  const concertGoal = SavingsDB.add({
    name: 'Concert Ticket',
    targetAmount: 2500,
    icon: 'music',
    color: '#e74c3c',
    subItems: []
  });
  SavingsDB.addDeposit(concertGoal.id, 1500, 'Ticket fund');

  // 3. New Laptop
  const laptopGoal = SavingsDB.add({
    name: 'New Laptop',
    targetAmount: 35000,
    icon: 'laptop',
    color: '#6c5ce7',
    subItems: []
  });
  SavingsDB.addDeposit(laptopGoal.id, 8000, 'First savings');
}

// ===== MONTH HELPERS =====
function getMonthName(monthIndex) {
  const months = ['January', 'February', 'March', 'April', 'May', 'June',
                   'July', 'August', 'September', 'October', 'November', 'December'];
  return months[monthIndex];
}

function getMonthShort(monthIndex) {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                   'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return months[monthIndex];
}

// ===== INIT =====
document.addEventListener('DOMContentLoaded', () => {
  applyTheme();
  initSidebar();
  setGreeting();
});
