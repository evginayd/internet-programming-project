# FinanceTracker - Personal Finance Management Application

A comprehensive personal finance tracker built with HTML5, CSS3, JavaScript, and Chart.js. This web application helps users manage their income, expenses, budgets, and savings goals with an intuitive and responsive interface.

## Features

- **Dashboard** - Financial overview with stat cards, monthly income/expense bar chart, and category breakdown doughnut chart
- **Transactions** - Full CRUD operations (add, edit, delete), search, filter by type/category, sort, and CSV export
- **Budget Management** - Category-based monthly budget goals with progress bars and budget vs spent comparison chart
- **Savings Goals** - Piggy bank system with sub-items (e.g. flight ticket, hotel, car rental for a vacation), deposit tracking, and celebration animation on goal completion
- **Statistics** - Multiple chart types (line, bar, pie, doughnut), period filtering, daily spending trends, top expenses
- **Settings** - Dark/light theme toggle, currency selection, profile settings, JSON data import/export, sample data loader
- **Responsive Design** - Fully responsive layout with mobile sidebar toggle
- **Data Persistence** - All data stored in localStorage with full CRUD operations

## Technologies Used

- **HTML5** - Semantic markup, forms, tables
- **CSS3** - Custom properties (CSS variables), Flexbox, Grid, transitions, animations, dark/light theme
- **JavaScript (ES6+)** - DOM manipulation, event handling, localStorage API, data filtering/sorting
- **Chart.js** - Interactive bar, line, pie, and doughnut charts
- **localStorage** - Client-side data persistence (database)

## Pages

### Dashboard
The main overview page displaying total balance, monthly income/expenses, savings rate, a 6-month income vs expense bar chart, category breakdown doughnut chart, and recent transactions.

<img width="1910" height="1424" alt="FireShot Capture 020 - FinanceTracker - Dashboard -  localhost" src="https://github.com/user-attachments/assets/6b8b8a99-b7f5-4e09-b3fe-4596c211a9e3" />

### Transactions
Manage all income and expense transactions with search, filtering by type and category, sorting options, and CSV export functionality.

<img width="1910" height="1943" alt="FireShot Capture 021 - FinanceTracker - Transactions -  localhost" src="https://github.com/user-attachments/assets/329bf1f8-8899-4ad5-b629-255f54561b48" />

### Budget
Set monthly budget limits per category and track spending with visual progress bars. Includes a horizontal bar chart comparing budget limits vs actual spending.

<img width="1910" height="2040" alt="FireShot Capture 022 - FinanceTracker - Budget -  localhost" src="https://github.com/user-attachments/assets/2cb532da-d674-439c-ab4d-f1c266fea665" />

### Savings Goals
Create savings goals with sub-items (e.g., vacation with flight, hotel, car rental), add deposits over time, and track progress. Features confetti celebration when a goal is completed.

<img width="1910" height="1282" alt="FireShot Capture 023 - FinanceTracker - Savings -  localhost" src="https://github.com/user-attachments/assets/1f9ccb25-a64c-4d08-9213-71abc884aff2" />

### Statistics
Detailed financial analytics with monthly income vs expense line chart, expense category pie chart, daily spending trend bar chart, income sources doughnut chart, and top expenses table.

<img width="1910" height="2211" alt="FireShot Capture 024 - FinanceTracker - Statistics -  localhost" src="https://github.com/user-attachments/assets/6ed19544-716a-4d98-8009-aefb9b4894aa" />

### Settings
Customize the application with dark/light theme, currency selection, profile settings, and data management (import/export JSON, load sample data, clear all data).

<img width="1910" height="1066" alt="FireShot Capture 025 - FinanceTracker - Settings -  localhost" src="https://github.com/user-attachments/assets/318f723e-a7b1-4642-9437-e21d2a2069df" />

## How to Run

1. Clone the repository:
   ```bash
   git clone https://github.com/evginayd/internet-programming-project.git
   ```
2. Open `index.html` in a web browser, or use a local server:
   ```bash
   npx serve .
   ```
3. Go to **Settings** and click **Load Sample Data** to populate the app with demo data.

## Project Structure

```
FinanceTracker/
  index.html            - Dashboard page
  transactions.html     - Transactions management
  budget.html           - Budget goals
  savings.html          - Savings goals (piggy bank)
  statistics.html       - Financial statistics & charts
  settings.html         - App settings & data management
  css/
    style.css           - All styles, themes, responsive design
  js/
    app.js              - Shared utilities, localStorage CRUD, categories
    dashboard.js        - Dashboard charts & stats
    transactions.js     - Transaction CRUD, filtering, export
    budget.js           - Budget management & charts
    savings.js          - Savings goals, deposits, sub-items
    statistics.js       - Statistics charts & analytics
    settings.js         - Theme, profile, data import/export
  screenshots/          - Page screenshots for documentation
```
