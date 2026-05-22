const Navigation = {
    menuItems: {
        admin: [
            { id: 'dashboard', label: 'Главная', icon: '📊' },
            { id: 'reception', label: 'Приёмка', icon: '📥' },
            { id: 'cleaning', label: 'Очистка', icon: '🧹' },
            { id: 'cutting', label: 'Нарезка', icon: '🔪' },
            { id: 'dryer', label: 'Сушилка', icon: '🔥' },
            { id: 'warehouse', label: 'Склад', icon: '📦' },
            { id: 'sales', label: 'Продажи', icon: '💰' },
            { id: 'shifts', label: 'Смены', icon: '👥' },
            { id: 'expenses', label: 'Расходы', icon: '💸' },
            { id: 'reports', label: 'Отчёты', icon: '📈' },
            { id: 'admin', label: 'Настройки', icon: '⚙️' }
        ],
        receiver: [
            { id: 'reception', label: 'Приёмка', icon: '📥' },
            { id: 'cleaning', label: 'Очистка', icon: '🧹' },
            { id: 'cutting', label: 'Нарезка', icon: '🔪' }
        ],
        dryer: [
            { id: 'dryer', label: 'Сушилка', icon: '🔥' }
        ],
        seller: [
            { id: 'sales', label: 'Продажи', icon: '💰' },
            { id: 'warehouse', label: 'Склад', icon: '📦' }
        ]
    },

    init(role) {
        const menu = document.getElementById('nav-menu');
        const items = this.menuItems[role] || [];

        menu.innerHTML = items.map(item => `
            <li>
                <a href="#${item.id}" data-page="${item.id}">
                    <span class="icon">${item.icon}</span>
                    <span>${item.label}</span>
                </a>
            </li>
        `).join('');

        menu.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const page = link.dataset.page;
                this.navigateTo(page);
                this.closeSidebar();
            });
        });

        // Set current date
        const now = new Date();
        document.getElementById('current-date').textContent = 
            now.toLocaleDateString('ru-RU', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

        // Default page
        this.navigateTo(items[0]?.id || 'dashboard');
    },

    navigateTo(page) {
        // Update active state
        document.querySelectorAll('.nav-menu a').forEach(a => a.classList.remove('active'));
        document.querySelector(`[data-page="${page}"]`)?.classList.add('active');

        // Load page content
        const content = document.getElementById('page-content');
        content.innerHTML = '<div class="loading"><div class="spinner"></div>Загрузка...</div>';

        switch(page) {
            case 'dashboard': DashboardPage.render(); break;
            case 'reception': ReceptionPage.render(); break;
            case 'cleaning': CleaningPage.render(); break;
            case 'cutting': CuttingPage.render(); break;
            case 'dryer': DryerPage.render(); break;
            case 'warehouse': WarehousePage.render(); break;
            case 'sales': SalesPage.render(); break;
            case 'shifts': ShiftsPage.render(); break;
            case 'expenses': ExpensesPage.render(); break;
            case 'reports': ReportsPage.render(); break;
            case 'admin': AdminPage.render(); break;
            default: DashboardPage.render();
        }
    },

    closeSidebar() {
        document.getElementById('sidebar').classList.remove('open');
        document.getElementById('overlay').classList.remove('show');
    }
};

// Sidebar toggle
document.getElementById('menu-toggle').addEventListener('click', () => {
    document.getElementById('sidebar').classList.add('open');
    document.getElementById('overlay').classList.add('show');
});

document.getElementById('overlay').addEventListener('click', Navigation.closeSidebar);
