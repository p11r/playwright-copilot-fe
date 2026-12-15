import { TestBed } from '@angular/core/testing';
import { App, ENGINE_CLIENT_FACTORY } from './app';
import type { Position } from './chess/chess';
import {
  FakeEngineClient,
  type EngineAnalysis,
  type EngineClient,
  type EngineStatus,
} from './engine/engine';

class DeferredEngineClient implements EngineClient {
  readonly status: EngineStatus = 'ready';
  readonly requests: Array<{
    resolve: (analysis: EngineAnalysis) => void;
    reject: (error: Error) => void;
  }> = [];

  onStatusChange(): () => void {
    return () => {};
  }

  setElo(): void {}

  analyze(): Promise<EngineAnalysis> {
    return new Promise((resolve, reject) => {
      this.requests.push({ resolve, reject });
    });
  }

  cancel(): void {}

  dispose(): void {}
}

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        {
          provide: ENGINE_CLIENT_FACTORY,
          useValue: () => new FakeEngineClient({ bestMove: 'e2e4' }),
        },
      ],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render the chess game title and board', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Schachpartie');
    expect(compiled.querySelectorAll('[data-testid^="square-"]')).toHaveLength(64);
  });

  it('renders the stalemate status and keeps the board locked', async () => {
    const fixture = TestBed.createComponent(App);
    const stalemate: Position = {
      pieces: {
        h8: { color: 'black', type: 'king', symbol: '♚', label: 'schwarzer König' },
        f7: { color: 'white', type: 'queen', symbol: '♕', label: 'weiße Dame' },
        f6: { color: 'white', type: 'king', symbol: '♔', label: 'weißer König' },
      },
      activeColor: 'black',
    };

    fixture.componentInstance['position'].set(stalemate);
    await fixture.whenStable();

    const status = fixture.nativeElement.querySelector('[data-testid="game-status"]');
    expect(status?.textContent).toContain('Patt');

    fixture.nativeElement.querySelector('[data-testid="square-h8"]')?.click();
    expect(fixture.componentInstance['selectedSquare']()).toBeNull();
  });

  it('discards an analysis result from an older position', async () => {
    const client = new DeferredEngineClient();
    TestBed.overrideProvider(ENGINE_CLIENT_FACTORY, {
      useValue: () => client,
    });
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    fixture.detectChanges();

    fixture.componentInstance['analyzePosition']();
    fixture.componentInstance['analyzePosition']();

    client.requests[1].resolve({ bestMove: 'e7e5' });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.componentInstance['engineResult']()).toBe('Bester Zug: e7e5');

    client.requests[0].resolve({ bestMove: 'a7a6' });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.componentInstance['engineResult']()).toBe('Bester Zug: e7e5');
  });
});
