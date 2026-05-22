const AdminPage = {
    settings: {},
    users: [],

    async render() {
        const container = document.getElementById('page-content');
        const user = Auth.getUser();

        if (user.role !== 'admin') {
            container.innerHTML = '<div class="card"><p>Доступ запрещён</p></div>';
            return;
        }

        container.innerHTML = `
            <div class="page-header">
                <h2>⚙️ Настройки системы</h2>
            </div>

            <div class="tabs">
                <button class="tab-btn active" data-tab="users">Пользователи</button>
                <button class="tab-btn" data-tab="prices">Цены закупки</button>
                <button class="tab-btn" data-tab="settings">Ставки ЗП</button>
            </div>

            <div class="tab-content active" id="tab-users">
                <div class="card">
                    <div class="card-header">
                        <h3 class="card-title">👤 Пользователи</h3>
                        <button class="btn btn-success btn-small" onclick="AdminPage.showAddUser()">+ Новый</button>
                    </div>
                    <div class="table-container" id="users-table">
                        <div class="loading">Загрузка...</div>
                    </div>
                </div>
            </div>

            <div class="tab-content" id="tab-prices">
                <div class="card">
                    <h3 class="card-title">💰 Цены закупки на сегодня</h3>
                    <form id="prices-form" style="margin-top: 16px;">
                        <div class="form-row">
                            <div class="form-group">
                                <label>1 сорт, ₽/кг</label>
                                <input type="number" id="price-grade1" step="0.01" min="0" required>
                            </div>
                            <div class="form-group">
                                <label>2 сорт, ₽/кг</label>
                                <input type="number" id="price-grade2" step="0.01" min="0" required>
                            </div>
                            <div class="form-group">
                                <label>3 сорт, ₽/кг</label>
                                <input type="number" id="price-grade3" step="0.01" min="0" required>
                            </div>
                        </div>
                        <div class="form-actions">
                            <button type="submit" class="btn btn-success">💾 Сохранить цены</button>
                        </div>
                    </form>
                </div>
            </div>

            <div class="tab-content" id="tab-settings">
                <div class="card">
                    <h3 class="card-title">🔧 Ставки оплаты труда</h3>
                    <form id="settings-form" style="margin-top: 16px;">
                        <div class="form-row">
                            <div class="form-group">
                                <label>Приёмщик (фикс), ₽/день</label>
                                <input type="number" id="set-receiver" step="0.01" min="0" required>
                            </div>
                            <div class="form-group">
                                <label>Резчик, ₽/кг</label>
                                <input type="number" id="set-cutter" step="0.01" min="0" required>
                            </div>
                        </div>
                        <div class="form-row">
                            <div class="form-group">
                                <label>Чистильщик, ₽/кг</label>
                                <input type="number" id="set-cleaner" step="0.01" min="0" required>
                            </div>
                            <div class="form-group">
                                <label>Раскладчик, ₽/сетку</label>
                                <input type="number" id="set-loader" step="0.01" min="0" required>
                            </div>
                        </div>
                        <div class="form-row">
                            <div class="form-group">
                                <label>Сборщик, ₽/сетку</label>
                                <input type="number" id="set-collector" step="0.01" min="0" required>
                            </div>
                            <div class="form-group">
                                <label>Сушильщик (фикс), ₽/день</label>
                                <input type="number" id="set-dryer" step="0.01" min="0" required>
                            </div>
                        </div>
                        <div class="form-actions">
                            <button type="submit" class="btn btn-success">💾 Сохранить ставки</button>
                        </div>
                    </form>
                </div>
            </div>
        `;

        this.loadUsers();
        this.loadPrices();
        this.loadSettings();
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

        document.getElementById('prices-form')?.addEventListener('submit', this.handlePricesSubmit.bind(this));
        document.getElementById('settings-form')?.addEventListener('submit', this.handleSettingsSubmit.bind(this));
    },

    async loadUsers() {
        try {
            this.users = await api.users.getAll();
            const container = document.getElementById('users-table');

            container.innerHTML = `
                <table>
                    <thead>
                        <tr>
                            <th>ФИО</th>
                            <th>Логин</th>
                            <th>Роль</th>
                            <th>Телефон</th>
                            <th>Статус</th>
                            <th>Действия</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${this.users.map(u => `
                            <tr>
                                <td><strong>${u.full_name}</strong></td>
                                <td>${u.username}</td>
                                <td>${this.getRoleName(u.role)}</td>
                                <td>${u.phone || '-'}</td>
                                <td><span class="status-badge ${u.is_active ? 'status-open' : 'status-closed'}">${u.is_active ? '✅ Активен' : '❌ Отключён'}</span></td>
                                <td>
                                    <button class="btn btn-small btn-secondary" onclick="AdminPage.editUser(${u.id})">✏️</button>
                                    <button class="btn btn-small btn-secondary" onclick="AdminPage.resetPassword(${u.id}, '${u.full_name}')">🔑</button>
                                    ${u.role !== 'admin' || this.users.filter(x => x.role === 'admin' && x.is_active).length > 1 ? `
                                        <button class="btn btn-small btn-danger" onclick="AdminPage.deleteUser(${u.id}, '${u.full_name}')">🗑️</button>
                                    ` : ''}
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            `;
        } catch (error) {
            document.getElementById('users-table').innerHTML = '<p class="error">Ошибка загрузки</p>';
        }
    },

    async loadPrices() {
        try {
            const prices = await api.prices.get(App.getToday());
            prices.forEach(p => {
                const el = document.getElementById(`price-grade${p.grade}`);
                if (el) el.value = p.price;
            });
        } catch (error) {
            console.error('Error loading prices:', error);
        }
    },

    async loadSettings() {
        try {
            this.settings = await api.settings.get();
            document.getElementById('set-receiver').value = this.settings.receiver_salary || 1500;
            document.getElementById('set-cutter').value = this.settings.cutter_rate || 5;
            document.getElementById('set-cleaner').value = this.settings.cleaner_rate || 3;
            document.getElementById('set-loader').value = this.settings.loader_rate || 15;
            document.getElementById('set-collector').value = this.settings.collector_rate || 7.5;
            document.getElementById('set-dryer').value = this.settings.dryer_salary || 2000;
        } catch (error) {
            console.error('Error loading settings:', error);
        }
    },

    async handlePricesSubmit(e) {
        e.preventDefault();
        const today = App.getToday();

        try {
            await Promise.all([
                api.prices.set({ date: today, grade: 1, price: parseFloat(document.getElementById('price-grade1').value) }),
                api.prices.set({ date: today, grade: 2, price: parseFloat(document.getElementById('price-grade2').value) }),
                api.prices.set({ date: today, grade: 3, price: parseFloat(document.getElementById('price-grade3').value) })
            ]);
            App.showToast('Цены сохранены!');
        } catch (error) {
            App.showToast(error.message, 'error');
        }
    },

    async handleSettingsSubmit(e) {
        e.preventDefault();

        const data = {
            receiver_salary: document.getElementById('set-receiver').value,
            cutter_rate: document.getElementById('set-cutter').value,
            cleaner_rate: document.getElementById('set-cleaner').value,
            loader_rate: document.getElementById('set-loader').value,
            collector_rate: document.getElementById('set-collector').value,
            dryer_salary: document.getElementById('set-dryer').value
        };

        try {
            await api.settings.update(data);
            App.showToast('Ставки сохранены!');
        } catch (error) {
            App.showToast(error.message, 'error');
        }
    },

    editUser(id) {
        const user = this.users.find(u => u.id === id);
        if (!user) return;

        App.createModal('edit-user-modal', `Редактировать: ${user.full_name}`, `
            <div class="form-group">
                <label>ФИО</label>
                <input type="text" id="edit-user-name" value="${user.full_name}" required>
            </div>
            <div class="form-group">
                <label>Логин</label>
                <input type="text" id="edit-user-login" value="${user.username}" required>
            </div>
            <div class="form-group">
                <label>Роль</label>
                <select id="edit-user-role" required>
                    <option value="receiver" ${user.role === 'receiver' ? 'selected' : ''}>Приёмщик</option>
                    <option value="dryer" ${user.role === 'dryer' ? 'selected' : ''}>Сушильщик</option>
                    <option value="seller" ${user.role === 'seller' ? 'selected' : ''}>Продавец</option>
                    <option value="admin" ${user.role === 'admin' ? 'selected' : ''}>Администратор</option>
                </select>
            </div>
            <div class="form-group">
                <label>Телефон</label>
                <input type="tel" id="edit-user-phone" value="${user.phone || ''}">
            </div>
            <div class="form-group">
                <label>Статус</label>
                <select id="edit-user-active">
                    <option value="1" ${user.is_active ? 'selected' : ''}>Активен</option>
                    <option value="0" ${!user.is_active ? 'selected' : ''}>Отключён</option>
                </select>
            </div>
        `, async () => {
            const data = {
                full_name: document.getElementById('edit-user-name').value,
                username: document.getElementById('edit-user-login').value,
                role: document.getElementById('edit-user-role').value,
                phone: document.getElementById('edit-user-phone').value,
                is_active: parseInt(document.getElementById('edit-user-active').value)
            };

            try {
                await api.users.update(id, data);
                App.showToast('Пользователь обновлён');
                this.loadUsers();
            } catch (error) {
                App.showToast(error.message, 'error');
            }
        });
    },

    deleteUser(id, name) {
        App.createModal('delete-user-modal', `Удалить пользователя`, `
            <p>Вы уверены, что хотите удалить <strong>${name}</strong>?</p>
            <p style="color: var(--danger);">Это действие нельзя отменить.</p>
        `, async () => {
            try {
                await apiRequest(`/users/${id}`, { method: 'DELETE' });
                App.showToast('Пользователь удалён');
                this.loadUsers();
            } catch (error) {
                App.showToast(error.message, 'error');
            }
        });
    },

    showAddUser() {
        App.createModal('add-user-modal', 'Новый пользователь', `
            <div class="form-group">
                <label>ФИО</label>
                <input type="text" id="new-user-name" required>
            </div>
            <div class="form-group">
                <label>Логин</label>
                <input type="text" id="new-user-login" required>
            </div>
            <div class="form-group">
                <label>Пароль</label>
                <input type="password" id="new-user-password" required>
            </div>
            <div class="form-group">
                <label>Роль</label>
                <select id="new-user-role" required>
                    <option value="receiver">Приёмщик</option>
                    <option value="dryer">Сушильщик</option>
                    <option value="seller">Продавец</option>
                    <option value="admin">Администратор</option>
                </select>
            </div>
            <div class="form-group">
                <label>Телефон</label>
                <input type="tel" id="new-user-phone">
            </div>
        `, async () => {
            const data = {
                full_name: document.getElementById('new-user-name').value,
                username: document.getElementById('new-user-login').value,
                password: document.getElementById('new-user-password').value,
                role: document.getElementById('new-user-role').value,
                phone: document.getElementById('new-user-phone').value
            };

            try {
                await api.users.create(data);
                App.showToast('Пользователь создан');
                this.loadUsers();
            } catch (error) {
                App.showToast(error.message, 'error');
            }
        });
    },

    resetPassword(id, name) {
        App.createModal('reset-password-modal', `Смена пароля: ${name}`, `
            <div class="form-group">
                <label>Новый пароль</label>
                <input type="password" id="reset-password" required>
            </div>
        `, async () => {
            const password = document.getElementById('reset-password').value;
            try {
                await api.users.resetPassword(id, password);
                App.showToast('Пароль изменён');
            } catch (error) {
                App.showToast(error.message, 'error');
            }
        });
    },

    getRoleName(role) {
        const roles = {
            admin: '👑 Админ',
            receiver: '📥 Приёмщик',
            dryer: '🔥 Сушильщик',
            seller: '💰 Продавец'
        };
        return roles[role] || role;
    }
};
