// Original prints for the editable sample exhibition.
const prints = [
  ['#f4f1e6', '#123ad0', '<path d="M-6 0H70Q18 33 72 46T94 125H0V95C70 80 55 62 16 48S-6 0-6 0"/>'],
  [
    '#f3eee3',
    '#1b1c1b',
    '<circle cx="50" cy="43" r="34"/><path d="M16 79h68v30H16z" fill="#e54724"/><path d="M50 46L78 98H22Z" fill="#f3eee3"/>',
  ],
  [
    '#eeeadd',
    '#f04927',
    '<circle cx="49" cy="47" r="40"/><path d="M0 97L100 61V125H0Z" fill="#171819"/><path d="M0 108L100 76V125H0Z" fill="#f4eee0"/>',
  ],
  [
    '#133cdf',
    '#faf7e9',
    '<path d="M12 133Q26 91 16 77Q-2 43 17 39Q27 37 37 58Q24 4 39 5Q51 3 51 54Q63 2 76 12Q85 20 63 65Q91 32 99 49Q103 63 73 83Q51 93 52 132Z"/>',
  ],
  [
    '#f1eee4',
    '#121317',
    '<g stroke="#141518" fill="none" stroke-width="12" stroke-linecap="round"><path d="M8 70C-4 34 63 -8 67 23S18 102 15 84S74 21 88 42S22 124 46 111L102 72"/></g>',
  ],
]
export const images = prints.map(
  ([bg, fg, body]) =>
    'data:image/svg+xml;charset=utf-8,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000" viewBox="0 0 100 125"><rect width="100" height="125" fill="' +
        bg +
        '"/><g fill="' +
        fg +
        '">' +
        body +
        '</g></svg>',
    ),
)
export const print = (a) => a.image || images[a.art - 1] || ''
export function thumb(a) {
  if (['art', 'vinyl'].includes(a.type) && print(a)) return '<img alt="" src="' + print(a) + '">'
  if (a.type === 'sculpt' && a.form === 'loop')
    return (
      '<svg viewBox="0 0 40 40"><path fill="none" stroke="' +
      a.color +
      '" stroke-width="7" d="M10 30C2 21 26 -2 27 10S7 25 20 32S39 7 25 16Z"/></svg>'
    )
  if (a.type === 'sculpt' && a.form === 'stones')
    return (
      '<svg viewBox="0 0 40 40" fill="' +
      a.color +
      '"><ellipse cx="20" cy="28" rx="13" ry="6"/><ellipse cx="19" cy="18" rx="9" ry="5"/><ellipse cx="22" cy="9" rx="6" ry="4"/></svg>'
    )
  return ''
}
