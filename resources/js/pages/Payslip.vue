<script setup>
import Button from 'primevue/button';
import Tag from 'primevue/tag';
import PageHeader from '../components/PageHeader.vue';

const payroll = {
    period: '1–31 Oktober 2026',
    payment_date: '5 November 2026',
    employee: {
        name: 'Anton',
        nip: '1001',
        department: 'Production',
        position: 'Staff',
        bank: 'BCA · 1234567890',
    },
    earnings: [
        { label: 'Gaji pokok', amount: 5200000 },
        { label: 'Tunjangan jabatan', amount: 350000 },
        { label: 'Tunjangan kehadiran', amount: 250000 },
        { label: 'Tambahan shift malam', amount: 120000 },
        { label: 'Upah lembur', amount: 420000 },
    ],
    deductions: [
        { label: 'BPJS Kesehatan', amount: 52000 },
        { label: 'JHT', amount: 104000 },
        { label: 'Jaminan pensiun', amount: 52000 },
        { label: 'PPh 21', amount: 75000 },
        { label: 'Potongan lain', amount: 50000 },
    ],
    attendance: {
        workdays: 21,
        overtime_hours: 12.5,
        night_shift_hours: 8,
        holiday_hours: 7,
    },
};

const totalEarnings = payroll.earnings.reduce((total, item) => total + item.amount, 0);
const totalDeductions = payroll.deductions.reduce((total, item) => total + item.amount, 0);
const takeHomePay = totalEarnings - totalDeductions;

const rupiah = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
});

function formatRupiah(value) {
    return rupiah.format(value);
}

function printSlip() {
    window.print();
}
</script>

