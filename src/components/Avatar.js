// Foto de perfil redonda; si el usuario no tiene, muestra su inicial.
// Se usa <img> (no next/image) para no tener que configurar el dominio de Supabase.
export default function Avatar({ url, username = '', size = 40 }) {
  const common = {
    width: size,
    height: size,
    borderRadius: '50%',
    flexShrink: 0,
  }

  if (url) {
    return (
      <img
        src={url}
        alt={`Foto de ${username}`}
        loading='lazy'
        style={{ ...common, objectFit: 'cover' }}
      />
    )
  }

  return (
    <div
      aria-hidden='true'
      style={{
        ...common,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#5c5c5c',
        color: '#FEFEFE',
        fontWeight: 'bold',
        fontSize: Math.round(size * 0.45),
        textTransform: 'uppercase',
      }}
    >
      {username.charAt(0) || '?'}
    </div>
  )
}
