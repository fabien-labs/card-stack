// For safe inputs with types
import { z } from 'zod';

/* 
  ==========================================================
  Card Stack
  ========================================================== 
*/

/* ==========================================================
  User input processing
*/

const CardStackOptionsSchema = z.object({
  rotationMinMax: z
    .tuple([z.number(), z.number()])
    .default([-10, 10])
    .refine(([min, max]) => min <= max, {
      message: 'rotationMinMax[0] must be <= rotationMinMax[1]',
    }),

  intervalMs: z.number().positive().default(500),

  randomSeed: z.string().default(''),

  changeRotationOnChange: z.boolean().default(false),
});

type CardStackOptions = z.infer<typeof CardStackOptionsSchema>;

// Helper: Merge that ignores `undefined` (does not accidentally overwrite defaults)
function resolveOptions(input: unknown): CardStackOptions {
  const parsed = CardStackOptionsSchema.parse(input);

  // children special case: Default = Container children
  return {
    ...parsed,
  };
}

function resolveContainer(container: HTMLElement | string): HTMLElement {
  const el = typeof container === 'string' ? document.querySelector(container) : container;

  if (!(el instanceof HTMLElement)) {
    throw new Error('CardStack: Container not found.');
  }

  return el;
}

// Randomrotation Seed Hashing function
function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hashStringToInt(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/* ==========================================================
  Main class
*/
export default class CardStack {
  private container: HTMLElement;
  private readonly children: HTMLElement[];
  private readonly options: CardStackOptions;
  private resizeObserver: ResizeObserver;

  // current active card status
  private cardIndex: number = 1;

  // Index that increases whenever cards are updated / in use (to generate different random values)
  private continuousIndex: number = 1;

  // Animation interval
  private intervalID: null | ReturnType<typeof setInterval> = null;

  // Saves the status of styles for containers and children
  // so that it can be restored later with “destroy.”
  private styleBackup: {
    container: string | null;
    children?: (string | null)[];
  } | null = null;

  constructor(container: HTMLElement | string, options: unknown = {}) {
    // Get children
    this.container = resolveContainer(container);
    const children = Array.from(this.container.children).filter(
      (el): el is HTMLElement => el instanceof HTMLElement
    );
    if (children.length === 0) {
      throw new Error('CardStack: Container has no child elements.');
    }
    this.children = children;

    // Resolve User Inputs/defaults
    this.options = resolveOptions(options);

    // StyleBackup for Destroy method
    this.styleBackup = {
      container: this.container.getAttribute('style'),
      children: this.children.map((card) => card.getAttribute('style')),
    };

    // Resize Observer for Card-sizes
    this.resizeObserver = new ResizeObserver(this.resizeChildren);
  }

  // Initial setup
  public setup() {
    this.stop(); // stop animation if running
    this.show(); // make sure it's visible
    this.cardIndex = 1; // reset to first card
    this.continuousIndex = 1; // reset continuous index

    // Container
    this.container.style.position = 'relative';
    this.container.style.width = '100%';
    this.container.style.height = '100%';
    this.container.style.isolation = 'isolate';
    this.container.style.contain = 'layout style';
    this.container.style.willChange = 'width, height';

    this.container.setAttribute('role', 'list');
    this.children.forEach((card) => card.setAttribute('role', 'listitem'));

    // Cards
    this.children.forEach((card, index) => {
      // Random rotation value
      let randomRotation = this.randomGenerator(index);

      // Card styles
      card.style.position = 'absolute';
      card.style.top = '50%';
      card.style.left = '50%';
      card.style.transform = `
        translate(-50%, -50%)
        rotate(${randomRotation}deg)
      `;
    });

    this.updateStack(this.cardIndex);

    // Use resize Observer on every Element
    this.resizeObserver.disconnect();
    this.resizeObserver.observe(this.container);
    this.resizeChildren();
  }

  // Destroy instance and clean up
  public destroy() {
    this.stop(); // stop animation if running
    this.show(); // make sure it's visible
    this.cardIndex = 1; // reset to first card

    // Restore container styles
    if (this.styleBackup?.container !== null && this.styleBackup?.container !== undefined) {
      this.container.setAttribute('style', this.styleBackup?.container);
    } else {
      this.container.removeAttribute('style');
    }

    // Restore children styles
    if (this.children && this.styleBackup?.children) {
      this.children.forEach((card, index) => {
        const prevStyle = this.styleBackup?.children?.[index];
        if (prevStyle != null) {
          card.setAttribute('style', prevStyle as string);
        } else {
          card.removeAttribute('style');
        }
      });
    }

    // Remove resize Observer on every Element
    this.resizeObserver?.disconnect();
  }

  // Move to next/previous card (used for animations)
  public next() {
    this.cardIndex = this.getNextVisibleIndex(1);
    this.updateStack(this.cardIndex);
  }

  public previous() {
    this.cardIndex = this.getNextVisibleIndex(-1);
    this.updateStack(this.cardIndex);
  }

  // Go to specific card
  public goTo(index: number) {
    if (index < 1 || index > this.getTotalCards()) return;

    this.cardIndex = index;
    this.updateStack(this.cardIndex);
  }

  // Show/hide cards
  public show() {
    this.container.style.visibility = 'visible';
  }
  public hide() {
    this.container.style.visibility = 'hidden';
  }

  // Animation
  public start() {
    if (this.intervalID === null) {
      this.intervalID = setInterval(() => {
        this.next();
      }, this.options.intervalMs);
    }
  }
  public stop() {
    if (this.intervalID !== null) {
      clearInterval(this.intervalID);
      this.intervalID = null;
    }
  }

  /* ==========================================================
    Get status methods
  */
  // Get current card index
  public getCurrentIndex(): number {
    return this.cardIndex;
  }
  // Get total number of cards
  public getTotalCards(): number {
    return this.children.length;
  }

  /* ==========================================================
    Private helper methods
  */

  // Changes the cards
  private updateStack(newIndex: number) {
    this.children.forEach((card, index: number) => {
      this.continuousIndex++;
      const isActive = index === newIndex - 1;

      card.style.zIndex = isActive ? '2' : '1';

      if (isActive) {
        card.removeAttribute('aria-hidden');
        card.style.pointerEvents = 'auto';
        this.toggleInteractivity(card, true);
      } else {
        card.setAttribute('aria-hidden', 'true');
        card.style.pointerEvents = 'none';
        this.toggleInteractivity(card, false);
      }

      if (this.options.changeRotationOnChange && isActive) {
        const randomRotation = this.randomGenerator(index);
        card.style.transform = `
          translate(-50%, -50%)
          rotate(${randomRotation}deg)
        `;
      }
    });
  }
  private toggleInteractivity(card: HTMLElement, enabled: boolean) {
    // Select all potentially focusable elements
    const focusable = card.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    focusable.forEach((el) => {
      if (enabled) {
        el.removeAttribute('tabindex');
      } else {
        // Prevents keyboard focus on hidden cards
        el.setAttribute('tabindex', '-1');
      }
    });
  }

  // Find next visible card index in given direction (1 = forward, -1 = backward) For "next" and "previous"
  private getNextVisibleIndex(direction: 1 | -1): number {
    const total = this.getTotalCards();
    let nextIndex = this.cardIndex;

    // in this direction (forward or backward)
    // until you find a visible card or everything is through
    for (let i = 0; i < total; i++) {
      nextIndex += direction;

      // Loop around the stack
      if (nextIndex > total) nextIndex = 1;
      if (nextIndex < 1) nextIndex = total;

      const card = this.children[nextIndex - 1] as HTMLElement;
      if (card.style.visibility !== 'hidden') {
        return nextIndex;
      }
    }

    return this.cardIndex; // if no visible card is found
  }

  // Resizing children / width and height
  private resizeChildren = () => {
    const containerHeight = this.container.clientHeight;
    const containerWidth = this.container.clientWidth;

    // 1. Alle Maße synchron lesen
    const measurements = this.children.map((card) => {
      return {
        card,
        w: card.scrollWidth,
        h: card.scrollHeight,
      };
    });

    // 2. Das Schreiben in den nächsten Frame schieben
    requestAnimationFrame(() => {
      measurements.forEach(({ card, w, h }) => {
        const isWide = w / containerWidth > h / containerHeight;

        // Nur ändern, wenn nötig, um unnötige DOM-Mutationen zu vermeiden
        const newWidth = isWide ? '100%' : 'auto';
        const newHeight = isWide ? 'auto' : '100%';

        if (card.style.width !== newWidth) card.style.width = newWidth;
        if (card.style.height !== newHeight) card.style.height = newHeight;
      });
    });
  };

  // Generate random numbers
  private randomGenerator(index = 0): number {
    const { randomSeed, rotationMinMax } = this.options;
    const [min, max] = rotationMinMax;

    if (randomSeed) {
      const baseSeed = hashStringToInt(randomSeed);
      const rng = mulberry32(baseSeed + index + this.continuousIndex);
      return rng() * (max - min) + min;
    }

    return Math.random() * (max - min) + min;
  }
}

export type { CardStackOptions };
