/**
 * app.js
 * ---------------------------------------------------------------------------
 * Connects the DOM in index.html to the data structures in structures.js.
 * All view state lives in one `state` object so it is easy to reason about.
 * ---------------------------------------------------------------------------
 */

'use strict';

/* ===========================================================================
 * Application state
 * ======================================================================== */

const state = {
  route: new RouteList(),        // Doubly linked list of stops
  queue: new TerminalQueue(),    // FIFO line of buses
  bst: new StopBST(),            // Binary search tree of every known stop
  departures: SAMPLE_DEPARTURES.slice(), // Current departures order
  direction: 'forward',          // 'forward' or 'reverse'
  lastRouteSteps: 0,
};

/* ===========================================================================
 * Small helpers
 * ======================================================================== */

/** Shorthand for document.getElementById. */
const $ = (id) => document.getElementById(id);

/** Turn minutes after midnight into "HH:MM". */
function formatTime(minutes) {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

/** Return a new array in random order (Fisher-Yates). */
function shuffled(items) {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Build an <option> element for a select. */
function option(value, label) {
  const opt = document.createElement('option');
  opt.value = value;
  opt.textContent = label;
  return opt;
}

/* ===========================================================================
 * Seed data
 * ======================================================================== */

/** Load the sample route, terminal queue and search tree. */
function seedData() {
  // Rebuild the doubly linked list from the sample stops.
  state.route = new RouteList();
  SAMPLE_ROUTE.forEach((stop) => state.route.addStopToEnd(stop.name, stop.parish));

  // Rebuild the queue with a few buses already waiting.
  state.queue = new TerminalQueue();
  state.queue.enqueue({ id: 'GBA-104', destination: 'Grand Anse', seats: 18 });
  state.queue.enqueue({ id: 'GBA-217', destination: 'Gouyave', seats: 22 });
  state.queue.enqueue({ id: 'GBA-330', destination: 'Grenville', seats: 30 });

  // Rebuild the BST from every stop the app knows about.
  state.bst = new StopBST();
  [...SAMPLE_ROUTE, ...SAMPLE_EXTRA_STOPS].forEach((stop) => {
    state.bst.insert(stop.name, stop.parish);
  });

  state.departures = SAMPLE_DEPARTURES.slice();
  state.direction = 'forward';
}

/* ===========================================================================
 * Tabs
 * ======================================================================== */

/** Show the panel for the clicked tab and hide the others. */
function setupTabs() {
  const tabs = Array.from(document.querySelectorAll('.tab'));
  const panels = Array.from(document.querySelectorAll('.panel'));

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.tab;

      tabs.forEach((t) => t.classList.toggle('is-active', t === tab));
      panels.forEach((panel) => {
        panel.classList.toggle('is-active', panel.id === `panel-${target}`);
      });
    });
  });
}

/* ===========================================================================
 * Route planner (doubly linked list)
 * ======================================================================== */

/** Redraw the route, the direction buttons, the selects and the counter. */
function renderRoute() {
  const list = $('route-list');
  list.innerHTML = '';

  const stops = state.direction === 'forward'
    ? state.route.toArray()
    : state.route.toArrayReverse();

  list.classList.toggle('is-reverse', state.direction === 'reverse');

  stops.forEach((stop, index) => {
    const item = document.createElement('li');
    item.className = 'route-stop';

    const number = document.createElement('span');
    number.className = 'stop-index';
    number.textContent = String(index + 1);

    const body = document.createElement('div');
    body.className = 'stop-body';

    const name = document.createElement('span');
    name.className = 'stop-name';
    name.textContent = stop.name;

    const parish = document.createElement('span');
    parish.className = 'stop-parish';
    parish.textContent = stop.parish || 'Parish not set';

    body.appendChild(name);
    body.appendChild(parish);

    const links = document.createElement('span');
    links.className = 'stop-links';
    links.textContent = `prev: ${stop.prev ? stop.prev.name : '—'}  ·  next: ${stop.next ? stop.next.name : '—'}`;

    item.appendChild(number);
    item.appendChild(body);
    item.appendChild(links);

    // Mark the true head and tail of the list regardless of view direction.
    if (stop === state.route.head) {
      item.classList.add('is-head');
    }
    if (stop === state.route.tail) {
      item.classList.add('is-tail');
    }

    list.appendChild(item);
  });

  $('route-empty').hidden = state.route.size !== 0;
  $('route-count').textContent = `${state.route.size} stop${state.route.size === 1 ? '' : 's'}`;

  $('dir-forward').classList.toggle('is-active', state.direction === 'forward');
  $('dir-reverse').classList.toggle('is-active', state.direction === 'reverse');

  // Keep the two stop selects in sync with the list.
  const afterTarget = $('after-target');
  const removeTarget = $('remove-target');
  const previousAfter = afterTarget.value;
  const previousRemove = removeTarget.value;

  afterTarget.innerHTML = '';
  removeTarget.innerHTML = '';

  const forward = state.route.toArray();
  forward.forEach((stop) => {
    afterTarget.appendChild(option(stop.name, stop.name));
    removeTarget.appendChild(option(stop.name, stop.name));
  });

  if (forward.some((stop) => stop.name === previousAfter)) {
    afterTarget.value = previousAfter;
  }
  if (forward.some((stop) => stop.name === previousRemove)) {
    removeTarget.value = previousRemove;
  }
}

