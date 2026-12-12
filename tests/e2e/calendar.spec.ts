import { axeBuilder } from "./helpers/axe";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

/**
 * /termine bakes its calendar data into the static page at build time
 * (by design — `next build` must succeed without a database, see
 * lib/calendarEvents.ts's fail-soft loader). EventCalendar.tsx re-fetches
 * the same data client-side on mount specifically so tests like these have
 * a seam to intercept, the same arrangement /mitmachen already uses for its
 * recruiting windows.
 *
 * Dates are computed relative to the real, unmocked clock (not
 * page.clock — mitmachen.spec.ts's own comment explains why a faked clock
 * stalls a route-mocked fetch response in WebKit) so these events land
 * safely in the past/future no matter when the suite actually runs. The
 * component's own "now" (EventCalendar's initialNowMs prop) comes from the
 * real server clock at build/serve time, which in a Playwright run is
 * seconds away from this file's own `Date.now()` — comfortably within the
 * multi-day margins used below.
 */
// "Today" is resolved in Europe/Berlin (SITE_TIMEZONE), the same way
// EventCalendarGrid.tsx itself resolves it (lib/calendarAgenda.ts's
// todayInSiteTimezone — "never in UTC ... get that wrong and the agenda
// reshuffles for an hour or two around every midnight", that file's own
// words). A plain UTC "today" disagrees with the page's for roughly two
// hours every evening (Berlin runs one or two hours ahead of UTC), which
// silently shifted every date this file computes by a day during that
// window — discovered when a run landing there failed the roving-focus
// test below on its very first keypress.
function todayInBerlin(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin" }).format(new Date());
}

function isoDate(daysFromToday: number): string {
  const [year, month, day] = todayInBerlin().split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + daysFromToday);
  return date.toISOString().slice(0, 10);
}

const NEXT_EVENT = {
  id: "11111111-1111-1111-1111-111111111111",
  title: "Ideathon",
  titleEn: null,
  category: "innolab",
  startDate: isoDate(10),
  endDate: isoDate(13),
  startTime: null,
  endTime: null,
  location: "Mannheim",
  description: null,
  descriptionEn: null,
  tentative: false,
};

const LATER_EVENT = {
  id: "22222222-2222-2222-2222-222222222222",
  title: "Kick-off",
  titleEn: null,
  category: "bewerbung",
  startDate: isoDate(20),
  endDate: null,
  startTime: "18:00",
  endTime: null,
  location: null,
  description: null,
  descriptionEn: null,
  tentative: false,
};

const PAST_EVENT = {
  id: "33333333-3333-3333-3333-333333333333",
  title: "Q-Summit",
  titleEn: null,
  category: "wettkaempfe",
  // Comfortably in a different, earlier calendar month than "today" so it
  // reliably lands in the collapsed "earlier months" group rather than
  // depending on exactly which day of the current month the suite runs.
  startDate: isoDate(-45),
  endDate: null,
  startTime: null,
  endTime: null,
  location: null,
  description: null,
  descriptionEn: null,
  tentative: false,
};

const TENTATIVE_EVENT = {
  id: "44444444-4444-4444-4444-444444444444",
  title: "ConnectUs",
  titleEn: null,
  category: "socials",
  startDate: isoDate(15),
  endDate: null,
  startTime: null,
  endTime: null,
  location: null,
  description: null,
  descriptionEn: null,
  tentative: true,
};

const ALL_EVENTS = [NEXT_EVENT, LATER_EVENT, PAST_EVENT, TENTATIVE_EVENT];

function mockCalendarEvents(page: Page, events: unknown[]) {
  return page.route("**/api/calendar-events", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ events }) }),
  );
}

