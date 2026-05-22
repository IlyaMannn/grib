const CuttingPage = {
    coldStorageData: null,

    async render() {
        const container = document.getElementById('page-content');
        const today = App.getToday();

        container.innerHTML = `
            <div class="page-header">
                <h2>🔪 Нарезка гриба</h2>
            </div>

            <div class="tabs">
                <button class="tab-btn active" data-tab="new">Новая нарезка</button>
                <button class="tab-btn" data-tab="history">История</button>
            </div>

            <div class="tab-content active" id="tab-new">
                <div class="card">
                    <div id="cold-storage-info" style="margin-bottom: 20px; padding: 16px; background: #e3f2fd; border-radius: var(--radius); border-left: 4px solid var(--info);">
                        <h4 style="color: var(--info); margin-bottom: 8px;">❄️ Гриб в холодильнике</h4>
                        <div id="cold-storage-data">Загрузка...</div>
                    </div>

                    <form id="cutting-form">
                        <div class="form-group">
                            <label>Дата</label>
                            <input type="date" id="cut-date" value="${today}" required>
                        </div>

                        <div class="form-row">
                            <div class="form-group">
                                <label>1 сорт, кг <span id="cut-avail1" style="color: var(--gray); font-size: 12px;"></span></label>
                                <input type="number" id="cut-grade1" step="0.01" min="0" value="0" required>
                            </div>
                            <div class="form-group">
                                <label>2 сорт, кг <span id="cut-avail2" style="color: var(--gray); font-size: 12px;"></span></label>
                                <input type="number" id="cut-grade2" step="0.01" min="0" value="0" required>
                            </div>
                            <div class="form-group">
                                <label>3 сорт, кг <span id="cut-avail3" style="color: var(--gray); font-size: 12px;"></span></label>
                                <input type="number" id="cut-grade3" step="0.01" min="0" value="0" required>
                            </div>
                            <div class="form-group">
                                <label>4 сорт, кг <span id="cut-avail4" style="color: var(--gray); font-size: 12px;"></span></label>
                                <input type="number" id="cut-grade4" step="0.01" min="0" value="0" required>
                            </div>
                        </div>

                        <div id="cutting-total" style="margin: 16px 0; padding: 12px; background: var(--gray-light); border-radius: var(--radius); font-weight: 700;">
                            Итого: 0 кг
                        </div>

                        <div id="cut-validation-error" style="display: none; margin: 16px 0; padding: 12px; background: var(--danger); color: white; border-radius: var(--radius);"></div>

                        <div class="form-actions">
                            <button type="submit" class="btn btn-success">✅ Записать нарезку</button>
                            <button type="button" class="btn btn-secondary" onclick="CuttingPage.resetForm()">🔄 Сбросить</button>
                        </div>
                    </form>
                </div>
            </div>

            <div class="tab-content" id="tab-history">
                <div class="card">
                    <div class="table-container" id="cutting-history">
                        <div class="loading">Загрузка...</div>
                    </div>
                </div>
            </div>
        `;

        this.loadColdStorageData(today);
        this.loadHistory(today);
        this.setupEventListeners();
    },

    async loadColdStorageData(date) {
        try {
            const response = await apiRequest(`/cuttings/cold-storage/${date}`);
            this.coldStorageData = response;

            const container = document.getElementById('cold-storage-data');
            container.innerHTML = `
                <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 12px;">
                    <div><strong>1 сорт:</strong> ${App.formatNumber(response.in_cold.grade1)} кг</div>
                    <div><strong>2 сорт:</strong> ${App.formatNumber(response.in_cold.grade2)} кг</div>
                    <div><strong>3 сорт:</strong> ${App.formatNumber(response.in_cold.grade3)} кг</div>
                    <div><strong>4 сорт:</strong> ${App.formatNumber(response.in_cold.grade4)} кг</div>
                </div>
                <div style="background: white; padding: 12px; border-radius: var(--radius-sm);">
                    <p><strong>Доступно для нарезки:</strong></p>
                    <p>1: ${App.formatNumber(response.available.grade1)} кг | 
                       2: ${App.formatNumber(response.available.grade2)} кг | 
                       3: ${App.formatNumber(response.available.grade3)} кг | 
                       4: ${App.formatNumber(response.available.grade4)} кг</p>
                    <p style="color: var(--danger);"><strong>Уже нарезано:</strong> ${App.formatNumber(response.already_cut.grade1 + response.already_cut.grade2 + response.already_cut.grade3 + response.already_cut.grade4)} кг</p>
                </div>
            `;

            // Update availability hints
            document.getElementById('cut-avail1').textContent = `(доступно: ${App.formatNumber(response.available.grade1)} кг)`;
            document.getElementById('cut-avail2').textContent = `(доступно: ${App.formatNumber(response.available.grade2)} кг)`;
            document.getElementById('cut-avail3').textContent = `(доступно: ${App.formatNumber(response.available.grade3)} кг)`;
            document.getElementById('cut-avail4').textContent = `(доступно: ${App.formatNumber(response.available.grade4)} кг)`;

        } catch (error) {
            document.getElementById('cold-storage-data').innerHTML = '<p style="color: var(--danger);">Нет данных о холодильнике</p>';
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

        document.getElementById('cutting-form').addEventListener('submit', this.handleSubmit.bind(this));

        document.getElementById('cut-date').addEventListener('change', (e) => {
            this.loadColdStorageData(e.target.value);
            this.loadHistory(e.target.value);
        });

        ['cut-grade1', 'cut-grade2', 'cut-grade3', 'cut-grade4'].forEach(id => {
            document.getElementById(id).addEventListener('input', this.calculateTotal.bind(this));
        });
    },

    calculateTotal() {
        const g1 = parseFloat(document.getElementById('cut-grade1').value) || 0;
        const g2 = parseFloat(document.getElementById('cut-grade2').value) || 0;
        const g3 = parseFloat(document.getElementById('cut-grade3').value) || 0;
        const g4 = parseFloat(document.getElementById('cut-grade4').value) || 0;
        const total = g1 + g2 + g3 + g4;

        document.getElementById('cutting-total').textContent = `Итого: ${App.formatNumber(total)} кг`;

        // Validation
        const errorEl = document.getElementById('cut-validation-error');
        let errors = [];

        if (this.coldStorageData) {
            if (g1 > this.coldStorageData.available.grade1 + 0.01) {
                errors.push(`1 сорт: превышает доступное (${App.formatNumber(this.coldStorageData.available.grade1)} кг)`);
            }
            if (g2 > this.coldStorageData.available.grade2 + 0.01) {
                errors.push(`2 сорт: превышает доступное (${App.formatNumber(this.coldStorageData.available.grade2)} кг)`);
            }
            if (g3 > this.coldStorageData.available.grade3 + 0.01) {
                errors.push(`3 сорт: превышает доступное (${App.formatNumber(this.coldStorageData.available.grade3)} кг)`);
            }
            if (g4 > this.coldStorageData.available.grade4 + 0.01) {
                errors.push(`4 сорт: превышает доступное (${App.formatNumber(this.coldStorageData.available.grade4)} кг)`);
            }
        }

        if (errors.length > 0) {
            errorEl.innerHTML = errors.map(e => `• ${e}`).join('<br>');
            errorEl.style.display = 'block';
        } else {
            errorEl.style.display = 'none';
        }
    },

    async handleSubmit(e) {
        e.preventDefault();

        const errorEl = document.getElementById('cut-validation-error');
        if (errorEl.style.display === 'block') {
            App.showToast('Исправьте ошибки перед сохранением', 'error');
            return;
        }

        const data = {
            date: document.getElementById('cut-date').value,
            grade1_weight: parseFloat(document.getElementById('cut-grade1').value) || 0,
            grade2_weight: parseFloat(document.getElementById('cut-grade2').value) || 0,
            grade3_weight: parseFloat(document.getElementById('cut-grade3').value) || 0,
            grade4_weight: parseFloat(document.getElementById('cut-grade4').value) || 0
        };

        const total = data.grade1_weight + data.grade2_weight + data.grade3_weight + data.grade4_weight;
        if (total <= 0) {
            App.showToast('Введите хотя бы один вес', 'error');
            return;
        }

        try {
            await api.cuttings.create(data);
            App.showToast('Нарезка записана!');
            this.resetForm();
            this.loadHistory(data.date);
            this.loadColdStorageData(data.date);
        } catch (error) {
            App.showToast(error.message, 'error');
        }
    },

    async loadHistory(date) {
        try {
            const cuttings = await api.cuttings.get(date);
            const container = document.getElementById('cutting-history');

            if (cuttings.length === 0) {
                container.innerHTML = '<div class="empty-state"><div class="icon">📭</div><p>Нет данных</p></div>';
                return;
            }

            container.innerHTML = `
                <table>
                    <thead>
                        <tr>
                            <th>Время</th>
                            <th>1 сорт</th>
                            <th>2 сорт</th>
                            <th>3 сорт</th>
                            <th>4 сорт</th>
                            <th>Итого</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${cuttings.map(c => `
                            <tr>
                                <td>${new Date(c.created_at).toLocaleTimeString('ru-RU')}</td>
                                <td>${App.formatNumber(c.grade1_weight)}</td>
                                <td>${App.formatNumber(c.grade2_weight)}</td>
                                <td>${App.formatNumber(c.grade3_weight)}</td>
                                <td>${App.formatNumber(c.grade4_weight)}</td>
                                <td><strong>${App.formatNumber(c.total_weight)}</strong></td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            `;
        } catch (error) {
            document.getElementById('cutting-history').innerHTML = '<p class="error">Ошибка загрузки</p>';
        }
    },

    resetForm() {
        document.getElementById('cutting-form').reset();
        document.getElementById('cut-date').value = App.getToday();
        this.calculateTotal();
        document.getElementById('cut-validation-error').style.display = 'none';
    }
};
