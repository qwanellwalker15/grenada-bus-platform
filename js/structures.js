/**
 * structures.js
 * ---------------------------------------------------------------------------
 * Core data structures and algorithms for the Grenada Bus Platform.
 *
 * This file is deliberately free of any DOM code so the structures can be
 * tested on their own. Every class and method is commented to explain what it
 * does and the Big O cost of the operation.
 *
 * Structures
 *   1. RouteList    - doubly linked list of stops on a route.
 *   2. TerminalQueue - FIFO queue of buses waiting at a terminal.
 *   3. StopBST      - binary search tree of every stop, keyed by name.
 *
 * Algorithms
 *   - Insertion sort and bubble sort for the departures board.
 *   - Recursive BST insert, search, in-order traversal and height.
 * ---------------------------------------------------------------------------
 */

'use strict';

/* ===========================================================================
 * 1. Doubly linked list: the stops on a route
 * ======================================================================== */

/**
 * A single stop in the doubly linked list.
 * `prev` and `next` let riders walk a route in both directions.
 */
class StopNode {
  constructor(name, parish = '') {
    this.name = name;     // Stop name (display text)
    this.parish = parish; // Parish the stop belongs to
    this.prev = null;     // Previous stop in the route
    this.next = null;     // Next stop in the route
  }
}

/**
 * RouteList stores the stops of one route in travel order.
 *
 * Why a doubly linked list?
 *   Stops are frequently inserted and removed, and riders need to move both
 *   forward and backward. A linked list inserts/removes in O(1) once the node
 *   is known, while an array would shift every later element. Keeping a `tail`
 *   pointer makes appending O(1).
 */
class RouteList {
  constructor() {
    this.head = null;   // First stop
    this.tail = null;   // Last stop (for O(1) appends)
    this._size = 0;     // Cached length so size is O(1)
  }

  /** Number of stops on the route. O(1). */
  get size() {
    return this._size;
  }

  /** True when the route has no stops. O(1). */
  get isEmpty() {
    return this.head === null;
  }

  /** Append a stop to the end of the route. O(1) thanks to `tail`. */
  addStopToEnd(name, parish = '') {
    const node = new StopNode(name, parish);

    if (this.tail === null) {
      // List was empty, so the new node is both head and tail.
      this.head = node;
      this.tail = node;
    } else {
      node.prev = this.tail;  // New node points back to the old last stop.
      this.tail.next = node;  // Old last stop points forward to the new one.
      this.tail = node;       // Tail now marks the new last stop.
    }
    this._size += 1;
  }

  /** Add a stop to the front of the route. O(1). */
  addStopToFront(name, parish = '') {
    const node = new StopNode(name, parish);

    if (this.head === null) {
      this.head = node;
      this.tail = node;
    } else {
      node.next = this.head;  // New node points forward to the old first stop.
      this.head.prev = node;  // Old first stop points back to the new one.
      this.head = node;       // Head now marks the new first stop.
    }
    this._size += 1;
  }

  /**
   * Insert a new stop directly after `target`.
   * The scan for `target` is O(n); the relinking itself is O(1).
   * Returns true on success, false if `target` does not exist.
   */
  insertAfter(target, name, parish = '') {
    const targetNode = this.findStop(target).node;
    if (targetNode === null) {
      return false;
    }

    const node = new StopNode(name, parish);
    node.prev = targetNode;
    node.next = targetNode.next;

    if (targetNode.next !== null) {
      targetNode.next.prev = node; // Patch the node that used to follow target.
    } else {
      this.tail = node;            // Target was the tail, so update the tail.
    }
    targetNode.next = node;        // Link target forward to the new node.
    this._size += 1;
    return true;
  }

  /**
   * Remove the first stop whose name matches.
   * Returns true if something was removed. O(n) to locate the node.
   */
  removeStop(name) {
    const node = this.findStop(name).node;
    if (node === null) {
      return false;
    }

    // Fix the previous node's forward pointer (or the head).
    if (node.prev !== null) {
      node.prev.next = node.next;
    } else {
      this.head = node.next;
    }

    // Fix the next node's backward pointer (or the tail).
    if (node.next !== null) {
      node.next.prev = node.prev;
    } else {
      this.tail = node.prev;
    }

    this._size -= 1;
    return true;
  }

  /**
   * Linear search for a stop by name.
   * Returns { node, steps } where steps is the number of stops compared, so the
   * UI can show the O(n) cost.
   */
  findStop(name) {
    let current = this.head;
    let steps = 0;

    while (current !== null) {
      steps += 1;
      if (current.name === name) {
        return { node: current, steps };
      }
      current = current.next;
    }
    return { node: null, steps };
  }

  /** Every stop from head to tail, as an array. O(n). */
  toArray() {
    const out = [];
    for (let current = this.head; current !== null; current = current.next) {
      out.push(current);
    }
    return out;
  }

