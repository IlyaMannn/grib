const Auth = {
    init() {
        const loginForm = document.getElementById('login-form');
        loginForm.addEventListener('submit', this.handleLogin.bind(this));

        const logoutBtn = document.getElementById('logout-btn');
        logoutBtn.addEventListener('click', this.logout.bind(this));

        // Check existing session
        const token = localStorage.getItem('token');
        if (token) {
            this.showApp();
        }
    },

    async handleLogin(e) {
        e.preventDefault();
        e.stopPropagation();

        const username = document.getElementById('username').value.trim();
        const password = document.getElementById('password').value;
        const errorEl = document.getElementById('login-error');
        const submitBtn = e.target.querySelector('button[type="submit"]');

        if (!username || !password) {
            errorEl.textContent = 'Введите логин и пароль';
            errorEl.classList.add('show');
            return;
        }

        submitBtn.disabled = true;
        submitBtn.textContent = 'Вход...';

        try {
            const data = await api.auth.login({ username, password });
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            errorEl.classList.remove('show');
            this.showApp();
        } catch (error) {
            errorEl.textContent = error.message || 'Неверный логин или пароль';
            errorEl.classList.add('show');
            document.getElementById('password').value = '';
            document.getElementById('password').focus();
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Войти';
        }
    },

    showApp() {
        document.getElementById('login-screen').classList.add('hidden');
        document.getElementById('main-app').classList.remove('hidden');

        const user = JSON.parse(localStorage.getItem('user'));
        document.getElementById('user-name').textContent = user.full_name;

        Navigation.init(user.role);
        App.init();
    },

    logout() {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.reload();
    },

    getUser() {
        return JSON.parse(localStorage.getItem('user'));
    }
};
