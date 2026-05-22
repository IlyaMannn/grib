const API_BASE = '/api';

async function apiRequest(endpoint, options = {}) {
    const token = localStorage.getItem('token');

    const config = {
        headers: {
            'Content-Type': 'application/json',
            ...(token && { 'Authorization': `Bearer ${token}` })
        },
        ...options
    };

    if (config.body && typeof config.body === 'object') {
        config.body = JSON.stringify(config.body);
    }

    try {
        const response = await fetch(`${API_BASE}${endpoint}`, config);

        if (response.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.reload();
            return;
        }

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Ошибка сервера');
        }

        return data;
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
}

const api = {
    auth: {
        login: (credentials) => apiRequest('/auth/login', { method: 'POST', body: credentials })
    },

    users: {
        getAll: () => apiRequest('/users'),
        create: (user) => apiRequest('/users', { method: 'POST', body: user }),
        update: (id, user) => apiRequest(`/users/${id}`, { method: 'PUT', body: user }),
        resetPassword: (id, password) => apiRequest(`/users/${id}/reset-password`, { method: 'POST', body: { new_password: password } })
    },

    suppliers: {
        getAll: () => apiRequest('/suppliers'),
        create: (supplier) => apiRequest('/suppliers', { method: 'POST', body: supplier }),
        update: (id, supplier) => apiRequest(`/suppliers/${id}`, { method: 'PUT', body: supplier }),
        getHistory: (id) => apiRequest(`/suppliers/${id}/history`)
    },

    prices: {
        get: (date) => apiRequest(`/prices?date=${date}`),
        set: (price) => apiRequest('/prices', { method: 'POST', body: price })
    },

    receptions: {
        get: (date) => apiRequest(`/receptions?date=${date}`),
        create: (data) => apiRequest('/receptions', { method: 'POST', body: data })
    },

    cleanings: {
        get: (date) => apiRequest(`/cleanings?date=${date}`),
        create: (data) => apiRequest('/cleanings', { method: 'POST', body: data })
    },

    cuttings: {
        get: (date) => apiRequest(`/cuttings?date=${date}`),
        create: (data) => apiRequest('/cuttings', { method: 'POST', body: data })
    },

    dryers: {
        getLoads: (date) => apiRequest(`/dryers/loads?date=${date}`),
        createLoad: (data) => apiRequest('/dryers/loads', { method: 'POST', body: data }),
        completeLoad: (id) => apiRequest(`/dryers/loads/${id}/complete`, { method: 'POST' }),
        getOutputs: (date) => apiRequest(`/dryers/outputs?date=${date}`),
        createOutput: (data) => apiRequest('/dryers/outputs', { method: 'POST', body: data })
    },

    warehouse: {
        get: () => apiRequest('/warehouse'),
        getCold: () => apiRequest('/warehouse/cold')
    },

    sales: {
        get: (params) => {
            const query = new URLSearchParams(params).toString();
            return apiRequest(`/sales?${query}`);
        },
        create: (data) => apiRequest('/sales', { method: 'POST', body: data })
    },

    shifts: {
        get: (date) => apiRequest(`/shifts?date=${date}`),
        create: (data) => apiRequest('/shifts', { method: 'POST', body: data }),
        close: (id) => apiRequest(`/shifts/${id}/close`, { method: 'POST' })
    },

    expenses: {
        get: (params) => {
            const query = new URLSearchParams(params).toString();
            return apiRequest(`/expenses?${query}`);
        },
        create: (data) => apiRequest('/expenses', { method: 'POST', body: data })
    },

    reports: {
        daily: (date) => apiRequest(`/reports/daily?date=${date}`),
        period: (start, end) => apiRequest(`/reports/period?start_date=${start}&end_date=${end}`),
        cost: (date) => apiRequest(`/reports/cost?date=${date}`),
        warehouse: () => apiRequest('/reports/warehouse')
    },

    settings: {
        get: () => apiRequest('/settings'),
        update: (data) => apiRequest('/settings', { method: 'PUT', body: data })
    }
};
