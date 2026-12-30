// Original Staunton-inspired pieces. Drawn at 64 units for a clear silhouette
// and chunky outlines, with a separate shaded edge for light and dark pieces.
const shapes={
 p:`
  <path d="M19 48c0-5 7-8 7-18a11 11 0 1 1 12 0c0 10 7 13 7 18l4 4v4H15v-4z"/>
  <path class="shade" d="M34 10a10 10 0 0 1 2 19c0 13 7 14 8 20H20l10-4q7-6 2-17c8-4 8-12 2-18Z"/>
  <path class="light" d="M25 19q0-4 5-6"/>
  <path class="line" d="M21 49h22"/>
 `,
 r:`
  <path d="M13 8h8v7h7V8h8v7h7V8h8v14l-6 5v17l5 5 2 2v5H12v-5l2-2 5-5V27l-6-5z"/>
  <path class="shade" d="M47 9h3v12l-7 6v18l7 6v4H14v-3l26-3-2-5V26l5-4 4-2Z"/>
  <path class="line" d="M14 22h36M20 28h24M19 44h26M16 49h32"/>
  <path class="light" d="M24 32v8"/>
 `,
 b:`
  <circle cx="32" cy="9" r="4.5"/>
  <path d="M22 40c-15-12 0-21 10-28 11 8 24 17 10 28l-1 5 5 3 7 2v6l-13-1-8-3-8 3-13 1v-6l7-2 5-3z"/>
  <path class="shade" d="M37 18Q56 31 40 39v6l10 6v3l-12-2-6-3 4-5v-6q11-10 1-20Z"/>
  <path class="line" d="M22 39h20M23 44h18M39 19l-9 11"/>
  <path class="light" d="M22 30q0-3 4-6"/>
 `,
 n:`
  <path d="M13 50c0-12 16-17 17-26-3 5-10 5-13 9l-3 5-8-5 1-7 11-12 3-9 7 5C50 9 54 34 48 49l4 3v4H11v-4z"/>
  <path class="shade" d="M30 12q24 3 17 37H16q20-8 20-24l-3-8q13 9 6 24 10-17-9-29Z"/>
  <path class="line" d="M29 11q13 4 13 19M14 49h34M12 29l-1 1"/>
  <path class="feature" d="m17 23 7-5-2 6z"/>
  <path class="light" d="M24 41q5-3 8-9"/>
 `,
 q:`
  <path d="m9 18 13 12-3-16 9 15 4-19 4 19 9-15-3 16 13-12-8 21-3 6 5 6v5H15v-5l5-6-3-6z"/>
  <path class="shade" d="m53 22-7 16-4 7 5 6v3H17v-2l21-3-1-10 5-5Z"/>
  <path class="line" d="M17 39q15-5 30 0m-28 5q13-4 26 0m-28 6q15-4 30 0"/>
  <circle cx="8" cy="17" r="3.6"/><circle cx="19" cy="12" r="3.6"/><circle cx="32" cy="9" r="3.6"/><circle cx="45" cy="12" r="3.6"/><circle cx="56" cy="17" r="3.6"/>
 `,
 k:`
  <path class="cross" d="M32 4v12M26 9h12"/>
  <path d="M32 15q11 6 6 17H26q-5-11 6-17Z"/>
  <path d="M19 43C-3 19 18 12 32 30c14-18 35-11 13 13l1 7 3 3v3H15v-3l3-3Z"/>
  <path class="shade" d="M49 23q11 1-6 20l1 7 4 4H17v-1l21-4v-8q17-14 11-18Z"/>
  <path class="line" d="M32 30v9m-13 4q13-6 26 0m-27 6q14-6 28 0"/>
  <path class="light" d="M15 28q-1-4 4-3"/>
 `
}
export function piece(p) {
 return '<svg aria-hidden="true" viewBox="0 0 64 64" class="piece ' +p.color+' type-'+p.type+'">'+shapes[p.type]+'</svg>'
}
