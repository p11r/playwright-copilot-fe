import { expect, test } from '@playwright/test';

test.describe('chess board', () => {
  test('shows the initial board with 64 addressable squares', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByTestId('board')).toBeVisible();
    await expect(page.getByTestId('square-a1')).toBeVisible();
    await expect(page.getByTestId('square-h8')).toBeVisible();
    await expect(page.getByTestId(/^square-/)).toHaveCount(64);
  });

  test('shows a terminal Stockfish status', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByTestId('engine-status')).toHaveText(/Stockfish: (Bereit|Fehler)/, {
      timeout: 10000,
    });
  });

  test('shows fixed human and Stockfish sides without selection controls', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByTestId('player-sides')).toHaveText('Mensch: Weiß · Stockfish: Schwarz');
    await expect(page.getByTestId('game-mode')).toHaveCount(0);
    await expect(page.getByTestId('human-color')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Stellung analysieren' })).toHaveCount(0);
  });

  test('allows selecting a Stockfish ELO from 1000 to 2000 in 100-point steps', async ({
    page,
  }) => {
    await page.goto('/');

    const elo = page.getByTestId('engine-elo');
    await expect(elo).toHaveValue('1400');
    await expect(elo.locator('option')).toHaveCount(11);
    await expect(elo.locator('option').first()).toHaveAttribute('value', '1000');
    await expect(elo.locator('option').last()).toHaveAttribute('value', '2000');

    await elo.selectOption('1800');
    await expect(elo).toHaveValue('1800');
    await expect(page.getByTestId('engine-elo-value')).toHaveText('Stockfish-ELO: 1800');
  });

  test('keeps every square square and scales pieces inside their squares', async ({ page }) => {
    await page.goto('/');

    const squareMetrics = await page.getByTestId(/^square-/).evaluateAll((squares) =>
      squares.map((square) => {
        const bounds = square.getBoundingClientRect();
        return { width: bounds.width, height: bounds.height };
      }),
    );

    for (const { width, height } of squareMetrics) {
      expect(Math.abs(width - height)).toBeLessThanOrEqual(1);
    }

    const pieceMetrics = await page.getByRole('img').evaluateAll((pieces) =>
      pieces.map((piece) => {
        const pieceBounds = piece.getBoundingClientRect();
        const squareBounds = piece.closest('button')?.getBoundingClientRect();

        return {
          pieceWidth: pieceBounds.width,
          pieceHeight: pieceBounds.height,
          squareWidth: squareBounds?.width ?? 0,
          squareHeight: squareBounds?.height ?? 0,
        };
      }),
    );

    await expect(page.getByRole('img')).toHaveCount(32);
    for (const { pieceWidth, pieceHeight, squareWidth, squareHeight } of pieceMetrics) {
      expect(pieceWidth).toBeGreaterThanOrEqual(squareWidth * 0.8);
      expect(pieceHeight).toBeGreaterThanOrEqual(squareHeight * 0.8);
      expect(pieceWidth).toBeLessThanOrEqual(squareWidth * 0.9);
      expect(pieceHeight).toBeLessThanOrEqual(squareHeight * 0.9);
    }
  });

  test('renders every piece from the downloaded Cburnett SVG set', async ({ page }) => {
    await page.goto('/');

    const pieceAssets = await page
      .getByRole('img')
      .locator('image')
      .evaluateAll((images) => images.map((image) => image.getAttribute('href')));

    expect(pieceAssets).toHaveLength(32);
    expect(pieceAssets.every((asset) => asset?.startsWith('pieces/cburnett/'))).toBe(true);
  });

  test('keeps the SVG pieces visually large inside their squares', async ({ page }) => {
    await page.goto('/');

    const metrics = await page.getByTestId('square-e2').evaluate((square) => {
      const squareBounds = square.getBoundingClientRect();
      const image = square.querySelector('image');
      const imageBounds = image?.getBoundingClientRect();

      return {
        squareWidth: squareBounds.width,
        pathWidth: imageBounds?.width ?? 0,
        pathHeight: imageBounds?.height ?? 0,
        squareHeight: squareBounds.height,
      };
    });

    expect(metrics.pathWidth).toBeGreaterThanOrEqual(metrics.squareWidth * 0.5);
    expect(metrics.pathWidth).toBeLessThanOrEqual(metrics.squareWidth * 0.9);
    expect(metrics.pathHeight).toBeLessThanOrEqual(metrics.squareHeight * 0.95);
  });

  test('moves the white pawn from e2 to e4', async ({ page }) => {
    await page.goto('/');

    await page.getByTestId('square-e2').click();
    await page.getByTestId('square-e4').click();

    await expect(page.getByTestId('square-e2')).toHaveAttribute('aria-label', 'e2, leeres Feld');
    await expect(page.getByTestId('square-e4')).toHaveAttribute('aria-label', 'e4, weißer Bauer');
    await expect(page.getByTestId('move-list')).toContainText('e4');
  });

  test('plays a legal Stockfish move after the human move', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByTestId('engine-status')).toHaveText('Stockfish: Bereit', {
      timeout: 10000,
    });
    await page.getByTestId('square-e2').click();
    await page.getByTestId('square-e4').click();

    await expect(page.getByTestId('move-list').locator('li')).toHaveCount(2, {
      timeout: 15000,
    });
    await expect(page.getByTestId('game-status')).toHaveText(/Weiß am Zug|Schach: Weiß am Zug/);
  });

  test('blocks board input while Stockfish is thinking', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByTestId('engine-status')).toHaveText('Stockfish: Bereit', {
      timeout: 10000,
    });
    await page.getByTestId('square-e2').click();
    await page.getByTestId('square-e4').click();
    await expect(page.getByTestId('engine-status')).toHaveText('Stockfish: Analyse läuft');

    await page.getByTestId('square-e4').click();

    await expect(page.getByTestId('square-e4')).not.toHaveClass(/square--selected/);
  });

  test('restarts the game after confirmation and keeps the ELO', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByTestId('engine-status')).toHaveText('Stockfish: Bereit', {
      timeout: 10000,
    });
    await page.getByTestId('engine-elo').selectOption('1800');
    await page.getByTestId('square-e2').click();
    await page.getByTestId('square-e4').click();
    await expect(page.getByTestId('move-list').locator('li')).toHaveCount(2, {
      timeout: 15000,
    });

    await page.getByRole('button', { name: 'Neustart' }).click();
    await expect(page.getByTestId('restart-confirm')).toBeVisible();
    await page.getByTestId('restart-confirm').click();

    await expect(page.getByTestId('move-list').locator('li')).toHaveCount(0);
    await expect(page.getByTestId('square-e2')).toHaveAttribute('aria-label', 'e2, weißer Bauer');
    await expect(page.getByTestId('square-e4')).toHaveAttribute('aria-label', 'e4, leeres Feld');
    await expect(page.getByTestId('game-status')).toHaveText('Weiß am Zug');
    await expect(page.getByTestId('engine-elo')).toHaveValue('1800');
    await expect(page.getByTestId('restart-confirm')).toHaveCount(0);
  });

  test('keeps the game when the restart is cancelled', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('square-e2').click();
    await page.getByTestId('square-e4').click();

    await page.getByRole('button', { name: 'Neustart' }).click();
    await page.getByTestId('restart-cancel').click();

    await expect(page.getByTestId('restart-confirm')).toHaveCount(0);
    await expect(page.getByTestId('square-e4')).toHaveAttribute('aria-label', 'e4, weißer Bauer');
    await expect(page.getByTestId('move-list')).toContainText('e4');
  });

  test('restarting while Stockfish is thinking discards its move', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByTestId('engine-status')).toHaveText('Stockfish: Bereit', {
      timeout: 10000,
    });
    await page.getByTestId('square-e2').click();
    await page.getByTestId('square-e4').click();
    await expect(page.getByTestId('engine-status')).toHaveText('Stockfish: Analyse läuft');

    await page.getByRole('button', { name: 'Neustart' }).click();
    await page.getByTestId('restart-confirm').click();

    await expect(page.getByTestId('move-list').locator('li')).toHaveCount(0);
    await page.getByTestId('square-d2').click();
    await page.getByTestId('square-d4').click();
    await expect(page.getByTestId('square-d4')).toHaveAttribute('aria-label', 'd4, weißer Bauer');
    await expect(page.getByTestId('move-list').locator('li').first()).toHaveText(/d4/);
  });

  test('rejects an invalid move without changing the position', async ({ page }) => {
    await page.goto('/');

    await page.getByTestId('square-e2').click();
    await page.getByTestId('square-e5').click();

    await expect(page.getByTestId('square-e2')).toHaveAttribute('aria-label', 'e2, weißer Bauer');
    await expect(page.getByTestId('square-e5')).toHaveAttribute('aria-label', 'e5, leeres Feld');
    await expect(page.getByTestId('game-status')).toHaveText('Ungültiger Zug');
    await expect(page.getByTestId('move-list')).toBeEmpty();
  });
});