  /** Every stop from tail to head, using the `prev` pointers. O(n). */
  toArrayReverse() {
    const out = [];
    for (let current = this.tail; current !== null; current = current.prev) {
      out.push(current);
    }
    return out;
  }
}

/* ===========================================================================
 * 2. FIFO queue: buses waiting at a terminal
 * ======================================================================== */

/** A node in the linked queue. */
class BusNode {
  constructor(bus) {
    this.bus = bus; // The Bus record
    this.next = null;
  }
}

/**
 * TerminalQueue keeps buses in the order they arrived.
 *
 * Why a queue?
 *   Buses must leave in the order they joined the line (first-in, first-out).
 *   A linked queue with front and rear pointers performs both enqueue and
 *   dequeue in O(1).
 */
class TerminalQueue {
  constructor() {
    this.front = null; // Next bus to leave
    this.rear = null;  // Last bus to join
    this._size = 0;
  }

  /** Number of waiting buses. O(1). */
  get size() {
    return this._size;
  }

  /** True when the terminal line is empty. O(1). */
  get isEmpty() {
    return this.front === null;
  }

  /** Add a bus to the back of the line. O(1). */
  enqueue(bus) {
    const node = new BusNode(bus);

    if (this.rear === null) {
      this.front = node;
      this.rear = node;
    } else {
      this.rear.next = node; // Old rear points to the new bus.
      this.rear = node;      // New bus becomes the rear.
    }
    this._size += 1;
  }

  /** Remove and return the bus at the front, or null if empty. O(1). */
  dequeue() {
    if (this.front === null) {
      return null;
    }
    const bus = this.front.bus;
    this.front = this.front.next; // Advance the front.
    if (this.front === null) {
      this.rear = null;           // Queue is now empty.
    }
    this._size -= 1;
    return bus;
  }

  /** Return the front bus without removing it, or null. O(1). */
  peek() {
    return this.front === null ? null : this.front.bus;
  }

  /** Every waiting bus from front to rear. O(n). */
  toArray() {
    const out = [];
    for (let current = this.front; current !== null; current = current.next) {
      out.push(current.bus);
    }
    return out;
  }
}

/* ===========================================================================
 * 3. Binary search tree: every stop, keyed by name
 * ======================================================================== */

/** A node in the binary search tree. */
class TreeNode {
  constructor(record) {
    this.record = record; // { name, parish }
    this.left = null;
    this.right = null;
  }
}

/**
 * StopBST indexes every known stop by name.
 *
 * Why a BST?
 *   Commuters search stops by name. A balanced BST finds a name in O(log n)
 *   comparisons on average, and an in-order traversal lists every stop in
 *   alphabetical order. The worst case is O(n) if the tree becomes a chain,
 *   which is why the app reports the tree height.
 */
class StopBST {
  constructor() {
    this.root = null;
    this._size = 0;
  }

  /** Number of records stored. O(1). */
  get size() {
    return this._size;
  }

  /**
   * Insert a stop. Duplicate names are ignored.
   * Returns true if a new record was added. O(h) where h is the tree height.
   */
  insert(name, parish = '') {
    const record = { name, parish };
    const result = this._insertHelper(this.root, record);
    this.root = result.node;
    if (result.inserted) {
      this._size += 1;
    }
    return result.inserted;
  }

  /**
   * Recursive insert helper.
   * Smaller names go left, larger names go right, duplicates are ignored.
   */
  _insertHelper(node, record) {
    if (node === null) {
      return { node: new TreeNode(record), inserted: true };
    }

    if (record.name < node.record.name) {
      const left = this._insertHelper(node.left, record);
      node.left = left.node;
      return { node, inserted: left.inserted };
    }
    if (record.name > node.record.name) {
      const right = this._insertHelper(node.right, record);
      node.right = right.node;
      return { node, inserted: right.inserted };
    }
    return { node, inserted: false }; // Duplicate key.
  }

  /**
   * Search for a stop by name.
   * Returns { record, found, steps } so the UI can show how many comparisons
   * were needed. O(h) time and O(1) extra space because the walk is iterative.
   */
  search(name) {
    let steps = 0;

    // Iterative walk: each comparison moves one level down the tree.
    let current = this.root;
    while (current !== null) {
      steps += 1;
      if (name === current.record.name) {
        return { record: current.record, found: true, steps };
      }
      current = name < current.record.name ? current.left : current.right;
    }
    return { record: null, found: false, steps };
  }

  /** Every record in alphabetical order (left, node, right). O(n). */
  inOrder() {
    const out = [];
    this._inOrderHelper(this.root, out);
    return out;
  }

  /** Recursive in-order traversal. */
  _inOrderHelper(node, out) {
    if (node === null) {
      return;
    }
    this._inOrderHelper(node.left, out);  // Smaller names first.
    out.push(node.record);                // Then this node.
    this._inOrderHelper(node.right, out); // Then larger names.
  }

