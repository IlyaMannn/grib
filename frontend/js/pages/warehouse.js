const WarehousePage = {
    async render() {
        const container = document.getElementById('page-content');

        container.innerHTML = `
            <div class="page-header">
                <h2>📦 Склад и холодильник</h2>
            </div>

            <div class="tabs">
                <button class="tab-btn active" data-tab="warehouse">Склад (сухой)</button>
                <button class="tab-btn" data-tab="cold">Холодильник</button>
            </div>

            <div class="tab-content active" id="tab-warehouse">
                <div class="card">
                    <h3 class="card-title">📦 Остатки на складе</h3>
                    <div id="warehouse-summary" style="margin-bottom: 20px;"></div>
                    <div id="warehouse-content">
                        <div class="loading">Загрузка...</div>
                    </div>
                </div>
            </div>

            <div class="tab-content" id="tab-cold">
                <div class="card">
                    <h3 class="card-title">❄️ Холодильник</h3>
                    <div id="cold-content">
                        <div class="loading">Загрузка...</div>
                    </div>
                </div>
            </div>
        `;

        this.loadWarehouse();
        this.loadCold();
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

    async loadWarehouse() {
        try {
            const data = await api.warehouse.get();
            const container = document.getElementById('warehouse-content');
            const summary = document.getElementById('warehouse-summary');

            if (!data.packages || data.packages.length === 0) {
                container.innerHTML = '<div class="empty-state"><div class="icon">📭</div><p>Склад пуст</p></div>';
                summary.innerHTML = '';
                return;
            }

            // Summary by grade
            summary.innerHTML = `
                <div class="stats-grid">
                    ${data.by_grade.map(g => `
                        <div class="stat-card">
                            <div class="stat-icon">📦</div>
                            <div class="stat-value">${App.formatNumber(g.total_weight)}</div>
                            <div class="stat-label">${g.grade} сорт (${g.package_count} пак.)</div>
                        </div>
                    `).join('')}
                </div>
                <div style="margin-top: 12px; padding: 12px; background: var(--primary); color: white; border-radius: var(--radius); text-align: center; font-weight: 700;">
                    Общий остаток: ${App.formatNumber(data.total.total_weight)} кг (${data.total.total_packages} пакетов)
                </div>
            `;

            // Sort packages by date (oldest first for FIFO)
            const sortedPackages = [...data.packages].sort((a, b) => {
                // Sort by date ascending, then by remaining weight ascending, then by package number descending
                if (a.date !== b.date) return a.date.localeCompare(b.date);
                if (a.remaining_weight !== b.remaining_weight) return a.remaining_weight - b.remaining_weight;
                return b.package_number.localeCompare(a.package_number);
            });

            container.innerHTML = `
                <div class="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Номер пакета</th>
                                <th>Дата сушки</th>
                                <th>Сорт</th>
                                <th>Начальный вес</th>
                                <th>Остаток</th>
                                <th>Статус</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${sortedPackages.map(p => `
                                <tr style="${p.remaining_weight < 0.1 ? 'opacity: 0.5;' : ''}">
                                    <td><code style="background: var(--gray-light); padding: 4px 8px; border-radius: 4px; font-size: 12px;">${p.package_number}</code></td>
                                    <td>${App.formatDate(p.date)}</td>
                                    <td><span class="grade-badge grade-${p.grade}">${p.grade} сорт</span></td>
                                    <td>${App.formatNumber(p.initial_weight)} кг</td>
                                    <td><strong style="color: ${p.remaining_weight < 0.1 ? 'var(--gray)' : 'var(--primary)'};">${App.formatNumber(p.remaining_weight)} кг</strong></td>
                                    <td><span class="status-badge ${p.remaining_weight < 0.1 ? 'status-closed' : 'status-open'}">${p.remaining_weight < 0.1 ? 'Пуст' : 'В наличии'}</span></td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            `;
        } catch (error) {
            document.getElementById('warehouse-content').innerHTML = `<p class="error">Ошибка загрузки: ${error.message}</p>`;
            document.getElementById('warehouse-summary').innerHTML = '';
        }
    },

    async loadCold() {
        try {
            const cold = await api.warehouse.getCold();
            const container = document.getElementById('cold-content');

            container.innerHTML = `
                <div class="stats-grid">
                    <div class="stat-card">
                        <div class="stat-icon">🍄</div>
                        <div class="stat-value">${App.formatNumber(cold.grade1_weight)}</div>
                        <div class="stat-label">1 сорт</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-icon">🍄</div>
                        <div class="stat-value">${App.formatNumber(cold.grade2_weight)}</div>
                        <div class="stat-label">2 сорт</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-icon">🍄</div>
                        <div class="stat-value">${App.formatNumber(cold.grade3_weight)}</div>
                        <div class="stat-label">3 сорт</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-icon">🦶</div>
                        <div class="stat-value">${App.formatNumber(cold.grade4_weight)}</div>
                        <div class="stat-label">4 сорт (ножки)</div>
                    </div>
                </div>
                <div style="margin-top: 20px; padding: 16px; background: var(--primary-light); color: white; border-radius: var(--radius); text-align: center;">
                    <h3>Общий вес в холодильнике: ${App.formatNumber(cold.total_weight)} кг</h3>
                </div>
                <div style="margin-top: 16px; padding: 12px; background: var(--gray-light); border-radius: var(--radius);">
                    <p style="font-size: 14px; color: var(--gray);">
                        <strong>💡 Справка:</strong> Гриб в холодильнике доступен для нарезки. 
                        После нарезки он отправляется в сушилку.
                    </p>
                </div>
            `;
        } catch (error) {
            document.getElementById('cold-content').innerHTML = `<p class="error">Ошибка загрузки: ${error.message}</p>`;
        }
    }
};
