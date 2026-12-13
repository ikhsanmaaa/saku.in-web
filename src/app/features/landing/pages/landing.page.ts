import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  LucideArrowUpRight,
  LucidePause,
  LucidePlay,
  LucideSend,
  LucideShieldCheck,
  LucideWallet,
} from '@lucide/angular';
import { AuthStore } from '@/core/auth/auth.store';
import { MotionService } from '@/core/layout/motion.service';
import { ZardBadgeComponent } from '@/shared/components/badge/badge.component';
import { ZardButtonComponent } from '@/shared/components/button/button.component';
import { ZardCardComponent } from '@/shared/components/card/card.component';
import { RevealDirective } from '@/shared/ui/reveal/reveal.directive';

interface FeatureHighlight {
  readonly icon: 'send' | 'shield' | 'wallet';
  readonly title: string;
  readonly description: string;
}

interface OnboardingStep {
  readonly number: string;
  readonly title: string;
  readonly description: string;
}

@Component({
  selector: 'app-landing-page',
  imports: [
    RouterLink,
    ZardBadgeComponent,
    ZardButtonComponent,
    ZardCardComponent,
    RevealDirective,
    LucideArrowUpRight,
    LucidePause,
    LucidePlay,
    LucideSend,
    LucideShieldCheck,
    LucideWallet,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './landing.page.html',
})
export class LandingPage {
  protected readonly authStore = inject(AuthStore);
  protected readonly motionService = inject(MotionService);

  protected readonly cardTransform = signal<string>('perspective(1000px) rotateX(0deg) rotateY(0deg)');

  protected readonly featureHighlights: readonly FeatureHighlight[] = [
    {
      icon: 'send',
      title: 'Kirim pakai @username',
      description:
        'Transfer ke sesama pengguna Saku.in tanpa menghafal nomor rekening panjang dan tanpa biaya admin.',
    },
    {
      icon: 'shield',
      title: 'Anti terpotong dua kali',
      description:
        'Koneksi melambat atau terklik ganda tidak akan membuat saldo Anda terpotong lebih dari sekali.',
    },
    {
      icon: 'wallet',
      title: 'Saldo selalu akurat',
      description:
        'Setiap rupiah masuk dan keluar tercatat berpasangan sehingga saldo yang tampil selalu cocok.',
    },
  ];

  protected readonly onboardingSteps: readonly OnboardingStep[] = [
    {
      number: '01',
      title: 'Daftar dalam hitungan detik',
      description: 'Pilih username unik dan kata sandi kuat. Dompet Saku.in langsung aktif.',
    },
    {
      number: '02',
      title: 'Isi saldo atau terima dana',
      description: 'Tambahkan saldo kapan saja atau bagikan @username Anda untuk menerima transfer.',
    },
    {
      number: '03',
      title: 'Transaksi tenang setiap hari',
      description: 'Kirim dan tarik dana dengan konfirmasi jelas serta bukti transaksi instan.',
    },
  ];

  protected handleCardPointerMove(pointerEvent: PointerEvent): void {
    if (this.motionService.isPaused()) {
      return;
    }

    const cardElement = pointerEvent.currentTarget as HTMLElement | null;
    if (!cardElement) {
      return;
    }

    const bounds = cardElement.getBoundingClientRect();
    if (bounds.width <= 0 || bounds.height <= 0) {
      return;
    }

    const relativeX = (pointerEvent.clientX - bounds.left) / bounds.width;
    const relativeY = (pointerEvent.clientY - bounds.top) / bounds.height;
    const rotateX = ((0.5 - relativeY) * 6).toFixed(2);
    const rotateY = ((relativeX - 0.5) * 6).toFixed(2);
    this.cardTransform.set(`perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`);
  }

  protected resetCardTilt(): void {
    this.cardTransform.set('perspective(1000px) rotateX(0deg) rotateY(0deg)');
  }
}
