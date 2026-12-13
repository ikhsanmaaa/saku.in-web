import { TestBed } from '@angular/core/testing';
import { SessionMeterComponent } from './session-meter.component';

function buildUnsignedJwt(payload: Record<string, number>): string {
  const headerSegment = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payloadSegment = btoa(JSON.stringify(payload));
  return `${headerSegment}.${payloadSegment}.signature`;
}

describe('SessionMeterComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SessionMeterComponent],
    }).compileComponents();
  });

  it('should show unavailable label when access token is null', async () => {
    const fixture = TestBed.createComponent(SessionMeterComponent);
    await fixture.whenStable();

    const compiledElement = fixture.nativeElement as HTMLElement;
    expect(
      compiledElement.querySelector('[data-testid="access-token-remaining"]')?.textContent,
    ).toContain('Tidak tersedia');
  });

  it('should compute remaining minutes from JWT exp claim when access token is valid', async () => {
    const currentSeconds = Math.floor(Date.now() / 1000);
    const validToken = buildUnsignedJwt({
      iat: currentSeconds - 300,
      exp: currentSeconds + 600,
    });

    const fixture = TestBed.createComponent(SessionMeterComponent);
    fixture.componentRef.setInput('accessToken', validToken);
    await fixture.whenStable();

    const compiledElement = fixture.nativeElement as HTMLElement;
    expect(
      compiledElement.querySelector('[data-testid="access-token-remaining"]')?.textContent,
    ).toContain('10 menit');
  });
});
