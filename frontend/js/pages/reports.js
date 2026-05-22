const ReportsPage = {
    async render() {
        const container = document.getElementById('page-content');
        const today = App.getToday();

        container.innerHTML = `
            <div class="page-header">
                <h2>📈 Отчёты и аналитика</h2>
            </div>

            <div class="tabs">
                <button class="tab-btn active" data-tab="daily">Сводка за день</button>
                <button class="tab-btn" data-tab="period">За период</button>
                <button class="tab-btn" data-tab="cost">Себестоимость</button>
                <button class="tab-btn" data-tab="warehouse">Склад</button>
                <button class="tab-btn" data-tab="suppliers">Поставщики</button>
                <button class="tab-btn" data-tab="buyers">Покупатели</button>
            </div>

            <div class="tab-content active" id="tab-daily">
                <div class="card">
                    <div class="date-picker">
                        <input type="date" id="report-daily-date" value="${today}">
                        <button class="btn btn-primary btn-small" onclick="ReportsPage.loadDaily()">Сформировать</button>
                    </div>
                    <div id="daily-report-content">
                        <div class="empty-state"><div class="icon">📊</div><p>Выберите дату для формирования отчёта</p></div>
                    </div>
                </div>
            </div>

            <div class="tab-content" id="tab-period">
                <div class="card">
                    <div class="date-picker">
                        <input type="date" id="report-period-start" value="${today}">
                        <span>—</span>
                        <input type="date" id="report-period-end" value="${today}">
                        <button class="btn btn-primary btn-small" onclick="ReportsPage.loadPeriod()">Сформировать</button>
                    </div>
                    <div id="period-report-content">
                        <div class="empty-state"><div class="icon">📊</div><p>Выберите период</p></div>
                    </div>
                </div>
            </div>

            <div class="tab-content" id="tab-cost">
                <div class="card">
                    <div class="date-picker">
                        <input type="date" id="report-cost-date" value="${today}">
                        <button class="btn btn-primary btn-small" onclick="ReportsPage.loadCost()">Рассчитать</button>
                    </div>
                    <div id="cost-report-content">
                        <div class="empty-state"><div class="icon">💰</div><p>Выберите дату для расчёта себестоимости</p></div>
                    </div>
                </div>
            </div>

            <div class="tab-content" id="tab-warehouse">
                <div class="card">
                    <div id="warehouse-report-content">
                        <div class="loading">Загрузка...</div>
                    </div>
                </div>
            </div>

            <div class="tab-content" id="tab-suppliers">
                <div class="card">
                    <div id="suppliers-report-content">
                        <div class="loading">Загрузка...</div>
                    </div>
                </div>
            </div>

            <div class="tab-content" id="tab-buyers">
                <div class="card">
                    <div id="buyers-report-content">
                        <div class="loading">Загрузка...</div>
                    </div>
                </div>
            </div>
        `;

        this.loadWarehouseReport();
        this.loadSuppliersReport();
        this.loadBuyersReport();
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
    },

    async loadDaily() {
        const date = document.getElementById('report-daily-date').value;
        const container = document.getElementById('daily-report-content');

        container.innerHTML = '<div class="loading">Формирование отчёта...</div>';

        try {
            const report = await api.reports.daily(date);

            container.innerHTML = `
                <div style="margin-top: 20px;">
                    <h3 style="margin-bottom: 16px; color: var(--primary);">📥 Приёмка и закупки</h3>
                    <div class="stats-grid">
                        <div class="stat-card">
                            <div class="stat-value">${App.formatNumber(report.reception.grade1)}</div>
                            <div class="stat-label">1 сорт, кг</div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-value">${App.formatNumber(report.reception.grade2)}</div>
                            <div class="stat-label">2 сорт, кг</div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-value">${App.formatNumber(report.reception.grade3)}</div>
                            <div class="stat-label">3 сорт, кг</div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-value">${App.formatNumber(report.reception.total_cost)}</div>
                            <div class="stat-label">Затраты на закупку, ₽</div>
                        </div>
                    </div>

                    <h3 style="margin: 24px 0 16px; color: var(--primary);">🔥 Производство (сушка)</h3>
                    <div class="stats-grid">
                        <div class="stat-card">
                            <div class="stat-value">${App.formatNumber(report.dryer.total)}</div>
                            <div class="stat-label">Высушено, кг</div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-value">${App.formatNumber(report.dryer.grade1)}</div>
                            <div class="stat-label">1 сорт</div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-value">${App.formatNumber(report.dryer.grade2)}</div>
                            <div class="stat-label">2 сорт</div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-value">${App.formatNumber(report.dryer.grade3)}</div>
                            <div class="stat-label">3 сорт</div>
                        </div>
                    </div>

                    ${report.dryer.total > 0 ? `
                    <div style="margin: 16px 0; padding: 16px; background: var(--gray-light); border-radius: var(--radius);">
                        <p><strong>📉 % выхода сушки:</strong> ${report.reception.grade1 + report.reception.grade2 + report.reception.grade3 > 0 ? 
                            App.formatNumber(report.dryer.total / (report.reception.grade1 + report.reception.grade2 + report.reception.grade3) * 100) : 0}% 
                            (норма: 7-10%)</p>
                    </div>
                    ` : ''}

                    <h3 style="margin: 24px 0 16px; color: var(--primary);">💰 Продажи и финансовый результат</h3>
                    <div class="stats-grid">
                        <div class="stat-card">
                            <div class="stat-value">${App.formatNumber(report.sales.revenue)}</div>
                            <div class="stat-label">Выручка, ₽</div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-value">${App.formatNumber(report.sales.wholesale)}</div>
                            <div class="stat-label">Опт, ₽</div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-value">${App.formatNumber(report.sales.retail)}</div>
                            <div class="stat-label">Розница, ₽</div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-value">${App.formatNumber(report.expenses)}</div>
                            <div class="stat-label">Расходы, ₽</div>
                        </div>
                    </div>

                    <div style="margin-top: 24px; padding: 20px; background: ${report.profit >= 0 ? 'var(--success)' : 'var(--danger)'}; color: white; border-radius: var(--radius); text-align: center;">
                        <h3>${report.profit >= 0 ? '📈 Прибыль' : '📉 Убыток'} за день: ${App.formatNumber(report.profit)} ₽</h3>
                        ${report.sales.revenue > 0 ? `<p>Рентабельность: ${App.formatNumber(report.profit / report.sales.revenue * 100)}%</p>` : ''}
                    </div>
                </div>
            `;
        } catch (error) {
            container.innerHTML = `<p class="error">Ошибка: ${error.message}</p>`;
        }
    },

    async loadPeriod() {
        const start = document.getElementById('report-period-start').value;
        const end = document.getElementById('report-period-end').value;
        const container = document.getElementById('period-report-content');

        container.innerHTML = '<div class="loading">Формирование отчёта...</div>';

        try {
            const report = await api.reports.period(start, end);

            // Calculate totals
            const totalReception = report.receptions.reduce((sum, r) => sum + r.cost, 0);
            const totalSales = report.sales.reduce((sum, s) => sum + s.revenue, 0);
            const totalWholesale = report.sales.reduce((sum, s) => sum + s.wholesale, 0);
            const totalRetail = report.sales.reduce((sum, s) => sum + s.retail, 0);

            container.innerHTML = `
                <div style="margin-top: 20px;">
                    <div style="margin-bottom: 20px; padding: 16px; background: var(--primary); color: white; border-radius: var(--radius); text-align: center;">
                        <h3>Период: ${App.formatDate(start)} — ${App.formatDate(end)}</h3>
                        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-top: 12px;">
                            <div>
                                <div style="font-size: 24px; font-weight: 700;">${App.formatNumber(totalReception)} ₽</div>
                                <div style="font-size: 14px; opacity: 0.9;">Закупки</div>
                            </div>
                            <div>
                                <div style="font-size: 24px; font-weight: 700;">${App.formatNumber(totalSales)} ₽</div>
                                <div style="font-size: 14px; opacity: 0.9;">Продажи</div>
                            </div>
                            <div>
                                <div style="font-size: 24px; font-weight: 700;">${App.formatNumber(totalSales - totalReception)} ₽</div>
                                <div style="font-size: 14px; opacity: 0.9;">Валовая прибыль</div>
                            </div>
                        </div>
                    </div>

                    <h3 style="margin: 24px 0 16px;">📥 Приёмка по дням</h3>
                    <div class="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Дата</th>
                                    <th>1 сорт</th>
                                    <th>2 сорт</th>
                                    <th>3 сорт</th>
                                    <th>Сумма закупки</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${report.receptions.map(r => `
                                    <tr>
                                        <td>${App.formatDate(r.date)}</td>
                                        <td>${App.formatNumber(r.g1)} кг</td>
                                        <td>${App.formatNumber(r.g2)} кг</td>
                                        <td>${App.formatNumber(r.g3)} кг</td>
                                        <td><strong>${App.formatNumber(r.cost)} ₽</strong></td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>

                    <h3 style="margin: 24px 0 16px;">💰 Продажи по дням</h3>
                    <div class="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Дата</th>
                                    <th>Опт</th>
                                    <th>Розница</th>
                                    <th>Итого</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${report.sales.map(s => `
                                    <tr>
                                        <td>${App.formatDate(s.date)}</td>
                                        <td>${App.formatNumber(s.wholesale)} ₽</td>
                                        <td>${App.formatNumber(s.retail)} ₽</td>
                                        <td><strong>${App.formatNumber(s.revenue)} ₽</strong></td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>

                    <h3 style="margin: 24px 0 16px;">💸 Расходы по типам</h3>
                    <div class="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Дата</th>
                                    <th>Тип</th>
                                    <th>Сумма</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${report.expenses.map(e => `
                                    <tr>
                                        <td>${App.formatDate(e.date)}</td>
                                        <td>${this.getExpenseTypeName(e.type)}</td>
                                        <td><strong>${App.formatNumber(e.amount)} ₽</strong></td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            `;
        } catch (error) {
            container.innerHTML = `<p class="error">Ошибка: ${error.message}</p>`;
        }
    },

    async loadCost() {
        const date = document.getElementById('report-cost-date').value;
        const container = document.getElementById('cost-report-content');

        container.innerHTML = '<div class="loading">Расчёт...</div>';

        try {
            const report = await api.reports.cost(date);

            if (report.message) {
                container.innerHTML = `<div class="empty-state"><div class="icon">📭</div><p>${report.message}</p></div>`;
                return;
            }

            container.innerHTML = `
                <div style="margin-top: 20px;">
                    <div class="stats-grid">
                        <div class="stat-card">
                            <div class="stat-value">${App.formatNumber(report.dry_output)}</div>
                            <div class="stat-label">Высушено, кг</div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-value">${App.formatNumber(report.daily_expenses)}</div>
                            <div class="stat-label">ЗП за день, ₽</div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-value">${App.formatNumber(report.monthly_share)}</div>
                            <div class="stat-label">Доля месячных расходов, ₽</div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-value">${App.formatNumber(report.total_cost)}</div>
                            <div class="stat-label">Общие затраты, ₽</div>
                        </div>
                    </div>

                    <div style="margin-top: 24px; padding: 24px; background: var(--primary); color: white; border-radius: var(--radius); text-align: center;">
                        <h2>💰 Себестоимость 1 кг сухого гриба: ${App.formatNumber(report.cost_per_kg)} ₽</h2>
                        <p style="margin-top: 8px; opacity: 0.9;">Производственных дней в месяце: ${report.production_days}</p>
                    </div>

                    <div style="margin-top: 16px; padding: 16px; background: var(--gray-light); border-radius: var(--radius);">
                        <h4 style="margin-bottom: 12px;">📊 Расчёт себестоимости:</h4>
                        <p>1. <strong>Зарплата за день:</strong> ${App.formatNumber(report.daily_expenses)} ₽</p>
                        <p>2. <strong>Месячные расходы (дрова, свет, вода):</strong> ${App.formatNumber(report.monthly_share)} ₽</p>
                        <p>3. <strong>Всего затрат:</strong> ${App.formatNumber(report.total_cost)} ₽</p>
                        <p>4. <strong>Высушено:</strong> ${App.formatNumber(report.dry_output)} кг</p>
                        <p>5. <strong>Себестоимость 1 кг:</strong> ${App.formatNumber(report.total_cost)} / ${App.formatNumber(report.dry_output)} = <strong>${App.formatNumber(report.cost_per_kg)} ₽</strong></p>
                    </div>
                </div>
            `;
        } catch (error) {
            container.innerHTML = `<p class="error">Ошибка: ${error.message}</p>`;
        }
    },

    async loadWarehouseReport() {
        try {
            const report = await api.reports.warehouse();
            const container = document.getElementById('warehouse-report-content');

            container.innerHTML = `
                <h3 class="card-title">📦 Остатки на складе</h3>
                <div class="stats-grid">
                    ${report.by_grade.map(g => `
                        <div class="stat-card">
                            <div class="stat-icon">📦</div>
                            <div class="stat-value">${App.formatNumber(g.total_weight)}</div>
                            <div class="stat-label">${g.grade} сорт (${g.package_count} пак.)</div>
                        </div>
                    `).join('')}
                </div>
                <div style="margin-top: 20px; padding: 16px; background: var(--accent); color: var(--dark); border-radius: var(--radius); text-align: center; font-weight: 700;">
                    Общий остаток: ${App.formatNumber(report.total.total_weight)} кг (${report.total.total_packages} пакетов)
                </div>
            `;
        } catch (error) {
            document.getElementById('warehouse-report-content').innerHTML = '<p class="error">Ошибка загрузки</p>';
        }
    },

    async loadSuppliersReport() {
        try {
            const suppliers = await api.suppliers.getAll();
            const container = document.getElementById('suppliers-report-content');

            let html = '<div class="table-container"><table><thead><tr><th>Поставщик</th><th>Телефон</th><th>Всего привёз, кг</th><th>На сумму, ₽</th><th>Последняя поставка</th></tr></thead><tbody>';

            for (const s of suppliers) {
                const history = await api.suppliers.getHistory(s.id);
                const totalKg = history.reduce((sum, h) => sum + h.grade1_weight + h.grade2_weight + h.grade3_weight, 0);
                const totalAmount = history.reduce((sum, h) => sum + h.total_amount, 0);
                const lastDelivery = history.length > 0 ? new Date(history[0].date).toLocaleDateString('ru-RU') : 'Нет';

                html += `<tr>
                    <td><strong>${s.full_name}</strong></td>
                    <td>${s.phone || '-'}</td>
                    <td>${App.formatNumber(totalKg)} кг</td>
                    <td><strong>${App.formatNumber(totalAmount)} ₽</strong></td>
                    <td>${lastDelivery}</td>
                </tr>`;
            }

            html += '</tbody></table></div>';
            container.innerHTML = html;
        } catch (error) {
            document.getElementById('suppliers-report-content').innerHTML = '<p class="error">Ошибка загрузки</p>';
        }
    },

    async loadBuyersReport() {
        try {
            const sales = await api.sales.get({ start_date: '2024-01-01', end_date: App.getToday() });
            const container = document.getElementById('buyers-report-content');

            // Group by buyer
            const buyers = {};
            sales.forEach(s => {
                const key = s.buyer_name + (s.sale_type === 'wholesale' ? '_opt' : '_roz');
                if (!buyers[key]) {
                    buyers[key] = {
                        name: s.buyer_name,
                        type: s.sale_type,
                        phone: s.buyer_phone,
                        totalKg: 0,
                        totalAmount: 0,
                        count: 0
                    };
                }
                buyers[key].totalKg += s.weight;
                buyers[key].totalAmount += s.total_amount;
                buyers[key].count++;
            });

            const buyersList = Object.values(buyers).sort((a, b) => b.totalAmount - a.totalAmount);

            container.innerHTML = `
                <div class="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Покупатель</th>
                                <th>Тип</th>
                                <th>Телефон</th>
                                <th>Сделок</th>
                                <th>Всего кг</th>
                                <th>На сумму</th>
                                <th>Средняя цена</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${buyersList.map(b => `
                                <tr>
                                    <td><strong>${b.name}</strong></td>
                                    <td><span class="status-badge ${b.type === 'wholesale' ? 'status-completed' : 'status-open'}">${b.type === 'wholesale' ? 'Опт' : 'Розница'}</span></td>
                                    <td>${b.phone || '-'}</td>
                                    <td>${b.count}</td>
                                    <td>${App.formatNumber(b.totalKg)} кг</td>
                                    <td><strong>${App.formatNumber(b.totalAmount)} ₽</strong></td>
                                    <td>${App.formatNumber(b.totalAmount / b.totalKg)} ₽/кг</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            `;
        } catch (error) {
            document.getElementById('buyers-report-content').innerHTML = '<p class="error">Ошибка загрузки</p>';
        }
    },

    getExpenseTypeName(type) {
        const types = {
            salary: '💰 Зарплата',
            firewood: '🪵 Дрова',
            electricity: '⚡ Электроэнергия',
            water: '💧 Вода',
            other: '📋 Прочее'
        };
        return types[type] || type;
    }
};
