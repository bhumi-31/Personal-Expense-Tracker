// Application State Management
class ExpenseManager {
    constructor() {
        this.expenses = [];
        this.storageKey = 'expenseflow-data';
        this.settingsKey = 'expenseflow-settings';
        this.initializeApp();
    }

    initializeApp() {
        this.loadFromStorage();
        this.setupEventListeners();
        this.setDefaultDate();
        this.updateUI();
    }

    setupEventListeners() {
        // Form submission
        document.getElementById('expenseForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addExpense();
        });

        // Search and filter controls
        document.getElementById('searchInput').addEventListener('input', () => {
            this.saveSettings();
            this.updateUI();
        });

        document.getElementById('categoryFilter').addEventListener('change', () => {
            this.saveSettings();
            this.updateUI();
        });

        document.getElementById('dateFrom').addEventListener('change', () => {
            this.saveSettings();
            this.updateUI();
        });

        document.getElementById('dateTo').addEventListener('change', () => {
            this.saveSettings();
            this.updateUI();
        });

        // Clear filters
        document.getElementById('clearFilters').addEventListener('click', () => {
            this.clearFilters();
        });

        // Clear all data
        document.getElementById('clearAllBtn').addEventListener('click', () => {
            this.clearAllData();
        });
    }

    setDefaultDate() {
        document.getElementById('date').valueAsDate = new Date();
    }

    addExpense() {
        const form = document.getElementById('expenseForm');
        const formData = new FormData(form);

        const expense = {
            id: Date.now(),
            description: document.getElementById('description').value.trim(),
            amount: parseFloat(document.getElementById('amount').value),
            category: document.getElementById('category').value,
            date: document.getElementById('date').value,
            timestamp: new Date().toISOString()
        };

        // Validation
        if (!expense.description || !expense.amount || !expense.category || !expense.date) {
            this.showToast('Please fill all required fields', 'error');
            return;
        }

        if (expense.amount <= 0) {
            this.showToast('Amount must be greater than 0', 'error');
            return;
        }

        this.expenses.unshift(expense); // Add to beginning
        this.saveToStorage();
        this.resetForm();
        this.updateUI();
        this.showToast('Expense added successfully', 'success');
    }

    resetForm() {
        document.getElementById('expenseForm').reset();
        this.setDefaultDate();
    }

    deleteExpense(id) {
        if (confirm('Are you sure you want to delete this expense?')) {
            this.expenses = this.expenses.filter(expense => expense.id !== id);
            this.saveToStorage();
            this.updateUI();
            this.showToast('Expense deleted', 'success');
        }
    }

    getFilteredExpenses() {
        const search = document.getElementById('searchInput').value.toLowerCase().trim();
        const category = document.getElementById('categoryFilter').value;
        const dateFrom = document.getElementById('dateFrom').value;
        const dateTo = document.getElementById('dateTo').value;

        return this.expenses.filter(expense => {
            const matchesSearch = !search ||
                expense.description.toLowerCase().includes(search);

            const matchesCategory = !category || expense.category === category;

            const matchesDateFrom = !dateFrom || expense.date >= dateFrom;
            const matchesDateTo = !dateTo || expense.date <= dateTo;

            return matchesSearch && matchesCategory && matchesDateFrom && matchesDateTo;
        });
    }

    clearFilters() {
        document.getElementById('searchInput').value = '';
        document.getElementById('categoryFilter').value = '';
        document.getElementById('dateFrom').value = '';
        document.getElementById('dateTo').value = '';
        this.saveSettings();
        this.updateUI();
    }

    clearAllData() {
        if (confirm('⚠️ This will permanently delete all your expense data. This action cannot be undone.\n\nAre you sure you want to continue?')) {
            this.expenses = [];
            localStorage.removeItem(this.storageKey);
            localStorage.removeItem(this.settingsKey);
            this.clearFilters();
            this.updateUI();
            this.showToast('All data cleared successfully', 'success');
        }
    }

    updateUI() {
        const filteredExpenses = this.getFilteredExpenses();
        this.updateDashboardStats();
        this.updateExpensesList(filteredExpenses);
        this.updateQuickInsights();
        this.updateLastUpdated();
    }

    updateDashboardStats() {
        const total = this.expenses.reduce((sum, exp) => sum + exp.amount, 0);
        const count = this.expenses.length;

        // Calculate average per day (last 7 days)
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        const recentExpenses = this.expenses.filter(exp =>
            new Date(exp.date) >= weekAgo
        );
        const avgPerDay = recentExpenses.length > 0 ?
            recentExpenses.reduce((sum, exp) => sum + exp.amount, 0) / 7 : 0;

        document.getElementById('totalSpent').textContent = `${total.toFixed(2)}`;
        document.getElementById('totalTransactions').textContent = count.toString();
        document.getElementById('avgPerDay').textContent = `${avgPerDay.toFixed(2)}`;

        // Update count in expenses section
        const filteredCount = this.getFilteredExpenses().length;
        document.getElementById('expensesCount').textContent =
            `${filteredCount} transaction${filteredCount !== 1 ? 's' : ''}`;
    }

    updateExpensesList(expenses) {
        const container = document.getElementById('expensesList');

        if (expenses.length === 0) {
            const isFiltered = this.expenses.length > 0;
            container.innerHTML = `
                        <div class="empty-state">
                            <div class="empty-icon">${isFiltered ? '🔍' : '💸'}</div>
                            <div class="empty-title">${isFiltered ? 'No matching expenses' : 'No expenses yet'}</div>
                            <div class="empty-description">
                                ${isFiltered ? 'Try adjusting your search criteria or filters' : 'Start by adding your first expense above to begin tracking your spending'}
                            </div>
                        </div>
                    `;
            return;
        }

        container.innerHTML = expenses.map(expense => `
            <div class="expense-item" data-id="${expense.id}">
                <div class="expense-info">
                    <div class="expense-icon" style="background: ${this.getCategoryColor(expense.category)}; color: white;">
                                ${this.getCategoryIcon(expense.category)}
                            </div>
                            <div class="expense-details">
                                <div class="expense-description">${this.escapeHtml(expense.description)}</div>
                                <div class="expense-meta">
                                    <span class="category-tag">
                                        ${this.getCategoryIcon(expense.category)}
                                        ${this.getCategoryName(expense.category)}
                                    </span>
                                    <span>${this.formatDate(expense.date)}</span>
                                </div>
                            </div>
                        </div>
                    <div class="expense-amount">${expense.amount.toFixed(2)}</div>
                <div class="expense-actions">
                    <button class="icon-btn danger" onclick="app.deleteExpense(${expense.id})" 
                        title="Delete expense" aria-label="Delete expense">
                        🗑️
                    </button>
                </div>
            </div>
        `).join('');
    }

    updateQuickInsights() {
        const mostExpensive = this.expenses.length > 0 ?
            Math.max(...this.expenses.map(exp => exp.amount)) : 0;

        // Get top category
        const categoryTotals = {};
        this.expenses.forEach(exp => {
            categoryTotals[exp.category] = (categoryTotals[exp.category] || 0) + exp.amount;
        });
        const topCategory = Object.keys(categoryTotals).reduce((a, b) =>
            categoryTotals[a] > categoryTotals[b] ? a : b, ''
        );

        // This week spending
        const weekStart = new Date();
        weekStart.setDate(weekStart.getDate() - weekStart.getDay());
        const thisWeekSpending = this.expenses
            .filter(exp => new Date(exp.date) >= weekStart)
            .reduce((sum, exp) => sum + exp.amount, 0);

        document.getElementById('mostExpensive').textContent =
            mostExpensive > 0 ? `${mostExpensive.toFixed(2)}` : '-';
        document.getElementById('topCategory').textContent =
            topCategory ? this.getCategoryName(topCategory) : '-';
        document.getElementById('thisWeek').textContent = `${thisWeekSpending.toFixed(2)}`;
    }

    updateLastUpdated() {
        document.getElementById('lastUpdated').textContent =
            `Last updated: ${new Date().toLocaleTimeString()}`;
    }

    getCategoryIcon(category) {
        const icons = {
            'food': '🍕',
            'transportation': '🚗',
            'shopping': '🛍️',
            'entertainment': '🎬',
            'bills': '💡',
            'healthcare': '🏥',
            'education': '📚',
            'other': '📦'
        };
        return icons[category] || '📦';
    }

    getCategoryName(category) {
        const names = {
            'food': 'Food & Dining',
            'transportation': 'Transportation',
            'shopping': 'Shopping',
            'entertainment': 'Entertainment',
            'bills': 'Bills & Utilities',
            'healthcare': 'Healthcare',
            'education': 'Education',
            'other': 'Other'
        };
        return names[category] || 'Other';
    }

    getCategoryColor(category) {
        const colors = {
            'food': 'linear-gradient(135deg, #f59e0b, #d97706)',
            'transportation': 'linear-gradient(135deg, #3b82f6, #2563eb)',
            'shopping': 'linear-gradient(135deg, #ec4899, #db2777)',
            'entertainment': 'linear-gradient(135deg, #8b5cf6, #7c3aed)',
            'bills': 'linear-gradient(135deg, #ef4444, #dc2626)',
            'healthcare': 'linear-gradient(135deg, #10b981, #059669)',
            'education': 'linear-gradient(135deg, #06b6d4, #0891b2)',
            'other': 'linear-gradient(135deg, #6b7280, #4b5563)'
        };
        return colors[category] || colors.other;
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        const today = new Date();
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        if (date.toDateString() === today.toDateString()) {
            return 'Today';
        } else if (date.toDateString() === yesterday.toDateString()) {
            return 'Yesterday';
        } else {
            return date.toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: date.getFullYear() !== today.getFullYear() ? 'numeric' : undefined
            });
        }
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    showToast(message, type = 'success') {
        // Remove existing toast if any
        const existingToast = document.querySelector('.toast');
        if (existingToast) {
            existingToast.remove();
        }

        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.style.backgroundColor = type === 'success' ? 'var(--success-500)' : 'var(--danger-500)';
        toast.textContent = message;

        document.body.appendChild(toast);

        // Trigger animation
        setTimeout(() => toast.classList.add('show'), 100);

        // Auto remove
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }

    saveToStorage() {
        try {
            localStorage.setItem(this.storageKey, JSON.stringify(this.expenses));
        } catch (error) {
            console.error('Failed to save expenses:', error);
            this.showToast('Failed to save data', 'error');
        }
    }

    loadFromStorage() {
        try {
            const data = localStorage.getItem(this.storageKey);
            if (data) {
                this.expenses = JSON.parse(data);
            }
            this.loadSettings();
        } catch (error) {
            console.error('Failed to load expenses:', error);
            this.expenses = [];
        }
    }

    saveSettings() {
        try {
            const settings = {
                search: document.getElementById('searchInput').value,
                category: document.getElementById('categoryFilter').value,
                dateFrom: document.getElementById('dateFrom').value,
                dateTo: document.getElementById('dateTo').value
            };
            localStorage.setItem(this.settingsKey, JSON.stringify(settings));
        } catch (error) {
            console.error('Failed to save settings:', error);
        }
    }

    loadSettings() {
        try {
            const settings = localStorage.getItem(this.settingsKey);
            if (settings) {
                const parsed = JSON.parse(settings);
                document.getElementById('searchInput').value = parsed.search || '';
                document.getElementById('categoryFilter').value = parsed.category || '';
                document.getElementById('dateFrom').value = parsed.dateFrom || '';
                document.getElementById('dateTo').value = parsed.dateTo || '';
            }
        } catch (error) {
            console.error('Failed to load settings:', error);
        }
    }
}

// Initialize the application
const app = new ExpenseManager();