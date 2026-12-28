/** The mark of Galantis. Put your own here. */
export function Mark() {
  return (
    <svg className="mark" viewBox="0 0 186 200" aria-hidden="true">
      <path d="M140.446 51.8 181.954 10.288c1.233-1.233 3.341-.36 3.341 1.384v86.157c0 1.08-.876 1.957-1.957 1.957H93.641c-.519 0-1.016-.206-1.384-.573L3.34 10.288C2.107 9.055 2.98 6.947 4.724 6.947h87.296c.519 0 1.017.207 1.384.574l44.275 44.279c.764.764 2.004.764 2.767 0ZM45.033 148.2 3.525 189.712c-1.233 1.232-3.341.359-3.341-1.384v-86.157c0-1.081.877-1.957 1.957-1.957h89.697c.519 0 1.017.206 1.384.573l88.917 88.925c1.232 1.232.36 3.34-1.384 3.34H93.459c-.518 0-1.016-.206-1.384-.573L47.8 148.2c-.764-.764-2.003-.764-2.767 0Z" />
    </svg>
  )
}

const paths = {
  check: 'm5 12.5 4.5 4.5L19 7.5',
  cross: 'm7 7 10 10M17 7 7 17',
  reply: 'M9 7 4 12l5 5M4 12h10a6 6 0 0 1 6 6',
  copy: 'M9 9h10v10H9zM5 15V5h10',
} as const

export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  )
}
