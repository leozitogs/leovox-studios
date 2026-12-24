// A mesma bobina sem 3D, pra quando o navegador não tem WebGL.

export function BobinaPlana({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  return (
    <svg
      className="rb-plana"
      style={{ left: cx - r, top: cy - r, width: r * 2, height: r * 2 }}
      viewBox="-104 -104 208 208"
    >
      <circle r="100" fill="#d8cec5" stroke="#fbfbfb" strokeWidth="5" />
      <path d="M-70-66A96 96 0 0 1-24-93L-8-30-24-22Z" fill="#fbfbfb" />
      {[0, 72, 144, 216, 288].map((a) => (
        <circle key={a} r="20" cy="-61" transform={`rotate(${a})`} stroke="#000" strokeWidth="4" />
      ))}
      <circle r="25" fill="#19bc00" stroke="#000" strokeWidth="4" />
      <circle r="11" />
    </svg>
  )
}