/** Wire the route forms and the direction toggle. */
function setupRoutePanel() {
  $('dir-forward').addEventListener('click', () => {
    state.direction = 'forward';
    renderRoute();
  });

  $('dir-reverse').addEventListener('click', () => {
    state.direction = 'reverse';
    renderRoute();
  });

  // Show or hide the "after which stop?" selector.
  $('stop-position').addEventListener('change', (event) => {
    $('after-wrap').hidden = event.target.value !== 'after';
  });

  // Add a stop to the doubly linked list.
  $('add-stop-form').addEventListener('submit', (event) => {
    event.preventDefault();

    const name = $('stop-name').value.trim();
    const parish = $('stop-parish').value.trim();
    const position = $('stop-position').value;

    if (!name) {
      setFeedback('add-feedback', 'Please enter a stop name.', 'warn');
      return;
    }
    if (state.route.findStop(name).node !== null) {
      setFeedback('add-feedback', `"${name}" is already on this route.`, 'warn');
      return;
    }

    if (position === 'front') {
      state.route.addStopToFront(name, parish);
    } else if (position === 'after') {
      const target = $('after-target').value;
      if (!state.route.insertAfter(target, name, parish)) {
        setFeedback('add-feedback', `Could not find "${target}".`, 'warn');
        return;
      }
    } else {
      state.route.addStopToEnd(name, parish);
    }

    // A new stop is also added to the island-wide search tree.
    state.bst.insert(name, parish);

    $('stop-name').value = '';
    $('stop-parish').value = '';
    setFeedback('add-feedback', `Added "${name}".`, 'good');
    renderRoute();
    renderTreeStats();
  });

  // Remove a stop from the list.
  $('remove-stop-form').addEventListener('submit', (event) => {
    event.preventDefault();

    const target = $('remove-target').value;
    if (!target) {
      setFeedback('remove-feedback', 'There are no stops to remove.', 'warn');
      return;
    }
    if (state.route.removeStop(target)) {
      setFeedback('remove-feedback', `Removed "${target}".`, 'good');
    } else {
      setFeedback('remove-feedback', `"${target}" was not found.`, 'warn');
    }
    renderRoute();
  });

  // Linear search along the route.
  $('route-search').addEventListener('input', (event) => {
    const query = event.target.value.trim();
    if (!query) {
      setFeedback('route-search-result', '', '');
      return;
    }
    const { node, steps } = state.route.findStop(query);
    if (node) {
      setFeedback(
        'route-search-result',
        `Found "${node.name}" after ${steps} comparison${steps === 1 ? '' : 's'} (linear search, O(n)).`,
        'good'
      );
    } else {
      setFeedback(
        'route-search-result',
        `Not on this route. Checked ${steps} stop${steps === 1 ? '' : 's'} (O(n)).`,
        'warn'
      );
    }
  });

  // Reset the sample route.
  $('reset-route').addEventListener('click', () => {
    state.route = new RouteList();
    SAMPLE_ROUTE.forEach((stop) => state.route.addStopToEnd(stop.name, stop.parish));
    setFeedback('add-feedback', 'Sample route restored.', 'good');
    setFeedback('remove-feedback', '', '');
    renderRoute();
  });
}

/* ===========================================================================
 * Terminal queue (FIFO)
 * ======================================================================== */

