const ExpensesPage = {
    async render() {
        const container = document.getElementById('page-content');
        const today = App.getToday();
        const user = Auth.getUser();

        container.innerHTML = `
            <div class="page-header">
                <h2>💸 Расходы</h2>
            </div>

            <div class="tabs">
                <button class="tab-btn active" data-tab="new">Новый расход</button>
                <button class="tab-btn" data-tab="history">История</button>
            </div>

            <div class="tab-content active" id="tab-new">
                ${user.role === 'admin' ? `
                <div class="card">
                    <form id="expense-form">
                        <div class="form-row">
                            <div class="form-group">
                                <label>Дата</label>
                                <input type="date" id="exp-date" value="${today}" required>
                            </div>
                            <div class="form-group">
                                <label>Тип расхода</label>
                                <select id="exp-type" required>
                                    <option value="salary">Зарплата сотрудникам</option>
                                    <option value="firewood">Дрова</option>
                                    <option value="electricity">Электроэнергия</option>
                                    <option value="water">Вода</option>
                                    <option value="other">Прочее</option>
                                </select>
                            </div>
                        </div>

                        <div class="form-row">
                            <div class="form-group">
                                <label>Сумма, ₽</label>
                                <input type="number" id="exp-amount" step="0.01" min="0" required>
                            </div>
                        </div>

                        <div class="form-group">
                            <label>Описание</label>
                            <textarea id="exp-desc" rows="2" placeholder="Например: ЗП за 20.05, дрова 3 куба..."></textarea>
                        </div>

                        <div class="form-actions">
                            <button type="submit" class="btn btn-success">💾 Сохранить расход</button>
                            <button type="button" class="btn btn-secondary" onclick="ExpensesPage.resetForm()">🔄 Сбросить</button>
                        </div>
                    </form>
                </div>
                ` : '<div class="card"><p>У вас нет прав для добавления расходов</p></div>'}
            </div>

            <div class="tab-content" id="tab-history">
                <div class="card">
                    <div class="date-picker">
                        <input type="date" id="exp-filter-start" value="${today}">
                        <span>—</span>
                        <input type="date" id="exp-filter-end" value="${today}">
                        <button class="btn btn-primary btn-small" onclick="ExpensesPage.loadHistory()">Показать</button>
                    </div>
                    <div class="table-container" id="expenses-history">
                        <div class="loading">Загрузка...</div>
                    </div>
                </div>
            </div>
        `;

        this.loadHistory(today, today);
        this.setupEventListeners();
    },

    setupEventListeners() {
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
                document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
                btn.classList.add('active');
                document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
            });
        });

        const form = document.getElementById('expense-form');
        if (form) {
            form.addEventListener('submit', this.handleSubmit.bind(this));
        }
    },

    async handleSubmit(e) {
        e.preventDefault();

        const data = {
            date: document.getElementById('exp-date').value,
            type: document.getElementById('exp-type').value,
            amount: parseFloat(document.getElementById('exp-amount').value),
            description: document.getElementById('exp-desc').value
        };

        try {
            await api.expenses.create(data);
            App.showToast('Расход записан!');
            this.resetForm();
            this.loadHistory(data.date, data.date);
        } catch (error) {
            App.showToast(error.message, 'error');
        }
    },

    async loadHistory(start, end) {
        const startDate = start || document.getElementById('exp-filter-start')?.value || App.getToday();
        const endDate = end || document.getElementById('exp-filter-end')?.value || App.getToday();

        try {
            const expenses = await api.expenses.get({ start_date: startDate, end_date: endDate });
            const container = document.getElementById('expenses-history');

            if (expenses.length === 0) {
                container.innerHTML = '<div class="empty-state"><div class="icon">📭</div><p>Нет расходов</p></div>';
                return;
            }

            const total = expenses.reduce((sum, e) => sum + e.amount, 0);

            container.innerHTML = `
                <div style="margin-bottom: 16px; padding: 12px; background: var(--danger); color: white; border-radius: var(--radius); text-align: center;">
                    <strong>Итого расходов: ${App.formatNumber(total)} ₽</strong>
                </div>
                <table>
                    <thead>
                        <tr>
                            <th>Дата</th>
                            <th>Тип</th>
                            <th>Сумма</th>
                            <th>Описание</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${expenses.map(e => `
                            <tr>
                                <td>${App.formatDate(e.date)}</td>
                                <td>${this.getTypeName(e.type)}</td>
                                <td><strong>${App.formatNumber(e.amount)} ₽</strong></td>
                                <td>${e.description || '-'}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            `;
        } catch (error) {
            document.getElementById('expenses-history').innerHTML = '<p class="error">Ошибка загрузки</p>';
        }
    },

    getTypeName(type) {
        const types = {
            salary: '💰 Зарплата',
            firewood: '🪵 Дрова',
            electricity: '⚡ Электроэнергия',
            water: '💧 Вода',
            other: '📋 Прочее'
        };
        return types[type] || type;
    },

    resetForm() {
        document.getElementById('expense-form').reset();
        document.getElementById('exp-date').value = App.getToday();
    }
};
