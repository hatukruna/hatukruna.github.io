// Muestra el texto de un post como TEXTO PLANO: React escapa todo lo que se
// renderiza, así que cualquier "<script>" o HTML se ve literal y nunca se ejecuta.
// Lo único que se convierte en elemento es un enlace http/https reconocido.

const URL_RE = /(?:https?:\/\/|www\.)[^\s]+/gi

// Quita la puntuación final que no forma parte del enlace: "mira https://x.com/a)."
function trimUrl(raw) {
  let url = raw
  while (url.length > 0) {
    const last = url[url.length - 1]
    if (/[.,;:!?'"\]}]/.test(last)) {
      url = url.slice(0, -1)
    } else if (last === ')' && (url.match(/\(/g) || []).length < (url.match(/\)/g) || []).length) {
      url = url.slice(0, -1)
    } else {
      break
    }
  }
  return url
}

// Devuelve la URL normalizada solo si es http/https con un dominio válido
function toHref(url) {
  const candidate = /^www\./i.test(url) ? `https://${url}` : url
  try {
    const parsed = new URL(candidate)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null
    if (!parsed.hostname.includes('.')) return null
    return parsed.href
  } catch {
    return null
  }
}

const shorten = (url) => (url.length > 40 ? `${url.slice(0, 39)}…` : url)

export default function PostText({ text }) {
  const nodes = []
  let last = 0

  for (const match of text.matchAll(URL_RE)) {
    const start = match.index
    // "awww.sitio" o "correo@www.sitio" no son enlaces
    if (start < last || (start > 0 && /[\w@/.]/.test(text[start - 1]))) continue

    const url = trimUrl(match[0])
    const href = toHref(url)
    if (!href) continue

    if (start > last) nodes.push(text.slice(last, start))
    nodes.push(
      <a
        key={start}
        href={href}
        target='_blank'
        rel='noopener noreferrer nofollow ugc'
        title={href}
      >
        {shorten(url)}
      </a>
    )
    last = start + url.length
  }

  if (last < text.length) nodes.push(text.slice(last))

  return <>{nodes}</>
}
