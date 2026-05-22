const DashboardPage = {
    async render() {
        const container = document.getElementById('page-content');
        const today = App.getToday();

        try {
            const [dailyReport, warehouse, cold] = await Promise.all([
                api.reports.daily(today),
                api.reports.warehouse(),
                api.warehouse.getCold()
            ]);

            container.innerHTML = `
                <div class="page-header">
                    <h2>📊 Главная панель</h2>
                    <span class="date-badge">${App.formatDate(today)}</span>
                </div>

                <div class="stats-grid">
                    <div class="stat-card">
                        <div class="stat-icon">📥</div>
                        <div class="stat-value">${App.formatNumber(dailyReport.reception.grade1 + dailyReport.reception.grade2 + dailyReport.reception.grade3)}</div>
                        <div class="stat-label">Кг принято</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-icon">🔥</div>
                        <div class="stat-value">${App.formatNumber(dailyReport.dryer.total)}</div>
                        <div class="stat-label">Кг высушено</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-icon">💰</div>
                        <div class="stat-value">${App.formatNumber(dailyReport.sales.revenue)}</div>
                        <div class="stat-label">Продажи, ₽</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-icon">💸</div>
                        <div class="stat-value">${App.formatNumber(dailyReport.expenses)}</div>
                        <div class="stat-label">Расходы, ₽</div>
                    </div>
                </div>

                <div class="card">
                    <div class="card-header">
                        <h3 class="card-title">❄️ Холодильник (гриб для нарезки)</h3>
                    </div>
                    <div class="stats-grid" style="margin-bottom: 0;">
                        <div class="stat-card" style="background: #e3f2fd;">
                            <div class="stat-value">${App.formatNumber(cold.grade1_weight)}</div>
                            <div class="stat-label">1 сорт, кг</div>
                        </div>
                        <div class="stat-card" style="background: #e3f2fd;">
                            <div class="stat-value">${App.formatNumber(cold.grade2_weight)}</div>
                            <div class="stat-label">2 сорт, кг</div>
                        </div>
                        <div class="stat-card" style="background: #e3f2fd;">
                            <div class="stat-value">${App.formatNumber(cold.grade3_weight)}</div>
                            <div class="stat-label">3 сорт, кг</div>
                        </div>
                        <div class="stat-card" style="background: #e3f2fd;">
                            <div class="stat-value">${App.formatNumber(cold.grade4_weight)}</div>
                            <div class="stat-label">4 сорт, кг</div>
                        </div>
                    </div>
                    <div style="margin-top: 12px; padding: 12px; background: var(--info); color: white; border-radius: var(--radius); text-align: center; font-weight: 700;">
                        Всего в холодильнике: ${App.formatNumber(cold.total_weight)} кг
                    </div>
                </div>

                <div class="card">
                    <div class="card-header">
                        <h3 class="card-title">📦 Склад (сухой гриб)</h3>
                    </div>
                    <div class="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Сорт</th>
                                    <th>Пакетов</th>
                                    <th>Вес, кг</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${warehouse.by_grade.map(g => `
                                    <tr>
                                        <td><span class="grade-badge grade-${g.grade}">${g.grade} сорт</span></td>
                                        <td>${g.package_count}</td>
                                        <td><strong>${App.formatNumber(g.total_weight)}</strong></td>
                                    </tr>
                                `).join('')}
                                <tr style="background: var(--gray-light); font-weight: 700;">
                                    <td>ИТОГО</td>
                                    <td>${warehouse.total.total_packages}</td>
                                    <td>${App.formatNumber(warehouse.total.total_weight)}</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>

                <div class="card">
                    <div class="card-header">
                        <h3 class="card-title">⚡ Быстрые действия</h3>
                    </div>
                    <div class="form-actions">
                        <button class="btn btn-success" onclick="Navigation.navigateTo('reception')">📥 Приёмка</button>
                        <button class="btn btn-warning" onclick="Navigation.navigateTo('sales')">💰 Продажа</button>
                        <button class="btn btn-primary" onclick="Navigation.navigateTo('reports')">📊 Отчёты</button>
                    </div>
                </div>
            `;
        } catch (error) {
            container.innerHTML = `
                <div class="error-state">
                    <p>Ошибка загрузки данных: ${error.message}</p>
                    <button class="btn btn-primary" onclick="DashboardPage.render()">Повторить</button>
                </div>
            `;
        }
    }
};