/** Redraw the waiting line and the "next to leave" card. */
function renderQueue() {
  const list = $('queue-list');
  list.innerHTML = '';

  const buses = state.queue.toArray();

  buses.forEach((bus, index) => {
    const item = document.createElement('li');
    item.className = 'queue-bus';
    if (index === 0) {
      item.classList.add('is-front');
    }

    const badge = document.createElement('span');
    badge.className = 'queue-position';
    badge.textContent = index === 0 ? 'NEXT' : String(index + 1);

    const body = document.createElement('div');
    body.className = 'stop-body';

    const id = document.createElement('span');
    id.className = 'stop-name';
    id.textContent = `${bus.id}  →  ${bus.destination}`;

    const seats = document.createElement('span');
    seats.className = 'stop-parish';
    seats.textContent = `${bus.seats} seats available`;

    body.appendChild(id);
    body.appendChild(seats);

    item.appendChild(badge);
    item.appendChild(body);
    list.appendChild(item);
  });

  $('queue-empty').hidden = buses.length !== 0;
  $('queue-count').textContent = `${buses.length} waiting`;

  const front = state.queue.peek();
  const frontCard = $('queue-front');
  if (front) {
    frontCard.classList.remove('empty-state');
    frontCard.innerHTML = `<strong>${front.id}</strong> → ${front.destination}<br /><span class="muted small">${front.seats} seats</span>`;
  } else {
    frontCard.classList.add('empty-state');
    frontCard.textContent = 'No bus waiting.';
  }

  $('dispatch-btn').disabled = state.queue.isEmpty;
}

/** Wire the queue form and buttons. */
function setupTerminalPanel() {
  $('add-bus-form').addEventListener('submit', (event) => {
    event.preventDefault();

    const id = $('bus-id').value.trim();
    const destination = $('bus-destination').value.trim();
    const seats = Number($('bus-seats').value) || 0;

    if (!id || !destination) {
      setFeedback('bus-feedback', 'Enter a bus ID and a destination.', 'warn');
      return;
    }

    state.queue.enqueue({ id, destination, seats });
    $('bus-id').value = '';
    $('bus-destination').value = '';
    setFeedback('bus-feedback', `${id} joined the back of the line.`, 'good');
    renderQueue();
  });

  $('dispatch-btn').addEventListener('click', () => {
    const bus = state.queue.dequeue();
    if (bus) {
      setFeedback('bus-feedback', `${bus.id} left for ${bus.destination}.`, 'good');
      renderQueue();
    }
  });

  $('reset-queue').addEventListener('click', () => {
    state.queue = new TerminalQueue();
    state.queue.enqueue({ id: 'GBA-104', destination: 'Grand Anse', seats: 18 });
    state.queue.enqueue({ id: 'GBA-217', destination: 'Gouyave', seats: 22 });
    state.queue.enqueue({ id: 'GBA-330', destination: 'Grenville', seats: 30 });
    setFeedback('bus-feedback', 'Sample queue restored.', 'good');
    renderQueue();
  });
}

/* ===========================================================================
 * Stop directory (BST)
 * ======================================================================== */

/** Update the tree size and height pills. */
function renderTreeStats() {
  $('tree-size').textContent = `${state.bst.size} stops`;
  $('tree-height').textContent = `height ${state.bst.height()}`;
}

/** Run a BST search and show the result and comparison count. */
function runSearch() {
  const query = $('bst-search').value.trim();
  if (!query) {
    setFeedback('bst-result', 'Type a stop name to search.', 'warn');
    return;
  }

  const { record, found, steps } = state.bst.search(query);
  $('fact-comparisons').textContent = steps;

  if (found) {
    setFeedback(
      'bst-result',
      `Found "${record.name}" in the ${record.parish} parish after ${steps} comparison${steps === 1 ? '' : 's'}.`,
      'good'
    );
  } else {
    setFeedback(
      'bst-result',
      `"${query}" is not in the directory. Searched ${steps} node${steps === 1 ? '' : 's'}.`,
      'warn'
    );
  }
}

/** Render every stop in alphabetical order from an in-order traversal. */
function showAllStops() {
  const list = $('bst-list');
  list.innerHTML = '';

  const records = state.bst.inOrder();
  records.forEach((record) => {
    const item = document.createElement('li');
    item.className = 'directory-item';

    const name = document.createElement('span');
    name.className = 'stop-name';
    name.textContent = record.name;

    const parish = document.createElement('span');
    parish.className = 'stop-parish';
    parish.textContent = record.parish || 'Parish not set';

    item.appendChild(name);
    item.appendChild(parish);
    list.appendChild(item);
  });

  $('bst-list-empty').hidden = records.length !== 0;
}

