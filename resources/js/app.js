import { createApp } from 'vue';
import PrimeVue from 'primevue/config';
import ToastService from 'primevue/toastservice';
import Tooltip from 'primevue/tooltip';
import Ripple from 'primevue/ripple';
import '../css/app.css';
import App from './App.vue';
import { initializeI18n, t } from './i18n';
import router from './router';
import { preset } from './theme';

const app = createApp(App);

initializeI18n();
app.config.globalProperties.$t = t;

app.use(PrimeVue, {
    ripple: true,
    theme: {
        preset,
        options: {
            darkModeSelector: false,
            cssLayer: {
                name: 'primevue',
                order: 'theme, base, primevue',
            },
        },
    },
});
app.use(ToastService);
app.directive('tooltip', Tooltip);
app.directive('ripple', Ripple);
router.start();
app.mount('#app');

if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js?v=10')
            .then((registration) => registration.update())
            .catch(() => {
                // The app remains usable when service-worker registration is unavailable.
            });
    });
}
