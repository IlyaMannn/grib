const ShiftsPage = {
    users: [],

    async render() {
        const container = document.getElementById('page-content');
        const today = App.getToday();
        const user = Auth.getUser();

        container.innerHTML = `
            <div class="page-header">
                <h2>👥 Управление сменами</h2>
            </div>

            <div class="tabs">
                <button class="tab-btn active" data-tab="today">Сегодня</button>
                <button class="tab-btn" data-tab="history">История</button>
            </div>

            <div class="tab-content active" id="tab-today">
                ${user.role === 'admin' ? `
                <div class="card">
                    <h3 class="card-title">🚀 Открыть новую смену</h3>
                    <form id="shift-form">
                        <div class="form-group">
                            <label>Дата</label>
                            <input type="date" id="shift-date" value="${today}" required>
                        </div>

                        <h4 style="margin: 16px 0;">Сотрудники на смене</h4>
                        <div id="workers-list">
                            <div class="worker-row form-row" style="align-items: end;">
                                <div class="form-group">
                                    <label>Сотрудник</label>
                                    <select class="worker-select" required>
                                        <option value="">Выберите</option>
                                    </select>
                                </div>
                                <div class="form-group">
                                    <label>Должность</label>
                                    <select class="worker-role" required>
                                        <option value="receiver">Приёмщик</option>
                                        <option value="cutter">Резчик</option>
                                        <option value="cleaner">Чистильщик</option>
                                        <option value="loader">Раскладчик</option>
                                        <option value="collector">Сборщик</option>
                                        <option value="dryer">Сушильщик</option>
                                    </select>
                                </div>
                                <button type="button" class="btn btn-danger btn-small" onclick="this.parentElement.remove()">✕</button>
                            </div>
                        </div>

                        <button type="button" class="btn btn-secondary btn-small" onclick="ShiftsPage.addWorkerRow()" style="margin: 12px 0;">+ Добавить сотрудника</button>

                        <div class="form-actions">
                            <button type="submit" class="btn btn-success">🚀 Открыть смену</button>
                        </div>
                    </form>
                </div>
                ` : '<div class="card"><p>У вас нет прав для управления сменами</p></div>'}

                <div class="card">
                    <h3 class="card-title">📋 Текущая смена</h3>
                    <div id="current-shift">
                        <div class="loading">Загрузка...</div>
                    </div>
                </div>
            </div>

            <div class="tab-content" id="tab-history">
                <div class="card">
                    <div class="table-container" id="shifts-history">
                        <div class="loading">Загрузка...</div>
                    </div>
                </div>
            </div>
        `;

        if (user.role === 'admin') {
            this.loadUsers();
        }
        this.loadCurrentShift(today);
        this.loadHistory(today);
        this.setupEventListeners();
    },

    async loadUsers() {
        try {
            this.users = await api.users.getAll();
            this.updateWorkerSelects();
        } catch (error) {
            console.error('Error loading users:', error);
        }
    },

    updateWorkerSelects() {
        document.querySelectorAll('.worker-select').forEach(select => {
            const currentValue = select.value;
            select.innerHTML = '<option value="">Выберите</option>' +
                this.users.filter(u => u.is_active).map(u => 
                    `<option value="${u.id}">${u.full_name}</option>`
                ).join('');
            if (currentValue) select.value = currentValue;
        });
    },

    addWorkerRow() {
        const container = document.getElementById('workers-list');
        const row = document.createElement('div');
        row.className = 'worker-row form-row';
        row.style.alignItems = 'end';
        row.innerHTML = `
            <div class="form-group">
                <label>Сотрудник</label>
                <select class="worker-select" required>
                    <option value="">Выберите</option>
                    ${this.users.filter(u => u.is_active).map(u => `<option value="${u.id}">${u.full_name}</option>`).join('')}
                </select>
            </div>
            <div class="form-group">
                <label>Должность</label>
                <select class="worker-role" required>
                    <option value="receiver">Приёмщик</option>
                    <option value="cutter">Резчик</option>
                    <option value="cleaner">Чистильщик</option>
                    <option value="loader">Раскладчик</option>
                    <option value="collector">Сборщик</option>
                    <option value="dryer">Сушильщик</option>
                </select>
            </div>
            <button type="button" class="btn btn-danger btn-small" onclick="this.parentElement.remove()">✕</button>
        `;
        container.appendChild(row);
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

        const form = document.getElementById('shift-form');
        if (form) {
            form.addEventListener('submit', this.handleSubmit.bind(this));
        }
    },

    async handleSubmit(e) {
        e.preventDefault();

        const workers = [];
        document.querySelectorAll('.worker-row').forEach(row => {
            const userId = row.querySelector('.worker-select').value;
            const role = row.querySelector('.worker-role').value;
            if (userId) {
                workers.push({ user_id: parseInt(userId), role });
            }
        });

        if (workers.length === 0) {
            App.showToast('Добавьте хотя бы одного сотрудника', 'error');
            return;
        }

        const data = {
            date: document.getElementById('shift-date').value,
            workers
        };

        try {
            await api.shifts.create(data);
            App.showToast('Смена открыта!');
            this.loadCurrentShift(data.date);
        } catch (error) {
            App.showToast(error.message, 'error');
        }
    },

    async loadCurrentShift(date) {
        try {
            const shifts = await api.shifts.get(date);
            const container = document.getElementById('current-shift');

            if (shifts.length === 0) {
                container.innerHTML = `
                    <div class="empty-state">
                        <div class="icon">📭</div>
                        <p>Смена не открыта</p>
                        <p style="font-size: 14px; color: var(--gray); margin-top: 8px;">
                            ${Auth.getUser().role === 'admin' ? 'Откройте смену, чтобы сотрудники могли работать' : 'Обратитесь к администратору'}
                        </p>
                    </div>
                `;
                return;
            }

            const shift = shifts[0];
            const isAdmin = Auth.getUser().role === 'admin';
            const isOpen = shift.status === 'open';

            container.innerHTML = `
                <div style="margin-bottom: 16px;">
                    <p><strong>Статус:</strong> <span class="status-badge status-${shift.status}">${isOpen ? '🔓 Открыта' : '🔒 Закрыта'}</span></p>
                    <p><strong>Открыта:</strong> ${new Date(shift.created_at).toLocaleString('ru-RU')}</p>
                    ${shift.closed_at ? `<p><strong>Закрыта:</strong> ${new Date(shift.closed_at).toLocaleString('ru-RU')}</p>` : ''}
                </div>

                <h4 style="margin: 16px 0;">👥 Сотрудники на смене:</h4>
                <div class="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>ФИО</th>
                                <th>Должность</th>
                                ${!isOpen ? '<th>Заработок</th>' : ''}
                                ${isAdmin && isOpen ? '<th>Действия</th>' : ''}
                            </tr>
                        </thead>
                        <tbody>
                            ${shift.workers.map(w => `
                                <tr>
                                    <td>${w.full_name}</td>
                                    <td><span class="grade-badge grade-${this.getRoleColor(w.role)}">${this.getRoleName(w.role)}</span></td>
                                    ${!isOpen ? `<td><strong style="color: var(--success);">${w.earnings ? App.formatNumber(w.earnings) : '0'} ₽</strong></td>` : ''}
                                    ${isAdmin && isOpen ? `
                                        <td>
                                            <select onchange="ShiftsPage.changeWorkerRole(${shift.id}, ${w.id}, this.value)" style="font-size: 12px; padding: 4px;">
                                                <option value="receiver" ${w.role === 'receiver' ? 'selected' : ''}>Приёмщик</option>
                                                <option value="cutter" ${w.role === 'cutter' ? 'selected' : ''}>Резчик</option>
                                                <option value="cleaner" ${w.role === 'cleaner' ? 'selected' : ''}>Чистильщик</option>
                                                <option value="loader" ${w.role === 'loader' ? 'selected' : ''}>Раскладчик</option>
                                                <option value="collector" ${w.role === 'collector' ? 'selected' : ''}>Сборщик</option>
                                                <option value="dryer" ${w.role === 'dryer' ? 'selected' : ''}>Сушильщик</option>
                                            </select>
                                        </td>
                                    ` : ''}
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>

                ${!isOpen && shift.production ? `
                    <div style="margin-top: 20px; padding: 16px; background: var(--gray-light); border-radius: var(--radius);">
                        <h4 style="margin-bottom: 12px;">📊 Производственные показатели за смену:</h4>
                        <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; font-size: 14px;">
                            <div>📥 Приёмка: <strong>${App.formatNumber(shift.production.reception)} кг</strong></div>
                            <div>🧹 Очистка: <strong>${App.formatNumber(shift.production.cleaning)} кг</strong></div>
                            <div>🔪 Нарезка: <strong>${App.formatNumber(shift.production.cutting)} кг</strong></div>
                            <div>🔥 Сушка: <strong>${App.formatNumber(shift.production.dryer_output)} кг</strong> (${shift.production.dryer_trays} сеток)</div>
                        </div>
                    </div>

                    <div style="margin-top: 16px; padding: 16px; background: var(--success); color: white; border-radius: var(--radius); text-align: center;">
                        <h3>💰 Фонд оплаты труда: ${App.formatNumber(shift.workers.reduce((sum, w) => sum + (w.earnings || 0), 0))} ₽</h3>
                    </div>
                ` : ''}

                ${isOpen && isAdmin ? `
                    <div style="margin-top: 20px; padding: 16px; background: #fff3cd; border-radius: var(--radius); border: 1px solid var(--warning);">
                        <p style="margin-bottom: 12px;"><strong>⚠️ Внимание:</strong> После закрытия смены будет произведён автоматический расчёт зарплаты сотрудников.</p>
                        <button class="btn btn-danger" onclick="ShiftsPage.closeShift(${shift.id})">🔒 Закрыть смену и рассчитать ЗП</button>
                    </div>
                ` : ''}
            `;
        } catch (error) {
            document.getElementById('current-shift').innerHTML = `<p class="error">Ошибка загрузки: ${error.message}</p>`;
        }
    },

    async changeWorkerRole(shiftId, workerId, newRole) {
        try {
            await apiRequest(`/shifts/${shiftId}/workers/${workerId}`, {
                method: 'PUT',
                body: { role: newRole }
            });
            App.showToast('Должность обновлена');
            this.loadCurrentShift(App.getToday());
        } catch (error) {
            App.showToast(error.message, 'error');
        }
    },

    async closeShift(id) {
        App.createModal('close-shift-modal', 'Закрыть смену', `
            <p>Вы уверены, что хотите закрыть смену?</p>
            <p style="color: var(--danger);"><strong>После закрытия будет произведён расчёт зарплаты всех сотрудников.</strong></p>
            <p>Данные нельзя будет изменить.</p>
        `, async () => {
            try {
                await api.shifts.close(id);
                App.showToast('Смена закрыта! Расчёт ЗП выполнен.');
                this.loadCurrentShift(App.getToday());
            } catch (error) {
                App.showToast(error.message, 'error');
            }
        });
    },

    async loadHistory(date) {
        try {
            const shifts = await api.shifts.get(date);
            const container = document.getElementById('shifts-history');

            if (shifts.length === 0) {
                container.innerHTML = '<div class="empty-state"><div class="icon">📭</div><p>Нет данных</p></div>';
                return;
            }

            container.innerHTML = `
                <table>
                    <thead>
                        <tr>
                            <th>Дата</th>
                            <th>Статус</th>
                            <th>Сотрудников</th>
                            <th>ФОТ</th>
                            <th>Открыта</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${shifts.map(s => `
                            <tr>
                                <td>${App.formatDate(s.date)}</td>
                                <td><span class="status-badge status-${s.status}">${s.status === 'open' ? '🔓 Открыта' : '🔒 Закрыта'}</span></td>
                                <td>${s.workers?.length || 0}</td>
                                <td>${s.status === 'closed' ? `<strong>${App.formatNumber(s.workers.reduce((sum, w) => sum + (w.earnings || 0), 0))} ₽</strong>` : '-'}</td>
                                <td>${new Date(s.created_at).toLocaleString('ru-RU')}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            `;
        } catch (error) {
            document.getElementById('shifts-history').innerHTML = '<p class="error">Ошибка загрузки</p>';
        }
    },

    getRoleName(role) {
        const roles = {
            receiver: 'Приёмщик',
            cutter: 'Резчик',
            cleaner: 'Чистильщик',
            loader: 'Раскладчик',
            collector: 'Сборщик',
            dryer: 'Сушильщик'
        };
        return roles[role] || role;
    },

    getRoleColor(role) {
        const colors = {
            receiver: '1',
            cutter: '2',
            cleaner: '3',
            loader: '4',
            collector: '1',
            dryer: '2'
        };
        return colors[role] || '1';
    }
};
