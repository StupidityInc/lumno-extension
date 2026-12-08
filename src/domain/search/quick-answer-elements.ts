// IUPAC element names and symbols, ordered from atomic number 1 through 118.
// https://iupac.org/what-we-do/periodic-table-of-elements/
const PERIODIC_TABLE = [
  ['H', 'Hydrogen'], ['He', 'Helium'], ['Li', 'Lithium'], ['Be', 'Beryllium'],
  ['B', 'Boron'], ['C', 'Carbon'], ['N', 'Nitrogen'], ['O', 'Oxygen'], ['F', 'Fluorine'], ['Ne', 'Neon'],
  ['Na', 'Sodium'], ['Mg', 'Magnesium'], ['Al', 'Aluminium'], ['Si', 'Silicon'], ['P', 'Phosphorus'],
  ['S', 'Sulfur'], ['Cl', 'Chlorine'], ['Ar', 'Argon'], ['K', 'Potassium'], ['Ca', 'Calcium'],
  ['Sc', 'Scandium'], ['Ti', 'Titanium'], ['V', 'Vanadium'], ['Cr', 'Chromium'], ['Mn', 'Manganese'],
  ['Fe', 'Iron'], ['Co', 'Cobalt'], ['Ni', 'Nickel'], ['Cu', 'Copper'], ['Zn', 'Zinc'],
  ['Ga', 'Gallium'], ['Ge', 'Germanium'], ['As', 'Arsenic'], ['Se', 'Selenium'], ['Br', 'Bromine'], ['Kr', 'Krypton'],
  ['Rb', 'Rubidium'], ['Sr', 'Strontium'], ['Y', 'Yttrium'], ['Zr', 'Zirconium'], ['Nb', 'Niobium'],
  ['Mo', 'Molybdenum'], ['Tc', 'Technetium'], ['Ru', 'Ruthenium'], ['Rh', 'Rhodium'], ['Pd', 'Palladium'],
  ['Ag', 'Silver'], ['Cd', 'Cadmium'], ['In', 'Indium'], ['Sn', 'Tin'], ['Sb', 'Antimony'], ['Te', 'Tellurium'],
  ['I', 'Iodine'], ['Xe', 'Xenon'], ['Cs', 'Caesium'], ['Ba', 'Barium'], ['La', 'Lanthanum'], ['Ce', 'Cerium'],
  ['Pr', 'Praseodymium'], ['Nd', 'Neodymium'], ['Pm', 'Promethium'], ['Sm', 'Samarium'], ['Eu', 'Europium'],
  ['Gd', 'Gadolinium'], ['Tb', 'Terbium'], ['Dy', 'Dysprosium'], ['Ho', 'Holmium'], ['Er', 'Erbium'],
  ['Tm', 'Thulium'], ['Yb', 'Ytterbium'], ['Lu', 'Lutetium'], ['Hf', 'Hafnium'], ['Ta', 'Tantalum'],
  ['W', 'Tungsten'], ['Re', 'Rhenium'], ['Os', 'Osmium'], ['Ir', 'Iridium'], ['Pt', 'Platinum'], ['Au', 'Gold'],
  ['Hg', 'Mercury'], ['Tl', 'Thallium'], ['Pb', 'Lead'], ['Bi', 'Bismuth'], ['Po', 'Polonium'], ['At', 'Astatine'],
  ['Rn', 'Radon'], ['Fr', 'Francium'], ['Ra', 'Radium'], ['Ac', 'Actinium'], ['Th', 'Thorium'], ['Pa', 'Protactinium'],
  ['U', 'Uranium'], ['Np', 'Neptunium'], ['Pu', 'Plutonium'], ['Am', 'Americium'], ['Cm', 'Curium'],
  ['Bk', 'Berkelium'], ['Cf', 'Californium'], ['Es', 'Einsteinium'], ['Fm', 'Fermium'], ['Md', 'Mendelevium'],
  ['No', 'Nobelium'], ['Lr', 'Lawrencium'], ['Rf', 'Rutherfordium'], ['Db', 'Dubnium'], ['Sg', 'Seaborgium'],
  ['Bh', 'Bohrium'], ['Hs', 'Hassium'], ['Mt', 'Meitnerium'], ['Ds', 'Darmstadtium'], ['Rg', 'Roentgenium'],
  ['Cn', 'Copernicium'], ['Nh', 'Nihonium'], ['Fl', 'Flerovium'], ['Mc', 'Moscovium'], ['Lv', 'Livermorium'],
  ['Ts', 'Tennessine'], ['Og', 'Oganesson']
] as const;

const ALIASES: Readonly<Record<string, string>> = { Al: 'aluminum', Cs: 'cesium', S: 'sulphur' };
const ELEMENTS = PERIODIC_TABLE.map(([symbol, name], index) => ({
  symbol,
  name,
  number: index + 1,
  lookup: [symbol.toLowerCase(), name.toLowerCase(), String(index + 1), ALIASES[symbol] ?? '']
}));

function isElementInput(text: string): boolean {
  return /^element(?:\s+(?:[a-z]+|\d+))?$/i.test(text);
}

function findElements(text: string): Array<{ symbol: string; name: string; number: number }> {
  const query = text.slice('element'.length).trim().toLowerCase();
  if (!query) return [];
  const matches = ELEMENTS.filter(({ lookup }) => lookup.some((value) => value.startsWith(query)));
  matches.sort((left, right) => Number(right.lookup.includes(query)) - Number(left.lookup.includes(query)));
  return matches.slice(0, 5).map(({ symbol, name, number }) => ({ symbol, name, number }));
}

export { findElements, isElementInput };
