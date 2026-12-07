export function formatDuration(milliseconds, withMilliseconds = false) {
  const seconds = Math.floor(milliseconds / 1000);
  const pad = value => String(value).padStart(2, '0');
  const time = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map(pad).join(':');
  return withMilliseconds ? time + '.' + String(milliseconds % 1000).padStart(3, '0') : time;
}

let interval;
export function showTeamClock(element, clock, solved) {
  clearInterval(interval);
  element.hidden = false;
  if (!clock) {
    element.textContent = solved === 6 ? 'This run finished before timing was enabled.' : 'Your existing team timer starts when you open your next challenge.';
    return;
  }
  const receivedAt = performance.now();
  function update() {
    const sinceSnapshot = clock.running ? performance.now() - receivedAt : 0;
    const label = clock.running ? 'Team timer' : 'Finish time';
    element.textContent = label + ' ' + formatDuration(clock.elapsedMs + sinceSnapshot);
  }
  update();
  if (clock.running) interval = setInterval(update, 250);
}