  /** Height of the tree in edges (empty tree = 0). O(n). */
  height() {
    return this._heightHelper(this.root);
  }

  /** Recursive height helper. */
  _heightHelper(node) {
    if (node === null) {
      return 0;
    }
    const left = this._heightHelper(node.left);
    const right = this._heightHelper(node.right);
    return 1 + Math.max(left, right);
  }
}

/* ===========================================================================
 * 4. Sorting algorithms for the departures board
 * ======================================================================== */

/**
 * Insertion sort by departure time.
 *
 * Front of the array is treated as sorted; each new key is shifted left into
 * place. Stable, adaptive (O(n) when nearly sorted), O(n^2) worst case, O(1)
 * extra space.
 *
 * @param {Array} departures - array of { time, route, destination }
 * @returns {{sorted: Array, comparisons: number, moves: number}}
 */
function insertionSortByTime(departures) {
  const sorted = departures.slice(); // Work on a copy; never mutate the input.
  let comparisons = 0;
  let moves = 0;

  for (let i = 1; i < sorted.length; i += 1) {
    const key = sorted[i]; // The departure we are inserting.
    let j = i - 1;

    // Shift every later departure one slot to the right.
    while (j >= 0) {
      comparisons += 1;
      if (sorted[j].time <= key.time) {
        break; // Correct slot found (<= keeps the sort stable).
      }
      sorted[j + 1] = sorted[j];
      moves += 1;
      j -= 1;
    }

    sorted[j + 1] = key; // Drop the key into the gap.
    moves += 1;
  }

  return { sorted, comparisons, moves };
}

/**
 * Bubble sort by departure time.
 *
 * Compares neighbours and swaps out-of-order pairs. The early-exit flag makes
 * already-sorted data O(n). Stable, O(1) extra space, O(n^2) worst case.
 *
 * @param {Array} departures - array of { time, route, destination }
 * @returns {{sorted: Array, comparisons: number, moves: number}}
 */
function bubbleSortByTime(departures) {
  const sorted = departures.slice();
  let comparisons = 0;
  let moves = 0;
  const n = sorted.length;

  for (let pass = 0; pass < n - 1; pass += 1) {
    let swapped = false;

    // The last `pass` items are already in place.
    for (let i = 0; i < n - 1 - pass; i += 1) {
      comparisons += 1;
      if (sorted[i].time > sorted[i + 1].time) {
        const temp = sorted[i];
        sorted[i] = sorted[i + 1];
        sorted[i + 1] = temp;
        moves += 2; // A swap writes two elements.
        swapped = true;
      }
    }

    if (!swapped) {
      break; // Nothing moved, so the array is sorted.
    }
  }

  return { sorted, comparisons, moves };
}

/* ===========================================================================
 * 5. Sample data for Grenada
 * ======================================================================== */

/** The default stops on the St. George's -> Grand Anse route, in order. */
const SAMPLE_ROUTE = [
  { name: "St. George's Bus Terminal", parish: 'Saint George' },
  { name: 'The Carenage', parish: 'Saint George' },
  { name: 'Melville Street', parish: 'Saint George' },
  { name: 'Grand Anse Beach', parish: 'Saint George' },
  { name: 'Morne Rouge', parish: 'Saint George' },
  { name: 'True Blue', parish: 'Saint George' },
  { name: 'Calliste', parish: 'Saint George' },
];

/** Extra stops used to build a richer search tree. */
const SAMPLE_EXTRA_STOPS = [
  { name: 'Gouyave', parish: 'Saint John' },
  { name: 'Grenville', parish: 'Saint Andrew' },
  { name: 'Sauteurs', parish: 'Saint Patrick' },
  { name: "St. David's", parish: 'Saint David' },
  { name: 'Hillsborough', parish: 'Carriacou' },
];

/** Sample departures from the St. George's terminal. */
const SAMPLE_DEPARTURES = [
  { time: 8 * 60 + 30, route: "St. George's -> Grenville", destination: 'Grenville' },
  { time: 7 * 60 + 0, route: "St. George's -> Grand Anse", destination: 'Grand Anse' },
  { time: 9 * 60 + 15, route: "St. George's -> Sauteurs", destination: 'Sauteurs' },
  { time: 7 * 60 + 45, route: "St. George's -> Grand Anse", destination: 'Grand Anse' },
  { time: 8 * 60 + 0, route: "St. George's -> Gouyave", destination: 'Gouyave' },
  { time: 6 * 60 + 45, route: "St. George's -> Hillsborough", destination: 'Hillsborough' },
  { time: 8 * 60 + 15, route: "St. George's -> Grand Anse", destination: 'Grand Anse' },
  { time: 9 * 60 + 0, route: "St. George's -> St. David's", destination: "St. David's" },
  { time: 7 * 60 + 30, route: "St. George's -> Grenville", destination: 'Grenville' },
  { time: 8 * 60 + 45, route: "St. George's -> Gouyave", destination: 'Gouyave' },
];
