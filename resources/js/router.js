import { reactive } from 'vue';

const routeMap = {
    '/': 'dashboard',
    '/dashboard': 'dashboard',
    '/attendance': 'attendance',
    '/leave': 'leave',
    '/leave-approvals': 'leave-approvals',
    '/payslip': 'payslip',
    '/scan-qr': 'scan-qr',
    '/profile': 'profile',
    '/select-employee': 'select-employee',
    '/login': 'login',
    '/forgot-password': 'forgot-password',
    '/reset-password': 'reset-password',
    '/change-password': 'change-password',
};

const router = reactive({
    name: 'dashboard',
    path: '/',
    query: {},
    ready: false,
});

function resolve(path = window.location.pathname) {
    const url = new URL(path, window.location.origin);
    const pathname = url.pathname === '/' ? '/' : url.pathname.replace(/\/+$/, '');

    return {
        name: routeMap[pathname] || 'not-found',
        path: pathname,
        query: Object.fromEntries(url.searchParams.entries()),
    };
}

function sync() {
    Object.assign(router, resolve(), { ready: true });
    window.scrollTo({ top: 0, behavior: 'auto' });
}

function navigate(path, { replace = false } = {}) {
    const target = new URL(path, window.location.origin);
    if (target.origin !== window.location.origin) {
        window.location.assign(target.toString());
        return;
    }

    const next = `${target.pathname}${target.search}${target.hash}`;
    if (next === `${window.location.pathname}${window.location.search}${window.location.hash}`) {
        return;
    }

    window.history[replace ? 'replaceState' : 'pushState']({}, '', next);
    sync();
}

function start() {
    if (!router.ready) sync();
    window.addEventListener('popstate', sync);
}

router.navigate = navigate;
router.replace = (path) => navigate(path, { replace: true });
router.start = start;

export const route = router;
export { navigate };
export default router;
