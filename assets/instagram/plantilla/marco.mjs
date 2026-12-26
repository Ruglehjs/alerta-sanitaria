const contours = Array.from(
  { length: 34 },
  (_, i) =>
    `<path d="M${488 + 11 * i} -10 C${790 + 7 * i} 98 ${400 + 14 * i} 145 ${738 + 7 * i} 248 S ${814 + 10 * i} 372 ${1055 + 7 * i} 480"/>`,
).join('')

export function lamina(tag, content, source, className = '') {
  return `<article class="${className}">
    <svg class="contours" viewBox="0 0 1080 435" fill="none" aria-hidden="true">${contours}</svg>
    <header><img src="../../../public/gota.svg" alt=""><b>alertasanitaria.cl</b><span>${tag}</span></header>
    <main>${content}</main>
    <footer><span>${source}</span></footer>
  </article>`
}