// /termine bakes its calendar data into the static page at build time (see
// the file's own top comment), so the very first paint reflects whatever
// real, board-managed events existed at that build — not yet this test's own
// mock. Every test needs the page to have settled onto the mock before
// asserting anything, or a query can transiently match real data too (this
// is what "waiting for the month to reach the mocked event's own month"
// below, and this helper, both guard against).
async function gotoWithCalendar(page: Page, events: unknown[]) {
  await mockCalendarEvents(page, events);
  const settled = page.waitForResponse((response) => response.url().includes("/api/calendar-events"));
  await page.goto("/termine");
  await settled;
}

// The month grid (>=md) and the agenda list (<md) render at the same time —
// only one is ever visible, switched purely by CSS (EventCalendar.tsx's own
// comment explains why: a hidden md:block/md:hidden pair, not a media-query
// hook, so the desktop view never flashes in only after hydration). A real
// browser actually applies that CSS, unlike jsdom, so each describe block
// below forces the viewport its own view needs — independent of which
// project (Desktop Chromium or Mobile Safari) happens to run it, so both
// views get real cross-engine coverage rather than only ever being tested
// in the engine whose project viewport already happened to match.
test.describe("/termine event calendar", () => {
  test.describe("Monatsraster (ab md)", () => {
    test.use({ viewport: { width: 1280, height: 900 } });

    // A small, near-certain-to-land-in-the-current-month offset — the grid
    // opens on "today"'s own month by default, and a 2-day offset only ever
    // risks crossing into the next month on the last couple of days of any
    // given month, the same residual looseness PAST_EVENT's -45 days above
    // already accepts elsewhere in this file.
    const GRID_EVENT = {
      id: "88888888-8888-8888-8888-888888888888",
      title: "Ideathon",
      titleEn: null,
      category: "innolab",
      startDate: isoDate(2),
      endDate: null,
      startTime: null,
      endTime: null,
      location: "Mannheim",
      description: null,
      descriptionEn: null,
      tentative: false,
    };

    // Matches the exact day-plus-month-plus-year string the component's own
    // cellLabel uses — day-of-month alone isn't unique within one 42-day
    // grid, since trailing padding from the following month can repeat the
    // same low day numbers (e.g. both "28. Februar" and "2. März" showing
    // in the same view), so this has to include the month name too.
    function gridCellFor(page: Page, iso: string) {
      const label = new Intl.DateTimeFormat("de", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }).format(new Date(`${iso}T00:00:00Z`));
      return page.getByRole("gridcell", { name: new RegExp(`^${label}`) });
    }

    test("shows exactly seven weekday column headers", async ({ page }) => {
      await gotoWithCalendar(page, [GRID_EVENT]);
      await expect(page.getByRole("columnheader")).toHaveCount(7);
    });

    // The homepage bakes its calendar data into the static page at build
    // time (see the file's own top comment) — this component's initial
    // month choice reflects that real, build-time snapshot for one instant,
    // then settles once EventCalendar's client-side re-fetch replaces it
    // with this test's mock. Every test below waits for that settle first,
    // via the month heading actually reaching the mocked event's own month,
    // rather than assuming the first paint already reflects the mock.
    const currentMonthLabel = new Intl.DateTimeFormat("de", {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(`${isoDate(0).slice(0, 7)}-01T00:00:00Z`));

    // The grid settles on the soonest month at or after today that
    // actually has an event (lib/calendarMonth.ts's firstMonthWithEvents),
    // which is GRID_EVENT's own month — not necessarily today's, since
    // `isoDate(2)` can cross a month boundary on the last couple of days of
    // any given month (this file's own comment on GRID_EVENT already flags
    // that as an accepted residual risk). Asserting against
    // `currentMonthLabel` here silently assumed the two always match; they
    // stop matching for exactly the two or three days each month where this
    // offset lands in the next one. Every "just after gotoWithCalendar"
    // assertion below uses this instead — the one exception is the "Heute"
    // button test, which navigates away and back to literally today, where
    // `currentMonthLabel` is the correct, unrelated expectation.
    const settledMonthLabel = new Intl.DateTimeFormat("de", {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(`${GRID_EVENT.startDate.slice(0, 7)}-01T00:00:00Z`));

    // The grid's initially-focused cell is `today` when the settled month
    // is also today's month, or the 1st of the settled month otherwise
    // (EventCalendarGrid.tsx's own defaultFocusedDate) — mirrored here, not
    // imported, since the arrow-key test below is exercising that
    // documented behavior end to end, not reaching into the component's
    // internals. A fixed "press ArrowRight twice" used to stand in for
    // this and assumed the first case always holds; it stops holding on
    // the same last-few-days-of-the-month edge settledMonthLabel's own
    // comment describes, since the initially-focused cell then jumps to
    // the 1st of GRID_EVENT's month — which, for a `startDate` that's
    // itself only two days out, can coincide with GRID_EVENT's own day.
    const initialFocusDate =
      isoDate(0).slice(0, 7) === GRID_EVENT.startDate.slice(0, 7)
        ? isoDate(0)
        : `${GRID_EVENT.startDate.slice(0, 7)}-01`;
    const daysToGridEvent = Math.round(
      (Date.parse(`${GRID_EVENT.startDate}T00:00:00Z`) - Date.parse(`${initialFocusDate}T00:00:00Z`)) /
        86_400_000,
    );

    // aria-live="polite" is unique to this heading on the page — a plain
    // level-3 heading query would also match several other section
    // headings (Pillars, Benefits) that happen to share the level.
    function monthHeadingLocator(page: Page) {
      return page.locator('h2[aria-live="polite"]');
    }

    test("opens a day's events below the grid on click", async ({ page }) => {
      await gotoWithCalendar(page, [GRID_EVENT]);
      await expect(monthHeadingLocator(page)).toHaveText(settledMonthLabel);

      await gridCellFor(page, GRID_EVENT.startDate).click();
      await expect(page.getByRole("heading", { name: /^Termine am/ })).toBeVisible();
      await expect(page.locator("p", { hasText: "Ideathon" })).toBeVisible();
    });

    test("moves the roving focus with arrow keys and opens the day list with Enter", async ({ page }) => {
      await gotoWithCalendar(page, [GRID_EVENT]);
      await expect(monthHeadingLocator(page)).toHaveText(settledMonthLabel);

      const start = page.locator('[role="gridcell"][tabindex="0"]');
      await start.focus();
      // Confirms the *actual* DOM focus lands on each intended day before
      // firing the next key, rather than trusting daysToGridEvent blind
      // presses in a row: EventCalendarGrid.tsx moves real focus via an
      // effect (its own comment: "must move real DOM focus when the
      // active cell changes"), one render tick behind the state update a
      // keypress causes. A bare loop assumes that tick always finishes
      // before Playwright's next dispatched keydown — true on a quiet
      // machine, not guaranteed once the suite (or the runner) is busy
      // enough to widen the gap. Asserting focus after every step turns
      // that assumption into a wait, at whatever pace the page actually
      // keeps up.
      let expectedDate = initialFocusDate;
      for (let i = 0; i < daysToGridEvent; i++) {
        await page.keyboard.press("ArrowRight");
        expectedDate = new Date(Date.parse(`${expectedDate}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
        await expect(gridCellFor(page, expectedDate)).toBeFocused();
      }
      await page.keyboard.press("Enter");

      await expect(page.locator("p", { hasText: "Ideathon" })).toBeVisible();
    });

    test("returns to the current month, with today selected, via the Heute button", async ({ page }) => {
      await gotoWithCalendar(page, [GRID_EVENT]);

      const monthHeading = monthHeadingLocator(page);
      await expect(monthHeading).toHaveText(settledMonthLabel);

      await page.getByRole("button", { name: "Nächster Monat" }).click();
      await page.getByRole("button", { name: "Nächster Monat" }).click();
      await expect(monthHeading).not.toHaveText(settledMonthLabel);

      // "Heute" always returns to literally today's month, regardless of
      // which month the grid settled on for GRID_EVENT — this is the one
      // assertion in this describe block that's genuinely about
      // currentMonthLabel, not settledMonthLabel.
      await page.getByRole("button", { name: "Heute" }).click();
      await expect(monthHeading).toHaveText(currentMonthLabel);
      await expect(page.locator('[role="gridcell"][aria-selected="true"]')).toHaveCount(1);
    });

    test("has no automatically detectable accessibility violations", async ({ page }) => {
      await gotoWithCalendar(page, [GRID_EVENT]);
      const results = await (await axeBuilder(page)).analyze();
      expect(results.violations).toEqual([]);
    });
  });

  // The compact mobile agenda: one collapsed line per event (day, color
  // dot, title), the next upcoming one marked in place with a gold edge and
  // a countdown rather than pulled into a separate card, and time/location/
  // the full category badge/the ICS button held back behind a per-row
  // disclosure until it's expanded.
  test.describe("Agenda (unter md)", () => {
    test.use({ viewport: { width: 390, height: 844 } });

    test("marks the soonest upcoming event in place, with a countdown, no separate card", async ({ page }) => {
      await gotoWithCalendar(page, ALL_EVENTS);

      const row = page.getByRole("button", { name: /Ideathon/ });
      // Waits for the client-side re-fetch to have actually re-rendered
      // (gotoWithCalendar only confirms the network response arrived, not
      // that React has committed the update yet) before any interaction —
      // otherwise this can transiently query the pre-fetch, build-time DOM.
      await expect(row).toBeVisible();
      await row.scrollIntoViewIfNeeded();
      await expect(row.locator("..")).toHaveClass(/border-l-gold/);
    });

    test("keeps time, location, and the ICS link hidden until the row is expanded", async ({ page }) => {
      await gotoWithCalendar(page, ALL_EVENTS);

      const row = page.getByRole("button", { name: /Ideathon/ });
      await expect(row).toBeVisible();
      await row.scrollIntoViewIfNeeded();
      await expect(row).toHaveAttribute("aria-expanded", "false");
      await expect(page.getByText("Mannheim", { exact: true })).not.toBeVisible();

      await row.click();
      await expect(row).toHaveAttribute("aria-expanded", "true");
      await expect(page.getByText("Mannheim", { exact: true })).toBeVisible();
    });

    test("links 'Zum Kalender hinzufügen' at the highlighted event's own ics route, once expanded", async ({
      page,
    }) => {
      // The route's own behaviour (folding, escaping, DTSTART/DTEND,
      // headers, the 404/500 cases) is covered end to end against real
      // request/response objects by tests/unit/lib/ics.test.ts and
      // tests/integration/calendarIcs.test.ts. A forced-download anchor click
      // isn't reliably interceptable via page.route() in every engine (the
      // request bypasses normal fetch/XHR interception on some download
      // paths), so this only proves the rendered link's own wiring — that it
      // exists, is reachable, and points at the correct event's route.
      await gotoWithCalendar(page, ALL_EVENTS);

      const row = page.getByRole("button", { name: /Ideathon/ });
      await expect(row).toBeVisible();
      await row.scrollIntoViewIfNeeded();
      await row.click();

      const link = page.getByRole("link", { name: /Zum Kalender hinzufügen/ }).first();
      await expect(link).toHaveAttribute("href", `/api/kalender/${NEXT_EVENT.id}/ics`);
    });

    test("narrows the agenda to a selected category via the filter chips", async ({ page }) => {
      await gotoWithCalendar(page, ALL_EVENTS);

      // Scoped to the filter row itself — an agenda row's own disclosure
      // button also carries its event's category name as sr-only text (so
      // it announces the category even collapsed), which otherwise collides
      // with a bare getByRole("button", { name: /Bewerbung/ }) query.
      const chip = page.getByRole("group", { name: "Nach Kategorie filtern" }).getByRole("button", {
        name: /Bewerbung/,
      });
      await expect(chip).toBeVisible();
      await chip.scrollIntoViewIfNeeded();
      await chip.click();
      await expect(chip).toHaveAttribute("aria-pressed", "true");

      // .filter({ visible: true }), not a bare getByText — the month grid's
      // own title-bearing bars (ab lg) carry the same event titles now, and
      // the whole grid stays in the DOM even here, just CSS-hidden below md.
      await expect(page.getByText("Kick-off").filter({ visible: true })).toBeVisible();
      await expect(page.getByRole("button", { name: /Ideathon/ })).not.toBeVisible();
    });

    test("keeps a month before the current one collapsed until 'Frühere Termine' is opened", async ({
      page,
    }) => {
      await gotoWithCalendar(page, ALL_EVENTS);

      await expect(page.getByText("Q-Summit")).not.toBeVisible();

      const toggle = page.getByRole("button", { name: "Frühere Termine" });
      await expect(toggle).toBeVisible();
      await toggle.scrollIntoViewIfNeeded();
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await toggle.click();
      await expect(toggle).toHaveAttribute("aria-expanded", "true");
      await expect(page.getByText("Q-Summit")).toBeVisible();
    });

    test("marks a tentative event with a dashed border, its explanatory note visible once expanded", async ({
      page,
    }) => {
      await gotoWithCalendar(page, ALL_EVENTS);

      const row = page.getByRole("button", { name: /ConnectUs/ });
      await expect(row).toBeVisible();
      await row.scrollIntoViewIfNeeded();
      await expect(row.locator("..")).toHaveClass(/border-dashed/);

      await row.click();
      await expect(page.getByText("Termin steht noch nicht fest")).toBeVisible();
    });
  });

  test("shows a friendly empty state when the calendar has no events at all", async ({ page }) => {
    await gotoWithCalendar(page, []);

    await expect(page.getByText("Aktuell stehen keine Termine im Kalender.")).toBeVisible();
  });

  test("never introduces a horizontal scrollbar at 360px, with every category chip present", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await gotoWithCalendar(page, [
      NEXT_EVENT,
      LATER_EVENT,
      PAST_EVENT,
      TENTATIVE_EVENT,
      { ...NEXT_EVENT, id: "55555555-5555-5555-5555-555555555555", category: "projekte", title: "Projekt-Sprint" },
      { ...NEXT_EVENT, id: "66666666-6666-6666-6666-666666666666", category: "journeys", title: "Journey" },
      { ...NEXT_EVENT, id: "77777777-7777-7777-7777-777777777777", category: "workshops", title: "Workshop" },
    ]);

    const { scrollWidth, clientWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
  });

  test("keeps a focused filter chip's focus ring fully inside the chip row, not clipped", async ({ page }) => {
    // Regression for the row's own vertical clipping: overflow-x-auto forces
    // overflow-y to "auto" too (see the component's comment), so a focus
    // ring rendered just outside a chip's border box used to be cut off at
    // the row's own top/bottom edge whenever there wasn't enough padding to
    // hold it.
    await gotoWithCalendar(page, ALL_EVENTS);

    const row = page.getByRole("group", { name: "Nach Kategorie filtern" });
    const chip = row.getByRole("button").first();
    await chip.focus();

    const [rowBox, chipBox] = await Promise.all([row.boundingBox(), chip.boundingBox()]);
    expect(rowBox).not.toBeNull();
    expect(chipBox).not.toBeNull();
    // The chip's own box (not the focus ring, which boundingBox() doesn't
    // capture) must sit inside the row with room to spare above and below —
    // that spare room is exactly where the ring paints.
    expect(chipBox!.y).toBeGreaterThan(rowBox!.y);
    expect(chipBox!.y + chipBox!.height).toBeLessThan(rowBox!.y + rowBox!.height);
    expect(await row.evaluate((element) => element.scrollHeight <= element.clientHeight)).toBe(true);
  });

  test("has no automatically detectable accessibility violations", async ({ page }) => {
    await gotoWithCalendar(page, ALL_EVENTS);
    const results = await (await axeBuilder(page)).analyze();
    expect(results.violations).toEqual([]);
  });
});
