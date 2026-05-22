const CleaningPage = {
    receptionData: null,

    async render() {
        const container = document.getElementById('page-content');
        const today = App.getToday();

        container.innerHTML = `
            <div class="page-header">
                <h2>🧹 Очистка гриба</h2>
            </div>

            <div class="tabs">
                <button class="tab-btn active" data-tab="new">Новая очистка</button>
                <button class="tab-btn" data-tab="history">История</button>
            </div>

            <div class="tab-content active" id="tab-new">
                <div class="card">
                    <div id="reception-info" style="margin-bottom: 20px; padding: 16px; background: #e8f5e9; border-radius: var(--radius); border-left: 4px solid var(--success);">
                        <h4 style="color: var(--success); margin-bottom: 8px;">📥 Данные приёмки</h4>
                        <div id="reception-data">Загрузка...</div>
                    </div>

                    <form id="cleaning-form">
                        <div class="form-group">
                            <label>Дата</label>
                            <input type="date" id="clean-date" value="${today}" required>
                        </div>

                        <h4 style="margin: 20px 0 12px; color: var(--primary);">Вес ДО очистки (из приёмки)</h4>
                        <div class="form-row">
                            <div class="form-group">
                                <label>1 сорт, кг <span id="avail-before1" style="color: var(--gray); font-size: 12px;"></span></label>
                                <input type="number" id="clean-before1" step="0.01" min="0" value="0" required>
                            </div>
                            <div class="form-group">
                                <label>2 сорт, кг <span id="avail-before2" style="color: var(--gray); font-size: 12px;"></span></label>
                                <input type="number" id="clean-before2" step="0.01" min="0" value="0" required>
                            </div>
                            <div class="form-group">
                                <label>3 сорт, кг <span id="avail-before3" style="color: var(--gray); font-size: 12px;"></span></label>
                                <input type="number" id="clean-before3" step="0.01" min="0" value="0" required>
                            </div>
                        </div>

                        <h4 style="margin: 20px 0 12px; color: var(--success);">Вес ПОСЛЕ очистки</h4>
                        <div class="form-row">
                            <div class="form-group">
                                <label>1 сорт, кг</label>
                                <input type="number" id="clean-after1" step="0.01" min="0" value="0" required>
                            </div>
                            <div class="form-group">
                                <label>2 сорт, кг</label>
                                <input type="number" id="clean-after2" step="0.01" min="0" value="0" required>
                            </div>
                            <div class="form-group">
                                <label>3 сорт, кг</label>
                                <input type="number" id="clean-after3" step="0.01" min="0" value="0" required>
                            </div>
                        </div>

                        <h4 style="margin: 20px 0 12px; color: var(--danger);">Отходы и ножки</h4>
                        <div class="form-row">
                            <div class="form-group">
                                <label>Мусор (отходы), кг</label>
                                <input type="number" id="clean-waste" step="0.01" min="0" value="0" required>
                                <small style="color: var(--danger);">Только грязь, мусор, повреждения</small>
                            </div>
                            <div class="form-group">
                                <label>4 сорт (ножки), кг</label>
                                <input type="number" id="clean-grade4" step="0.01" min="0" value="0" required>
                                <small style="color: var(--info);">Полноценный сорт для продажи</small>
                            </div>
                        </div>

                        <div id="cleaning-stats" style="margin: 20px 0; padding: 16px; background: var(--gray-light); border-radius: var(--radius);">
                            <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px;">
                                <div>
                                    <p><strong>Выход чистого (1-3 сорт):</strong> <span id="clean-output-123">0</span> кг</p>
                                    <p><strong>4 сорт (ножки):</strong> <span id="clean-output-4">0</span> кг</p>
                                    <p><strong>Общий выход:</strong> <span id="clean-output-total">0</span> кг</p>
                                </div>
                                <div>
                                    <p><strong>Мусор:</strong> <span id="clean-waste-amount">0</span> кг</p>
                                    <p style="color: var(--danger);"><strong>% мусора:</strong> <span id="clean-waste-percent">0</span>%</p>
                                    <p style="color: var(--success);"><strong>% выхода:</strong> <span id="clean-output-percent">0</span>%</p>
                                </div>
                            </div>
                        </div>

                        <div id="validation-error" style="display: none; margin: 16px 0; padding: 12px; background: var(--danger); color: white; border-radius: var(--radius);"></div>

                        <div class="form-actions">
                            <button type="submit" class="btn btn-success">✅ Записать очистку</button>
                            <button type="button" class="btn btn-secondary" onclick="CleaningPage.resetForm()">🔄 Сбросить</button>
                        </div>
                    </form>
                </div>
            </div>

            <div class="tab-content" id="tab-history">
                <div class="card">
                    <div class="table-container" id="cleaning-history">
                        <div class="loading">Загрузка...</div>
                    </div>
                </div>
            </div>
        `;

        this.loadReceptionData(today);
        this.loadHistory(today);
        this.setupEventListeners();
    },

    async loadReceptionData(date) {
        try {
            const response = await apiRequest(`/cleanings/reception-data/${date}`);
            this.receptionData = response;

            const container = document.getElementById('reception-data');
            container.innerHTML = `
                <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 12px;">
                    <div><strong>1 сорт:</strong> ${App.formatNumber(response.reception.grade1)} кг</div>
                    <div><strong>2 сорт:</strong> ${App.formatNumber(response.reception.grade2)} кг</div>
                    <div><strong>3 сорт:</strong> ${App.formatNumber(response.reception.grade3)} кг</div>
                </div>
                <div style="background: white; padding: 12px; border-radius: var(--radius-sm);">
                    <p><strong>Доступно для очистки:</strong></p>
                    <p>1 сорт: ${App.formatNumber(response.available.grade1)} кг | 
                       2 сорт: ${App.formatNumber(response.available.grade2)} кг | 
                       3 сорт: ${App.formatNumber(response.available.grade3)} кг</p>
                    <p style="color: var(--danger);"><strong>Уже очищено:</strong> ${App.formatNumber(response.already_cleaned.grade1 + response.already_cleaned.grade2 + response.already_cleaned.grade3)} кг</p>
                </div>
            `;

            // Update availability hints
            document.getElementById('avail-before1').textContent = `(доступно: ${App.formatNumber(response.available.grade1)} кг)`;
            document.getElementById('avail-before2').textContent = `(доступно: ${App.formatNumber(response.available.grade2)} кг)`;
            document.getElementById('avail-before3').textContent = `(доступно: ${App.formatNumber(response.available.grade3)} кг)`;

        } catch (error) {
            document.getElementById('reception-data').innerHTML = '<p style="color: var(--danger);">Нет данных приёмки на эту дату</p>';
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

        document.getElementById('cleaning-form').addEventListener('submit', this.handleSubmit.bind(this));

        // Date change - reload reception data
        document.getElementById('clean-date').addEventListener('change', (e) => {
            this.loadReceptionData(e.target.value);
            this.loadHistory(e.target.value);
        });

        // Real-time calculation
        ['clean-before1', 'clean-before2', 'clean-before3', 'clean-after1', 'clean-after2', 'clean-after3', 'clean-waste', 'clean-grade4'].forEach(id => {
            document.getElementById(id).addEventListener('input', this.calculateStats.bind(this));
        });
    },

    calculateStats() {
        const before1 = parseFloat(document.getElementById('clean-before1').value) || 0;
        const before2 = parseFloat(document.getElementById('clean-before2').value) || 0;
        const before3 = parseFloat(document.getElementById('clean-before3').value) || 0;
        const beforeTotal = before1 + before2 + before3;

        const after1 = parseFloat(document.getElementById('clean-after1').value) || 0;
        const after2 = parseFloat(document.getElementById('clean-after2').value) || 0;
        const after3 = parseFloat(document.getElementById('clean-after3').value) || 0;
        const afterTotal = after1 + after2 + after3;

        const waste = parseFloat(document.getElementById('clean-waste').value) || 0;
        const grade4 = parseFloat(document.getElementById('clean-grade4').value) || 0;

        const totalOutput = afterTotal + grade4;
        const wastePercent = beforeTotal > 0 ? (waste / beforeTotal * 100) : 0;
        const outputPercent = beforeTotal > 0 ? (totalOutput / beforeTotal * 100) : 0;

        document.getElementById('clean-output-123').textContent = App.formatNumber(afterTotal);
        document.getElementById('clean-output-4').textContent = App.formatNumber(grade4);
        document.getElementById('clean-output-total').textContent = App.formatNumber(totalOutput);
        document.getElementById('clean-waste-amount').textContent = App.formatNumber(waste);
        document.getElementById('clean-waste-percent').textContent = App.formatNumber(wastePercent);
        document.getElementById('clean-output-percent').textContent = App.formatNumber(outputPercent);

        // Validation
        const errorEl = document.getElementById('validation-error');
        let errors = [];

        if (after1 > before1) errors.push('1 сорт: после очистки больше, чем до');
        if (after2 > before2) errors.push('2 сорт: после очистки больше, чем до');
        if (after3 > before3) errors.push('3 сорт: после очистки больше, чем до');

        const balance = beforeTotal - (afterTotal + grade4 + waste);
        if (Math.abs(balance) > 0.1) {
            errors.push(`Несходится баланс: разница ${App.formatNumber(balance)} кг`);
        }

        // Check against available
        if (this.receptionData) {
            const alreadyCleaned1 = this.receptionData.already_cleaned.grade1;
            const alreadyCleaned2 = this.receptionData.already_cleaned.grade2;
            const alreadyCleaned3 = this.receptionData.already_cleaned.grade3;

            if (before1 > this.receptionData.reception.grade1 - alreadyCleaned1 + 0.01) {
                errors.push(`1 сорт: превышает доступное (${App.formatNumber(this.receptionData.available.grade1)} кг)`);
            }
            if (before2 > this.receptionData.reception.grade2 - alreadyCleaned2 + 0.01) {
                errors.push(`2 сорт: превышает доступное (${App.formatNumber(this.receptionData.available.grade2)} кг)`);
            }
            if (before3 > this.receptionData.reception.grade3 - alreadyCleaned3 + 0.01) {
                errors.push(`3 сорт: превышает доступное (${App.formatNumber(this.receptionData.available.grade3)} кг)`);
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

        const data = {
            date: document.getElementById('clean-date').value,
            grade1_before: parseFloat(document.getElementById('clean-before1').value) || 0,
            grade2_before: parseFloat(document.getElementById('clean-before2').value) || 0,
            grade3_before: parseFloat(document.getElementById('clean-before3').value) || 0,
            grade1_after: parseFloat(document.getElementById('clean-after1').value) || 0,
            grade2_after: parseFloat(document.getElementById('clean-after2').value) || 0,
            grade3_after: parseFloat(document.getElementById('clean-after3').value) || 0,
            grade4_weight: parseFloat(document.getElementById('clean-grade4').value) || 0,
            waste_weight: parseFloat(document.getElementById('clean-waste').value) || 0
        };

        // Client-side validation
        const errorEl = document.getElementById('validation-error');
        if (errorEl.style.display === 'block') {
            App.showToast('Исправьте ошибки перед сохранением', 'error');
            return;
        }

        try {
            const result = await api.cleanings.create(data);
            App.showToast(`Очистка записана! Мусор: ${result.waste_percent}%`);
            this.resetForm();
            this.loadHistory(data.date);
            this.loadReceptionData(data.date);
        } catch (error) {
            App.showToast(error.message, 'error');
        }
    },

    async loadHistory(date) {
        try {
            const cleanings = await api.cleanings.get(date);
            const container = document.getElementById('cleaning-history');

            if (cleanings.length === 0) {
                container.innerHTML = '<div class="empty-state"><div class="icon">📭</div><p>Нет данных</p></div>';
                return;
            }

            container.innerHTML = `
                <table>
                    <thead>
                        <tr>
                            <th>Время</th>
                            <th>До→После 1с</th>
                            <th>До→После 2с</th>
                            <th>До→После 3с</th>
                            <th>4 сорт</th>
                            <th>Мусор</th>
                            <th>% мусора</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${cleanings.map(c => {
                            const totalBefore = c.grade1_before + c.grade2_before + c.grade3_before;
                            const wastePercent = totalBefore > 0 ? (c.waste_weight / totalBefore * 100).toFixed(1) : 0;
                            return `
                            <tr>
                                <td>${new Date(c.created_at).toLocaleTimeString('ru-RU')}</td>
                                <td>${App.formatNumber(c.grade1_before)}→${App.formatNumber(c.grade1_after)}</td>
                                <td>${App.formatNumber(c.grade2_before)}→${App.formatNumber(c.grade2_after)}</td>
                                <td>${App.formatNumber(c.grade3_before)}→${App.formatNumber(c.grade3_after)}</td>
                                <td>${App.formatNumber(c.grade4_weight)}</td>
                                <td style="color: var(--danger);">${App.formatNumber(c.waste_weight)}</td>
                                <td style="color: var(--danger);"><strong>${wastePercent}%</strong></td>
                            </tr>
                        `}).join('')}
                    </tbody>
                </table>
            `;
        } catch (error) {
            document.getElementById('cleaning-history').innerHTML = '<p class="error">Ошибка загрузки</p>';
        }
    },

    resetForm() {
        document.getElementById('cleaning-form').reset();
        document.getElementById('clean-date').value = App.getToday();
        this.calculateStats();
        document.getElementById('validation-error').style.display = 'none';
    }
};