<template>
    <div class="no-print">
        <PageHeader :eyebrow="$t('Payroll')" :title="$t('Slip gaji')" :description="$t('Contoh slip gaji periode terakhir. Data di halaman ini masih hardcoded untuk presentasi UI.')">
            <Button :label="$t('Cetak / PDF')" icon="pi pi-print" @click="printSlip" />
        </PageHeader>
    </div>

    <section class="payslip-sheet panel overflow-hidden">
        <header class="relative overflow-hidden bg-ink px-5 py-6 text-white sm:px-7">
            <div class="lattice absolute inset-0 opacity-25" />
            <div class="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
                <div>
                    <p class="text-[0.62rem] font-medium uppercase tracking-[0.24em] text-gold-soft">{{ $t('Yifang Payroll') }}</p>
                    <h2 class="mt-2 text-2xl text-white">{{ $t('Slip gaji karyawan') }}</h2>
                    <p class="mt-1 text-xs text-[#d7c4ac]">{{ $t('Periode {period}', { period: $t(payroll.period) }) }}</p>
                </div>
                <Tag :value="$t('Contoh data')" severity="warn" rounded />
            </div>
        </header>

        <div class="p-4 sm:p-7">
            <div class="grid gap-4 rounded-2xl border border-line bg-stone-50 p-4 sm:grid-cols-2 sm:p-5">
                <div>
                    <p class="text-[0.62rem] font-medium uppercase tracking-wider text-muted">{{ $t('Karyawan') }}</p>
                    <p class="mt-1 text-base text-ink">{{ payroll.employee.name }}</p>
                    <p class="text-xs text-muted">NIP {{ payroll.employee.nip }}</p>
                </div>
                <div class="sm:text-right">
                    <p class="text-[0.62rem] font-medium uppercase tracking-wider text-muted">{{ $t('Jabatan / Unit') }}</p>
                    <p class="mt-1 text-sm">{{ payroll.employee.position }}</p>
                    <p class="text-xs text-muted">{{ payroll.employee.department }}</p>
                </div>
                <div>
                    <p class="text-[0.62rem] font-medium uppercase tracking-wider text-muted">{{ $t('Rekening') }}</p>
                    <p class="mt-1 text-sm">{{ payroll.employee.bank }}</p>
                </div>
                <div class="sm:text-right">
                    <p class="text-[0.62rem] font-medium uppercase tracking-wider text-muted">{{ $t('Tanggal bayar') }}</p>
                    <p class="mt-1 text-sm">{{ $t(payroll.payment_date) }}</p>
                </div>
            </div>

            <div class="mt-4 rounded-2xl bg-[#fff1ef] p-4 sm:flex sm:items-end sm:justify-between sm:p-5">
                <div>
                    <p class="text-[0.65rem] font-medium uppercase tracking-[0.18em] text-cinnabar">{{ $t('Take home pay') }}</p>
                    <p class="mt-1 text-[1.7rem] tabular-nums text-cinnabar sm:text-3xl">{{ formatRupiah(takeHomePay) }}</p>
                </div>
                <p class="mt-2 text-xs text-muted sm:mt-0">{{ $t('{days} hari kerja · {hours} jam lembur', { days: payroll.attendance.workdays, hours: payroll.attendance.overtime_hours }) }}</p>
            </div>

            <div class="mt-5 grid gap-4 lg:grid-cols-2">
                <section class="rounded-2xl border border-line bg-white p-4 sm:p-5">
                    <div class="flex items-center justify-between border-b border-line pb-3">
                        <h3 class="text-sm text-ink">{{ $t('Pendapatan') }}</h3>
                        <span class="text-xs text-muted">{{ $t('{count} komponen', { count: payroll.earnings.length }) }}</span>
                    </div>
                    <dl class="mt-2 divide-y divide-line/70">
                        <div v-for="item in payroll.earnings" :key="item.label" class="flex items-center justify-between gap-4 py-3 text-sm">
                            <dt class="text-ink-soft">{{ $t(item.label) }}</dt>
                            <dd class="shrink-0 tabular-nums">{{ formatRupiah(item.amount) }}</dd>
                        </div>
                    </dl>
                    <div class="mt-2 flex items-center justify-between rounded-xl bg-stone-50 px-3 py-3 text-sm">
                        <span>{{ $t('Total pendapatan') }}</span>
                        <strong class="tabular-nums">{{ formatRupiah(totalEarnings) }}</strong>
                    </div>
                </section>

                <section class="rounded-2xl border border-line bg-white p-4 sm:p-5">
                    <div class="flex items-center justify-between border-b border-line pb-3">
                        <h3 class="text-sm text-ink">{{ $t('Potongan') }}</h3>
                        <span class="text-xs text-muted">{{ $t('{count} komponen', { count: payroll.deductions.length }) }}</span>
                    </div>
                    <dl class="mt-2 divide-y divide-line/70">
                        <div v-for="item in payroll.deductions" :key="item.label" class="flex items-center justify-between gap-4 py-3 text-sm">
                            <dt class="text-ink-soft">{{ $t(item.label) }}</dt>
                            <dd class="shrink-0 tabular-nums text-cinnabar">− {{ formatRupiah(item.amount) }}</dd>
                        </div>
                    </dl>
                    <div class="mt-2 flex items-center justify-between rounded-xl bg-stone-50 px-3 py-3 text-sm">
                        <span>{{ $t('Total potongan') }}</span>
                        <strong class="tabular-nums text-cinnabar">− {{ formatRupiah(totalDeductions) }}</strong>
                    </div>
                </section>
            </div>

            <div class="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                <div class="rounded-xl border border-line px-3 py-3">
                    <p class="text-lg tabular-nums">{{ payroll.attendance.workdays }}</p>
                    <p class="text-[0.62rem] text-muted">{{ $t('Hari kerja') }}</p>
                </div>
                <div class="rounded-xl border border-line px-3 py-3">
                    <p class="text-lg tabular-nums">{{ $t('{value}j', { value: payroll.attendance.overtime_hours }) }}</p>
                    <p class="text-[0.62rem] text-muted">{{ $t('Lembur') }}</p>
                </div>
                <div class="rounded-xl border border-line px-3 py-3">
                    <p class="text-lg tabular-nums">{{ $t('{value}j', { value: payroll.attendance.night_shift_hours }) }}</p>
                    <p class="text-[0.62rem] text-muted">{{ $t('Shift malam') }}</p>
                </div>
                <div class="rounded-xl border border-line px-3 py-3">
                    <p class="text-lg tabular-nums">{{ $t('{value}j', { value: payroll.attendance.holiday_hours }) }}</p>
                    <p class="text-[0.62rem] text-muted">{{ $t('Kerja libur') }}</p>
                </div>
            </div>

            <div class="mt-5 flex flex-col justify-between gap-3 border-t border-line pt-4 text-[0.68rem] leading-relaxed text-muted sm:flex-row">
                <p>{{ $t('Dokumen ini hanya contoh dan bukan bukti pembayaran resmi.') }}</p>
                <p>{{ $t('Dibuat otomatis oleh Yifang Presensi.') }}</p>
            </div>
        </div>
    </section>
</template>
