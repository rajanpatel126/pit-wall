import Image from 'next/image'
import type { CircuitPhoto as Photo } from '@/lib/circuit-photos'

export function CircuitPhotoImage({ photo, eager = false, fullFrame = false }: { photo: Photo; eager?: boolean; fullFrame?: boolean }) {
  if (fullFrame) {
    return <Image src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} unoptimized
      className="block h-auto w-full object-contain" />
  }
  return <Image src={photo.src} alt={photo.alt} fill unoptimized loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined} className="z-[-2] object-cover" style={{ objectPosition: photo.position }} />
}

export function CircuitPhotoCredit({ photo, fullFrame = false }: { photo: Photo; fullFrame?: boolean }) {
  if (photo.publisher) {
    return (
      <p className="text-xs leading-relaxed text-ink-secondary">
        {photo.author && <>Photo by {photo.author} · </>}
        Source <a href={photo.source} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{photo.publisher}</a>
      </p>
    )
  }
  return (
    <p className="text-xs leading-relaxed text-ink-secondary">
      Photo by <a href={photo.source} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{photo.author}</a>
      {' · '}<a href={photo.licenseUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{photo.license}</a>
      {fullFrame ? ' · Resized for display' : ' · Resized and cropped for display'}
    </p>
  )
}
