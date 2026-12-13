import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { AuthStore } from '@/core/auth/auth.store';
import { MotionService } from '@/core/layout/motion.service';
import { LandingPage } from './landing.page';

describe('LandingPage', () => {
  let isAuthenticatedSignal: ReturnType<typeof signal<boolean>>;
  let isPausedSignal: ReturnType<typeof signal<boolean>>;
  let toggleMotionSpy: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    isAuthenticatedSignal = signal<boolean>(false);
    isPausedSignal = signal<boolean>(false);
    toggleMotionSpy = vi.fn(() => isPausedSignal.update((paused) => !paused));

    await TestBed.configureTestingModule({
      imports: [LandingPage],
      providers: [
        provideRouter([]),
        {
          provide: AuthStore,
          useValue: {
            isAuthenticated: isAuthenticatedSignal.asReadonly(),
          },
        },
        {
          provide: MotionService,
          useValue: {
            isPaused: isPausedSignal.asReadonly(),
            toggle: toggleMotionSpy,
          },
        },
      ],
    }).compileComponents();
  });

  it('should render Saku.in product copy with login and register CTAs for guest visitors', async () => {
    const fixture = TestBed.createComponent(LandingPage);
    await fixture.whenStable();

    const compiledElement = fixture.nativeElement as HTMLElement;
    const pageText = compiledElement.textContent ?? '';

    expect(pageText).toContain('Saku.in');
    expect(pageText).toContain('Uang rapi.');
    expect(pageText).not.toContain('SecurePay');
    expect(pageText).not.toContain('JWT');
    expect(compiledElement.querySelector('[data-testid="landing-login-link"]')).not.toBeNull();
    expect(compiledElement.querySelector('[data-testid="landing-register-cta"]')).not.toBeNull();
  });

  it('should show dashboard CTA when visitor is already authenticated', async () => {
    isAuthenticatedSignal.set(true);

    const fixture = TestBed.createComponent(LandingPage);
    await fixture.whenStable();

    const compiledElement = fixture.nativeElement as HTMLElement;
    expect(compiledElement.querySelector('[data-testid="landing-dashboard-cta"]')).not.toBeNull();
    expect(compiledElement.querySelector('[data-testid="landing-login-link"]')).toBeNull();
  });

  it('should toggle motion preference when motion button is clicked', async () => {
    const fixture = TestBed.createComponent(LandingPage);
    await fixture.whenStable();

    const compiledElement = fixture.nativeElement as HTMLElement;
    const motionButton = compiledElement.querySelector(
      '[data-testid="landing-motion-toggle"]',
    ) as HTMLButtonElement;

    motionButton.click();
    expect(toggleMotionSpy).toHaveBeenCalledTimes(1);
  });
});
