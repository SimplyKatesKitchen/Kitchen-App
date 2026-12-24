export const primary = "https://simplykateskitchen.com/";
export const legacy = "https://simplykateskitchen.github.io/Kitchen-App/";
export const edge = "https://simply-kates-kitchen.mynewline2025s.workers.dev/";
export const pages = "https://simply-kates-kitchen.pages.dev/";
export function host(value = legacy) {
  if (
    ![
      primary,
      "https://www.simplykateskitchen.com/",
      legacy,
      edge,
      pages,
      "https://simplykateskitchen.com/",
      "https://www.simplykateskitchen.com/",
      "https://simplykateskitchen.shop/",
      "https://www.simplykateskitchen.shop/",
    ].includes(value)
  )
    throw Error("Unknown Kitchen deployment");
  return value;
}

