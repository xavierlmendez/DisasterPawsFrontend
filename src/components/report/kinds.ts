import type { AnimalKind } from '@/lib/types/common';

export const animalKinds: { value: AnimalKind; label: string }[] = [
  { value: 'DOG', label: 'Dog' },
  { value: 'CAT', label: 'Cat' },
  { value: 'BIRD', label: 'Bird' },
  { value: 'RABBIT', label: 'Rabbit' },
  { value: 'OTHER', label: 'Other' },
];

export function animalKindLabel(kind: string): string {
  return animalKinds.find((k) => k.value === kind)?.label ?? kind;
}
