<script setup>
import BrandMark from '../components/BrandMark.vue';
</script>

<template>
    <div class="min-h-dvh bg-paper">
        <section class="lattice safe-top relative overflow-hidden bg-[linear-gradient(150deg,#183048_0%,#2457be_65%,#18bdd7_100%)] px-5 pb-16 pt-5 md:hidden">
            <BrandMark />
            <p class="mt-8 text-[0.64rem] font-bold uppercase tracking-[0.28em] text-gold-soft">{{ $t('People · Time · Clarity') }}</p>
            <h1 class="mt-3 max-w-md text-3xl font-extrabold leading-tight tracking-tight text-white">
                {{ $t('Presensi yang mudah, di mana pun Anda berada.') }}
            </h1>
        </section>

        <div class="grid min-h-[calc(100dvh-8rem)] md:min-h-dvh md:grid-cols-[minmax(20rem,0.9fr)_minmax(26rem,1.1fr)]">
            <aside class="lattice relative hidden overflow-hidden bg-[linear-gradient(150deg,#183048_0%,#2457be_65%,#18bdd7_100%)] px-10 py-10 md:flex md:flex-col md:justify-between xl:px-14 xl:py-12">
                <div class="absolute inset-y-0 right-0 w-px bg-gradient-to-b from-transparent via-gold to-transparent" />
                <BrandMark />

                <div class="relative max-w-lg">
                    <p class="mb-4 text-[0.68rem] font-bold uppercase tracking-[0.32em] text-gold-soft">{{ $t('People · Time · Clarity') }}</p>
                    <h1 class="text-[2.4rem] font-extrabold leading-[1.12] tracking-tight text-white xl:text-[3rem]">
                        {{ $t('Kehadiran Anda, dalam satu ruang yang tenang.') }}
                    </h1>
                    <p class="mt-5 max-w-md text-sm leading-7 text-[#d7ecf6]">
                        {{ $t('Catat jam kerja, lihat riwayat presensi, dan ajukan cuti langsung dari ponsel atau tablet.') }}
                    </p>
                    <div class="mt-8 grid grid-cols-3 gap-3">
                        <div class="rounded-xl border border-white/15 bg-white/5 px-3 py-3">
                            <span class="block text-lg font-bold text-gold-soft">01</span>
                            <span class="text-[0.65rem] text-[#bfe8f4]">{{ $t('Clock in/out') }}</span>
                        </div>
                        <div class="rounded-xl border border-white/15 bg-white/5 px-3 py-3">
                            <span class="block text-lg font-bold text-gold-soft">02</span>
                            <span class="text-[0.65rem] text-[#bfe8f4]">{{ $t('Riwayat kerja') }}</span>
                        </div>
                        <div class="rounded-xl border border-white/15 bg-white/5 px-3 py-3">
                            <span class="block text-lg font-bold text-gold-soft">03</span>
                            <span class="text-[0.65rem] text-[#bfe8f4]">{{ $t('Cuti & izin') }}</span>
                        </div>
                    </div>
                </div>

                <p class="text-xs text-[#a8c8d9]">© {{ new Date().getFullYear() }} Presensi v2.</p>
            </aside>

            <main class="relative flex items-center justify-center px-5 pb-10 pt-0 md:px-8 md:py-10">
                <div class="auth-card -mt-10 w-full max-w-[31rem] rounded-2xl border border-line bg-paper p-6 shadow-2xl shadow-stone-900/10 sm:p-8 md:mt-0 md:shadow-none">
                    <slot />
                </div>
                <p class="absolute inset-x-0 bottom-3 hidden text-center text-xs text-muted md:block">{{ $t('Akses internal · Tanpa registrasi publik') }}</p>
            </main>
        </div>
    </div>
</template>
