export function lightSample(index: number, seed: number): number {
  let bits = Math.imul((index + 1) ^ seed, 0x45d9f3b);
  bits = Math.imul(bits ^ (bits >>> 16), 0x45d9f3b);
  return ((bits ^ (bits >>> 16)) >>> 0) / 4294967296;
}

export function lightsColors(count: number, paletteSize: number): number[] {
  const blockSize = paletteSize * 2;
  const colors: number[] = [];
  for (let block = 0; colors.length < count; block += 1) {
    const slots = Array.from({ length: blockSize }, (_, index) => Math.floor(index / 2));
    for (let index = slots.length - 1; index > 0; index -= 1) {
      const other = Math.floor(lightSample(block * blockSize + index, 0x8bc34a) * (index + 1));
      [slots[index], slots[other]] = [slots[other]!, slots[index]!];
    }
    for (let index = 0; index < slots.length && colors.length < count; index += 1) {
      const color = slots[index]!;
      if (paletteSize > 1 && color === colors.at(-1) && color === colors.at(-2)) {
        const other = slots.findIndex((slot, position) => position > index && slot !== color);
        [slots[index], slots[other]] = [slots[other]!, color];
      }
      colors.push(slots[index]!);
    }
  }
  return colors;
}
