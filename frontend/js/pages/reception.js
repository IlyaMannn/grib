const ReceptionPage = {
    suppliers: [],
    prices: [],
    todayReceptions: [],

    async render() {
        const container = document.getElementById('page-content');
        const today = App.getToday();
        const user = Auth.getUser();

        container.innerHTML = `
            <div class="page-header">
                <h2>📥 Приёмка гриба</h2>
            </div>

            <div class="tabs">
                <button class="tab-btn active" data-tab="new">Новая приёмка</button>
                <button class="tab-btn" data-tab="history">История сегодня</button>
            </div>

            <div class="tab-content active" id="tab-new">
                <div class="card">
                    <form id="reception-form">
                        <div class="form-row">
                            <div class="form-group">
                                <label>Дата</label>
                                <input type="date" id="rec-date" value="${today}" required>
                            </div>
                            <div class="form-group">
                                <label>Поставщик</label>
                                <select id="rec-supplier" required>
                                    <option value="">Выберите поставщика</option>
                                </select>
                                <button type="button" class="btn btn-small btn-secondary mt-20" onclick="ReceptionPage.showAddSupplier()">+ Новый</button>
                            </div>
                        </div>

                        <div class="form-row">
                            <div class="form-group">
                                <label>1 сорт, кг</label>
                                <input type="number" id="rec-grade1" step="0.01" min="0" value="0" required>
                                <small class="price-tag" id="price-1">Цена: --</small>
                            </div>
                            <div class="form-group">
                                <label>2 сорт, кг</label>
                                <input type="number" id="rec-grade2" step="0.01" min="0" value="0" required>
                                <small class="price-tag" id="price-2">Цена: --</small>
                            </div>
                            <div class="form-group">
                                <label>3 сорт, кг</label>
                                <input type="number" id="rec-grade3" step="0.01" min="0" value="0" required>
                                <small class="price-tag" id="price-3">Цена: --</small>
                            </div>
                        </div>

                        <div class="form-group">
                            <label>Примечание</label>
                            <textarea id="rec-notes" rows="2"></textarea>
                        </div>

                        <div class="form-actions">
                            <button type="submit" class="btn btn-success">✅ Записать приёмку</button>
                            <button type="button" class="btn btn-secondary" onclick="ReceptionPage.resetForm()">🔄 Сбросить</button>
                        </div>

                        <div id="total-preview" class="total-preview" style="margin-top: 20px; padding: 16px; background: var(--gray-light); border-radius: var(--radius); font-size: 18px; font-weight: 700;">
                            К оплате: 0 ₽
                        </div>
                    </form>
                </div>
            </div>

            <div class="tab-content" id="tab-history">
                <div class="card">
                    <div class="table-container" id="history-table">
                        <div class="loading">Загрузка...</div>
                    </div>
                </div>
            </div>
        `;

        this.loadSuppliers();
        this.loadPrices(today);
        this.loadHistory(today);
        this.setupEventListeners();
    },

    async loadSuppliers() {
        try {
            this.suppliers = await api.suppliers.getAll();
            const select = document.getElementById('rec-supplier');
            select.innerHTML = '<option value="">Выберите поставщика</option>' +
                this.suppliers.map(s => `<option value="${s.id}">${s.full_name} (${s.phone || 'нет телефона'})</option>`).join('');
        } catch (error) {
            App.showToast('Ошибка загрузки поставщиков', 'error');
        }
    },

    async loadPrices(date) {
        try {
            this.prices = await api.prices.get(date);
            this.prices.forEach(p => {
                const el = document.getElementById(`price-${p.grade}`);
                if (el) el.textContent = `Цена: ${App.formatNumber(p.price)} ₽/кг`;
            });
        } catch (error) {
            App.showToast('Цены на сегодня не установлены!', 'warning');
        }
    },

    async loadHistory(date) {
        try {
            const receptions = await api.receptions.get(date);
            this.todayReceptions = receptions;
            const container = document.getElementById('history-table');
            const user = Auth.getUser();

            if (receptions.length === 0) {
                container.innerHTML = '<div class="empty-state"><div class="icon">📭</div><p>Сегодня приёмок пока нет</p></div>';
                return;
            }

            container.innerHTML = `
                <table>
                    <thead>
                        <tr>
                            <th>Время</th>
                            <th>Поставщик</th>
                            <th>1 сорт</th>
                            <th>2 сорт</th>
                            <th>3 сорт</th>
                            <th>Сумма</th>
                            ${user.role === 'admin' ? '<th>Действия</th>' : ''}
                        </tr>
                    </thead>
                    <tbody>
                        ${receptions.map(r => `
                            <tr data-id="${r.id}">
                                <td>${new Date(r.created_at).toLocaleTimeString('ru-RU')}</td>
                                <td>${r.supplier_name || 'Неизвестно'}</td>
                                <td>${App.formatNumber(r.grade1_weight)}</td>
                                <td>${App.formatNumber(r.grade2_weight)}</td>
                                <td>${App.formatNumber(r.grade3_weight)}</td>
                                <td><strong>${App.formatNumber(r.total_amount)} ₽</strong></td>
                                ${user.role === 'admin' ? `
                                    <td>
                                        <button class="btn btn-small btn-secondary" onclick="ReceptionPage.editReception(${r.id})">✏️</button>
                                        <button class="btn btn-small btn-danger" onclick="ReceptionPage.deleteReception(${r.id})">🗑️</button>
                                    </td>
                                ` : ''}
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            `;
        } catch (error) {
            document.getElementById('history-table').innerHTML = '<p class="error">Ошибка загрузки истории</p>';
        }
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

        document.getElementById('reception-form').addEventListener('submit', this.handleSubmit.bind(this));

        ['rec-grade1', 'rec-grade2', 'rec-grade3'].forEach(id => {
            document.getElementById(id).addEventListener('input', this.calculateTotal.bind(this));
        });
    },

    calculateTotal() {
        const g1 = parseFloat(document.getElementById('rec-grade1').value) || 0;
        const g2 = parseFloat(document.getElementById('rec-grade2').value) || 0;
        const g3 = parseFloat(document.getElementById('rec-grade3').value) || 0;

        const p1 = this.prices.find(p => p.grade === 1)?.price || 0;
        const p2 = this.prices.find(p => p.grade === 2)?.price || 0;
        const p3 = this.prices.find(p => p.grade === 3)?.price || 0;

        const total = g1 * p1 + g2 * p2 + g3 * p3;
        document.getElementById('total-preview').textContent = `К оплате: ${App.formatNumber(total)} ₽`;
    },

    async handleSubmit(e) {
        e.preventDefault();

        const data = {
            date: document.getElementById('rec-date').value,
            supplier_id: document.getElementById('rec-supplier').value,
            grade1_weight: parseFloat(document.getElementById('rec-grade1').value) || 0,
            grade2_weight: parseFloat(document.getElementById('rec-grade2').value) || 0,
            grade3_weight: parseFloat(document.getElementById('rec-grade3').value) || 0,
            notes: document.getElementById('rec-notes').value
        };

        if (!data.supplier_id) {
            App.showToast('Выберите поставщика', 'error');
            return;
        }

        try {
            await api.receptions.create(data);
            App.showToast('Приёмка записана успешно!');
            this.resetForm();
            this.loadHistory(data.date);
            document.querySelector('[data-tab="history"]').click();
        } catch (error) {
            App.showToast(error.message, 'error');
        }
    },

    editReception(id) {
        const reception = this.todayReceptions.find(r => r.id === id);
        if (!reception) return;

        App.createModal('edit-reception-modal', 'Редактировать приёмку', `
            <div class="form-group">
                <label>Поставщик</label>
                <select id="edit-rec-supplier">
                    ${this.suppliers.map(s => `<option value="${s.id}" ${s.id == reception.supplier_id ? 'selected' : ''}>${s.full_name}</option>`).join('')}
                </select>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label>1 сорт, кг</label>
                    <input type="number" id="edit-rec-g1" step="0.01" value="${reception.grade1_weight}">
                </div>
                <div class="form-group">
                    <label>2 сорт, кг</label>
                    <input type="number" id="edit-rec-g2" step="0.01" value="${reception.grade2_weight}">
                </div>
                <div class="form-group">
                    <label>3 сорт, кг</label>
                    <input type="number" id="edit-rec-g3" step="0.01" value="${reception.grade3_weight}">
                </div>
            </div>
            <div class="form-group">
                <label>Примечание</label>
                <textarea id="edit-rec-notes" rows="2">${reception.notes || ''}</textarea>
            </div>
        `, async () => {
            const data = {
                supplier_id: document.getElementById('edit-rec-supplier').value,
                grade1_weight: parseFloat(document.getElementById('edit-rec-g1').value) || 0,
                grade2_weight: parseFloat(document.getElementById('edit-rec-g2').value) || 0,
                grade3_weight: parseFloat(document.getElementById('edit-rec-g3').value) || 0,
                notes: document.getElementById('edit-rec-notes').value
            };

            try {
                // Note: We need to add update endpoint to API
                await apiRequest(`/receptions/${id}`, { method: 'PUT', body: data });
                App.showToast('Приёмка обновлена');
                this.loadHistory(reception.date);
            } catch (error) {
                App.showToast(error.message, 'error');
            }
        });
    },

    deleteReception(id) {
        const reception = this.todayReceptions.find(r => r.id === id);
        if (!reception) return;

        App.createModal('delete-reception-modal', 'Удалить приёмку', `
            <p>Вы уверены, что хотите удалить приёмку от ${reception.supplier_name}?</p>
            <p><strong>${App.formatNumber(reception.grade1_weight + reception.grade2_weight + reception.grade3_weight)} кг на ${App.formatNumber(reception.total_amount)} ₽</strong></p>
        `, async () => {
            try {
                await apiRequest(`/receptions/${id}`, { method: 'DELETE' });
                App.showToast('Приёмка удалена');
                this.loadHistory(reception.date);
            } catch (error) {
                App.showToast(error.message, 'error');
            }
        });
    },

    resetForm() {
        document.getElementById('reception-form').reset();
        document.getElementById('rec-date').value = App.getToday();
        document.getElementById('total-preview').textContent = 'К оплате: 0 ₽';
    },

    showAddSupplier() {
        App.createModal('add-supplier-modal', 'Новый поставщик', `
            <div class="form-group">
                <label>ФИО</label>
                <input type="text" id="new-supplier-name" required>
            </div>
            <div class="form-group">
                <label>Телефон</label>
                <input type="tel" id="new-supplier-phone">
            </div>
            <div class="form-group">
                <label>Примечание</label>
                <textarea id="new-supplier-notes" rows="2"></textarea>
            </div>
        `, async () => {
            const data = {
                full_name: document.getElementById('new-supplier-name').value,
                phone: document.getElementById('new-supplier-phone').value,
                notes: document.getElementById('new-supplier-notes').value
            };

            try {
                await api.suppliers.create(data);
                App.showToast('Поставщик добавлен');
                this.loadSuppliers();
            } catch (error) {
                App.showToast(error.message, 'error');
            }
        });
    }
};