/** Wire the search box and the directory buttons. */
function setupStopsPanel() {
  $('bst-search').addEventListener('input', () => {
    if ($('bst-search').value.trim() === '') {
      setFeedback('bst-result', '', '');
      $('fact-comparisons').textContent = '—';
      return;
    }
    runSearch();
  });

  $('bst-search-btn').addEventListener('click', runSearch);
  $('bst-show-all').addEventListener('click', showAllStops);

  renderTreeStats();
}

/* ===========================================================================
 * Departures (insertion sort vs bubble sort)
 * ======================================================================== */

/** Redraw the departures table. */
function renderDepartures() {
  const body = $('departures-body');
  body.innerHTML = '';

  state.departures.forEach((departure) => {
    const row = document.createElement('tr');

    const time = document.createElement('td');
    time.textContent = formatTime(departure.time);
    time.className = 'mono';

    const route = document.createElement('td');
    route.textContent = departure.route;

    const destination = document.createElement('td');
    destination.textContent = departure.destination;

    row.appendChild(time);
    row.appendChild(route);
    row.appendChild(destination);
    body.appendChild(row);
  });
}

/** Update the big statistic cards after a sort. */
function showSortStats(name, stats, complexity) {
  $('algo-name').textContent = name;
  $('algo-comparisons').textContent = stats.comparisons.toLocaleString();
  $('algo-moves').textContent = stats.moves.toLocaleString();
  $('algo-complexity').textContent = complexity;
}

/** Sort with insertion sort and show its statistics. */
function sortWithInsertion() {
  const result = insertionSortByTime(state.departures);
  state.departures = result.sorted;
  showSortStats('Insertion sort', result, 'O(n²) worst · O(n) best');
  renderDepartures();
  runComparison();
}

/** Sort with bubble sort and show its statistics. */
function sortWithBubble() {
  const result = bubbleSortByTime(state.departures);
  state.departures = result.sorted;
  showSortStats('Bubble sort', result, 'O(n²) worst · O(n) best');
  renderDepartures();
  runComparison();
}

/**
 * Run both algorithms on the same shuffled copy of the departures so the
 * comparison is fair regardless of how the table is currently ordered.
 */
function runComparison() {
  const base = shuffled(state.departures);
  const insertion = insertionSortByTime(base);
  const bubble = bubbleSortByTime(base);

  $('cmp-insert-comps').textContent = insertion.comparisons.toLocaleString();
  $('cmp-insert-moves').textContent = insertion.moves.toLocaleString();
  $('cmp-bubble-comps').textContent = bubble.comparisons.toLocaleString();
  $('cmp-bubble-moves').textContent = bubble.moves.toLocaleString();
}

/** Wire the departures buttons. */
function setupDeparturesPanel() {
  $('sort-insertion').addEventListener('click', sortWithInsertion);
  $('sort-bubble').addEventListener('click', sortWithBubble);
  $('shuffle-departures').addEventListener('click', () => {
    state.departures = shuffled(state.departures);
    renderDepartures();
    showSortStats('—', { comparisons: 0, moves: 0 }, '—');
    $('algo-comparisons').textContent = '—';
    $('algo-moves').textContent = '—';
    runComparison();
  });
}

/* ===========================================================================
 * Feedback helper
 * ======================================================================== */

/** Write a status message into an element with a colour class. */
function setFeedback(id, message, tone) {
  const element = $(id);
  element.textContent = message;
  element.classList.remove('is-good', 'is-warn');
  if (tone === 'good') {
    element.classList.add('is-good');
  } else if (tone === 'warn') {
    element.classList.add('is-warn');
  }
}

/* ===========================================================================
 * Boot
 * ======================================================================== */

/** Start the app once the DOM is ready. */
function init() {
  seedData();
  setupTabs();
  setupRoutePanel();
  setupTerminalPanel();
  setupStopsPanel();
  setupDeparturesPanel();

  renderRoute();
  renderQueue();
  renderTreeStats();
  renderDepartures();
  showSortStats('—', { comparisons: 0, moves: 0 }, '—');
  runComparison();
}

document.addEventListener('DOMContentLoaded', init);
