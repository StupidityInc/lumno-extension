// IUPAC names and symbols in atomic-number order. Values are the central
// estimates from CIAAW's 2024 abridged standard atomic weights. Omitted
// weights have no CIAAW standard value.
// https://iupac.org/what-we-do/periodic-table-of-elements/
// https://ciaaw.org/abridged-atomic-weights.htm
const PERIODIC_TABLE = [
  ['H', 'Hydrogen', '1.0080'],
  ['He', 'Helium', '4.0026'],
  ['Li', 'Lithium', '6.94'],
  ['Be', 'Beryllium', '9.0122'],
  ['B', 'Boron', '10.81'],
  ['C', 'Carbon', '12.011'],
  ['N', 'Nitrogen', '14.007'],
  ['O', 'Oxygen', '15.999'],
  ['F', 'Fluorine', '18.998'],
  ['Ne', 'Neon', '20.180'],
  ['Na', 'Sodium', '22.990'],
  ['Mg', 'Magnesium', '24.305'],
  ['Al', 'Aluminium', '26.982'],
  ['Si', 'Silicon', '28.085'],
  ['P', 'Phosphorus', '30.974'],
  ['S', 'Sulfur', '32.06'],
  ['Cl', 'Chlorine', '35.45'],
  ['Ar', 'Argon', '39.95'],
  ['K', 'Potassium', '39.098'],
  ['Ca', 'Calcium', '40.078'],
  ['Sc', 'Scandium', '44.956'],
  ['Ti', 'Titanium', '47.867'],
  ['V', 'Vanadium', '50.942'],
  ['Cr', 'Chromium', '51.996'],
  ['Mn', 'Manganese', '54.938'],
  ['Fe', 'Iron', '55.845'],
  ['Co', 'Cobalt', '58.933'],
  ['Ni', 'Nickel', '58.693'],
  ['Cu', 'Copper', '63.546'],
  ['Zn', 'Zinc', '65.38'],
  ['Ga', 'Gallium', '69.723'],
  ['Ge', 'Germanium', '72.630'],
  ['As', 'Arsenic', '74.922'],
  ['Se', 'Selenium', '78.971'],
  ['Br', 'Bromine', '79.904'],
  ['Kr', 'Krypton', '83.798'],
  ['Rb', 'Rubidium', '85.468'],
  ['Sr', 'Strontium', '87.62'],
  ['Y', 'Yttrium', '88.906'],
  ['Zr', 'Zirconium', '91.222'],
  ['Nb', 'Niobium', '92.906'],
  ['Mo', 'Molybdenum', '95.95'],
  ['Tc', 'Technetium'],
  ['Ru', 'Ruthenium', '101.07'],
  ['Rh', 'Rhodium', '102.91'],
  ['Pd', 'Palladium', '106.42'],
  ['Ag', 'Silver', '107.87'],
  ['Cd', 'Cadmium', '112.41'],
  ['In', 'Indium', '114.82'],
  ['Sn', 'Tin', '118.71'],
  ['Sb', 'Antimony', '121.76'],
  ['Te', 'Tellurium', '127.60'],
  ['I', 'Iodine', '126.90'],
  ['Xe', 'Xenon', '131.29'],
  ['Cs', 'Caesium', '132.91'],
  ['Ba', 'Barium', '137.33'],
  ['La', 'Lanthanum', '138.91'],
  ['Ce', 'Cerium', '140.12'],
  ['Pr', 'Praseodymium', '140.91'],
  ['Nd', 'Neodymium', '144.24'],
  ['Pm', 'Promethium'],
  ['Sm', 'Samarium', '150.36'],
  ['Eu', 'Europium', '151.96'],
  ['Gd', 'Gadolinium', '157.25'],
  ['Tb', 'Terbium', '158.93'],
  ['Dy', 'Dysprosium', '162.50'],
  ['Ho', 'Holmium', '164.93'],
  ['Er', 'Erbium', '167.26'],
  ['Tm', 'Thulium', '168.93'],
  ['Yb', 'Ytterbium', '173.05'],
  ['Lu', 'Lutetium', '174.97'],
  ['Hf', 'Hafnium', '178.49'],
  ['Ta', 'Tantalum', '180.95'],
  ['W', 'Tungsten', '183.84'],
  ['Re', 'Rhenium', '186.21'],
  ['Os', 'Osmium', '190.23'],
  ['Ir', 'Iridium', '192.22'],
  ['Pt', 'Platinum', '195.08'],
  ['Au', 'Gold', '196.97'],
  ['Hg', 'Mercury', '200.59'],
  ['Tl', 'Thallium', '204.38'],
  ['Pb', 'Lead', '207.2'],
  ['Bi', 'Bismuth', '208.98'],
  ['Po', 'Polonium'],
  ['At', 'Astatine'],
  ['Rn', 'Radon'],
  ['Fr', 'Francium'],
  ['Ra', 'Radium'],
  ['Ac', 'Actinium'],
  ['Th', 'Thorium', '232.04'],
  ['Pa', 'Protactinium', '231.04'],
  ['U', 'Uranium', '238.03'],
  ['Np', 'Neptunium'],
  ['Pu', 'Plutonium'],
  ['Am', 'Americium'],
  ['Cm', 'Curium'],
  ['Bk', 'Berkelium'],
  ['Cf', 'Californium'],
  ['Es', 'Einsteinium'],
  ['Fm', 'Fermium'],
  ['Md', 'Mendelevium'],
  ['No', 'Nobelium'],
  ['Lr', 'Lawrencium'],
  ['Rf', 'Rutherfordium'],
  ['Db', 'Dubnium'],
  ['Sg', 'Seaborgium'],
  ['Bh', 'Bohrium'],
  ['Hs', 'Hassium'],
  ['Mt', 'Meitnerium'],
  ['Ds', 'Darmstadtium'],
  ['Rg', 'Roentgenium'],
  ['Cn', 'Copernicium'],
  ['Nh', 'Nihonium'],
  ['Fl', 'Flerovium'],
  ['Mc', 'Moscovium'],
  ['Lv', 'Livermorium'],
  ['Ts', 'Tennessine'],
  ['Og', 'Oganesson']
] as const;

