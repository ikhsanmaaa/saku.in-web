import { TestBed } from '@angular/core/testing';
import { SakuCardPreviewComponent } from './saku-card-preview.component';

describe('SakuCardPreviewComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SakuCardPreviewComponent],
    }).compileComponents();
  });

  it('should render placeholder identity when inputs are empty', async () => {
    const fixture = TestBed.createComponent(SakuCardPreviewComponent);
    await fixture.whenStable();

    const compiledElement = fixture.nativeElement as HTMLElement;
    expect(
      compiledElement.querySelector('[data-testid="card-preview-name"]')?.textContent?.trim(),
    ).toBe('Nama Pemilik');
    expect(
      compiledElement.querySelector('[data-testid="card-preview-username"]')?.textContent?.trim(),
    ).toBe('@username_anda');
    expect(
      compiledElement.querySelector('[data-testid="card-preview-initials"]')?.textContent?.trim(),
    ).toBe('SA');
  });

  it('should update rendered name, username, and initials when inputs change', async () => {
    const fixture = TestBed.createComponent(SakuCardPreviewComponent);
    fixture.componentRef.setInput('fullName', 'Dika Pratama');
    fixture.componentRef.setInput('username', 'dika_p');
    await fixture.whenStable();

    const compiledElement = fixture.nativeElement as HTMLElement;
    expect(
      compiledElement.querySelector('[data-testid="card-preview-name"]')?.textContent?.trim(),
    ).toBe('Dika Pratama');
    expect(
      compiledElement.querySelector('[data-testid="card-preview-username"]')?.textContent?.trim(),
    ).toBe('@dika_p');
    expect(
      compiledElement.querySelector('[data-testid="card-preview-initials"]')?.textContent?.trim(),
    ).toBe('DI');
  });
});
