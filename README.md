# CardStack

A lightweight JavaScript utility that stacks elements like a pile of analog photos. It replaces standard lists or sliders with an organic, layered stack where each item is slightly rotated to create a tactile, unpolished look.

## What it does

* **Organic Stacking:** It piles child elements on top of each other using the Z-axis.
* **Randomized Rotation:** Each card is given a unique, random tilt to mimic a real-life deck of cards or a messy pile of prints.
* **Sequential Navigation:** It manages the visibility and order of the stack, allowing you to flip through items one by one.
* **Automatic or Manual:** The stack can be controlled via API calls (next/previous) or set to cycle through cards automatically at a defined interval.

## How it works

The utility takes a simple HTML container and transforms its children into a stack. It handles all the mathematical offsets and rotations while leaving the actual styling and content of the cards entirely up to you. It is designed to be plug-and-play with modern browsers and fits into any layout that requires a compact, interactive content area.

---

*For technical implementation, API methods, and configuration options, see the documentation in packages/script/README.md*