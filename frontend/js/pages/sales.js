const SalesPage = {
    async render() {
        const container = document.getElementById('page-content');
        const today = App.getToday();

        container.innerHTML = `
            <div class="page-header">
                <h2>💰 Продажи</h2>
            </div>

            <div class="tabs">
                <button class="tab-btn active" data-tab="new">Новая продажа</button>
                <button class="tab-btn" data-tab="history">История</button>
            </div>

            <div class="tab-content active" id="tab-new">
                <div class="card">
                    <form id="sale-form">
                        <div class="form-row">
                            <div class="form-group">
                                <label>Дата</label>
                                <input type="date" id="sale-date" value="${today}" required>
                            </div>
                            <div class="form-group">
                                <label>Тип продажи</label>
                                <select id="sale-type" required>
                                    <option value="wholesale">Опт</option>
                                    <option value="retail">Розница</option>
                                </select>
                            </div>
                        </div>

                        <div class="form-row">
                            <div class="form-group">
                                <label>Покупатель / ФИО</label>
                                <input type="text" id="sale-buyer" required placeholder="Название или ФИО">
                            </div>
                            <div class="form-group">
                                <label>Телефон</label>
                                <input type="tel" id="sale-phone" placeholder="+7...">
                            </div>
                        </div>

                        <div class="form-row">
                            <div class="form-group">
                                <label>Сорт</label>
                                <select id="sale-grade" required>
                                    <option value="1">1 сорт</option>
                                    <option value="2">2 сорт</option>
                                    <option value="3">3 сорт</option>
                                    <option value="4">4 сорт (ножки)</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label>Вес, кг</label>
                                <input type="number" id="sale-weight" step="0.01" min="0.1" required>
                            </div>
                            <div class="form-group">
                                <label>Цена за кг, ₽</label>
                                <input type="number" id="sale-price" step="0.01" min="0" required>
                            </div>
                        </div>

                        <div class="form-group">
                            <label>Примечание</label>
                            <textarea id="sale-notes" rows="2"></textarea>
                        </div>

                        <div id="sale-total" style="margin: 16px 0; padding: 16px; background: var(--gray-light); border-radius: var(--radius); font-size: 20px; font-weight: 700;">
                            Сумма: 0 ₽
                        </div>

                        <div class="form-actions">
                            <button type="submit" class="btn btn-success">💰 Продать</button>
                            <button type="button" class="btn btn-secondary" onclick="SalesPage.resetForm()">🔄 Сбросить</button>
                        </div>
                    </form>
                </div>
            </div>

            <div class="tab-content" id="tab-history">
                <div class="card">
                    <div class="date-picker">
                        <input type="date" id="sale-filter-date" value="${today}">
                        <button class="btn btn-primary btn-small" onclick="SalesPage.loadHistory()">Показать</button>
                    </div>
                    <div class="table-container" id="sales-history">
                        <div class="loading">Загрузка...</div>
                    </div>
                </div>
            </div>
        `;

        this.loadHistory(today);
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

        document.getElementById('sale-form').addEventListener('submit', this.handleSubmit.bind(this));

        ['sale-weight', 'sale-price'].forEach(id => {
            document.getElementById(id).addEventListener('input', this.calculateTotal.bind(this));
        });
    },

    calculateTotal() {
        const weight = parseFloat(document.getElementById('sale-weight').value) || 0;
        const price = parseFloat(document.getElementById('sale-price').value) || 0;
        document.getElementById('sale-total').textContent = `Сумма: ${App.formatNumber(weight * price)} ₽`;
    },

    async handleSubmit(e) {
        e.preventDefault();

        const data = {
            date: document.getElementById('sale-date').value,
            sale_type: document.getElementById('sale-type').value,
            buyer_name: document.getElementById('sale-buyer').value,
            buyer_phone: document.getElementById('sale-phone').value,
            grade: parseInt(document.getElementById('sale-grade').value),
            weight: parseFloat(document.getElementById('sale-weight').value),
            price_per_kg: parseFloat(document.getElementById('sale-price').value),
            notes: document.getElementById('sale-notes').value
        };

        try {
            await api.sales.create(data);
            App.showToast('Продажа записана!');
            this.resetForm();
            this.loadHistory(data.date);
        } catch (error) {
            App.showToast(error.message, 'error');
        }
    },

    async loadHistory(date) {
        const filterDate = date || document.getElementById('sale-filter-date')?.value || App.getToday();

        try {
            const sales = await api.sales.get({ date: filterDate });
            const container = document.getElementById('sales-history');

            if (sales.length === 0) {
                container.innerHTML = '<div class="empty-state"><div class="icon">📭</div><p>Нет продаж</p></div>';
                return;
            }

            const totalRevenue = sales.reduce((sum, s) => sum + s.total_amount, 0);

            container.innerHTML = `
                <div style="margin-bottom: 16px; padding: 12px; background: var(--primary-light); color: white; border-radius: var(--radius); text-align: center;">
                    <strong>Итого за день: ${App.formatNumber(totalRevenue)} ₽</strong>
                </div>
                <table>
                    <thead>
                        <tr>
                            <th>Время</th>
                            <th>Тип</th>
                            <th>Покупатель</th>
                            <th>Сорт</th>
                            <th>Вес</th>
                            <th>Цена</th>
                            <th>Сумма</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${sales.map(s => `
                            <tr>
                                <td>${new Date(s.created_at).toLocaleTimeString('ru-RU')}</td>
                                <td><span class="status-badge ${s.sale_type === 'wholesale' ? 'status-completed' : 'status-open'}">${s.sale_type === 'wholesale' ? 'Опт' : 'Розница'}</span></td>
                                <td>${s.buyer_name}</td>
                                <td><span class="grade-badge grade-${s.grade}">${s.grade} сорт</span></td>
                                <td>${App.formatNumber(s.weight)}</td>
                                <td>${App.formatNumber(s.price_per_kg)} ₽</td>
                                <td><strong>${App.formatNumber(s.total_amount)} ₽</strong></td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            `;
        } catch (error) {
            document.getElementById('sales-history').innerHTML = '<p class="error">Ошибка загрузки</p>';
        }
    },

    resetForm() {
        document.getElementById('sale-form').reset();
        document.getElementById('sale-date').value = App.getToday();
        this.calculateTotal();
    }
};
