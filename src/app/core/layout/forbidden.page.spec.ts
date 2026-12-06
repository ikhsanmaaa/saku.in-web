import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ForbiddenPage } from './forbidden.page';

describe('ForbiddenPage', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ForbiddenPage],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('should render 403 heading and link back to dashboard when displayed', async () => {
    const fixture = TestBed.createComponent(ForbiddenPage);
    await fixture.whenStable();

    const compiledElement = fixture.nativeElement as HTMLElement;
    const headingElement = compiledElement.querySelector('#forbidden-heading');
    const backLinkElement = compiledElement.querySelector('a[href="/dashboard"]');

    expect(headingElement?.textContent).toContain('Area Khusus Operator Admin');
    expect(backLinkElement).not.toBeNull();
  });
});
