// Resume a saved match, or show the home screen.
load();
try {
  if (g) show();
  else setup();
} catch {
  // The saved match is damaged and cannot be shown. Start clean instead of leaving a blank page.
  g = null;
  chosen = {};
  historyStack = [];
  setup();
}
