import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { withFormGuard } from "../lib/site/form-guard-html.ts";

const FORM = '<form class="elementor-form" method="post" name="Contact Form"><button type="submit">Send</button></form>';

/** Runs the page's own script against a stand-in form, with a clock the test turns by hand. */
function open() {
  const script = /<script>([\s\S]*?)<\/script><form/.exec(withFormGuard(`<body>${FORM}</body>`))![1];
  let now = 1_000_000;
  let tick: (() => void) | undefined;
  let listener: (e: object) => void = () => {};
  let note: { innerHTML: string; remove(): void } | null = null;
  const button = {};
  const pressed: object[] = [];
  const form = {
    classList: { contains: (c: string) => c === "elementor-form" },
    querySelector: (s: string) => (s === "[type=submit]" ? button : note),
    appendChild: (n: { innerHTML: string }) => (note = Object.assign(n, { remove: () => void (note = null) })),
    requestSubmit: (b: object) => pressed.push(b),
  };
  const window: Record<string, unknown> = { addEventListener: (_: string, f: typeof listener) => (listener = f) };
  vm.runInNewContext(script, {
    window,
    document: { createElement: () => ({ style: {}, setAttribute() {}, scrollIntoView() {} }) },
    Date: { now: () => now },
    setInterval: (f: () => void) => ((tick = f), 1),
    clearInterval: () => (tick = undefined),
  });
  return {
    window, button, pressed,
    note: () => note?.innerHTML,
    wait: (ms: number) => ((now += ms), tick?.()),
    press() {
      let stopped = false;
      listener({ target: form, preventDefault: () => (stopped = true), stopImmediatePropagation() {} });
      return stopped;
    },
    elementorStarts: () => (window.jQuery = { _data: () => ({ submit: [{}] }) }),
    now: () => now,
  };
}

test("an early press waits for Elementor and a token that is old enough, then goes once", () => {
  const p = open();
  assert.equal(p.press(), true);
  assert.equal(p.press(), true);
  assert.match(p.note()!, /Sending your request/);
  p.wait(200);
  p.elementorStarts();
  p.wait(200);
  assert.equal(p.pressed.length, 0, "no token yet");
  p.window.ttrFtAt = p.now();
  p.wait(3000);
  assert.equal(p.pressed.length, 0, "the server would call this token too fast");
  p.wait(1200);
  assert.deepEqual(p.pressed, [p.button]);
  assert.equal(p.note(), undefined);
  p.wait(5000);
  assert.equal(p.pressed.length, 1);
});

test("a press the server would refuse is held too, also when it is the second one", () => {
  const p = open();
  p.press();
  p.elementorStarts();
  assert.equal(p.press(), true, "no token yet");
  p.window.ttrFtAt = p.now();
  p.wait(1000);
  assert.equal(p.press(), true, "the token is too new");
  p.wait(3200);
  assert.equal(p.pressed.length, 1);
});

test("a press after the form is ready is left alone", () => {
  const p = open();
  p.elementorStarts();
  p.window.ttrFtAt = 1; // no token on this site
  assert.equal(p.press(), false);
  assert.equal(p.note(), undefined);
});

test("when the page never gets ready, the note says so and gives the phone number", () => {
  const p = open();
  p.press();
  p.wait(16_000);
  assert.match(p.note()!, /not been sent yet.*tel:\+17034420442.*\(703\) 442-0442/);
  assert.equal(p.pressed.length, 0);
});

test("the script comes once, before the first form", () => {
  const out = withFormGuard(`<body>${FORM}${FORM}</body>`);
  assert.equal(out.split("data-early-note").length, withFormGuard(`<body>${FORM}</body>`).split("data-early-note").length);
  assert.ok(out.indexOf("data-early-note") < out.indexOf("<form"));
});
