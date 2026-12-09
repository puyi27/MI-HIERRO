'use client'

import { useEffect, useState } from 'react'
import { ReactCompareSlider, ReactCompareSliderImage } from 'react-compare-slider'

export function ForgeCompareSlider() {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  return (
    <div className="border border-forge-gold/50 bg-forge-void p-1.5">
      <div className="overflow-hidden border border-forge-gold/30">
        {mounted ? (
          <ReactCompareSlider
            itemOne={
              <ReactCompareSliderImage
                src="/images/taller-forja.jpg"
                alt="Forja artesanal en taller"
                className="photo-editorial h-full w-full object-cover"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            }
            itemTwo={
              <ReactCompareSliderImage
                src="/images/detalle-cuero.jpg"
                alt="Marca en cuero y guarnicionería"
                className="photo-editorial h-full w-full object-cover"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            }
            className="aspect-[4/3] w-full"
          />
        ) : (
          <img
            src="/images/taller-forja.jpg"
            alt="Forja artesanal en taller"
            className="photo-editorial aspect-[4/3] w-full object-cover"
          />
        )}
      </div>
      <div className="flex items-center justify-between gap-2 px-3 py-2 text-[0.62rem] uppercase tracking-[0.14em] text-forge-paper/80">
        <span>Forja en taller</span>
        <span className="text-forge-gold">Del yunque al oficio</span>
        <span>Cuño en piel</span>
      </div>
    </div>
  )
}
