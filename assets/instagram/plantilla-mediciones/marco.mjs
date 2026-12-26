export function mast(num, tag) {
  return `<div class="mast"><img width="52" height="52" src="../../../public/gota.svg" alt="">
 <div class="brand">ALERTA SANITARIA<small>MONITOREO CIUDADANO</small></div>
 <div class="series">${tag}</div><i></i><strong>${String(num).padStart(2, '0')}</strong></div>`
}
export function footer(source) {
  return `<footer><span>${source}</span><b>alertasanitaria.cl</b></footer>`
}
const icon = {
  rio: '<path d="M2 8q5-5 10 0t10 0 10 0M2 17q5-5 10 0t10 0 10 0M2 26q5-5 10 0t10 0 10 0"/>',
  well: '<path d="M17 2C14 8 6 16 6 21a11 11 0 0 0 22 0C28 16 21 9 17 2ZM11 21q0 4 5 6"/>',
  location:
    '<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M17 1a13 13 0 0 1 13 13c0 7-8 16-13 20C12 30 4 21 4 14A13 13 0 0 1 17 1Zm0 8a5 5 0 1 0 .01 10A5 5 0 0 0 17 9Z"/>',
  check: '<circle cx="17" cy="17" r="14"/><path d="m10 17 5 5 9-10"/>',
  cross: '<circle cx="17" cy="17" r="14"/><path d="m12 12 10 10m0-10L12 22"/>',
}
export function svg(name) {
  return (
    '<svg width="34" height="34" viewBox="0 0 34 34" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">' +
    icon[name] +
    '</svg>'
  )
}
export function contour() {
  return (
    '<svg class="contours" viewBox="0 0 1080 435" fill="none">' +
    Array.from(
      { length: 34 },
      (_, i) =>
        '<path d="M' +
        (488 + 11 * i) +
        ' -10 C' +
        (790 + 7 * i) +
        ' 98 ' +
        (400 + 14 * i) +
        ' 145 ' +
        (738 + 7 * i) +
        ' 248 S ' +
        (814 + 10 * i) +
        ' 372 ' +
        (1055 + 7 * i) +
        ' 480"/>',
    ).join('') +
    '</svg>'
  )
}
