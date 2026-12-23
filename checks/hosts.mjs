export const legacy = "https://simplykateskitchen.github.io/Kitchen-App/";
export const edge = "https://simply-kates-kitchen.mynewline2025s.workers.dev/";
export function host(value = legacy) {
  if (![legacy,edge,"https://simplykateskitchen.shop/","https://www.simplykateskitchen.shop/"].includes(value))
    throw Error("Unknown Kitchen deployment");
  return value;
}
