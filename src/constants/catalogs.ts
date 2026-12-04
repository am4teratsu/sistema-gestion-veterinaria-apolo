export const PREDEFINED_SPECIES = ['Perro', 'Gato', 'Conejo', 'Cobaya', 'Hamster', 'Ave', 'Huron', 'Tortuga', 'Erizo'] as const;

export const OTHER_SPECIES_OPTION = 'Otra' as const;

export const SPECIES_OPTIONS = [
  ...PREDEFINED_SPECIES,
  OTHER_SPECIES_OPTION,
] as const;

export type PredefinedSpecies = (typeof PREDEFINED_SPECIES)[number];
export type SpeciesOption = (typeof SPECIES_OPTIONS)[number];

export const BREEDS_BY_SPECIES: Record<PredefinedSpecies, readonly string[]> = {
  Perro: [
    'Akita',
    'Beagle',
    'Bichón Frisé',
    'Border Collie',
    'Boxer',
    'Bulldog',
    'Bulldog Francés',
    'Bulldog Inglés',
    'Caniche',
    'Chihuahua',
    'Chow Chow',
    'Cocker Spaniel',
    'Dachshund (Salchicha)',
    'Dálmata',
    'Doberman',
    'Dogo Argentino',
    'Fox Terrier',
    'Golden Retriever',
    'Gran Danés',
    'Husky Siberiano',
    'Jack Russell Terrier',
    'Labrador',
    'Maltés',
    'Mastín',
    'Pastor Alemán',
    'Pastor Australiano',
    'Pekinés',
    'Pinscher Miniatura',
    'Pitbull',
    'Pomerania',
    'Pug',
    'Rottweiler',
    'Samoyedo',
    'San Bernardo',
    'Schnauzer',
    'Shar Pei',
    'Shiba Inu',
    'Shih Tzu',
    'Weimaraner',
    'Yorkshire Terrier',
    'Mestizo',
  ],
  Gato: [
    'Abisinio',
    'Angora',
    'Azul Ruso',
    'Bengalí',
    'Birmano',
    'Bombay',
    'Bosque de Noruega',
    'Británico de Pelo Corto',
    'Común Europeo',
    'Exótico de Pelo Corto',
    'Himalayo',
    'Maine Coon',
    'Munchkin',
    'Oriental',
    'Persa',
    'Ragdoll',
    'Scottish Fold',
    'Siamés',
    'Siberiano',
    'Sphynx (Esfinge)',
    'Mestizo',
  ],
  Conejo: [
    'Angora',
    'Belier',
    'Cabeza de León',
    'Californiano',
    'Chinchilla',
    'Enano Holandés',
    'Gigante de Flandes',
    'Holland Lop',
    'Mariposa',
    'Mini Lop',
    'Mini Rex',
    'Nueva Zelanda',
    'Rex',
    'Mestizo',
  ],
  Cobaya: [
    'Abisinia',
    'Americana',
    'Coronet',
    'Peruana',
    'Rex',
    'Sheltie (Silkie)',
    'Skinny',
    'Teddy',
    'Texel',
    'Mestizo',
  ],
  Hamster: [
    'Campbell',
    'Chino',
    'Roborovski',
    'Ruso',
    'Sirio (Dorado)',
    'Mestizo',
  ],
  Ave: [
    'Agapornis',
    'Cacatúa',
    'Canario',
    'Diamante Mandarín',
    'Guacamayo',
    'Jilguero',
    'Loro',
    'Ninfa (Carolina)',
    'Periquito Australiano',
    'Otra',
  ],
  Huron: [
    'Albino',
    'Canela',
    'Champán',
    'Estándar',
    'Sable',
    'Silver',
    'Otro',
  ],
  Tortuga: [
    'De Caja',
    'De Orejas Rojas',
    'De Tierra',
    'Mora',
    'Rusa',
    'Otra',
  ],
  Erizo: [
    'Pigmeo Africano',
    'Otro',
  ],
};

export function isPredefinedSpecies(
  species: string
): species is PredefinedSpecies {
  return (PREDEFINED_SPECIES as readonly string[]).includes(species);
}

export function getBreedsForSpecies(speciesOption: string): readonly string[] {
  if (isPredefinedSpecies(speciesOption)) {
    return BREEDS_BY_SPECIES[speciesOption];
  }
  return [];
}

export function isBreedValidForSpecies(
  speciesOption: string,
  breed: string
): boolean {
  const trimmedBreed = breed.trim();
  if (!trimmedBreed) return true;

  if (speciesOption === OTHER_SPECIES_OPTION) {
    return true;
  }

  if (isPredefinedSpecies(speciesOption)) {
    return BREEDS_BY_SPECIES[speciesOption].includes(trimmedBreed);
  }

  return false;
}