const ALIASES: Readonly<Record<string, string>> = { Al: 'aluminum', Cs: 'cesium', S: 'sulphur' };

// PubChem's standard states at 25 °C. Leave superheavy phases unspecified.
// https://pubchem.ncbi.nlm.nih.gov/periodic-table/pdf/Periodic_Table_of_Elements_w_Standard_State_PubChem.pdf
const GASES = new Set(['H', 'He', 'N', 'O', 'F', 'Ne', 'Cl', 'Ar', 'Kr', 'Xe', 'Rn']);
const LIQUIDS = new Set(['Br', 'Hg']);

interface ChemicalElement {
  symbol: string;
  name: string;
  number: number;
  atomicWeight: string | null;
  phase: 'solid' | 'liquid' | 'gas' | null;
}

const ELEMENTS: readonly ChemicalElement[] = PERIODIC_TABLE.map(([symbol, name, atomicWeight], index) => ({
  symbol,
  name,
  number: index + 1,
  atomicWeight: atomicWeight ?? null,
  phase: index >= 103 ? null : GASES.has(symbol) ? 'gas' : LIQUIDS.has(symbol) ? 'liquid' : 'solid'
}));

const ELEMENT_TERMS = ELEMENTS.map(({ symbol, name }) => [symbol.toLowerCase(), name.toLowerCase(), ALIASES[symbol] ?? '']);

function isElementInput(text: string): boolean {
  return /^element(?:\s+(?:[a-z]+|\d+))?$/i.test(text);
}

function findElements(text: string): ChemicalElement[] {
  const query = text.slice('element'.length).trim().toLowerCase();
  if (!query) return [];
  if (/^\d+$/.test(query)) {
    const exact = ELEMENTS[Number(query) - 1];
    return exact ? [exact] : [];
  }
  const exact = ELEMENT_TERMS.findIndex((terms) => terms.includes(query));
  if (exact !== -1) return [ELEMENTS[exact]];

  return ELEMENTS.filter((_, index) => ELEMENT_TERMS[index].some((term) => term.startsWith(query))).slice(0, 5);
}

export { findElements, isElementInput };
