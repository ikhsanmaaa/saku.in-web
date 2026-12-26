import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { AuthStore } from '@/core/auth/auth.store';
import { APP_CONFIG, AppConfig } from '@/core/config/app-config.token';
import { ShellComponent } from './shell.component';

const TEST_CONFIG: AppConfig = {
  production: false,
  apiBaseUrl: '/api',
  topupMaxAmount: 10000000,
  transferFee: 0,
  featureFlags: {
    history: false,
    notifications: false,
    statement: false,
    admin: false,
    withdraw: false,
  },
};

describe('ShellComponent', () => {
  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [ShellComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: APP_CONFIG, useValue: TEST_CONFIG },
      ],
    }).compileComponents();
  });

  afterEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('should render skip link, sidebar, main landmark, router outlet, and no mock-only controls', async () => {
    const fixture = TestBed.createComponent(ShellComponent);
    await fixture.whenStable();

    const compiledElement = fixture.nativeElement as HTMLElement;
    expect(compiledElement.querySelector('a.skip-link[href="#sp-page-main"]')).not.toBeNull();
    expect(compiledElement.querySelector('aside#sp-sidebar')).not.toBeNull();
    expect(compiledElement.querySelector('main#sp-page-main')).not.toBeNull();
    expect(compiledElement.querySelector('router-outlet')).not.toBeNull();
    expect(compiledElement.querySelector('app-toast-outlet')).not.toBeNull();
    expect(compiledElement.querySelector('#sp-demo-bar')).toBeNull();
    expect(compiledElement.querySelector('#sp-theme-btn')).toBeNull();
  });

  it('should lock operator navigation items when user is not an admin', async () => {
    const authStore = TestBed.inject(AuthStore);
    authStore.setUser({
      id: 'user-1',
      username: 'alice',
      email: 'alice@saku.in',
      phoneNumber: '+628110000001',
      role: 'USER',
    });

    const fixture = TestBed.createComponent(ShellComponent);
    await fixture.whenStable();

    const compiledElement = fixture.nativeElement as HTMLElement;
    const roleBadge = compiledElement.querySelector('[data-testid="operator-role-badge"]');
    const lockedReversalItem = compiledElement.querySelector(
      '[data-testid="locked-nav-admin-reversal"]',
    );

    expect(roleBadge?.textContent?.trim()).toBe('LOCKED');
    expect(lockedReversalItem).not.toBeNull();
    expect(lockedReversalItem?.tagName).toBe('SPAN');
    expect(lockedReversalItem?.getAttribute('aria-disabled')).toBe('true');
    expect(compiledElement.querySelector('a[href="/admin/reversal"]')).toBeNull();
  });

  it('should render clickable operator navigation links when user is an admin', async () => {
    const authStore = TestBed.inject(AuthStore);
    authStore.setUser({
      id: 'user-3',
      username: 'citra',
      email: 'citra@saku.in',
      phoneNumber: '+628110000003',
      role: 'ADMIN',
    });

    const fixture = TestBed.createComponent(ShellComponent);
    await fixture.whenStable();

    const compiledElement = fixture.nativeElement as HTMLElement;
    const roleBadge = compiledElement.querySelector('[data-testid="operator-role-badge"]');

    expect(roleBadge?.textContent?.trim()).toBe('ADMIN');
    expect(compiledElement.querySelector('[data-testid="locked-nav-admin-reversal"]')).toBeNull();
    expect(compiledElement.querySelector('a[href="/admin/reversal"]')).not.toBeNull();
  });

  it('should persist sidebar collapsed state in localStorage when toggled', async () => {
    const fixture = TestBed.createComponent(ShellComponent);
    await fixture.whenStable();

    const compiledElement = fixture.nativeElement as HTMLElement;
    const collapseButton = compiledElement.querySelector('#sp-collapse-btn') as HTMLButtonElement;
    const sidebarElement = compiledElement.querySelector('aside#sp-sidebar') as HTMLElement;

    expect(sidebarElement.classList.contains('sidebar-collapsed')).toBe(false);

    collapseButton.click();
    await fixture.whenStable();

    expect(sidebarElement.classList.contains('sidebar-collapsed')).toBe(true);
    expect(localStorage.getItem('sakuin_sidebar_collapsed')).toBe('true');
  });

  it('should close the mobile drawer when Escape key is pressed', async () => {
    const fixture = TestBed.createComponent(ShellComponent);
    await fixture.whenStable();

    const compiledElement = fixture.nativeElement as HTMLElement;
    const mobileMenuButton = compiledElement.querySelector(
      '#sp-mobile-menu-btn',
    ) as HTMLButtonElement;

    mobileMenuButton.click();
    await fixture.whenStable();
    expect(compiledElement.querySelector('#sp-mobile-overlay')).not.toBeNull();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await fixture.whenStable();
    expect(compiledElement.querySelector('#sp-mobile-overlay')).toBeNull();
  });

  it('should open confirmation dialog before calling logout', async () => {
    const authStore = TestBed.inject(AuthStore);
    const router = TestBed.inject(Router);
    const logoutSpy = vi.spyOn(authStore, 'logout').mockReturnValue(of(undefined));
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const fixture = TestBed.createComponent(ShellComponent);
    await fixture.whenStable();

    const compiledElement = fixture.nativeElement as HTMLElement;
    const logoutButton = compiledElement.querySelector(
      '[data-testid="shell-logout-button"]',
    ) as HTMLButtonElement;
    logoutButton.click();
    await fixture.whenStable();

    expect(logoutSpy).not.toHaveBeenCalled();
    const dialogButtons = Array.from(
      compiledElement.querySelectorAll('app-confirm-dialog button') as NodeListOf<HTMLButtonElement>,
    );
    const confirmButton = dialogButtons.find((button) => button.textContent?.includes('Ya, Keluar'));
    expect(confirmButton).toBeDefined();

    confirmButton?.click();
    await fixture.whenStable();

    expect(logoutSpy).toHaveBeenCalledTimes(1);
    expect(navigateSpy).toHaveBeenCalledWith(['/login']);
  });
});
