/** Default catalogue data and presentation metadata from the original prototype. */

const item = (name, price, cost) => ({ n: name, p: price, c: cost });

export const BUSINESS_TEMPLATES = Object.freeze({
  Caterer: [
    item("Chicken plate", 85, 52),
    item("Beef plate", 95, 64),
    item("Cupcakes (dozen)", 120, 60),
    item("Juice (1 litre)", 30, 19)
  ],
  Painter: [
    item("Labour (per hour)", 180, 100),
    item("Paint (5 litres)", 550, 420),
    item("Wall prep (per room)", 350, 180),
    item("Ceiling (per room)", 400, 210)
  ],
  Cleaner: [
    item("Home clean (per visit)", 450, 250),
    item("Deep clean (per room)", 300, 150),
    item("Carpet wash (per room)", 250, 110),
    item("Windows (per hour)", 150, 90)
  ],
  Photographer: [
    item("Photo shoot (per hour)", 600, 200),
    item("Edited photo", 40, 12),
    item("Printed album", 850, 520),
    item("Highlight video", 1200, 500)
  ],
  Other: [
    item("My first item", 100, 60),
    item("Labour (per hour)", 150, 90)
  ]
});

export const BUSINESS_PRESENTATION = Object.freeze({
  Caterer: { accent: "#D97745", icon: "caterer" },
  Painter: { accent: "#4779B8", icon: "painter" },
  Cleaner: { accent: "#36A99A", icon: "cleaner" },
  Photographer: { accent: "#9474C4", icon: "photographer" },
  Other: { accent: "#64706A", icon: "other" }
});

export const BUSINESS_TYPES = Object.freeze(Object.keys(BUSINESS_TEMPLATES));

export function createBusinessCatalog() {
  return Object.fromEntries(
    Object.entries(BUSINESS_TEMPLATES).map(([type, items]) => [
      type,
      items.map(entry => ({ ...entry }))
    ])
  );
}
