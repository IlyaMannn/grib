const DryerPage = {
    timerInterval: null,

    async render() {
        const container = document.getElementById('page-content');
        const today = App.getToday();

        container.innerHTML = `
            <div class="page-header">
                <h2>🔥 Сушильные камеры</h2>
            </div>

            <div class="tabs">
                <button class="tab-btn active" data-tab="load">Загрузка</button>
                <button class="tab-btn" data-tab="unload">Выгрузка</button>
                <button class="tab-btn" data-tab="status">Статус</button>
            </div>

            <div class="tab-content active" id="tab-load">
                <div class="card">
                    <div id="cutting-info" style="margin-bottom: 20px; padding: 16px; background: #fff3e0; border-radius: var(--radius); border-left: 4px solid var(--warning);">
                        <h4 style="color: var(--warning); margin-bottom: 8px;">🔪 Нарезанный гриб</h4>
                        <div id="cutting-data">Загрузка...</div>
                    </div>

                    <form id="dryer-load-form">
                        <div class="form-row">
                            <div class="form-group">
                                <label>Дата</label>
                                <input type="date" id="dryer-date" value="${today}" required>
                            </div>
                            <div class="form-group">
                                <label>Сушилка</label>
                                <select id="dryer-number" required>
                                    <option value="1">Сушилка 1</option>
                                    <option value="2">Сушилка 2</option>
                                </select>
                            </div>
                        </div>

                        <h4 style="margin: 16px 0;">Количество сеток по сортам</h4>
                        <div class="form-row">
                            <div class="form-group">
                                <label>1 сорт, сеток <span id="dryer-avail1" style="color: var(--gray); font-size: 12px;"></span></label>
                                <input type="number" id="dryer-g1-trays" min="0" value="0" required>
                            </div>
                            <div class="form-group">
                                <label>2 сорт, сеток <span id="dryer-avail2" style="color: var(--gray); font-size: 12px;"></span></label>
                                <input type="number" id="dryer-g2-trays" min="0" value="0" required>
                            </div>
                            <div class="form-group">
                                <label>3 сорт, сеток <span id="dryer-avail3" style="color: var(--gray); font-size: 12px;"></span></label>
                                <input type="number" id="dryer-g3-trays" min="0" value="0" required>
                            </div>
                            <div class="form-group">
                                <label>4 сорт, сеток <span id="dryer-avail4" style="color: var(--gray); font-size: 12px;"></span></label>
                                <input type="number" id="dryer-g4-trays" min="0" value="0" required>
                            </div>
                        </div>

                        <div id="dryer-total" style="margin: 16px 0; padding: 12px; background: var(--gray-light); border-radius: var(--radius);">
                            <p><strong>Всего сеток:</strong> <span id="total-trays">0</span></p>
                            <p><strong>Примерный вес (1.5 кг/сетку):</strong> <span id="est-weight">0</span> кг</p>
                            <p><strong>Реальный вес из нарезки:</strong> <span id="real-weight">0</span> кг</p>
                        </div>

                        <div id="dryer-validation-error" style="display: none; margin: 16px 0; padding: 12px; background: var(--danger); color: white; border-radius: var(--radius);"></div>

                        <div class="form-actions">
                            <button type="submit" class="btn btn-success">🚀 Запустить сушку</button>
                        </div>
                    </form>
                </div>
            </div>

            <div class="tab-content" id="tab-unload">
                <div class="card">
                    <div id="available-loads-info" style="margin-bottom: 20px; padding: 16px; background: #e8f5e9; border-radius: var(--radius); border-left: 4px solid var(--success);">
                        <h4 style="color: var(--success); margin-bottom: 8px;">✅ Доступные сушилки для выгрузки</h4>
                        <div id="available-loads">Загрузка...</div>
                    </div>

                    <form id="dryer-output-form">
                        <div class="form-row">
                            <div class="form-group">
                                <label>Дата</label>
                                <input type="date" id="output-date" value="${today}" required>
                            </div>
                            <div class="form-group">
                                <label>Сушилка</label>
                                <select id="output-dryer" required>
                                    <option value="">Выберите сушилку</option>
                                    <option value="1">Сушилка 1</option>
                                    <option value="2">Сушилка 2</option>
                                </select>
                            </div>
                        </div>

                        <h4 style="margin: 16px 0;">Вес сухого гриба, кг</h4>
                        <div class="form-row">
                            <div class="form-group">
                                <label>1 сорт</label>
                                <input type="number" id="output-g1" step="0.01" min="0" value="0" required>
                            </div>
                            <div class="form-group">
                                <label>2 сорт</label>
                                <input type="number" id="output-g2" step="0.01" min="0" value="0" required>
                            </div>
                            <div class="form-group">
                                <label>3 сорт</label>
                                <input type="number" id="output-g3" step="0.01" min="0" value="0" required>
                            </div>
                            <div class="form-group">
                                <label>4 сорт</label>
                                <input type="number" id="output-g4" step="0.01" min="0" value="0" required>
                            </div>
                        </div>

                        <div id="output-total" style="margin: 16px 0; padding: 12px; background: var(--gray-light); border-radius: var(--radius); font-weight: 700;">
                            Итого: 0 кг
                        </div>

                        <div class="form-actions">
                            <button type="submit" class="btn btn-success">✅ Записать выгрузку</button>
                        </div>
                    </form>
                </div>
            </div>

            <div class="tab-content" id="tab-status">
                <div class="card">
                    <h3 class="card-title">Текущие сушки</h3>
                    <div id="dryer-status">
                        <div class="loading">Загрузка...</div>
                    </div>
                </div>
            </div>
        `;

        this.loadCuttingData(today);
        this.loadAvailableLoads(today);
        this.loadStatus(today);
        this.setupEventListeners();
    },

    async loadCuttingData(date) {
        try {
            const response = await apiRequest(`/dryers/cutting-data/${date}`);

            const container = document.getElementById('cutting-data');
            container.innerHTML = `
                <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 12px;">
                    <div><strong>1 сорт:</strong> ${App.formatNumber(response.cut.grade1)} кг</div>
                    <div><strong>2 сорт:</strong> ${App.formatNumber(response.cut.grade2)} кг</div>
                    <div><strong>3 сорт:</strong> ${App.formatNumber(response.cut.grade3)} кг</div>
                    <div><strong>4 сорт:</strong> ${App.formatNumber(response.cut.grade4)} кг</div>
                </div>
                <div style="background: white; padding: 12px; border-radius: var(--radius-sm);">
                    <p><strong>Уже загружено в сушилки:</strong> ${App.formatNumber(response.loaded_weight.total)} кг (${response.loaded_trays.total} сеток)</p>
                    <p><strong>Доступно для загрузки:</strong> ${App.formatNumber(response.available.total)} кг</p>
                </div>
            `;

            // Update availability hints (convert kg to trays ~1.5kg each)
            const trayCap = 1.5;
            document.getElementById('dryer-avail1').textContent = `(~${Math.floor(response.available.grade1 / trayCap)} сеток)`;
            document.getElementById('dryer-avail2').textContent = `(~${Math.floor(response.available.grade2 / trayCap)} сеток)`;
            document.getElementById('dryer-avail3').textContent = `(~${Math.floor(response.available.grade3 / trayCap)} сеток)`;
            document.getElementById('dryer-avail4').textContent = `(~${Math.floor(response.available.grade4 / trayCap)} сеток)`;

        } catch (error) {
            document.getElementById('cutting-data').innerHTML = '<p style="color: var(--danger);">Нет данных о нарезке</p>';
        }
    },

    async loadAvailableLoads(date) {
        try {
            const loads = await apiRequest(`/dryers/available-loads/${date}`);
            const container = document.getElementById('available-loads');

            if (loads.length === 0) {
                container.innerHTML = '<p>Нет завершённых сушек для выгрузки</p>';
                return;
            }

            container.innerHTML = loads.map(load => `
                <div style="margin-bottom: 8px; padding: 8px; background: white; border-radius: var(--radius-sm);">
                    <strong>Сушилка ${load.dryer_number}</strong> — ${load.total_trays} сеток 
                    (1с:${load.grade1_trays} 2с:${load.grade2_trays} 3с:${load.grade3_trays} 4с:${load.grade4_trays})
                    <br><small>Начало: ${new Date(load.start_time).toLocaleString('ru-RU')}</small>
                </div>
            `).join('');

        } catch (error) {
            document.getElementById('available-loads').innerHTML = '<p style="color: var(--danger);">Ошибка загрузки</p>';
        }
    },

    setupEventListeners() {
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
                document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
                btn.classList.add('active');
                document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');

                if (btn.dataset.tab === 'status') {
                    this.loadStatus(document.getElementById('dryer-date').value);
                }
            });
        });

        document.getElementById('dryer-load-form').addEventListener('submit', this.handleLoad.bind(this));
        document.getElementById('dryer-output-form').addEventListener('submit', this.handleOutput.bind(this));

        ['dryer-g1-trays', 'dryer-g2-trays', 'dryer-g3-trays', 'dryer-g4-trays'].forEach(id => {
            document.getElementById(id).addEventListener('input', this.calculateTrays.bind(this));
        });

        ['output-g1', 'output-g2', 'output-g3', 'output-g4'].forEach(id => {
            document.getElementById(id).addEventListener('input', this.calculateOutput.bind(this));
        });

        document.getElementById('dryer-date').addEventListener('change', (e) => {
            this.loadCuttingData(e.target.value);
            this.loadStatus(e.target.value);
        });

        document.getElementById('output-date').addEventListener('change', (e) => {
            this.loadAvailableLoads(e.target.value);
        });
    },

    calculateTrays() {
        const t1 = parseInt(document.getElementById('dryer-g1-trays').value) || 0;
        const t2 = parseInt(document.getElementById('dryer-g2-trays').value) || 0;
        const t3 = parseInt(document.getElementById('dryer-g3-trays').value) || 0;
        const t4 = parseInt(document.getElementById('dryer-g4-trays').value) || 0;
        const total = t1 + t2 + t3 + t4;
        const estWeight = total * 1.5;

        document.getElementById('total-trays').textContent = total;
        document.getElementById('est-weight').textContent = App.formatNumber(estWeight);

        // Calculate real weight from cutting data
        // This is approximate based on cutting proportions
        document.getElementById('real-weight').textContent = App.formatNumber(estWeight);

        // Validation
        const errorEl = document.getElementById('dryer-validation-error');
        if (total > 150) { // 6 racks * 25 trays
            errorEl.textContent = '⚠️ Максимум 150 сеток (6 каталок × 25 сеток)';
            errorEl.style.display = 'block';
        } else if (total <= 0) {
            errorEl.textContent = '⚠️ Загрузите хотя бы одну сетку';
            errorEl.style.display = 'block';
        } else {
            errorEl.style.display = 'none';
        }
    },

    calculateOutput() {
        const g1 = parseFloat(document.getElementById('output-g1').value) || 0;
        const g2 = parseFloat(document.getElementById('output-g2').value) || 0;
        const g3 = parseFloat(document.getElementById('output-g3').value) || 0;
        const g4 = parseFloat(document.getElementById('output-g4').value) || 0;
        document.getElementById('output-total').textContent = `Итого: ${App.formatNumber(g1 + g2 + g3 + g4)} кг`;
    },

    async handleLoad(e) {
        e.preventDefault();

        const data = {
            date: document.getElementById('dryer-date').value,
            dryer_number: parseInt(document.getElementById('dryer-number').value),
            grade1_trays: parseInt(document.getElementById('dryer-g1-trays').value) || 0,
            grade2_trays: parseInt(document.getElementById('dryer-g2-trays').value) || 0,
            grade3_trays: parseInt(document.getElementById('dryer-g3-trays').value) || 0,
            grade4_trays: parseInt(document.getElementById('dryer-g4-trays').value) || 0
        };

        const total = data.grade1_trays + data.grade2_trays + data.grade3_trays + data.grade4_trays;
        if (total <= 0 || total > 150) {
            App.showToast('Проверьте количество сеток', 'error');
            return;
        }

        try {
            await api.dryers.createLoad(data);
            App.showToast('Сушилка загружена и запущена!');
            this.loadStatus(data.date);
            this.loadCuttingData(data.date);
            document.querySelector('[data-tab="status"]').click();
        } catch (error) {
            App.showToast(error.message, 'error');
        }
    },

    async handleOutput(e) {
        e.preventDefault();
        const data = {
            date: document.getElementById('output-date').value,
            dryer_number: parseInt(document.getElementById('output-dryer').value),
            grade1_weight: parseFloat(document.getElementById('output-g1').value) || 0,
            grade2_weight: parseFloat(document.getElementById('output-g2').value) || 0,
            grade3_weight: parseFloat(document.getElementById('output-g3').value) || 0,
            grade4_weight: parseFloat(document.getElementById('output-g4').value) || 0
        };

        const total = data.grade1_weight + data.grade2_weight + data.grade3_weight + data.grade4_weight;
        if (total <= 0) {
            App.showToast('Введите хотя бы один вес', 'error');
            return;
        }

        try {
            await api.dryers.createOutput(data);
            App.showToast('Выгрузка записана, пакеты созданы!');
            this.resetOutputForm();
            this.loadAvailableLoads(data.date);
        } catch (error) {
            App.showToast(error.message, 'error');
        }
    },

    async loadStatus(date) {
        try {
            const loads = await api.dryers.getLoads(date);
            const container = document.getElementById('dryer-status');

            if (loads.length === 0) {
                container.innerHTML = '<div class="empty-state"><div class="icon">🔥</div><p>Нет активных сушек</p></div>';
                return;
            }

            container.innerHTML = loads.map(load => {
                const startTime = new Date(load.start_time);
                const endTime = new Date(startTime.getTime() + 12 * 60 * 60 * 1000); // 12 hours
                const now = new Date();
                const remaining = Math.max(0, endTime - now);
                const hours = Math.floor(remaining / (1000 * 60 * 60));
                const minutes = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));
                const isCompleted = load.status === 'completed';

                return `
                <div style="margin-bottom: 16px; padding: 16px; border: 2px solid ${isCompleted ? 'var(--success)' : 'var(--warning)'}; border-radius: var(--radius); background: ${isCompleted ? '#f0f9f0' : '#fffbf0'};">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                        <h4>🔥 Сушилка ${load.dryer_number}</h4>
                        <span class="status-badge status-${load.status}">${isCompleted ? '✅ Завершено' : '⏳ Сушится'}</span>
                    </div>

                    <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; margin-bottom: 12px;">
                        <div><strong>Сеток:</strong> ${load.total_trays} шт</div>
                        <div><strong>Примерный вес:</strong> ${App.formatNumber(load.total_trays * 1.5)} кг</div>
                    </div>

                    <p style="margin-bottom: 8px;">
                        <span class="grade-badge grade-1">1с</span> ${load.grade1_trays} 
                        <span class="grade-badge grade-2">2с</span> ${load.grade2_trays} 
                        <span class="grade-badge grade-3">3с</span> ${load.grade3_trays} 
                        <span class="grade-badge grade-4">4с</span> ${load.grade4_trays}
                    </p>

                    <p><strong>Начало:</strong> ${startTime.toLocaleString('ru-RU')}</p>

                    ${!isCompleted ? `
                        <div style="margin: 12px 0; padding: 12px; background: var(--warning); color: var(--dark); border-radius: var(--radius); text-align: center; font-size: 20px; font-weight: 700;">
                            ⏰ Осталось: ${hours}ч ${minutes}м
                        </div>
                        <p><small>Примерное окончание: ${endTime.toLocaleString('ru-RU')}</small></p>
                        <button class="btn btn-success" onclick="DryerPage.completeLoad(${load.id})">✅ Завершить сушку досрочно</button>
                    ` : `
                        <p><strong>Окончание:</strong> ${new Date(load.end_time).toLocaleString('ru-RU')}</p>
                    `}
                </div>
            `}).join('');

            // Start timer updates
            if (this.timerInterval) clearInterval(this.timerInterval);
            this.timerInterval = setInterval(() => this.loadStatus(date), 60000); // Update every minute

        } catch (error) {
            document.getElementById('dryer-status').innerHTML = '<p class="error">Ошибка загрузки</p>';
        }
    },

    async completeLoad(id) {
        try {
            await api.dryers.completeLoad(id);
            App.showToast('Сушка завершена!');
            this.loadStatus(App.getToday());
            this.loadAvailableLoads(App.getToday());
        } catch (error) {
            App.showToast(error.message, 'error');
        }
    },

    resetOutputForm() {
        document.getElementById('dryer-output-form').reset();
        document.getElementById('output-date').value = App.getToday();
        this.calculateOutput();
    }
};
