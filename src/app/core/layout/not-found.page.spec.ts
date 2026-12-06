import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NotFoundPage } from './not-found.page';

describe('NotFoundPage', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NotFoundPage],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('should render 404 heading and link back to dashboard when displayed', async () => {
    const fixture = TestBed.createComponent(NotFoundPage);
    await fixture.whenStable();

    const compiledElement = fixture.nativeElement as HTMLElement;
    const headingElement = compiledElement.querySelector('#not-found-heading');
    const backLinkElement = compiledElement.querySelector('a[href="/dashboard"]');

    expect(headingElement?.textContent).toContain('Halaman Tidak Ditemukan');
    expect(backLinkElement).not.toBeNull();
  });
});
