<script setup>
import { computed, defineAsyncComponent, onMounted, watch } from 'vue';
import Toast from 'primevue/toast';
import router, { navigate } from './router';
import { useSession } from './composables/useSession';
import AppLayout from './layouts/AppLayout.vue';
import AuthLayout from './layouts/AuthLayout.vue';
import PwaInstallBanner from './components/PwaInstallBanner.vue';
import { locale, t } from './i18n';
import logoUrl from './assets/presensi-logo.png';

const Dashboard = defineAsyncComponent(() => import('./pages/Dashboard.vue'));
const Attendance = defineAsyncComponent(() => import('./pages/Employee/Attendance.vue'));
const Leave = defineAsyncComponent(() => import('./pages/Employee/Leave.vue'));
const LeaveApproval = defineAsyncComponent(() => import('./pages/Approval/Leave.vue'));
const Payslip = defineAsyncComponent(() => import('./pages/Payslip.vue'));
const ScanQr = defineAsyncComponent(() => import('./pages/ScanQr.vue'));
const Profile = defineAsyncComponent(() => import('./pages/Profile/Edit.vue'));
const SelectEmployee = defineAsyncComponent(() => import('./pages/Developer/SelectEmployee.vue'));
const Login = defineAsyncComponent(() => import('./pages/Auth/Login.vue'));
const ForgotPassword = defineAsyncComponent(() => import('./pages/Auth/ForgotPassword.vue'));
const ResetPassword = defineAsyncComponent(() => import('./pages/Auth/ResetPassword.vue'));
const ChangePassword = defineAsyncComponent(() => import('./pages/Auth/ChangePasswordRequired.vue'));

const session = useSession();
const pages = {
    dashboard: Dashboard,
    attendance: Attendance,
    leave: Leave,
    'leave-approvals': LeaveApproval,
    payslip: Payslip,
    'scan-qr': ScanQr,
    profile: Profile,
    'select-employee': SelectEmployee,
    login: Login,
    'forgot-password': ForgotPassword,
    'reset-password': ResetPassword,
    'change-password': ChangePassword,
};
const authPages = new Set(['login', 'forgot-password', 'reset-password']);
const page = computed(() => pages[router.name] || null);
const isAuthPage = computed(() => authPages.has(router.name));
const titles = {
    dashboard: 'Beranda',
    attendance: 'Presensi',
    leave: 'Cuti & izin',
    'leave-approvals': 'Approval cuti',
    payslip: 'Slip gaji',
    'scan-qr': 'Scan QR',
    profile: 'Profil',
    'select-employee': 'Pilih karyawan',
    login: 'Masuk',
    'forgot-password': 'Lupa kata sandi',
    'reset-password': 'Buat kata sandi baru',
    'change-password': 'Ganti kata sandi sementara',
};

function guard() {
    if (session.state.booting) return;

    if (!session.state.user && !isAuthPage.value && router.name !== 'reset-password') {
        navigate('/login', { replace: true });
        return;
    }

    if (session.state.user && ['login', 'forgot-password'].includes(router.name)) {
        navigate('/', { replace: true });
        return;
    }

    if (
        session.state.user?.must_change_password
        && router.name !== 'change-password'
        && !authPages.has(router.name)
    ) {
        navigate('/change-password', { replace: true });
        return;
    }

    if (session.state.user && !session.state.user.must_change_password && router.name === 'change-password') {
        navigate('/', { replace: true });
        return;
    }

    if (
        session.state.user
        && session.state.requiresEmployeeContext
        && router.name !== 'select-employee'
        && router.name !== 'change-password'
        && !authPages.has(router.name)
    ) {
        navigate('/select-employee', { replace: true });
        return;
    }

    if (
        session.state.user
        && !session.state.user.is_developer
        && !session.state.developerContext
        && router.name === 'select-employee'
    ) {
        navigate('/', { replace: true });
        return;
    }

    if (
        router.name === 'leave-approvals'
        && ![3, 4].includes(Number(session.state.user?.role))
    ) {
        navigate('/', { replace: true });
        return;
    }

    if (router.name === 'not-found') {
        navigate(session.state.user ? '/' : '/login', { replace: true });
    }
}

onMounted(async () => {
    await session.restore();
    guard();
});

watch(() => [router.name, session.state.user, session.state.booting], guard);
watch(() => [router.name, locale.value], () => {
    document.title = `${t(titles[router.name] || 'Presensi')} · Presensi`;
});
</script>

<template>
    <div v-if="session.state.booting" class="grid min-h-dvh place-items-center bg-ivory">
        <div class="text-center">
            <img :src="logoUrl" alt="Presensi" class="mx-auto size-10 rounded-[10px] object-contain">
            <p class="mt-4 text-sm font-semibold text-muted">{{ $t('Menyiapkan portal...') }}</p>
        </div>
    </div>

    <AuthLayout v-else-if="session.state.user && router.name === 'change-password'">
        <component :is="page" />
    </AuthLayout>

    <AuthLayout v-else-if="isAuthPage && (!session.state.user || router.name === 'reset-password')">
        <component :is="page" />
    </AuthLayout>

    <AppLayout v-else-if="session.state.user && page">
        <component :is="page" />
    </AppLayout>

    <Toast position="top-center" />
    <PwaInstallBanner />
</template>
