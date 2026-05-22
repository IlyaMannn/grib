const App = {
    init() {
        // Initialize toast container
        if (!document.getElementById('toast-container')) {
            const container = document.createElement('div');
            container.id = 'toast-container';
            container.className = 'toast-container';
            document.body.appendChild(container);
        }
    },

    showToast(message, type = 'success') {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        container.appendChild(toast);

        setTimeout(() => {
            toast.remove();
        }, 3000);
    },

    formatDate(date) {
        return new Date(date).toLocaleDateString('ru-RU');
    },

    formatNumber(num, decimals = 2) {
        return Number(num).toFixed(decimals);
    },

    formatCurrency(amount) {
        return new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB' }).format(amount);
    },

    getToday() {
        return new Date().toISOString().split('T')[0];
    },

    createModal(id, title, content, onConfirm) {
        const modal = document.createElement('div');
        modal.id = id;
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>${title}</h3>
                    <button class="modal-close" onclick="document.getElementById('${id}').remove()">×</button>
                </div>
                <div class="modal-body">
                    ${content}
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="document.getElementById('${id}').remove()">Отмена</button>
                    <button class="btn btn-primary" id="${id}-confirm">Подтвердить</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);
        modal.classList.add('show');

        document.getElementById(`${id}-confirm`).addEventListener('click', () => {
            onConfirm();
            modal.remove();
        });

        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    }
};

// Initialize auth on load
document.addEventListener('DOMContentLoaded', () => {
    Auth.init();
});
