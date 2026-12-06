export const digits = (value: string) => value.replace(/\D/g, '');

export function maskDocument(value: string) {
  const number = digits(value).slice(0, 14);
  if (number.length > 11) return number.slice(0,2) + (number.length>2?'.'+number.slice(2,5):'') + (number.length>5?'.'+number.slice(5,8):'') + (number.length>8?'/'+number.slice(8,12):'') + (number.length>12?'-'+number.slice(12):'');
  return number.slice(0,3) + (number.length>3?'.'+number.slice(3,6):'') + (number.length>6?'.'+number.slice(6,9):'') + (number.length>9?'-'+number.slice(9):'');
}

export function maskPhone(value: string) {
  const number = digits(value).slice(0, 11);
  if (number.length <= 2) return number ? `(${number}` : '';
  const area = number.slice(0, 2), local = number.slice(2);
  const split = local.length > 8 ? 5 : 4;
  return `(${area}) ${local.slice(0, split)}${local.length > split ? '-' + local.slice(split) : ''}`;
}
