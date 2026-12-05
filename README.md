# Grenada Bus Platform

A browser-based prototype for Grenada's minibus commuters, built for the
**CIT234 Data Structures and Algorithms** final project.

The app shows the stops on a route in order, searches every known stop by name,
manages the queue of buses waiting at a terminal, and sorts the day's departures
by time. It is written in plain **HTML5, CSS3 and JavaScript (ES6)** with no
frameworks, so every data structure is visible and easy to explain.

## Features

| Feature | Data structure / algorithm |
| --- | --- |
| View a route forward or backward | Doubly linked list (prev / next pointers) |
| Add a stop at the front, end, or after another stop | Doubly linked list insertion |
| Remove a stop from a route | Doubly linked list deletion |
| Search the route by name (shows comparisons) | Linear search, O(n) |
| Join a bus to the terminal line | FIFO queue, enqueue O(1) |
| Dispatch the next bus | FIFO queue, dequeue O(1) |
| Search every stop by name | Binary search tree, O(log n) average |
| List all stops alphabetically | Recursive in-order BST traversal |
| Sort departures by time | Insertion sort, O(n^2) worst / O(n) best |
| Compare two sorting algorithms | Insertion sort vs bubble sort |

## How to run

No installation or build step is needed.

1. Open the project folder.
2. Double-click `index.html` (it runs directly in any modern browser).

Optional, if your browser restricts local files:

```bash
python -m http.server 8000
```

Then open <http://localhost:8000>.

## Project structure

```
grenada-bus-platform/
├── index.html          # Page layout and the four tab panels
├── css/
│   └── styles.css      # Responsive card layout and route/queue visuals
├── js/
│   ├── structures.js   # RouteList, TerminalQueue, StopBST and the sorts
│   └── app.js          # State, rendering and event handlers
└── README.md
```

## Data structures and why

* **Doubly linked list (`RouteList`)** — the stops on a route. Stops are added
  and removed often, and riders need to travel both ways, so each node keeps
  `prev` and `next` pointers. A `tail` pointer makes appending O(1); an array
  would shift every later stop on each insert.
* **Queue (`TerminalQueue`)** — buses waiting at a terminal. Buses must leave in
  the order they arrived (FIFO). A linked queue with front and rear pointers
  gives O(1) enqueue and dequeue.
* **Binary search tree (`StopBST`)** — every stop keyed by name. Average search
  is O(log n) instead of the O(n) linear scan, and an in-order traversal writes
  out the stops in alphabetical order for free.

## Algorithms

### Insertion sort (departures by time)

The app's main sort. It treats the front of the array as sorted and shifts each
new departure left into place. It is stable, adaptive (O(n) when the list is
nearly ordered) and uses O(1) extra space.

### Bubble sort (comparison only)

Kept so the report and the app can compare two sorting algorithms on the same
data. The early-exit flag makes already-sorted input O(n); the worst case is
O(n^2).

### Recursive BST insert, search and traversal

Insert and in-order traversal are recursive. Search is an iterative walk that
counts comparisons, which the UI displays.

## Complexity summary

| Operation | Structure | Time | Space |
| --- | --- | --- | --- |
| Append stop at end | Doubly linked list | O(1) | O(1) |
| Insert after a stop | Doubly linked list | O(n) | O(1) |
| Remove a stop | Doubly linked list | O(n) | O(1) |
| Linear search on route | Doubly linked list | O(n) | O(1) |
| Enqueue / dequeue | Queue | O(1) | O(1) |
| BST insert / search | BST | O(log n) avg, O(n) worst | O(log n) / O(1) |
| In-order traversal | BST | O(n) | O(h) |
| Insertion sort | Array | O(n) best, O(n^2) worst | O(1) |
| Bubble sort | Array | O(n) best, O(n^2) worst | O(1) |

## Sample data

The app starts with the St. George's to Grand Anse route, a few buses waiting at
the terminal, a set of departures, and a stop directory that also includes
Gouyave, Grenville, Sauteurs, St. David's and Hillsborough. All data is defined
near the bottom of `js/structures.js`.

## Author

- **Name:** [Your Name]
- **Student ID:** [Your ID]
- **Course:** CIT234 Data Structures and Algorithms
- **Lecturer:** [Lecturer's Name]

## Licence

Created for academic coursework. Sample place names belong to Grenada.
